from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.db.database import get_db
from app.db.models import Activity, DailyProgressReport
from app.schemas.extraction import ExtractionRequest, ExtractionResponse
from app.services.llm_extractor import extract_progress_from_text
from app.services.fuzzy_matcher import match_activity, match_activities_bulk

router = APIRouter()

@router.post("/extract/{project_id}", response_model=ExtractionResponse)
def extract_and_match(
    project_id: int,
    request: ExtractionRequest,
    db: Session = Depends(get_db)
):
    """
    1. Uses Gemini LLM to extract activity details from raw text.
    2. Uses Gemini Embeddings to fuzzy-match it against baseline schedule for the given project.
    3. Logs the progress and returns the matched info.
    """
    
    # 1. LLM Extraction
    extracted_data = extract_progress_from_text(request.text)
    
    if not extracted_data.get("extracted_description"):
        raise HTTPException(status_code=400, detail="Could not extract any meaningful activity description from text.")
        
    # 2. Two-Pass AI Matching
    best_match, score = match_activity(db, project_id, request.text, extracted_data)
    
    if not best_match:
        raise HTTPException(status_code=404, detail="No baseline schedule activities found for this project.")
        
    # Set dates if extracted (LLM returns string YYYY-MM-DD or null)
    start_date = None
    if extracted_data.get("start_date"):
        try:
            start_date = datetime.strptime(extracted_data["start_date"], "%Y-%m-%d").date()
        except ValueError:
            pass
            
    end_date = None
    if extracted_data.get("end_date"):
        try:
            end_date = datetime.strptime(extracted_data["end_date"], "%Y-%m-%d").date()
        except ValueError:
            pass
            
    extracted_progress = extracted_data.get("progress")
            
    # 3. Log the update
    start_var = 0.0
    if start_date and best_match.planned_start:
        start_var = float((start_date - best_match.planned_start).days)

    log = DailyProgressReport(
        activity_id=best_match.id,
        report_date=datetime.utcnow().date(),
        actual_start=start_date,
        actual_end=end_date,
        progress_achieved=extracted_progress,
        start_variance=start_var,
        notes=f"Extracted from {request.source}: '{request.text}' (Confidence: {score * extracted_data.get('confidence', 1.0):.2f})",
        reported_by=request.reported_by
    )
    db.add(log)
    
    # Auto-update actuals on the activity if confidence is high
    # In reality, maybe require manual review if score < 0.8
    if score > 0.8:
        if start_date:
            best_match.actual_start = start_date
            if not best_match.status or best_match.status == "Planned":
                best_match.status = "In Progress"
        
        if extracted_progress is not None:
            best_match.cumulative_progress = extracted_progress
            if extracted_progress > 0 and extracted_progress < 100:
                best_match.status = "In Progress"
            elif extracted_progress >= 100:
                best_match.status = "Completed"

        if end_date or (extracted_progress is not None and extracted_progress >= 100):
            if end_date:
                best_match.actual_end = end_date
            best_match.status = "Completed"
            
    db.commit()
    
    if score > 0.8:
        msg = f"I have successfully updated '{best_match.description}' ({best_match.activity_id})"
        if extracted_progress is not None:
            msg += f" to {extracted_progress}% complete."
        else:
            msg += "."
    else:
        msg = f"I found a possible match for '{best_match.description}' but with low confidence ({int(score*100)}%). I've added it to the manual review table."
    
    return ExtractionResponse(
        matched_activity_id=best_match.activity_id,
        matched_activity_description=best_match.description,
        extracted_start=start_date,
        extracted_end=end_date,
        extracted_progress=extracted_progress,
        extracted_discipline=best_match.wbs_section,
        confidence_score=score,
        message=msg
    )

from fastapi import UploadFile, File
import fitz
import io
import pandas as pd
from app.schemas.extraction import BulkExtractionResponse, BulkExtractionItem
from app.services.llm_extractor import extract_bulk_progress_from_text, extract_bulk_progress_from_image, extract_bulk_progress_from_audio

@router.post("/extract/{project_id}/file", response_model=BulkExtractionResponse)
async def extract_from_file(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    1. Reads PDF/Excel/Text from uploaded file.
    2. Uses Gemini LLM to extract an array of progress updates.
    3. Fuzzy-matches each against the baseline.
    4. Returns a bulk response for frontend review (does NOT save to DB yet).
    """
    text = ""
    filename_lower = (file.filename or "").lower()
    content = await file.read()
    
    # Simple parsing logic
    if filename_lower.endswith(".pdf"):
        try:
            doc = fitz.open(stream=content, filetype="pdf")
            for page in doc:
                text += page.get_text() + "\n"
        except Exception as e:
            print(f"Error reading PDF: {e}")
            raise HTTPException(status_code=400, detail=f"Failed to read PDF file: {str(e)}")
    elif filename_lower.endswith((".xlsx", ".xls")):
        try:
            excel_file = io.BytesIO(content)
            df_dict = pd.read_excel(excel_file, sheet_name=None)
            for sheet_name, df in df_dict.items():
                text += f"\nSheet: {sheet_name}\n"
                text += df.to_csv(index=False)
        except Exception as e:
            print(f"Error reading Excel: {e}")
            raise HTTPException(status_code=400, detail=f"Failed to read Excel file: {str(e)}")
    elif filename_lower.endswith((".png", ".jpg", ".jpeg")):
        # Image will be processed directly by Gemini Vision
        pass
    else:
        # Fallback to plain text for csv/txt
        text = content.decode("utf-8", errors="ignore")
        
    if not text.strip() and not filename_lower.endswith((".png", ".jpg", ".jpeg")):
        raise HTTPException(status_code=400, detail="Could not extract any readable text from the uploaded file.")

        
    # 1. LLM Bulk Extraction
    if filename_lower.endswith((".png", ".jpg", ".jpeg")):
        updates = extract_bulk_progress_from_image(content, file.content_type or "image/jpeg")
    else:
        updates = extract_bulk_progress_from_text(text)
    
    if not updates:
        raise HTTPException(status_code=400, detail="AI could not extract progress records from this document. Please verify the document content.")
        
    response_items = []
    
    # 2. Fuzzy Match ALL extracted updates in a single batch
    matched_results = match_activities_bulk(db, project_id, updates)
    
    for i, update in enumerate(updates):
        desc = update.get("task_name")
        if not desc: continue
        
        best_match, score = matched_results[i]
        
        # If score is very low, we could skip, but let's return it with low confidence
        matched_id = best_match.activity_id if best_match else "UNKNOWN"
        task_name = best_match.description if best_match else desc
        matched_discipline = best_match.wbs_section if best_match else None
        # Scale LLM confidence with Match score
        llm_conf = update.get("confidence", 80)
        final_conf = int((score * (llm_conf / 100)) * 100) if best_match else 0
        
        item = BulkExtractionItem(
            id=matched_id,
            task=task_name,
            start=update.get("start_date"),
            end=update.get("end_date"),
            progress=float(update.get("progress") or 0),
            confidence=final_conf,
            discipline=matched_discipline,
            source_text=f'Extracted from report: "{desc}" - reported {update.get("progress", 0)}% complete.'
        )
        response_items.append(item)
        
    return BulkExtractionResponse(
        items=response_items,
        message=f"Extracted {len(response_items)} updates from {file.filename}."
    )

@router.post("/extract/{project_id}/audio", response_model=BulkExtractionResponse)
async def extract_from_audio(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    1. Receives audio blob from frontend MediaRecorder (webm/ogg/etc).
    2. Streams audio to Gemini for native transcription + structured extraction.
    3. Fuzzy-matches each extracted activity against baseline.
    4. Returns bulk response for frontend review.
    """
    content = await file.read()
    
    # 1. LLM Audio Extraction
    updates = extract_bulk_progress_from_audio(content, file.content_type or "audio/webm")
    
    if not updates:
        raise HTTPException(status_code=400, detail="AI could not extract progress records from this audio. Please speak clearly and try again.")
        
    response_items = []
    
    # 2. Fuzzy Match ALL extracted updates
    matched_results = match_activities_bulk(db, project_id, updates)
    
    for i, update in enumerate(updates):
        desc = update.get("task_name")
        if not desc: continue
        
        best_match, score = matched_results[i]
        
        matched_id = best_match.activity_id if best_match else "UNKNOWN"
        task_name = best_match.description if best_match else desc
        matched_discipline = best_match.wbs_section if best_match else None
        llm_conf = update.get("confidence", 80)
        final_conf = int((score * (llm_conf / 100)) * 100) if best_match else 0
        
        item = BulkExtractionItem(
            id=matched_id,
            task=task_name,
            start=update.get("start_date"),
            end=update.get("end_date"),
            progress=float(update.get("progress") or 0),
            confidence=final_conf,
            discipline=matched_discipline,
            source_text=f"Voice Note Transcript - Extracted Activity"
        )
        response_items.append(item)
        
    return BulkExtractionResponse(
        items=response_items,
        message=f"Extracted {len(response_items)} updates from {file.filename}."
    )
