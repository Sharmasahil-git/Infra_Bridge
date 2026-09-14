import json
import google.generativeai as genai
from sqlalchemy.orm import Session
from app.db.models import Activity, DailyProgressReport
from app.core.config import settings

def generate_risk_analysis(db: Session, project_id: int, discipline: str) -> dict:
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY not configured")
        
    genai.configure(api_key=settings.GEMINI_API_KEY)
    
    # 1. Gather all activities for the specified project and discipline
    query = db.query(Activity).filter(Activity.project_id == project_id)
    activities = query.all()
    
    # Filter by discipline. Note: discipline is usually grouped from extra_metadata or wbs_section 
    # depending on mapping template. The frontend uses a fallback logic for extracting it.
    # We will let the LLM analyze it, but we can filter by the exact text in extra_metadata if needed.
    # To be safe, we will pass all activities and let the prompt filter, OR we can pre-filter.
    # Let's do a basic string match filter if extra_metadata is stored as a string or dict.
    discipline_activities = []
    for act in activities:
        meta = act.extra_metadata or {}
        if isinstance(meta, str):
            try:
                meta = json.loads(meta)
            except json.JSONDecodeError:
                meta = {}
        
        # Searching for discipline match
        is_match = False
        for k, v in meta.items():
            if "discipline" in k.lower() or "wbs" in k.lower() or "area" in k.lower():
                if discipline.lower() in str(v).lower():
                    is_match = True
                    break
        
        # Fallback check description or task ID if discipline string matches
        if discipline.lower() in (act.description or "").lower() or discipline.lower() in (act.activity_id or "").lower():
            is_match = True
            
        if is_match or not discipline or discipline.lower() == "all":
            discipline_activities.append(act)

    if not discipline_activities:
        # If strict filtering returns nothing, just send all and ask the LLM to filter by discipline
        discipline_activities = activities
    
    context_lines = []
    for act in discipline_activities:
        actual_dur = "Unknown"
        if act.actual_start and act.actual_end:
            actual_dur = (act.actual_end - act.actual_start).days
        elif act.baseline_duration and act.schedule_variance:
            actual_dur = act.baseline_duration + act.schedule_variance
            
        act_line = f"Activity: {act.activity_id} | Desc: {act.description} | Planned Dur: {act.baseline_duration} | Actual Dur: {actual_dur} | Variance: {act.schedule_variance} | Progress: {act.cumulative_progress}% | Status: {act.status}"
        context_lines.append(act_line)
        
        reports = db.query(DailyProgressReport).filter(DailyProgressReport.activity_id == act.id).all()
        for rep in reports:
            if rep.notes:
                context_lines.append(f"  - Report ({rep.report_date}): {rep.notes}")
                
    context_text = "\n".join(context_lines)
    if not context_text:
        context_text = "No historical execution or delay data available for this project yet."

    prompt = f"""
You are an expert construction project controller and risk analyst.
The user is asking for a comprehensive Risk Analysis report for the '{discipline}' discipline.

Here is the historical execution data for the project activities relevant to this discipline:
{context_text}

Analyze the data to generate 4 distinct risk analysis reports.
You MUST respond with ONLY a valid JSON object matching this structural format. Do not include markdown formatting like ```json.
IMPORTANT RULES:
1. The `rows` arrays in the JSON below are JUST EXAMPLES of the required format. YOU MUST REPLACE THESE PLACEHOLDER ROWS with REAL analysis and actual insights extracted from the historical execution data provided above.
2. If there are NO activities completed, return an empty array `[]` for `completed_risk.rows`.
3. If there are NO activities currently in progress, return an empty array `[]` for `in_progress_risk.rows`.
4. If there are NO delayed activities, return an empty array `[]` for `delay_risk.rows`.
5. If the entire `{discipline}` discipline has not even started yet (e.g. 0% progress, no execution data), you MUST return `[]` for completed, in_progress, and delay risks.
6. Ensure all generated keywords, root causes, and recommended actions are strictly relevant to the specific nature of the '{discipline}' discipline. DO NOT hallucinate generic construction risks.


{{
    "infrastructural_risk": {{
        "title": "Infrastructural Risk analysis of whole Discipline",
        "columns": ["Risk Factor", "Description", "Severity", "Recommended Action"],
        "rows": [["(Example: Material Shortage)", "(Example: Concrete supply delayed)", "High", "Source local suppliers"]]
    }},
    "completed_risk": {{
        "title": "Risk Analysis of activities completed",
        "columns": ["Activity/Risk", "Impact Identified", "Resolution/Status", "Lessons Learned"],
        "rows": [["(Example: Foundation Pour)", "Delayed by rain", "Resolved", "Check weather ahead"]]
    }},
    "in_progress_risk": {{
        "title": "Risk Analysis of activities in progress",
        "columns": ["Active Risk", "Current Bottleneck", "Probability", "Mitigation Strategy"],
        "rows": [["(Example: Labor Shortage)", "Missing electricians", "Medium", "Hire contractors"]]
    }},
    "delay_risk": {{
        "title": "Risk Analysis of Delay",
        "columns": ["Root Cause", "Activities Affected", "Time Impact (Days)", "Cascading Impact"],
        "rows": [["(Example: Permit Pending)", "All electrical", "10", "Delays commissioning"]]
    }}
}}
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
        raise ValueError("Failed to generate risk analysis report from AI.")
