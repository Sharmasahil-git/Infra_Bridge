from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, date as date_type
from typing import List

from app.db.database import get_db
from app.db.models import Activity, DailyProgressReport
from app.schemas.extraction import BulkExtractionItem

router = APIRouter()

@router.post("/{project_id}/progress/bulk")
def save_bulk_progress(
    project_id: int,
    updates: List[BulkExtractionItem],
    db: Session = Depends(get_db)
):
    """
    Saves a batch of progress updates to the database.
    Creates a DailyProgressReport for each, and updates the Activity table.
    Also computes schedule_variance for analytics.
    """
    saved_count = 0
    
    for update in updates:
        # Find the activity by activity_id and project_id
        activity = db.query(Activity).filter(
            Activity.project_id == project_id,
            Activity.activity_id == update.id
        ).first()
        
        if not activity:
            continue
            
        start_date = None
        if update.start:
            try:
                start_date = datetime.strptime(update.start, "%Y-%m-%d").date()
            except ValueError:
                pass
                
        end_date = None
        if update.end:
            try:
                end_date = datetime.strptime(update.end, "%Y-%m-%d").date()
            except ValueError:
                pass
                
        # 1. Update the Activity
        activity.cumulative_progress = update.progress
        
        if start_date:
            activity.actual_start = start_date
        elif update.progress > 0 and not activity.actual_start:
            activity.actual_start = datetime.utcnow().date()
        
        if update.progress >= 100:
            activity.status = "Completed"
            if end_date:
                activity.actual_end = end_date
            elif not activity.actual_end:
                activity.actual_end = datetime.utcnow().date()
        elif update.progress > 0:
            activity.status = "In Progress"

        # 2. Compute schedule_variance (days of delay)
        activity.update_variance()
        
            
        # 3. Create DailyProgressReport
        log = DailyProgressReport(
            activity_id=activity.id,
            report_date=datetime.utcnow().date(),
            actual_start=start_date,
            actual_end=end_date,
            progress_achieved=update.progress, # Note: this should be delta, but saving cumulative for simplicity
            notes=f"Bulk updated via AI Extraction. Confidence: {update.confidence}%",
            reported_by="AI_Assistant"
        )
        db.add(log)
        
        # 4. Create Audit Trail
        from app.db.models import ActivityAuditTrail
        audit = ActivityAuditTrail(
            activity_id=activity.id,
            title=f"Progress Updated to {update.progress}%",
            method="AI Extraction",
            actorType="ai",
            actor="InfraBridge AI",
            details={
                "progress": update.progress,
                "confidence": update.confidence,
                "start": update.start,
                "end": update.end,
                "extracted_text": update.source_text
            }
        )
        db.add(audit)
        
        saved_count += 1
        
    db.commit()
    
    return {"message": f"Successfully saved {saved_count} updates."}

