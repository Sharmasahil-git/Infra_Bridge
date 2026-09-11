"use client";

import { useState } from "react";
import WorkspaceNavbar from "@/components/workspace/WorkspaceNavbar";
import WorkspaceSidebar from "@/components/workspace/WorkspaceSidebar";
import WorkspaceMain from "@/components/workspace/WorkspaceMain";

export default function WorkspacePage() {
  const [projects, setProjects] = useState([]);

  const handleProjectSubmit = (projectName) => {
    const newProject = {
      id: Date.now().toString(),
      name: projectName,
      date: new Date().toISOString()
    };
    setProjects(prev => [...prev, newProject]);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[var(--ib-surface-page)] overflow-hidden">
      {/* Top Navbar */}
      <WorkspaceNavbar />
      
      {/* Main layout (Sidebar + Content) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <WorkspaceSidebar projects={projects} />
        
        {/* Center Content */}
        <WorkspaceMain onProjectSubmit={handleProjectSubmit} />
      </div>
    </div>
  );
}
