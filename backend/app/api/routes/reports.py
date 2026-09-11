from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.db.database import get_db
from app.db.models import Activity, DailyProgressReport
from app.schemas.reports import DailyReportRequest, DailyReportResponse

router = APIRouter()

@router.post("/{project_id}/daily-reports", response_model=DailyReportResponse)
def submit_daily_report(
    project_id: int,
    request: DailyReportRequest,
    db: Session = Depends(get_db)
):
    """
    Accepts daily actual progress, maps to baseline activity IDs,
    updates cumulative progress, and computes variance.
    """
    processed = 0
    not_found = 0
    errors = []

    for item in request.reports:
        activity = db.query(Activity).filter(
            Activity.project_id == project_id,
            Activity.activity_id == item.activity_id
        ).first()

        if not activity:
            not_found += 1
            errors.append(f"Activity ID {item.activity_id} not found in baseline.")
            continue

        # 1. Update Actual Dates
        if item.actual_start and not activity.actual_start:
            activity.actual_start = item.actual_start
            activity.status = "In Progress"
        
        if item.actual_end:
            activity.actual_end = item.actual_end
            activity.status = "Completed"

        # 2. Update Cumulative Progress
        activity.cumulative_progress += item.progress_achieved
        if activity.cumulative_progress >= 100.0:
            activity.cumulative_progress = 100.0
            activity.status = "Completed"

        # 3. Calculate Variance
        start_var = 0
        if activity.actual_start and activity.planned_start:
            # Days delayed from planned start
            start_var = (activity.actual_start - activity.planned_start).days
            
        # Simplified Schedule Variance (in %): Expected vs Actual
        # A more complex algorithm would use duration & today's date.
        # Here we simply say if you are late starting, you have negative variance.
        # You can expand this logic as needed.
        if start_var > 0:
            activity.schedule_variance = -float(start_var) # Negative means delay
        else:
            # If started on time or early, variance is neutral or positive
            activity.schedule_variance = abs(float(start_var))

        # 4. Save the Report Log
        report_log = DailyProgressReport(
            activity_id=activity.id,
            report_date=item.report_date,
            actual_start=item.actual_start,
            actual_end=item.actual_end,
            progress_achieved=item.progress_achieved,
            start_variance=float(start_var),
            notes=item.notes,
            reported_by=item.reported_by
        )
        db.add(report_log)
        processed += 1

    db.commit()

    return DailyReportResponse(
        message="Daily report processed successfully.",
        processed_count=processed,
        not_found_count=not_found,
        errors=errors
    )
