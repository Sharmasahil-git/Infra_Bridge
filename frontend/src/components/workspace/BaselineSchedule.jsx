"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Clock, Link as LinkIcon } from "lucide-react";
import { fetchActivities } from "@/lib/api";

/* ─── Status badge config ──────────────────────────────────────────────────── */
const STATUS_CONFIG = {
  "Completed": {
    icon: CheckCircle2,
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
    text: "text-emerald-700 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-800/40",
  },
  "In Progress": {
    icon: Clock,
    bg: "bg-blue-50 dark:bg-blue-900/20",
    text: "text-blue-700 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-800/40",
  },
  "On Track": {
    icon: CheckCircle2,
    bg: "bg-sky-50 dark:bg-sky-900/20",
    text: "text-sky-700 dark:text-sky-400",
    border: "border-sky-200 dark:border-sky-800/40",
  },
  "Planned": {
    icon: Clock,
    bg: "bg-slate-50 dark:bg-slate-800/40",
    text: "text-slate-600 dark:text-slate-400",
    border: "border-slate-200 dark:border-slate-700/50",
  },
  "At Risk": {
    icon: AlertTriangle,
    bg: "bg-amber-50 dark:bg-amber-900/20",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-800/40",
  },
  "Delayed": {
    icon: XCircle,
    bg: "bg-red-50 dark:bg-red-900/20",
    text: "text-red-700 dark:text-red-400",
    border: "border-red-200 dark:border-red-800/40",
  },
};

/* ─── Helpers ──────────────────────────────────────────────────────────────── */
function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function BaselineSchedule({ projectId }) {
  const [activeDiscipline, setActiveDiscipline] = useState("All Disciplines");
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadActivities = async () => {
      try {
        setLoading(true);
        const data = await fetchActivities(projectId);
        
        // Flatten the grouped dictionary
        const flatActs = [];
        for (const [discipline, acts] of Object.entries(data)) {
          acts.forEach((a) => {
            flatActs.push({
              id: a.id,
              activity_id: a.activity_id,
              task: a.description,
              start: a.planned_start,
              end: a.planned_end,
              duration: a.baseline_duration ? `${a.baseline_duration} days` : "-",
              status: a.status || "On Track",
              discipline: discipline,
            });
          });
        }
        setActivities(flatActs);
      } catch (error) {
        console.error("Failed to load activities", error);
      } finally {
        setLoading(false);
      }
    };
    if (projectId) loadActivities();
  }, [projectId]);

  // Extract unique disciplines
  const uniqueDisciplines = Array.from(new Set(activities.map((item) => item.discipline)));
  const tabs = ["All Disciplines", ...uniqueDisciplines];

  // Filter data
  const filteredData = activeDiscipline === "All Disciplines"
    ? activities
    : activities.filter((item) => item.discipline === activeDiscipline);

  // Calculate metrics
  const totalActivities = filteredData.length;
  const completedActivities = filteredData.filter(item => item.status === "Completed").length;
  const inProgressActivities = filteredData.filter(item => item.status === "In Progress").length;
  
  let expectedCompletion = "-";
  if (filteredData.length > 0) {
    const endDates = filteredData
      .map(item => item.end ? new Date(item.end).getTime() : 0)
      .filter(t => t > 0);
    if (endDates.length > 0) {
      expectedCompletion = formatDate(new Date(Math.max(...endDates)).toISOString());
    }
  }

  return (
    <div className="flex flex-col h-full w-full bg-[var(--ib-surface-page)] overflow-hidden">
      {/* ── Secondary Navbar ── */}
      <div className="bg-white dark:bg-[#1A1A1A] border-b border-[var(--ib-navy)]/10 dark:border-white/10 px-5 sm:px-8 py-3 flex items-center gap-2 overflow-x-auto flex-shrink-0 hide-scrollbar">
        {tabs.map((tab) => {
          const isActive = activeDiscipline === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveDiscipline(tab)}
              className={`
                px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]
                ${isActive
                  ? "bg-[var(--ib-navy)] dark:bg-white text-white dark:text-[var(--ib-navy)] shadow-md"
                  : "bg-transparent text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white"
                }
              `}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* ── Main Content Area (Table) ── */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="max-w-[1400px] mx-auto w-full">
          {/* Section header & Metrics */}
          <div className="mb-6">
            <h2 className="font-display font-semibold text-xl sm:text-2xl text-[var(--ib-navy)] dark:text-white mb-4">
              {activeDiscipline === "All Disciplines" ? "Baseline Schedule" : activeDiscipline}
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[var(--ib-surface-card)] dark:bg-[#111827] p-4 rounded-xl border border-[var(--ib-navy)]/10 dark:border-white/10 shadow-sm flex flex-col gap-1">
                <span className="text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">Total Activities</span>
                <span className="text-2xl font-bold text-[var(--ib-navy)] dark:text-white">{totalActivities}</span>
              </div>
              <div className="bg-[var(--ib-surface-card)] dark:bg-[#111827] p-4 rounded-xl border border-[var(--ib-navy)]/10 dark:border-white/10 shadow-sm flex flex-col gap-1">
                <span className="text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">Completed</span>
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{completedActivities}</span>
              </div>
              <div className="bg-[var(--ib-surface-card)] dark:bg-[#111827] p-4 rounded-xl border border-[var(--ib-navy)]/10 dark:border-white/10 shadow-sm flex flex-col gap-1">
                <span className="text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">In Progress</span>
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{inProgressActivities}</span>
              </div>
              <div className="bg-[var(--ib-surface-card)] dark:bg-[#111827] p-4 rounded-xl border border-[var(--ib-navy)]/10 dark:border-white/10 shadow-sm flex flex-col gap-1">
                <span className="text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">Expected Completion</span>
                <span className="text-lg font-bold text-[var(--ib-navy)] dark:text-white tabular-nums mt-1">{expectedCompletion}</span>
              </div>
            </div>
          </div>

          {/* Table container */}
          <div className="bg-[var(--ib-surface-card)] dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-[var(--ib-shadow-card)] overflow-hidden" style={{ animation: "fadeSlideUp 0.3s ease-out" }}>
            <div className="overflow-x-auto">
              <table className="w-full text-left" style={{ minWidth: "900px" }}>
                {/* Sticky header */}
                <thead>
                  <tr className="bg-[var(--ib-surface-panel)] dark:bg-[#0D1520] border-b border-[var(--ib-navy)]/8 dark:border-white/8">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] w-16">
                      Task ID
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Task Name
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                      Start Date
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                      End Date
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Duration
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-8 text-center text-sm text-[var(--ib-ink-subtle)]">
                        Loading schedule data...
                      </td>
                    </tr>
                  ) : filteredData.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-8 text-center text-sm text-[var(--ib-ink-subtle)]">
                        No activities found for this discipline.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((row, idx) => {
                      const cfg = STATUS_CONFIG[row.status] || STATUS_CONFIG["On Track"];
                      const StatusIcon = cfg.icon;
                      return (
                        <tr
                          key={row.id ? `${row.id}-${idx}` : idx}
                          className="hover:bg-[var(--ib-teal-light)]/50 dark:hover:bg-white/[0.03] transition-colors duration-150"
                        >
                          <td className="px-5 py-4 text-sm font-mono font-medium text-[var(--ib-accent)]">
                            {row.activity_id || String(row.id).padStart(3, "0")}
                          </td>
                          <td className="px-5 py-4 text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                            {row.task}
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                            {formatDate(row.start)}
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                            {formatDate(row.end)}
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              <Clock size={13} className="opacity-50" />
                              {row.duration}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                              <StatusIcon size={12} />
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table footer */}
            <div className="px-5 py-3 bg-[var(--ib-surface-panel)]/50 dark:bg-[#0D1520]/50 border-t border-[var(--ib-navy)]/5 dark:border-white/5 flex items-center justify-between">
              <p className="text-xs text-[var(--ib-ink-subtle)]">
                Showing {filteredData.length} activities
              </p>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={11} /> {filteredData.filter(r => r.status === "Completed").length} Completed
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                  <AlertTriangle size={11} /> {filteredData.filter(r => r.status === "At Risk").length} At Risk
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                  <XCircle size={11} /> {filteredData.filter(r => r.status === "Delayed").length} Delayed
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
