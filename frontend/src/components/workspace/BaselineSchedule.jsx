"use client";

import { useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Clock, Link as LinkIcon } from "lucide-react";

/* ─── Mock baseline schedule data ──────────────────────────────────────────── */
const MOCK_SCHEDULE = [
  { id: 1, task: "Site Mobilization & Setup", start: "2025-01-06", end: "2025-01-24", duration: "14 days", status: "Completed", discipline: "Civil", predecessors: "-" },
  { id: 2, task: "Topographic Survey", start: "2025-01-20", end: "2025-02-07", duration: "14 days", status: "Completed", discipline: "Civil", predecessors: "1" },
  { id: 3, task: "Foundation Excavation", start: "2025-02-10", end: "2025-03-21", duration: "28 days", status: "Completed", discipline: "Civil", predecessors: "1, 2" },
  { id: 4, task: "Pile Driving & Deep Foundation", start: "2025-03-24", end: "2025-05-02", duration: "30 days", status: "On Track", discipline: "Civil", predecessors: "3" },
  { id: 5, task: "Structural Concrete — Substructure", start: "2025-05-05", end: "2025-06-27", duration: "40 days", status: "On Track", discipline: "Civil", predecessors: "4" },
  { id: 6, task: "Structural Steel Erection", start: "2025-06-30", end: "2025-08-22", duration: "40 days", status: "At Risk", discipline: "Structural", predecessors: "5" },
  { id: 7, task: "MEP Rough-In (Mechanical)", start: "2025-07-14", end: "2025-09-05", duration: "40 days", status: "At Risk", discipline: "Mechanical", predecessors: "5" },
  { id: 8, task: "MEP Rough-In (Electrical)", start: "2025-07-28", end: "2025-09-19", duration: "40 days", status: "On Track", discipline: "Electrical", predecessors: "5" },
  { id: 9, task: "Curtain Wall Installation", start: "2025-09-01", end: "2025-11-07", duration: "50 days", status: "Delayed", discipline: "Architecture", predecessors: "6" },
  { id: 10, task: "Interior Framing & Drywall", start: "2025-10-13", end: "2025-12-05", duration: "40 days", status: "On Track", discipline: "Architecture", predecessors: "9" },
  { id: 11, task: "Finish Trades & Commissioning", start: "2025-12-08", end: "2026-02-06", duration: "45 days", status: "On Track", discipline: "Multiple", predecessors: "7, 8, 10" },
  { id: 12, task: "Punch List & Handover", start: "2026-02-09", end: "2026-03-06", duration: "20 days", status: "On Track", discipline: "Multiple", predecessors: "11" },
];

/* ─── Status badge config ──────────────────────────────────────────────────── */
const STATUS_CONFIG = {
  "Completed": {
    icon: CheckCircle2,
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
    text: "text-emerald-700 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-800/40",
  },
  "On Track": {
    icon: CheckCircle2,
    bg: "bg-sky-50 dark:bg-sky-900/20",
    text: "text-sky-700 dark:text-sky-400",
    border: "border-sky-200 dark:border-sky-800/40",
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
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function BaselineSchedule() {
  const [activeDiscipline, setActiveDiscipline] = useState("All Disciplines");

  // Extract unique disciplines
  const uniqueDisciplines = Array.from(new Set(MOCK_SCHEDULE.map((item) => item.discipline)));
  const tabs = ["All Disciplines", ...uniqueDisciplines];

  // Filter data
  const filteredData = activeDiscipline === "All Disciplines"
    ? MOCK_SCHEDULE
    : MOCK_SCHEDULE.filter((item) => item.discipline === activeDiscipline);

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
          {/* Section header */}
          <div className="mb-6">
            <h2 className="font-display font-semibold text-xl sm:text-2xl text-[var(--ib-navy)] dark:text-white mb-1">
              Baseline Schedule
            </h2>
            <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
              {activeDiscipline === "All Disciplines" 
                ? `Uploaded project schedule — ${filteredData.length} activities total.`
                : `Showing ${filteredData.length} activities for ${activeDiscipline}.`
              }
            </p>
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
                      Predecessors
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-5 py-8 text-center text-sm text-[var(--ib-ink-subtle)]">
                        No activities found for this discipline.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((row) => {
                      const cfg = STATUS_CONFIG[row.status];
                      const StatusIcon = cfg.icon;
                      return (
                        <tr
                          key={row.id}
                          className="hover:bg-[var(--ib-teal-light)]/50 dark:hover:bg-white/[0.03] transition-colors duration-150"
                        >
                          <td className="px-5 py-4 text-sm font-mono font-medium text-[var(--ib-accent)]">
                            {String(row.id).padStart(3, "0")}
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
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                            <span className="flex items-center gap-1.5 font-mono text-xs bg-[var(--ib-navy)]/5 dark:bg-white/5 px-2 py-1 rounded w-fit">
                              <LinkIcon size={12} className="opacity-40" />
                              {row.predecessors}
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
