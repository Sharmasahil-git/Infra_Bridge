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
    
    description_embedding = Column(Vector(384), nullable=True)

    # Actuals & Tracking
    actual_start = Column(Date, nullable=True)
    actual_end = Column(Date, nullable=True)
    cumulative_progress = Column(Float, default=0.0)         # % completed (0-100)
    schedule_variance = Column(Float, default=0.0)           # e.g., Days delayed or % slipped
    status = Column(String, default="Planned")               # "Planned", "In Progress", "Completed"

    project = relationship("Project", back_populates="activities")
    daily_reports = relationship("DailyProgressReport", back_populates="activity", cascade="all, delete-orphan")
    events = relationship("ActivityAuditTrail", back_populates="activity", cascade="all, delete-orphan", order_by="desc(ActivityAuditTrail.timestamp)")

    def update_variance(self):
        """Calculates and updates schedule_variance based on current dates and status"""
        today = datetime.utcnow().date()
        
        if self.status == "Completed" and self.actual_end and self.planned_end:
            self.schedule_variance = float((self.actual_end - self.planned_end).days)
            return
            
        if self.planned_end and today > self.planned_end and self.status != "Completed":
            self.schedule_variance = float((today - self.planned_end).days)
            return
            
        if self.actual_start and self.planned_start:
            if self.actual_start > self.planned_start:
                self.schedule_variance = float((self.actual_start - self.planned_start).days)
                return
                
        if not self.actual_start and self.planned_start and today > self.planned_start:
            self.schedule_variance = float((today - self.planned_start).days)
            return
            
        self.schedule_variance = 0.0

class ActivityAuditTrail(Base):
    __tablename__ = "activity_audit_trails"

    id = Column(Integer, primary_key=True, index=True)
    activity_id = Column(Integer, ForeignKey("activities.id"))
    
    title = Column(String)                                   # e.g., "Progress Updated", "Dates Revised"
    method = Column(String)                                  # e.g., "Manual Update", "AI Extraction"
    actorType = Column(String)                               # "user", "ai", "system"
    actor = Column(String)                                   # "John Doe", "InfraBridge AI"
    timestamp = Column(DateTime, default=datetime.utcnow)
    details = Column(JSON, nullable=True)                    # e.g., {"old_start": "...", "new_start": "..."}

    activity = relationship("Activity", back_populates="events")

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

