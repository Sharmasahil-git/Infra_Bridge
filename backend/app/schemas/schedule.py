from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import date, datetime

class ActivityBase(BaseModel):
    activity_id: str
    description: str
    wbs_section: Optional[str] = None
    planned_start: Optional[date] = None
    planned_end: Optional[date] = None
    baseline_duration: Optional[float] = None
    planned_weightage: Optional[float] = None
    extra_metadata: Optional[Dict[str, Any]] = None

class ActivityAuditTrailResponse(BaseModel):
    id: int
    title: str
    method: str
    actorType: str
    actor: str
    timestamp: datetime
    details: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class ActivityResponse(ActivityBase):
    id: int
    project_id: int
    actual_start: Optional[date] = None
    actual_end: Optional[date] = None
    cumulative_progress: float
    schedule_variance: float
    status: str
    events: List[ActivityAuditTrailResponse] = []

    class Config:
        from_attributes = True

class AnalyzeResponse(BaseModel):
    filename: str
    headers: List[str]
    sample_data: List[Dict[str, Any]]
    message: str

class MappingConfig(BaseModel):
    activity_id: str
    description: str
    wbs_section: Optional[str] = None
    planned_start: Optional[str] = None
    planned_end: Optional[str] = None
    baseline_duration: Optional[str] = None
    planned_weightage: Optional[str] = None

class ImportRequest(BaseModel):
    # Depending on how the file is sent, we might send mapping config as a string in form data
    # But for a purely JSON endpoint, we'll define the Pydantic schema here.
    mapping: MappingConfig
    save_template_name: Optional[str] = None

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    created_at: Optional[str] = None
    activity_count: int = 0

class ActivityCreate(BaseModel):
    """Schema for creating a new activity from the frontend discrepancy resolution flow."""
    activity_id: str
    description: str
    discipline: Optional[str] = None        # frontend sends 'discipline', mapped to wbs_section in DB
    planned_start: Optional[date] = None
    planned_end: Optional[date] = None
    baseline_duration: Optional[float] = None
    cumulative_progress: Optional[float] = 0.0
    status: Optional[str] = "Planned"

class ActivityUpdate(BaseModel):
    actual_start: Optional[date] = None
    actual_end: Optional[date] = None


