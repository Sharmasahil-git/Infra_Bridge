"use client";

import { useState, useMemo } from "react";
import {
  ArrowLeft,
  FileText,
  Search,
  CheckCircle2,
  PlusCircle,
  Link2,
  AlertCircle,
  Calendar,
  Layers,
  Sparkles,
  Clock,
  Check,
  X,
  Loader2,
} from "lucide-react";
import { createActivity } from "@/lib/api";

export default function RejectedResolutionView({
  projectId,
  rejectedRow,
  scheduleActivities = [],
  onBack,
  onResolveMatch,
  onResolveNewActivity,
}) {
  const initialDiscipline = rejectedRow?.discipline || "Civil";
  const [activeDiscipline, setActiveDiscipline] = useState(initialDiscipline);
  const discipline = activeDiscipline;

  const sourceLine =
    rejectedRow?.source_text ||
    `Daily site report line: "${rejectedRow?.task || "Activity"}" - reported progress ${rejectedRow?.progress ?? 0}%`;

  // Extract available disciplines from schedule
  const availableDisciplines = useMemo(() => {
    const set = new Set(scheduleActivities.map((a) => a.discipline).filter(Boolean));
    if (!set.has(initialDiscipline)) set.add(initialDiscipline);
    return Array.from(set);
  }, [scheduleActivities, initialDiscipline]);

  // Filter activities by the selected discipline with smart partial matching
  const disciplineActivities = useMemo(() => {
    const target = (activeDiscipline || "").toLowerCase().trim();
    const matches = scheduleActivities.filter((act) => {
      const actDisc = (act.discipline || "").toLowerCase().trim();
      return (
        actDisc === target ||
        (actDisc && target && (actDisc.includes(target) || target.includes(actDisc)))
      );
    });
    // If no exact/partial discipline matches found, return all activities for this discipline
    return matches.length > 0 ? matches : scheduleActivities;
  }, [scheduleActivities, activeDiscipline]);

  // Search & match state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedActivityId, setSelectedActivityId] = useState(null);
  const [isMatching, setIsMatching] = useState(false);
  const [wbsSortOrder, setWbsSortOrder] = useState(null); // 'asc' | 'desc' | null

  // Helper to extract and format WBS Level (L1 - L6)
  const getFormattedWbsLevel = (act) => {
    let raw = act.wbs_level || act.level || act.wbsLevel;

    let meta = act.extra_metadata;
    if (typeof meta === 'string') {
      try {
        meta = JSON.parse(meta);
      } catch (e) {
        meta = null;
      }
    }

    // Robustly search extra_metadata for any column containing "level" (e.g. "WBS Level", "Task Level", "Level")
    if (!raw && meta && typeof meta === 'object') {
      for (const key of Object.keys(meta)) {
        const k = key.toLowerCase();
        if (k === 'wbs level' || k === 'wbs_level' || k === 'level' || k.includes('level') || k.includes('wbs')) {
          raw = meta[key];
          if (raw) break;
        }
      }
    }

    // Fallback: If header didn't match, search extra_metadata VALUES for explicit "L1" to "L6"
    if (!raw && meta && typeof meta === 'object') {
      for (const key of Object.keys(meta)) {
        const val = String(meta[key]).trim().toUpperCase();
        if (/^L[1-9]$/.test(val)) {
          raw = val;
          break;
        }
      }
    }

    // Fallback 2: Extract from activity_id prefix (e.g. "L5-ELE1210-1" -> "5") if available
    if (!raw && act.activity_id) {
      const match = act.activity_id.match(/^L([1-9])/i);
      if (match) {
        raw = match[1];
      }
    }

    // Fallback 3: Extract from wbs_section hierarchy (e.g. "1.1.2" -> "3")
    if (!raw) {
      if (act.wbs_section && /^[0-9]+(\.[0-9]+)*$/.test(act.wbs_section)) {
        raw = act.wbs_section.split('.').length;
      }
    }

    if (!raw) return "-";

    const str = String(raw).trim().toUpperCase();
    if (/^[0-9]$/.test(str)) {
      return `L${str}`;
    }
    return str;
  };

  // New activity form modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);
  const [newActivityForm, setNewActivityForm] = useState({
    activity_id: `${discipline.substring(0, 3).toUpperCase()}-NEW-${Math.floor(100 + Math.random() * 900)}`,
    description: rejectedRow?.task || "",
    planned_start: rejectedRow?.start || new Date().toISOString().split("T")[0],
    planned_end: rejectedRow?.end || "",
    actual_start: rejectedRow?.start || "",
    actual_end: rejectedRow?.end || "",
    baseline_duration: 14,
    cumulative_progress: rejectedRow?.progress ?? 0,
  });

  // Filtered by search within discipline and sorted by WBS level
  const filteredActivities = useMemo(() => {
    let result = disciplineActivities;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (a) =>
          (a.activity_id && a.activity_id.toLowerCase().includes(q)) ||
          (a.task && a.task.toLowerCase().includes(q)) ||
          (a.description && a.description.toLowerCase().includes(q))
      );
    }

    if (wbsSortOrder) {
      result = [...result].sort((a, b) => {
        const valA = getFormattedWbsLevel(a);
        const valB = getFormattedWbsLevel(b);

        if (valA === valB) return 0;
        if (wbsSortOrder === "asc") return valA > valB ? 1 : -1;
        return valA < valB ? 1 : -1;
      });
    }

    return result;
  }, [disciplineActivities, searchTerm, wbsSortOrder]);

  // Handle Match
  const handleConfirmMatch = () => {
    const selectedAct = disciplineActivities.find(
      (a) => (a.activity_id || a.id) === selectedActivityId
    );
    if (!selectedAct) return;

    setIsMatching(true);
    setTimeout(() => {
      onResolveMatch(rejectedRow, selectedAct);
      setIsMatching(false);
    }, 200);
  };

  // Handle Add New Activity
  const handleCreateNewActivity = async (e) => {
    e.preventDefault();
    if (!newActivityForm.activity_id.trim() || !newActivityForm.description.trim()) {
      alert("Please provide both an Activity ID and Description.");
      return;
    }

    try {
      setIsSubmittingNew(true);
      const payload = {
        activity_id: newActivityForm.activity_id.trim(),
        description: newActivityForm.description.trim(),
        discipline: discipline, // Strictly assigned to the concern discipline
        planned_start: newActivityForm.planned_start || null,
        planned_end: newActivityForm.planned_end || null,
        actual_start: newActivityForm.actual_start || null,
        actual_end: newActivityForm.actual_end || null,
        baseline_duration: parseFloat(newActivityForm.baseline_duration) || 0,
        cumulative_progress: parseFloat(newActivityForm.cumulative_progress) || 0,
        status: "In Progress",
      };

      let created = null;
      if (projectId) {
        try {
          created = await createActivity(projectId, payload);
        } catch (apiErr) {
          console.warn("Backend createActivity failed, falling back to local activity:", apiErr);
        }
      }

      const finalizedActivity = created || {
        ...payload,
        id: `local-${Date.now()}`,
        task: payload.description,
      };

      onResolveNewActivity(rejectedRow, finalizedActivity);
      setIsAddModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Failed to create activity: " + err.message);
    } finally {
      setIsSubmittingNew(false);
    }
  };

  const selectedActivity = disciplineActivities.find(
    (a) => (a.activity_id || a.id) === selectedActivityId
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-[var(--ib-surface-page)]">
      {/* ── Top Bar with Back button ── */}
      <div className="sticky top-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-[var(--ib-navy)]/8 dark:border-white/8 px-6 py-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:text-[var(--ib-navy)] dark:hover:text-white hover:bg-[var(--ib-navy)]/5 dark:hover:bg-white/5 transition-all"
            aria-label="Back to rejected activities"
          >
            <ArrowLeft size={16} />
            <span>Back to Rejected Activities</span>
          </button>
          <div className="h-4 w-px bg-[var(--ib-navy)]/10 dark:bg-white/10 hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
              Discrepancy Resolution
            </span>
            <span className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hidden sm:inline">
              Discipline: <strong className="text-[var(--ib-ink)] dark:text-white">{discipline}</strong>
            </span>
          </div>
        </div>

        {/* Quick actions in top bar */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--ib-navy)] dark:text-white bg-white dark:bg-[#1f2937] border border-[var(--ib-navy)]/15 dark:border-white/15 hover:bg-gray-50 dark:hover:bg-white/5 shadow-xs transition-all"
          >
            <PlusCircle size={14} className="text-[var(--ib-accent)]" />
            <span>Add New Activity</span>
          </button>
          <button
            onClick={handleConfirmMatch}
            disabled={!selectedActivityId || isMatching}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] disabled:opacity-40 disabled:hover:bg-[var(--ib-accent)] shadow-[0_2px_8px_rgba(240,122,32,0.25)] transition-all"
          >
            {isMatching ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
            <span>Match to Selected</span>
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 max-w-[1300px] mx-auto w-full space-y-6">
        {/* ── Prominent Source Report Header Context ── */}
        <div className="rounded-2xl bg-gradient-to-br from-amber-500/[0.07] via-rose-500/[0.04] to-transparent dark:from-amber-500/[0.12] dark:via-rose-500/[0.08] dark:to-transparent border border-amber-500/20 dark:border-amber-400/20 p-6 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                <FileText size={15} className="text-amber-600 dark:text-amber-400" />
                <span>Source Report Discrepancy Context</span>
              </div>

              {/* Exact Source Text Display */}
              <div className="bg-white/80 dark:bg-[#111827]/80 rounded-xl p-4 border border-amber-500/20 dark:border-amber-400/20 backdrop-blur-sm shadow-xs">
                <p className="text-xs text-[var(--ib-ink-subtle)] font-medium mb-1">
                  Exact text extracted from submitted report:
                </p>
                <blockquote className="text-base sm:text-lg font-medium text-[var(--ib-ink)] dark:text-gray-100 italic">
                  "{sourceLine}"
                </blockquote>
              </div>

              {/* Extracted Details Pills */}
              <div className="flex items-center gap-3 flex-wrap pt-1 text-xs">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-[#1f2937] border border-[var(--ib-navy)]/10 dark:border-white/10 text-[var(--ib-ink)] dark:text-gray-200">
                  <span className="text-[var(--ib-ink-subtle)]">Rejected Item:</span>
                  <span className="font-semibold">{rejectedRow?.task || "Unnamed Task"}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-[#1f2937] border border-[var(--ib-navy)]/10 dark:border-white/10 text-[var(--ib-ink)] dark:text-gray-200">
                  <span className="text-[var(--ib-ink-subtle)]">Reported Progress:</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">{rejectedRow?.progress ?? 0}%</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-[#1f2937] border border-[var(--ib-navy)]/10 dark:border-white/10 text-[var(--ib-ink)] dark:text-gray-200">
                  <span className="text-[var(--ib-ink-subtle)]">Dates:</span>
                  <span className="font-semibold tabular-nums">{rejectedRow?.start || "N/A"} → {rejectedRow?.end || "N/A"}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-100/70 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 font-semibold">
                  <Layers size={12} />
                  <span>Concern Discipline: {discipline}</span>
                </div>
              </div>
            </div>

            {/* Action Callout Card */}
            <div className="flex-shrink-0 w-full md:w-72 bg-white/90 dark:bg-[#1f2937]/90 rounded-xl p-4 border border-[var(--ib-navy)]/10 dark:border-white/10 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                  Resolution Workflow
                </h4>
                <p className="text-xs text-[var(--ib-ink)] dark:text-gray-300">
                  Select an existing activity in the <strong>{discipline}</strong> discipline table below to link this update, or create a brand new schedule activity.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--ib-navy)]/5 dark:border-white/5 flex gap-2">
                <button
                  onClick={() => {
                    const searchInput = document.getElementById("resolution-schedule-search");
                    if (searchInput) searchInput.focus();
                  }}
                  className="flex-1 py-1.5 px-2 rounded-lg text-xs font-medium text-[var(--ib-accent)] bg-[var(--ib-accent)]/10 hover:bg-[var(--ib-accent)]/15 transition-colors text-center"
                >
                  Find Existing
                </button>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex-1 py-1.5 px-2 rounded-lg text-xs font-medium text-[var(--ib-navy)] dark:text-white bg-[var(--ib-navy)]/5 dark:bg-white/10 hover:bg-[var(--ib-navy)]/10 dark:hover:bg-white/15 transition-colors text-center"
                >
                  Create New
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Filtered Discipline Schedule Table Section ── */}
        <div className="space-y-4">
          {/* Section Header with Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <span>Existing Schedule Activities</span>
                <span className="text-xs font-normal px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                  Filtered by Discipline: {discipline} ({disciplineActivities.length})
                </span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Displaying only activities belonging to the <strong>{discipline}</strong> discipline. Choose one to match.
              </p>
              {availableDisciplines.length > 1 && (
                <div className="flex items-center gap-1.5 flex-wrap mt-2 pt-1">
                  <span className="text-[11px] text-[var(--ib-ink-subtle)] font-medium">Discipline:</span>
                  {availableDisciplines.map((d) => (
                    <button
                      key={d}
                      onClick={() => setActiveDiscipline(d)}
                      className={`text-[11px] px-2.5 py-0.5 rounded-md font-medium border transition-colors ${activeDiscipline === d
                          ? "bg-[var(--ib-accent)] text-white border-[var(--ib-accent)] shadow-xs"
                          : "bg-white dark:bg-[#1f2937] text-[var(--ib-ink)] dark:text-gray-200 border-[var(--ib-navy)]/10 dark:border-white/10 hover:border-[var(--ib-accent)]/50"
                        }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Input */}
            <div className="relative min-w-[280px]">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ib-ink-subtle)] pointer-events-none"
              />
              <input
                id="resolution-schedule-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={`Search ${discipline} activities...`}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white placeholder:text-[var(--ib-ink-subtle)] transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Schedule Activities Data Grid */}
          <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left" style={{ minWidth: "900px" }}>
                <thead>
                  <tr className="bg-[var(--ib-surface-panel)] dark:bg-[#0D1520] border-b border-[var(--ib-navy)]/8 dark:border-white/8">
                    <th className="w-12 px-4 py-3.5 text-center text-xs font-semibold text-[var(--ib-ink-muted)]">
                      Select
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Activity ID
                    </th>
                    <th
                      className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] cursor-pointer hover:text-[var(--ib-ink)] transition-colors select-none"
                      onClick={() => setWbsSortOrder(prev => prev === "asc" ? "desc" : (prev === "desc" ? null : "asc"))}
                      title="Sort by WBS Level"
                    >
                      <div className="flex items-center gap-1.5">
                        WBS Level
                        <span className="text-[10px]">
                          {wbsSortOrder === "asc" ? "▲" : wbsSortOrder === "desc" ? "▼" : "↕"}
                        </span>
                      </div>
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Activity Name / Description
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Start Date
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      End Date
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Duration
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Current Progress
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
                  {filteredActivities.map((act) => {
                    const actId = act.activity_id || act.id;
                    const isSelected = selectedActivityId === actId;
                    const progressVal = act.cumulative_progress ?? (typeof act.progress === "number" ? act.progress : 0);

                    return (
                      <tr
                        key={actId}
                        onClick={() => setSelectedActivityId(isSelected ? null : actId)}
                        className={`cursor-pointer transition-colors duration-150 ${isSelected
                            ? "bg-amber-500/[0.08] dark:bg-amber-500/[0.12] hover:bg-amber-500/[0.12]"
                            : "hover:bg-[var(--ib-teal-light)]/40 dark:hover:bg-white/[0.025]"
                          }`}
                      >
                        {/* Radio select */}
                        <td className="px-4 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="radio"
                            name="selectedScheduleActivity"
                            checked={isSelected}
                            onChange={() => setSelectedActivityId(actId)}
                            className="w-4 h-4 text-[var(--ib-accent)] focus:ring-[var(--ib-accent)] cursor-pointer"
                          />
                        </td>
                        {/* Activity ID */}
                        <td className="px-5 py-4 text-sm font-mono font-semibold text-[var(--ib-accent)] whitespace-nowrap">
                          {act.activity_id || act.id}
                        </td>
                        {/* WBS Level */}
                        <td className="px-5 py-4 text-sm text-[var(--ib-ink)] dark:text-gray-300 whitespace-nowrap font-medium">
                          {getFormattedWbsLevel(act)}
                        </td>
                        {/* Activity Description */}
                        <td className="px-5 py-4 text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                          <div>{act.task || act.description}</div>
                          <span className="inline-block mt-0.5 text-[10px] uppercase font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                            {act.discipline || discipline}
                          </span>
                        </td>
                        {/* Start Date */}
                        <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                          {act.start || act.planned_start || "-"}
                        </td>
                        {/* End Date */}
                        <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                          {act.end || act.planned_end || "-"}
                        </td>
                        {/* Duration */}
                        <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                          {act.duration || (act.baseline_duration ? `${act.baseline_duration}d` : "-")}
                        </td>
                        {/* Current Progress */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5 min-w-[110px]">
                            <div className="flex-1 h-1.5 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all"
                                style={{ width: `${Math.min(100, Math.max(0, progressVal))}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold tabular-nums text-[var(--ib-ink)] dark:text-gray-300">
                              {progressVal}%
                            </span>
                          </div>
                        </td>
                        {/* Action column */}
                        <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => {
                              setSelectedActivityId(actId);
                              onResolveMatch(rejectedRow, act);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/40 transition-colors"
                          >
                            <Link2 size={12} />
                            <span>Match</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredActivities.length === 0 && (
                    <tr>
                      <td colSpan="8" className="px-5 py-12 text-center">
                        <div className="max-w-md mx-auto space-y-3">
                          <AlertCircle size={32} className="mx-auto text-[var(--ib-ink-subtle)]" />
                          <p className="text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                            {searchTerm
                              ? `No activities in discipline "${discipline}" match "${searchTerm}".`
                              : `No existing schedule activities found under discipline "${discipline}".`}
                          </p>
                          <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                            You can create a brand new schedule activity for this discipline to resolve this report line.
                          </p>
                          <button
                            onClick={() => setIsAddModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] transition-all shadow-sm"
                          >
                            <PlusCircle size={14} /> Add New Activity for {discipline}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Bar for Selection Confirmation */}
            {selectedActivity && (
              <div className="px-6 py-4 bg-amber-500/[0.08] dark:bg-amber-500/[0.15] border-t border-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                    <Check size={16} />
                  </div>
                  <div>
                    <p className="text-xs text-[var(--ib-ink-subtle)] font-medium">Selected Target Activity:</p>
                    <p className="text-sm font-semibold text-[var(--ib-ink)] dark:text-white">
                      <span className="font-mono text-[var(--ib-accent)]">{selectedActivity.activity_id || selectedActivity.id}</span> — {selectedActivity.task || selectedActivity.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedActivityId(null)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--ib-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    Clear Selection
                  </button>
                  <button
                    onClick={handleConfirmMatch}
                    disabled={isMatching}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] shadow-sm transition-all"
                  >
                    {isMatching ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={14} />}
                    <span>Confirm Match ({rejectedRow?.progress ?? 0}%)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Modal: Add New Activity ── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div
            className="bg-white dark:bg-[#1A1A1A] rounded-2xl shadow-2xl max-w-lg w-full border border-[var(--ib-navy)]/10 dark:border-white/10 overflow-hidden"
            style={{ animation: "fadeSlideUp 0.2s ease-out" }}
          >
            <div className="px-6 py-4 border-b border-[var(--ib-navy)]/10 dark:border-white/10 flex items-center justify-between bg-[var(--ib-surface-panel)] dark:bg-[#0D1520]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--ib-accent)]/10 text-[var(--ib-accent)] flex items-center justify-center">
                  <PlusCircle size={18} />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white">
                    Add New Schedule Activity
                  </h3>
                  <p className="text-xs text-[var(--ib-ink-subtle)]">
                    Appends a new activity assigned to discipline: <strong>{discipline}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--ib-ink-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateNewActivity} className="p-6 space-y-4">
              {/* Discipline (Locked) */}
              <div>
                <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                  Concern Discipline <span className="text-xs font-normal lowercase">(strictly assigned)</span>
                </label>
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gray-100 dark:bg-[#111827] border border-gray-200 dark:border-gray-800 text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                  <Layers size={15} className="text-[var(--ib-accent)]" />
                  <span>{discipline}</span>
                  <span className="ml-auto text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-md">
                    Locked to Discipline
                  </span>
                </div>
              </div>

              {/* Activity ID & Name */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Activity ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={newActivityForm.activity_id}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, activity_id: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono font-semibold bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Activity Name / Description *
                  </label>
                  <input
                    type="text"
                    required
                    value={newActivityForm.description}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
              </div>

              {/* Dates & Duration */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Planned Start
                  </label>
                  <input
                    type="date"
                    value={newActivityForm.planned_start}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, planned_start: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Planned End
                  </label>
                  <input
                    type="date"
                    value={newActivityForm.planned_end}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, planned_end: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Actual Start
                  </label>
                  <input
                    type="date"
                    value={newActivityForm.actual_start}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, actual_start: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Actual End
                  </label>
                  <input
                    type="date"
                    value={newActivityForm.actual_end}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, actual_end: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                    Duration (days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newActivityForm.baseline_duration}
                    onChange={(e) =>
                      setNewActivityForm({ ...newActivityForm, baseline_duration: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl text-xs bg-white dark:bg-[#111827] border border-[var(--ib-navy)]/15 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)] text-[var(--ib-ink)] dark:text-white"
                  />
                </div>
              </div>

              {/* Progress from Report */}
              <div>
                <label className="block text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1.5">
                  Initial Progress % (from report)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={newActivityForm.cumulative_progress}
                    onChange={(e) =>
                      setNewActivityForm({
                        ...newActivityForm,
                        cumulative_progress: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="flex-1 accent-[var(--ib-accent)]"
                  />
                  <span className="w-12 text-right text-xs font-mono font-semibold text-[var(--ib-ink)] dark:text-gray-200">
                    {newActivityForm.cumulative_progress}%
                  </span>
                </div>
              </div>

              {/* Info Callout */}
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/40 flex items-start gap-2.5">
                <Sparkles size={15} className="text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-sky-800 dark:text-sky-300">
                  Creating this activity will append it directly to the <strong>{discipline}</strong> discipline baseline schedule and map this report update to it.
                </p>
              </div>

              {/* Form Footer */}
              <div className="pt-3 border-t border-[var(--ib-navy)]/10 dark:border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--ib-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingNew}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] disabled:opacity-50 transition-all shadow-sm"
                >
                  {isSubmittingNew ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Creating...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} /> Create & Map Activity
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
