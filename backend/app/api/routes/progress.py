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
        
        if update.progress >= 100:
            activity.status = "Completed"
            if end_date:
                activity.actual_end = end_date
        elif update.progress > 0:
            activity.status = "In Progress"

        # 2. Compute schedule_variance (days of delay)
        variance = 0.0
        today = datetime.utcnow().date()

        # Start variance: actual_start vs planned_start
        effective_start = start_date or activity.actual_start
        if effective_start and activity.planned_start:
            start_delay = (effective_start - activity.planned_start).days
            variance = max(0.0, float(start_delay))

        # End variance: if completed, check actual_end vs planned_end
        effective_end = end_date or activity.actual_end
        if activity.status == "Completed" and effective_end and activity.planned_end:
            end_delay = (effective_end - activity.planned_end).days
            variance = max(variance, float(max(0, end_delay)))
        elif activity.planned_end and activity.status != "Completed":
            # If past due date and not completed, compute overrun
            if today > activity.planned_end:
                overrun = (today - activity.planned_end).days
                variance = max(variance, float(overrun))

        activity.schedule_variance = variance
            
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

