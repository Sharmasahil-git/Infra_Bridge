from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date

class DailyProgressItem(BaseModel):
    activity_id: str = Field(..., description="The unique Activity ID from the baseline")
    report_date: date
    actual_start: Optional[date] = None
    actual_end: Optional[date] = None
    progress_achieved: float = Field(default=0.0, description="Percentage of progress achieved today (0-100)")
    notes: Optional[str] = None
    reported_by: Optional[str] = None

class DailyReportRequest(BaseModel):
    reports: List[DailyProgressItem]

class DailyReportResponse(BaseModel):
    message: str
    processed_count: int
    not_found_count: int
    errors: List[str] = []
