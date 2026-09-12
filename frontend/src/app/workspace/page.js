"use client";

import { useState, useEffect } from "react";
import { fetchProjects } from "@/lib/api";
import WorkspaceNavbar from "@/components/workspace/WorkspaceNavbar";
import WorkspaceSidebar from "@/components/workspace/WorkspaceSidebar";
import WorkspaceMain from "@/components/workspace/WorkspaceMain";
import ProjectDetails from "@/components/workspace/ProjectDetails";

export default function WorkspacePage() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  const loadProjects = async () => {
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (error) {
      console.error("Failed to load projects:", error);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleSelectProject = (project) => {
    setSelectedProject(project);
  };

  const handleBackToWorkspace = () => {
    setSelectedProject(null);
  };

  const handleProjectUpdate = (updatedProject) => {
    setSelectedProject(updatedProject);
    loadProjects();
  };

  /* ── Full-screen Project Details view ── */
  if (selectedProject) {
    return (
      <ProjectDetails
        project={selectedProject}
        onBack={handleBackToWorkspace}
        onProjectUpdate={handleProjectUpdate}
      />
    );
  }

  /* ── Default workspace view (sidebar + upload) ── */
  return (
    <div className="flex flex-col h-screen w-full bg-[var(--ib-surface-page)] overflow-hidden">
      {/* Top Navbar */}
      <WorkspaceNavbar />
      
      {/* Main layout (Sidebar + Content) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <WorkspaceSidebar
          projects={projects}
          onSelectProject={handleSelectProject}
          selectedProjectId={selectedProject?.id}
        />
        
        {/* Center Content */}
        <WorkspaceMain onProjectSubmit={loadProjects} />
      </div>
    </div>
  );
}
