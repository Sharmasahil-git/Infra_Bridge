from sqlalchemy import Column, Integer, String, Date, Float, ForeignKey, Text, DateTime, JSON
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from datetime import datetime
from app.db.database import Base

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    activities = relationship("Activity", back_populates="project", cascade="all, delete-orphan")
    mapping_templates = relationship("ScheduleMappingTemplate", back_populates="project", cascade="all, delete-orphan")

class ScheduleMappingTemplate(Base):
    __tablename__ = "schedule_mapping_templates"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    template_name = Column(String, index=True)
    mapping_json = Column(JSON) # e.g. {"activity_id": "Task ID", "wbs_section": "WBS Code"}
    created_at = Column(DateTime, default=datetime.utcnow)
    
    project = relationship("Project", back_populates="mapping_templates")

class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    
    # Universal Standard Fields
    activity_id = Column(String, index=True)  # Unique Identifier
    description = Column(String)              # Activity Name
    wbs_section = Column(String, index=True, nullable=True)  # WBS / Project Section
    
    planned_start = Column(Date, nullable=True)
    planned_end = Column(Date, nullable=True)
    baseline_duration = Column(Float, nullable=True)         # Duration (days)
    planned_weightage = Column(Float, nullable=True)         # Weightage/Quantity
    
    extra_metadata = Column(JSON, nullable=True)             # Stores all other unmapped columns
    
    description_embedding = Column(Vector(768), nullable=True)

    # Actuals & Tracking
    actual_start = Column(Date, nullable=True)
    actual_end = Column(Date, nullable=True)
    cumulative_progress = Column(Float, default=0.0)         # % completed (0-100)
    schedule_variance = Column(Float, default=0.0)           # e.g., Days delayed or % slipped
    status = Column(String, default="Planned")               # "Planned", "In Progress", "Completed"

    project = relationship("Project", back_populates="activities")
    daily_reports = relationship("DailyProgressReport", back_populates="activity", cascade="all, delete-orphan")

class DailyProgressReport(Base):
    __tablename__ = "daily_progress_reports"

    id = Column(Integer, primary_key=True, index=True)
    activity_id = Column(Integer, ForeignKey("activities.id"))
    
    report_date = Column(Date, default=datetime.utcnow().date)
    actual_start = Column(Date, nullable=True)
    actual_end = Column(Date, nullable=True)
    progress_achieved = Column(Float, default=0.0)           # % achieved on this specific day
    
    # Variance calculated at the time of report
    start_variance = Column(Float, nullable=True)            # Days difference from planned start
    
    notes = Column(Text, nullable=True)
    reported_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    activity = relationship("Activity", back_populates="daily_reports")
