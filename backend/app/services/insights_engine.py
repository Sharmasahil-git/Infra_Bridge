import json
import google.generativeai as genai
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.db.models import Activity, DailyProgressReport
from app.core.config import settings

def generate_historical_insights(db: Session, project_id: int, query: str) -> dict:
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY not configured")
        
    genai.configure(api_key=settings.GEMINI_API_KEY)
    
    # 1. Gather Context (Delayed Activities and their Reports)
    # Get activities that have schedule_variance > 0 or status completed/in progress
    activities = db.query(Activity).filter(
        Activity.project_id == project_id,
        (Activity.schedule_variance > 0) | (Activity.cumulative_progress > 0)
    ).all()
    
    context_lines = []
    activity_map = {}
    for act in activities:
        activity_map[act.id] = f"{act.activity_id} - {act.description}"
        actual_dur = "Unknown"
        if act.actual_start and act.actual_end:
            actual_dur = (act.actual_end - act.actual_start).days
        elif act.baseline_duration and act.schedule_variance:
            actual_dur = act.baseline_duration + act.schedule_variance
            
        act_line = f"Activity: {act.activity_id} | Desc: {act.description} | Planned Dur: {act.baseline_duration} | Actual Dur: {actual_dur} | Variance: {act.schedule_variance} | Status: {act.status}"
        context_lines.append(act_line)
        
        # Get notes from daily reports
        reports = db.query(DailyProgressReport).filter(DailyProgressReport.activity_id == act.id).all()
        for rep in reports:
            if rep.notes:
                context_lines.append(f"  - Report ({rep.report_date}): {rep.notes}")
                
    context_text = "\n".join(context_lines)
    if not context_text:
        context_text = "No historical execution or delay data available for this project yet."

    # 2. Prompt Gemini
    prompt = f"""
You are an expert construction project controller and data analyst.
The user is asking a historical insight query about project execution, delays, or patterns.
User Query: "{query}"

Here is the historical execution data for the project (Activities and Daily Reports):
{context_text}

Analyze the data to answer the query. 
IMPORTANT RULES:
1. If the User Query is just a greeting (like "hi", "hello"), or is completely unrelated to project analytics, respond by politely introducing yourself as the InfraBridge AI and ask them what specific insights they are looking for. In this case, leave `evidence` and `chartData` empty.
2. Otherwise, analyze the data to answer their specific question.

You MUST respond with ONLY a valid JSON object matching this schema exactly:
{{
    "summary": "A detailed, professional analytical summary answering the user's query based on the data. Mention specific reasons for delays if found in notes.",
    "evidence": [
        {{ "id": 1, "label": "Activity ID or Report Date - Brief reason" }}
    ],
    "chartData": [
        {{ "name": "Activity/Area Name", "planned": <number of planned days>, "actual": <number of actual days> }}
    ]
}}
Ensure 'chartData' contains up to 5 relevant activities for the query.
"""

    model = genai.GenerativeModel('models/gemini-3.5-flash-lite')
    response = model.generate_content(
        prompt,
        generation_config=genai.GenerationConfig(
            response_mime_type="application/json",
            temperature=0.2
        )
    )
    
    try:
        return json.loads(response.text)
    except json.JSONDecodeError:
        print("Failed to decode JSON from Gemini:", response.text)
        return {
            "summary": "Error parsing AI response.",
            "evidence": [],
            "chartData": []
        }
