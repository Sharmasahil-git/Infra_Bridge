from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import date

class ActivityBase(BaseModel):
    activity_id: str
    description: str
    wbs_section: Optional[str] = None
    planned_start: Optional[date] = None
    planned_end: Optional[date] = None
    baseline_duration: Optional[float] = None
    planned_weightage: Optional[float] = None

class ActivityResponse(ActivityBase):
    id: int
    project_id: int
    actual_start: Optional[date] = None
    actual_end: Optional[date] = None
    cumulative_progress: float
    schedule_variance: float
    status: str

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

