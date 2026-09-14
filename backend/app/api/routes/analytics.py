from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.db.database import get_db
from app.services.insights_engine import generate_historical_insights

router = APIRouter(prefix="/projects", tags=["Analytics"])

class InsightRequest(BaseModel):
    query: str

@router.post("/{project_id}/insights")
def get_historical_insights(project_id: int, request: InsightRequest, db: Session = Depends(get_db)):
    """
    Generate historical insights using Gemini based on project data.
    """
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
        
    try:
        insight_data = generate_historical_insights(db, project_id, request.query)
        return insight_data
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate insights: {str(e)}")

from app.services.risk_engine import generate_risk_analysis

@router.get("/{project_id}/risk-analysis")
def get_risk_analysis(project_id: int, discipline: str = "All", db: Session = Depends(get_db)):
    """
    Generate AI risk analysis reports categorized by discipline.
    """
    try:
        risk_data = generate_risk_analysis(db, project_id, discipline)
        return risk_data
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate risk analysis: {str(e)}")
