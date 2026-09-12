from pydantic import BaseModel, Field
from typing import Optional
from datetime import date

class ExtractionRequest(BaseModel):
    text: str = Field(..., description="The unstructured text to extract from. E.g. 'We finished erecting spool line 24 yesterday'")
    source: str = Field(default="voice_agent", description="Source of the data: daily_report, voice_agent, spreadsheet")
    reported_by: Optional[str] = None

class ExtractionResponse(BaseModel):
    matched_activity_id: str
    matched_activity_description: str
    extracted_start: Optional[date]
    extracted_end: Optional[date]
    extracted_progress: Optional[float] = None
    extracted_discipline: Optional[str] = None
    confidence_score: float
    message: str

class BulkExtractionItem(BaseModel):
    id: str  # Original DB activity ID or matched activity_id
    task: str
    start: Optional[str] = None
    end: Optional[str] = None
    progress: float
    confidence: int # Percentage 0-100 for frontend
    discipline: Optional[str] = None  # WBS/discipline from matched baseline activity
    source_text: Optional[str] = None  # Raw text snippet that was extracted

class BulkExtractionResponse(BaseModel):
    items: list[BulkExtractionItem]
    message: str

