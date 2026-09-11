"use client";

import { Folder, Calendar, Clock } from "lucide-react";

export default function WorkspaceSidebar({ projects, onSelectProject, selectedProjectId }) {
  return (
    <aside className="w-64 h-full bg-[var(--ib-surface-panel)] dark:bg-[#111111] border-r border-[var(--ib-navy)]/10 dark:border-white/5 flex flex-col overflow-y-auto">
      {/* ── Header ── */}
      <div className="p-5 border-b border-[var(--ib-navy)]/5 dark:border-white/5 sticky top-0 bg-[var(--ib-surface-panel)] dark:bg-[#111111] z-10 flex items-center">
        <h2 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white">
          My Projects
        </h2>
      </div>

      {/* ── List Area ── */}
      <div className="flex-1 p-3">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4 opacity-70">
            <Folder size={32} className="text-[var(--ib-ink-subtle)] mb-3 opacity-50" />
            <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
              No projects yet.<br/> Upload a schedule to begin.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {projects.map((project) => {
              const isSelected = selectedProjectId === project.id;
              return (
                <li key={project.id}>
                  <button
                    onClick={() => onSelectProject?.(project)}
                    className={`
                      w-full text-left flex flex-col gap-1 p-3 rounded-xl
                      border transition-all group
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]
                      ${isSelected
                        ? "bg-[var(--ib-teal-light)] dark:bg-[var(--ib-accent)]/10 border-l-[3px] border-l-[var(--ib-accent)] border-t-transparent border-r-transparent border-b-transparent"
                        : "border-transparent hover:bg-white dark:hover:bg-white/5 hover:border-[var(--ib-navy)]/5 dark:hover:border-white/5"
                      }
                    `}
                  >
                    <div className="flex items-center gap-2">
                      <Folder size={16} className={`transition-colors ${isSelected ? "text-[var(--ib-accent)]" : "text-[var(--ib-teal)] group-hover:text-[var(--ib-accent)]"}`} />
                      <span className={`font-medium text-[0.9rem] truncate ${isSelected ? "text-[var(--ib-accent)]" : "text-[var(--ib-ink)] dark:text-gray-200"}`}>
                        {project.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 pl-6 text-[0.7rem] text-[var(--ib-ink-subtle)] mt-0.5">
                      <span className="flex items-center gap-1"><Calendar size={10}/> {new Date(project.created_at || new Date()).toLocaleDateString()}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
