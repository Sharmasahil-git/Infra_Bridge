from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Form
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.db.models import Project, Activity, ScheduleMappingTemplate, ActivityAuditTrail
from app.services.schedule_parser import analyze_file, import_with_mapping, auto_import_schedule
from app.schemas.schedule import AnalyzeResponse, MappingConfig, ProjectCreate, ProjectResponse, ActivityCreate, ActivityResponse, ActivityUpdate
import json

router = APIRouter()

@router.post("/{project_id}/baseline/upload")
async def upload_baseline(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Directly uploads and imports baseline schedule using its headers automatically.
    No dynamic column mapping needed.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        project = Project(id=project_id, name=f"Project {project_id}")
        db.add(project)
        db.commit()

    content = await file.read()
    try:
        parsed_activities = auto_import_schedule(content, file.filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    if not parsed_activities:
        raise HTTPException(status_code=400, detail="No valid activities found in the uploaded schedule.")

    activities_to_insert = []
    for act in parsed_activities:
        activity = Activity(
            project_id=project_id,
            activity_id=act["activity_id"],
            description=act["description"],
            wbs_section=act["wbs_section"],
            planned_start=act["planned_start"],
            planned_end=act["planned_end"],
            baseline_duration=act["baseline_duration"],
            planned_weightage=act["planned_weightage"],
            extra_metadata=act.get("extra_metadata")
        )
        activities_to_insert.append(activity)
        
    # Clear existing baseline activities for this project
    db.query(Activity).filter(Activity.project_id == project_id).delete()
    db.add_all(activities_to_insert)
    db.commit()

    # Add audit trails
    audits = []
    for act in activities_to_insert:
        audits.append(ActivityAuditTrail(
            activity_id=act.id,
            title="Baseline Activity Created",
            method="Auto Import",
            actorType="system",
            actor="System",
            details={"status": "Planned"}
        ))
    if audits:
        db.add_all(audits)
        db.commit()
    
    return {
        "message": f"Successfully imported {len(activities_to_insert)} activities from {file.filename}",
        "activities_imported": len(activities_to_insert)
    }

@router.get("", response_model=List[ProjectResponse])

@router.get("/", response_model=List[ProjectResponse])
def list_projects(db: Session = Depends(get_db)):
    """List all projects with their activity counts."""
    projects = db.query(Project).order_by(Project.id.desc()).all()
    results = []
    for p in projects:
        act_count = db.query(Activity).filter(Activity.project_id == p.id).count()
        results.append(ProjectResponse(
            id=p.id,
            name=p.name,
            description=p.description,
            created_at=p.created_at.isoformat() if p.created_at else None,
            activity_count=act_count
        ))
    return results

@router.post("", response_model=ProjectResponse)
@router.post("/", response_model=ProjectResponse)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    """Create a new project."""
    project = Project(name=payload.name, description=payload.description)
    db.add(project)
    db.commit()
    db.refresh(project)
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        created_at=project.created_at.isoformat() if project.created_at else None,
        activity_count=0
    )

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: int, db: Session = Depends(get_db)):
    """Get project details."""
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    act_count = db.query(Activity).filter(Activity.project_id == p.id).count()
    return ProjectResponse(
        id=p.id,
        name=p.name,
        description=p.description,
        created_at=p.created_at.isoformat() if p.created_at else None,
        activity_count=act_count
    )

@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(project_id: int, payload: ProjectCreate, db: Session = Depends(get_db)):
    """Update a project's name and description."""
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    p.name = payload.name
    p.description = payload.description
    db.commit()
    db.refresh(p)
    act_count = db.query(Activity).filter(Activity.project_id == p.id).count()
    return ProjectResponse(
        id=p.id,
        name=p.name,
        description=p.description,
        created_at=p.created_at.isoformat() if p.created_at else None,
        activity_count=act_count
    )

@router.post("/{project_id}/activities", response_model=ActivityResponse)
def create_activity(project_id: int, payload: ActivityCreate, db: Session = Depends(get_db)):
    """
    Create a new activity under the given project.
    Used by the Discrepancy Resolution flow when the user adds a brand-new activity.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    activity = Activity(
        project_id=project_id,
        activity_id=payload.activity_id,
        description=payload.description,
        wbs_section=payload.discipline,  # frontend sends 'discipline', stored as wbs_section
        planned_start=payload.planned_start,
        planned_end=payload.planned_end,
        baseline_duration=payload.baseline_duration,
        cumulative_progress=payload.cumulative_progress or 0.0,
        status=payload.status or "Planned",
    )
    db.add(activity)
    db.commit()
    db.refresh(activity)

    audit = ActivityAuditTrail(
        activity_id=activity.id,
        title="Activity Created",
        method="System Import",
        actorType="system",
        actor="System",
        details={"status": "Planned"}
    )
    db.add(audit)
    db.commit()


    return ActivityResponse(
        id=activity.id,
        activity_id=activity.activity_id,
        description=activity.description,
        wbs_section=activity.wbs_section,
        planned_start=activity.planned_start,
        planned_end=activity.planned_end,
        baseline_duration=activity.baseline_duration,
        planned_weightage=activity.planned_weightage,
        project_id=activity.project_id,
        actual_start=activity.actual_start,
        actual_end=activity.actual_end,
        cumulative_progress=activity.cumulative_progress or 0.0,
        schedule_variance=activity.schedule_variance or 0.0,
        status=activity.status or "Planned",
        extra_metadata=activity.extra_metadata,
    )

@router.post("/{project_id}/baseline/analyze", response_model=AnalyzeResponse)
async def analyze_baseline(
    project_id: int,
    file: UploadFile = File(...)
):
    """
    Step 1: Upload a generic schedule file and return its headers and sample data
    so the user can dynamically map columns.
    """
    content = await file.read()
    try:
        headers, sample_data = analyze_file(content, file.filename)
        return AnalyzeResponse(
            filename=file.filename,
            headers=headers,
            sample_data=sample_data,
            message="File analyzed successfully. Please provide mapping configuration."
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{project_id}/baseline/import")
async def import_baseline(
    project_id: int,
    mapping_json: str = Form(...), # Send JSON mapping config as a string in multipart/form-data
    save_template_name: str = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Step 2: Submit the file alongside the mapping configuration to import activities.
    """
    # Ensure project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        # Auto-create for convenience in this prototype
        project = Project(id=project_id, name=f"Project {project_id}")
        db.add(project)
        db.commit()

    content = await file.read()
    
    try:
        mapping_dict = json.loads(mapping_json)
        mapping_config = MappingConfig(**mapping_dict)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid mapping JSON: {e}")

    try:
        parsed_activities = import_with_mapping(content, file.filename, mapping_config)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    if not parsed_activities:
        raise HTTPException(status_code=400, detail="No valid activities found based on mapping.")

    # Save template if requested
    if save_template_name:
        template = ScheduleMappingTemplate(
            project_id=project_id,
            template_name=save_template_name,
            mapping_json=mapping_dict
        )
        db.add(template)

    # Insert activities
    activities_to_insert = []
    for act in parsed_activities:
        activity = Activity(
            project_id=project_id,
            activity_id=act["activity_id"],
            description=act["description"],
            wbs_section=act["wbs_section"],
            planned_start=act["planned_start"],
            planned_end=act["planned_end"],
            baseline_duration=act["baseline_duration"],
            planned_weightage=act["planned_weightage"]
        )
        activities_to_insert.append(activity)
        
    # Clear existing baseline activities if any (assuming single baseline for simplicity)
    db.query(Activity).filter(Activity.project_id == project_id).delete()
    
    db.add_all(activities_to_insert)
    db.commit()
    
    # Add audit trails
    audits = []
    for act in activities_to_insert:
        audits.append(ActivityAuditTrail(
            activity_id=act.id,
            title="Baseline Activity Created",
            method="File Import",
            actorType="system",
            actor="System",
            details={"status": "Planned"}
        ))
    if audits:
        db.add_all(audits)
        db.commit()
    
    return {
        "message": "Baseline imported successfully",
        "activities_imported": len(activities_to_insert)
    }

@router.get("/{project_id}/activities")
def get_project_activities(project_id: int, db: Session = Depends(get_db)):
    """
    Retrieves activities grouped by WBS Section, including cumulative progress and audit trails.
    """
    from sqlalchemy.orm import joinedload
    activities = db.query(Activity).options(joinedload(Activity.events)).filter(Activity.project_id == project_id).all()
    if not activities:
        raise HTTPException(status_code=404, detail="No activities found for this project.")
        
    # Group by WBS
    grouped = {}
    for act in activities:
        wbs = act.wbs_section or "Uncategorized"
        if wbs not in grouped:
            grouped[wbs] = []
            
        events_data = []
        for e in act.events:
            events_data.append({
                "id": e.id,
                "title": e.title,
                "method": e.method,
                "actorType": e.actorType,
                "actor": e.actor,
                "timestamp": e.timestamp.isoformat() if e.timestamp else None,
                "details": e.details
            })
            
        grouped[wbs].append({
            "id": act.id,
            "activity_id": act.activity_id,
            "description": act.description,
            "planned_start": act.planned_start,
            "planned_end": act.planned_end,
            "actual_start": act.actual_start,
            "actual_end": act.actual_end,
            "cumulative_progress": act.cumulative_progress,
            "schedule_variance": act.schedule_variance,
            "baseline_duration": act.baseline_duration,
            "status": act.status,
            "extra_metadata": act.extra_metadata,
            "events": events_data
        })
        
    return grouped

@router.put("/{project_id}/activities/{activity_db_id}", response_model=ActivityResponse)
def update_activity(project_id: int, activity_db_id: int, payload: ActivityUpdate, db: Session = Depends(get_db)):
    """Update an individual activity's dates manually."""
    activity = db.query(Activity).filter(Activity.project_id == project_id, Activity.id == activity_db_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
        
    update_data = payload.model_dump(exclude_unset=True)
    if "actual_start" in update_data:
        activity.actual_start = payload.actual_start
    if "actual_end" in update_data:
        activity.actual_end = payload.actual_end
        
    activity.update_variance()
        
    db.commit()
    db.refresh(activity)
    
    audit = ActivityAuditTrail(
        activity_id=activity.id,
        title="Activity Updated",
        method="Manual Schedule Edit",
        actorType="user",
        actor="User",
        details=payload.model_dump(mode="json", exclude_unset=True)
    )
    db.add(audit)
    db.commit()

    
    return ActivityResponse(
        id=activity.id,
        activity_id=activity.activity_id,
        description=activity.description,
        wbs_section=activity.wbs_section,
        planned_start=activity.planned_start,
        planned_end=activity.planned_end,
        baseline_duration=activity.baseline_duration,
        planned_weightage=activity.planned_weightage,
        project_id=activity.project_id,
        actual_start=activity.actual_start,
        actual_end=activity.actual_end,
        cumulative_progress=activity.cumulative_progress or 0.0,
        schedule_variance=activity.schedule_variance or 0.0,
        status=activity.status or "Planned",
        extra_metadata=activity.extra_metadata,
    )
