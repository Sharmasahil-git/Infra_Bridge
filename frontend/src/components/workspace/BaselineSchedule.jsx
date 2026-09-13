"use client";

import { useState, useEffect, useMemo } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Clock, Link as LinkIcon, Columns, PenLine, Check } from "lucide-react";
import { fetchActivities, updateActivity } from "@/lib/api";
import ActivityAuditTrail from "./ActivityAuditTrail";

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
  
  // Audit Trail state
  const [selectedAuditActivity, setSelectedAuditActivity] = useState(null);
  
  // Inline editing state
  const [editingRowId, setEditingRowId] = useState(null);
  const [editForm, setEditForm] = useState({ actual_start: "", actual_end: "" });
  const [isSaving, setIsSaving] = useState(false);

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
              planned_start: a.planned_start,
              planned_end: a.planned_end,
              actual_start: a.actual_start,
              actual_end: a.actual_end,
              duration: a.baseline_duration ? `${a.baseline_duration} days` : "-",
              status: a.status || "On Track",
              discipline: discipline,
              extra_metadata: a.extra_metadata || {},
              events: a.events || [],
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
  const filteredData =
    activeDiscipline === "All Disciplines"
      ? activities
      : activities.filter((item) => item.discipline === activeDiscipline);

  // Extract unique dynamic columns from extra_metadata
  const dynamicColumns = useMemo(() => {
    const cols = new Set();
    activities.forEach(act => {
      if (act.extra_metadata) {
        Object.keys(act.extra_metadata).forEach(k => cols.add(k));
      }
    });
    return Array.from(cols).sort();
  }, [activities]);

  const [visibleCols, setVisibleCols] = useState({});

  useEffect(() => {
    setVisibleCols(prev => {
      const next = { ...prev };
      let changed = false;
      dynamicColumns.forEach(c => {
         if (next[c] === undefined) {
            next[c] = true; // default visible
            changed = true;
         }
      });
      return changed ? next : prev;
    });
  }, [dynamicColumns]);

  const handleEditClick = (row) => {
    setEditingRowId(row.id);
    setEditForm({
      actual_start: row.actual_start || "",
      actual_end: row.actual_end || "",
    });
  };

  const handleSaveClick = async (row) => {
    try {
      setIsSaving(true);
      await updateActivity(projectId, row.id, {
        actual_start: editForm.actual_start || null,
        actual_end: editForm.actual_end || null,
      });
      // Update local state to reflect changes instantly
      setActivities(prev => prev.map(a => {
        if (a.id === row.id) {
          return {
            ...a,
            actual_start: editForm.actual_start || null,
            actual_end: editForm.actual_end || null
          };
        }
        return a;
      }));
      setEditingRowId(null);
    } catch (e) {
      console.error("Failed to update activity", e);
      alert("Failed to update activity dates.");
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate metrics
  const totalActivities = filteredData.length;
  const completedActivities = filteredData.filter(item => item.status === "Completed").length;
  const inProgressActivities = filteredData.filter(item => item.status === "In Progress").length;
  
  let expectedCompletion = "-";
  if (filteredData.length > 0) {
    const endDates = filteredData
      .map(item => item.planned_end ? new Date(item.planned_end).getTime() : 0)
      .filter(t => t > 0);
    if (endDates.length > 0) {
      expectedCompletion = formatDate(new Date(Math.max(...endDates)).toISOString());
    }
  }

  if (selectedAuditActivity) {
    return (
      <ActivityAuditTrail 
        activity={selectedAuditActivity} 
        onBack={() => setSelectedAuditActivity(null)} 
      />
    );
  }

  return (
    <div className="flex flex-col h-full w-full bg-[var(--ib-surface-page)] overflow-hidden">
      {/* ── Secondary Navbar ── */}
      <div className="bg-white dark:bg-[#1A1A1A] border-b border-[var(--ib-navy)]/10 dark:border-white/10 px-5 sm:px-8 py-3 flex items-center justify-between gap-4 flex-shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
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
        
        {dynamicColumns.length > 0 && (
          <div className="relative group z-10">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[var(--ib-navy)] dark:text-white bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/10 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/5 transition-all shadow-sm">
              <Columns size={15} />
              <span>Columns</span>
            </button>
            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-gray-800 rounded-xl shadow-[var(--ib-shadow-card)] p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
               <p className="text-[10px] font-semibold px-2 py-1.5 text-[var(--ib-ink-subtle)] uppercase tracking-wider">Extra Columns</p>
               <div className="max-h-64 overflow-y-auto">
                 {dynamicColumns.map(col => (
                    <label key={col} className="flex items-center gap-2.5 px-2 py-2 hover:bg-[var(--ib-teal-light)]/50 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-colors">
                      <input 
                         type="checkbox" 
                         checked={visibleCols[col] || false} 
                         onChange={(e) => setVisibleCols(p => ({...p, [col]: e.target.checked}))}
                         className="rounded border-[var(--ib-navy)]/20 dark:border-white/20 text-[var(--ib-accent)] focus:ring-[var(--ib-accent)]"
                      />
                      <span className="text-sm font-medium text-[var(--ib-ink)] dark:text-gray-300 truncate">{col}</span>
                    </label>
                 ))}
               </div>
            </div>
          </div>
        )}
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
                      Planned Start
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                      Planned End
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                      Actual Start
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                      Actual End
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Duration
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Status
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] text-right">
                      Actions
                    </th>
                    {dynamicColumns.map(col => visibleCols[col] && (
                      <th key={col} className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] truncate max-w-[150px]">
                        {col}
                      </th>
                    ))}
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
                            <button 
                              onClick={() => setSelectedAuditActivity(row)}
                              className="hover:underline focus:outline-none text-left"
                              title="View Audit Trail & Provenance"
                            >
                              {row.activity_id || String(row.id).padStart(3, "0")}
                            </button>
                          </td>
                          <td className="px-5 py-4 text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                            <button 
                              onClick={() => setSelectedAuditActivity(row)}
                              className="hover:text-[var(--ib-accent)] transition-colors focus:outline-none text-left"
                              title="View Audit Trail & Provenance"
                            >
                              {row.task}
                            </button>
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                            {formatDate(row.planned_start)}
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                            {formatDate(row.planned_end)}
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums font-semibold text-[var(--ib-accent)]">
                            {editingRowId === row.id ? (
                              <input
                                type="date"
                                value={editForm.actual_start}
                                onChange={(e) => setEditForm({...editForm, actual_start: e.target.value})}
                                className="px-2 py-1 bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/20 dark:border-white/20 rounded-md outline-none focus:ring-1 focus:ring-[var(--ib-accent)] text-xs font-normal text-[var(--ib-ink)] dark:text-gray-300 w-32"
                              />
                            ) : (
                              formatDate(row.actual_start)
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums font-semibold text-[var(--ib-accent)]">
                            {editingRowId === row.id ? (
                              <input
                                type="date"
                                value={editForm.actual_end}
                                onChange={(e) => setEditForm({...editForm, actual_end: e.target.value})}
                                className="px-2 py-1 bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/20 dark:border-white/20 rounded-md outline-none focus:ring-1 focus:ring-[var(--ib-accent)] text-xs font-normal text-[var(--ib-ink)] dark:text-gray-300 w-32"
                              />
                            ) : (
                              formatDate(row.actual_end)
                            )}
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
                          <td className="px-5 py-4 text-right">
                            {editingRowId === row.id ? (
                              <button
                                onClick={() => handleSaveClick(row)}
                                disabled={isSaving}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 dark:text-emerald-400 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                              >
                                {isSaving ? "..." : <><Check size={12} /> Save</>}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleEditClick(row)}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--ib-ink-muted)] hover:text-[var(--ib-accent)] hover:bg-[var(--ib-accent)]/10 transition-colors"
                                title="Edit Actual Dates"
                              >
                                <PenLine size={14} />
                              </button>
                            )}
                          </td>
                          {dynamicColumns.map(col => visibleCols[col] && (
                            <td key={col} className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] max-w-[200px] truncate" title={row.extra_metadata[col] || "-"}>
                              {row.extra_metadata[col] || "-"}
                            </td>
                          ))}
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
