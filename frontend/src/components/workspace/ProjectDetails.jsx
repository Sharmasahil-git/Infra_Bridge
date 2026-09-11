"use client";

import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  TrendingUp,
  BarChart3,
  User,
  ChevronDown,
  Settings,
  Shield,
  Moon,
  Sun,
  LogOut,
  CalendarClock,
} from "lucide-react";
import { useTheme } from "next-themes";
import UpdateProgress from "@/components/workspace/UpdateProgress";
import AnalyticsDashboard from "@/components/workspace/AnalyticsDashboard";
import BaselineSchedule from "@/components/workspace/BaselineSchedule";

const TABS = [
  { key: "baseline", label: "Baseline Schedule", icon: CalendarClock },
  { key: "progress", label: "Update Progress", icon: TrendingUp },
  { key: "analytics", label: "Analytics Dashboard", icon: BarChart3 },
];

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function ProjectDetails({ project, onBack }) {
  const [activeTab, setActiveTab] = useState("baseline");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => setMounted(true), []);

  /* Close dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="flex flex-col h-screen w-full bg-[var(--ib-surface-page)] overflow-hidden">
      {/* ──────────────────────── TOP BAR ──────────────────────── */}
      <header className="w-full bg-white dark:bg-[#1A1A1A] border-b border-[var(--ib-navy)]/10 dark:border-white/10 flex-shrink-0 z-50">
        <div className="flex items-center justify-between px-5 sm:px-8 h-16">
          {/* ── Left: Back + Tab buttons ── */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Back button */}
            <button
              onClick={onBack}
              className="
                flex items-center gap-1.5 px-3 py-2 rounded-[var(--ib-radius-btn)]
                text-sm font-medium
                text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]
                hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5
                hover:text-[var(--ib-navy)] dark:hover:text-white
                transition-all duration-200
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]
              "
              aria-label="Back to projects"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Back</span>
            </button>

            {/* Divider */}
            <div className="w-px h-7 bg-[var(--ib-navy)]/10 dark:bg-white/10 hidden sm:block" />

            {/* Tab buttons */}
            <nav className="flex items-center gap-1" aria-label="Project navigation">
              {TABS.map(({ key, label, icon: Icon }) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`
                      relative flex items-center gap-2 px-4 py-2.5 rounded-[var(--ib-radius-btn)]
                      text-[0.82rem] font-medium whitespace-nowrap
                      transition-all duration-200
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]
                      ${isActive
                        ? "bg-[var(--ib-accent)] text-white shadow-[var(--ib-shadow-btn)]"
                        : "text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white"
                      }
                    `}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon size={15} />
                    <span className="hidden md:inline">{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* ── Right: Project name + User avatar ── */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Project name */}
            <h1 className="font-display font-semibold text-base sm:text-lg text-[var(--ib-navy)] dark:text-white truncate max-w-[200px] sm:max-w-xs">
              {project.name}
            </h1>

            {/* User avatar & dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 p-1 rounded-full hover:bg-[var(--ib-navy)]/5 dark:hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
                id="project-user-menu-btn"
              >
                <div className="w-9 h-9 rounded-full bg-[var(--ib-teal-light)] dark:bg-[var(--ib-navy)] border border-[var(--ib-teal)]/20 flex items-center justify-center text-[var(--ib-teal)]">
                  <User size={18} />
                </div>
                <ChevronDown
                  size={14}
                  className={`text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                />
              </button>

              {/* Dropdown menu */}
              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#1A1A1A] rounded-xl shadow-lg border border-[var(--ib-navy)]/10 dark:border-white/10 py-2 z-50"
                  style={{ animation: "fadeSlideUp 0.18s ease-out" }}
                >
                  <div className="px-4 py-2 border-b border-[var(--ib-navy)]/5 dark:border-white/5 mb-2">
                    <p className="text-sm font-semibold text-[var(--ib-ink)] dark:text-white">John Doe</p>
                    <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] truncate">john@infrabridge.com</p>
                  </div>

                  <a href="#account" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
                    <User size={16} /> Account
                  </a>
                  <a href="#profile" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
                    <Settings size={16} /> Profile
                  </a>
                  <a href="#access" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
                    <Shield size={16} /> Access Level
                  </a>
                  <button
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="w-full flex items-center justify-between px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {mounted && theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                      Theme: {mounted && theme === "dark" ? "Dark" : "Light"}
                    </div>
                  </button>
                  <div className="h-px bg-[var(--ib-navy)]/10 dark:bg-white/10 my-2" />
                  <a href="#settings" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
                    <Settings size={16} /> Settings
                  </a>
                  <a href="/" className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors mt-1">
                    <LogOut size={16} /> Log out
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ──────────────────────── MAIN CONTENT AREA ──────────────────────── */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {activeTab === "baseline" && <div className="flex-1 overflow-hidden"><BaselineSchedule projectId={project.id} /></div>}
        {activeTab === "progress" && <div className="flex-1 overflow-hidden"><UpdateProgress projectId={project.id} /></div>}
        {activeTab === "analytics" && <div className="flex-1 overflow-hidden"><AnalyticsDashboard projectId={project.id} /></div>}
      </main>
    </div>
  );
}
