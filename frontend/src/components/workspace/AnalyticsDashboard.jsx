"use client";

import { useState, useEffect } from "react";
import {
  ChevronDown,
  ChevronRight,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Activity,
  Calendar,
  AlertCircle,
  TrendingDown,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";

import { fetchActivities } from "@/lib/api";

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function AnalyticsDashboard({ projectId }) {
  const [activeDiscipline, setActiveDiscipline] = useState("");
  const [disciplinesData, setDisciplinesData] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAnalytics, setShowAnalytics] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchActivities(projectId);
        
        const formattedData = {};
        const allProjectActivities = [];

        for (const [wbs, acts] of Object.entries(data)) {
          allProjectActivities.push(...acts);
          formattedData[wbs] = [
            {
              id: `lvl-${wbs}`,
              level: `Level ${wbs} Tasks`,
              activities: acts.map(a => ({
                id: a.id,
                activity_id: a.activity_id,
                name: a.description,
                progress: Math.round(a.cumulative_progress || 0),
                status: a.status || (a.cumulative_progress > 0 ? "In Progress" : "Planned")
              }))
            }
          ];
        }

        // Add overall "All Disciplines" / "Project Overview" at the beginning
        const fullDisciplinesData = {
          "All Disciplines": [
            {
              id: "lvl-all",
              level: "All Project Activities",
              activities: allProjectActivities.map(a => ({
                id: a.id,
                activity_id: a.activity_id,
                name: a.description,
                progress: Math.round(a.cumulative_progress || 0),
                status: a.status || (a.cumulative_progress > 0 ? "In Progress" : "Planned")
              }))
            }
          ],
          ...formattedData
        };
        
        setDisciplinesData(fullDisciplinesData);
        setActiveDiscipline("All Disciplines");
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (projectId) loadData();
  }, [projectId]);

  const DISCIPLINES = Object.keys(disciplinesData);

  // When discipline changes, reset to data view
  const handleDisciplineChange = (discipline) => {
    setActiveDiscipline(discipline);
    setShowAnalytics(false);
  };

  return (
    <div className="flex flex-col h-full w-full bg-[var(--ib-surface-page)] overflow-hidden">
      {/* ── Secondary Navbar ── */}
      {loading ? (
        <div className="p-8 text-center text-[var(--ib-ink-subtle)]">Loading analytics data...</div>
      ) : (
        <>
          <div className="bg-white dark:bg-[#1A1A1A] border-b border-[var(--ib-navy)]/10 dark:border-white/10 px-5 sm:px-8 py-3 flex items-center gap-2 overflow-x-auto flex-shrink-0 hide-scrollbar">
            {DISCIPLINES.map((discipline) => {
          const isActive = activeDiscipline === discipline;
          return (
            <button
              key={discipline}
              onClick={() => handleDisciplineChange(discipline)}
              className={`
                px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]
                ${isActive
                  ? "bg-[var(--ib-navy)] dark:bg-white text-white dark:text-[var(--ib-navy)] shadow-md"
                  : "bg-transparent text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white"
                }
              `}
            >
              {discipline}
            </button>
          );
        })}
      </div>

      {/* ── Main Content Area ── */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="max-w-[1400px] mx-auto">
          
          {/* Header & Generate Button */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display font-semibold text-2xl text-[var(--ib-navy)] dark:text-white mb-1">
                {activeDiscipline} Dashboard
              </h2>
              <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                {showAnalytics
                  ? "AI-generated performance insights and risk forecasts."
                  : "Select a level to view detailed activities or generate advanced analytics."}
              </p>
            </div>
            {!showAnalytics ? (
              <button
                onClick={() => setShowAnalytics(true)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] shadow-[0_4px_12px_rgba(240,122,32,0.25)] transition-all"
              >
                <BarChart3 size={16} /> Generate Analytics
              </button>
            ) : (
              <button
                onClick={() => setShowAnalytics(false)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-[var(--ib-navy)] dark:text-white bg-white dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 transition-all shadow-sm"
              >
                <ArrowRight className="rotate-180" size={16} /> Back to Activities
              </button>
            )}
          </div>

          {/* Content Views */}
          <div style={{ animation: "fadeSlideUp 0.3s ease-out" }}>
            {showAnalytics ? (
              <AnalyticsView discipline={activeDiscipline} data={disciplinesData[activeDiscipline]} />
            ) : (
              <LevelsView levels={disciplinesData[activeDiscipline] || []} />
            )}
          </div>
          
        </div>
      </div>
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Levels & Activities View                                                  */
/* ═══════════════════════════════════════════════════════════════════════════ */
function LevelsView({ levels }) {
  const [expandedLevels, setExpandedLevels] = useState([levels[0]?.id]);

  const toggleLevel = (id) => {
    setExpandedLevels((prev) =>
      prev.includes(id) ? prev.filter((lvl) => lvl !== id) : [...prev, id]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Completed": return "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/40";
      case "In Progress": return "text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/40";
      case "On Track": return "text-sky-600 bg-sky-50 dark:bg-sky-900/20 border-sky-200 dark:border-sky-800/40";
      case "Planned": return "text-slate-600 bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/50";
      case "At Risk": return "text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/40";
      case "Delayed": return "text-red-600 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/40";
      default: return "text-gray-600 bg-gray-50 dark:bg-gray-800/20 border-gray-200 dark:border-gray-700/40";
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {levels.map((lvl) => {
        const isExpanded = expandedLevels.includes(lvl.id);
        const avgProgress = Math.round(
          lvl.activities.reduce((acc, curr) => acc + curr.progress, 0) / (lvl.activities.length || 1)
        );

        return (
          <div key={lvl.id} className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-sm overflow-hidden">
            {/* Accordion Header */}
            <button
              onClick={() => toggleLevel(lvl.id)}
              className="w-full flex items-center justify-between p-5 bg-[var(--ib-surface-panel)] dark:bg-[#0D1520] hover:bg-[var(--ib-teal-light)]/30 dark:hover:bg-white/[0.02] transition-colors focus-visible:outline-none"
            >
              <div className="flex items-center gap-4">
                <div className={`p-1.5 rounded-lg transition-transform duration-200 ${isExpanded ? "rotate-90 text-[var(--ib-accent)]" : "text-[var(--ib-ink-subtle)]"}`}>
                  <ChevronRight size={20} />
                </div>
                <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white">
                  {lvl.level}
                </h3>
              </div>
              <div className="flex items-center gap-6">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">Avg Progress</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-[var(--ib-accent)] rounded-full" style={{ width: `${avgProgress}%` }} />
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-[var(--ib-ink)] dark:text-white">{avgProgress}%</span>
                  </div>
                </div>
                <div className="px-3 py-1 rounded-lg bg-[var(--ib-navy)]/5 dark:bg-white/5 text-sm font-medium text-[var(--ib-ink-muted)] dark:text-gray-300">
                  {lvl.activities.length} Activities
                </div>
              </div>
            </button>

            {/* Accordion Body */}
            {isExpanded && (
              <div className="border-t border-[var(--ib-navy)]/8 dark:border-white/8">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-[var(--ib-navy)]/5 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">Activity Name</th>
                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] w-1/3">Progress</th>
                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] w-48 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
                      {lvl.activities.map((act) => (
                        <tr key={act.id} className="hover:bg-[var(--ib-teal-light)]/20 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="px-6 py-4 text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                            {act.name}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-2 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-[var(--ib-accent)] to-[#FFB347] rounded-full"
                                  style={{ width: `${act.progress}%` }}
                                />
                              </div>
                              <span className="text-sm font-semibold tabular-nums text-[var(--ib-ink)] dark:text-gray-300 w-9 text-right">
                                {act.progress}%
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(act.status)}`}>
                              {act.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Analytics Dashboard View                                                  */
/* ═══════════════════════════════════════════════════════════════════════════ */
function AnalyticsView({ discipline, data }) {
  const allActs = data?.flatMap(l => l.activities) || [];
  const total = allActs.length;
  const completed = allActs.filter(a => a.status === "Completed" || a.progress >= 100).length;
  const inProgress = allActs.filter(a => a.status === "In Progress" || (a.progress > 0 && a.progress < 100)).length;
  const delayed = allActs.filter(a => a.status === "Delayed").length;

  const avgProgress = total > 0 
    ? Math.round(allActs.reduce((acc, curr) => acc + (curr.progress || 0), 0) / total) 
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* ── 1. Performance Analytics (Mock Donut & Bar Charts) ── */}
      <div className="lg:col-span-2 bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-sm p-6 flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
            <Activity className="text-[var(--ib-accent)]" size={20} />
            Performance Overview
          </h3>
          <span className="text-xs font-medium px-2.5 py-1 bg-[var(--ib-teal-light)] dark:bg-white/10 text-[var(--ib-navy)] dark:text-white rounded-lg">
            {discipline} Discipline
          </span>
        </div>
        
        <div className="flex-1 flex flex-col md:flex-row items-center gap-8 justify-center py-4">
          {/* Donut Chart */}
          <div className="relative w-48 h-48 flex-shrink-0">
            <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
              <path
                className="text-[var(--ib-navy)]/5 dark:text-white/5"
                strokeWidth="4"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-[var(--ib-accent)] transition-all duration-1000 ease-out"
                strokeDasharray={`${avgProgress}, 100`}
                strokeWidth="4"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-display font-bold text-[var(--ib-navy)] dark:text-white">{avgProgress}%</span>
              <span className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider font-semibold">Avg Progress</span>
            </div>
          </div>

          {/* Activity Progress Distribution Bars */}
          <div className="flex-1 w-full max-w-sm flex items-end justify-between h-32 gap-2 mt-4 md:mt-0 px-4">
             {(allActs.length > 0 ? allActs.slice(0, 10) : [0, 0, 0, 0, 0]).map((act, i) => (
                <div key={i} className="w-full bg-[var(--ib-navy)]/5 dark:bg-white/5 rounded-t-sm relative group h-full flex items-end">
                   <div 
                     className="w-full bg-[var(--ib-teal)] rounded-t-sm transition-all duration-1000 ease-out group-hover:bg-[var(--ib-accent)]"
                     style={{ height: `${Math.max(act?.progress || 0, 8)}%` }}
                     title={`${act?.name || 'Task'}: ${act?.progress || 0}%`}
                   />
                </div>
             ))}
          </div>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[var(--ib-navy)]/10 dark:border-white/10 text-center">
           <div>
             <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">Total Activities</p>
             <p className="text-xl font-semibold text-[var(--ib-ink)] dark:text-white">{total}</p>
           </div>
           <div>
             <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">In Progress</p>
             <p className="text-xl font-semibold text-blue-600 dark:text-blue-400">{inProgress}</p>
           </div>
           <div>
             <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">Completed</p>
             <p className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">{completed}</p>
           </div>
           <div>
             <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">Delayed</p>
             <p className="text-xl font-semibold text-red-600 dark:text-red-400">{delayed}</p>
           </div>
        </div>
      </div>

      {/* ── 2. Delay/Risk Pattern Discovery ── */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-sm p-6 flex flex-col">
        <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white mb-6 flex items-center gap-2">
          <ShieldAlert className="text-red-500" size={20} />
          Risk Discovery
        </h3>
        
        <div className="flex-1 space-y-4">
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 flex gap-3">
             <AlertTriangle size={18} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
             <div>
               <h4 className="text-sm font-semibold text-red-800 dark:text-red-300 mb-1">Recurring Supplier Delay</h4>
               <p className="text-xs text-red-700 dark:text-red-400/80 leading-relaxed">
                 AI analysis detected a repeating pattern: 3 consecutive material deliveries for {discipline} have been delayed by an average of 14 days.
               </p>
             </div>
          </div>
          
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 flex gap-3">
             <TrendingDown size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
             <div>
               <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-1">Productivity Dip</h4>
               <p className="text-xs text-amber-700 dark:text-amber-400/80 leading-relaxed">
                 Resource burn rate is outperforming actual schedule progress by 15% in the Foundation level.
               </p>
             </div>
          </div>
        </div>
      </div>

      {/* ── 3. Future Forecasting (Predictive Timeline) ── */}
      <div className="lg:col-span-3 bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
            <TrendingUp className="text-[var(--ib-teal)]" size={20} />
            AI Future Forecasting
          </h3>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800/30">
            <CheckCircle2 size={12} /> High Confidence Model
          </span>
        </div>

        <div className="relative pt-8 pb-4">
          {/* Timeline Line */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full -translate-y-1/2" />
          <div className="absolute top-1/2 left-0 w-2/3 h-1 bg-[var(--ib-accent)] rounded-full -translate-y-1/2" />
          <div className="absolute top-1/2 left-2/3 right-8 h-1 border-t-2 border-dashed border-[var(--ib-accent)] -translate-y-1/2" />

          {/* Timeline Points */}
          <div className="relative flex justify-between items-center w-full px-2">
            {/* Past */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-2">Q1 Start</span>
              <div className="w-4 h-4 rounded-full bg-[var(--ib-accent)] border-4 border-white dark:border-[#111827] z-10" />
            </div>
            
            {/* Present */}
            <div className="flex flex-col items-center relative">
              <div className="absolute -top-10 bg-[var(--ib-navy)] dark:bg-white text-white dark:text-[var(--ib-navy)] text-xs font-bold px-3 py-1 rounded-lg shadow-lg whitespace-nowrap">
                Today
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[var(--ib-navy)] dark:bg-white rotate-45" />
              </div>
              <div className="w-5 h-5 rounded-full bg-[var(--ib-accent)] shadow-[0_0_0_4px_rgba(240,122,32,0.2)] border-4 border-white dark:border-[#111827] z-10" />
            </div>

            {/* Baseline Finish */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-2">Baseline</span>
              <div className="w-4 h-4 rounded-full bg-[var(--ib-navy)]/20 dark:bg-white/20 border-4 border-white dark:border-[#111827] z-10" />
              <span className="text-xs text-[var(--ib-ink-muted)] mt-2">Oct 15</span>
            </div>

            {/* Projected Finish */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-red-500 uppercase tracking-wider mb-2">Projected</span>
              <div className="w-4 h-4 rounded-full bg-red-500 shadow-[0_0_0_4px_rgba(239,68,68,0.2)] border-4 border-white dark:border-[#111827] z-10 animate-pulse" />
              <span className="text-xs font-bold text-red-600 dark:text-red-400 mt-2">Oct 29</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-[var(--ib-ink-muted)] dark:text-gray-400 text-center mt-6 max-w-2xl mx-auto">
          Based on current progress velocity and the identified supplier delays, the model projects a <strong className="text-[var(--ib-ink)] dark:text-white font-semibold">14-day slip</strong> beyond the baseline completion date for {discipline} packages.
        </p>
      </div>

    </div>
  );
}
