import React, { useState, useEffect } from "react";
import { ShieldAlert, Layers, Loader2, Server, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { fetchActivities, fetchRiskAnalysis } from "@/lib/api";

export default function RiskAnalysis({ projectId, project }) {
  const [disciplines, setDisciplines] = useState([]);
  const [activeDiscipline, setActiveDiscipline] = useState(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState(null);

  const [selectedReportType, setSelectedReportType] = useState("infrastructural_risk");

  // 1. Fetch disciplines on mount
  useEffect(() => {
    let isMounted = true;
    const loadDisciplines = async () => {
      if (!projectId) return;
      try {
        const grouped = await fetchActivities(projectId);
        const keys = Object.keys(grouped || {});
        if (isMounted) {
          setDisciplines(keys.length > 0 ? keys : ["All"]);
          if (keys.length > 0) setActiveDiscipline(keys[0]);
          else setActiveDiscipline("All");
        }
      } catch (err) {
        console.error("Failed to load disciplines", err);
        if (isMounted) {
          setDisciplines(["All"]);
          setActiveDiscipline("All");
        }
      }
    };
    loadDisciplines();
    return () => { isMounted = false; };
  }, [projectId]);

  // 2. Fetch risk analysis whenever activeDiscipline changes
  useEffect(() => {
    let isMounted = true;
    const loadRiskAnalysis = async () => {
      if (!projectId || !activeDiscipline) return;
      
      setIsLoading(true);
      setError(null);
      setReports(null);
      
      try {
        const data = await fetchRiskAnalysis(projectId, activeDiscipline);
        if (isMounted) {
          setReports(data);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load risk analysis.");
          setIsLoading(false);
        }
      }
    };
    loadRiskAnalysis();
    return () => { isMounted = false; };
  }, [projectId, activeDiscipline]);

  return (
    <div className="flex h-full w-full bg-[var(--ib-surface-page)] overflow-hidden">
      
      {/* ── Left Sidebar: Discipline Selector ── */}
      <aside className="w-64 border-r border-[var(--ib-navy)]/10 dark:border-white/10 bg-white/50 dark:bg-[#151515] flex flex-col overflow-y-auto">
        <div className="p-5 border-b border-[var(--ib-navy)]/5 dark:border-white/5 sticky top-0 bg-white/95 dark:bg-[#151515]/95 backdrop-blur z-10">
          <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
            <Layers size={18} className="text-[var(--ib-accent)]" />
            Disciplines
          </h3>
          <p className="text-xs text-[var(--ib-ink-subtle)] mt-1">
            Select an area to view AI risk analysis.
          </p>
        </div>
        
        <ul className="p-3 space-y-1">
          {disciplines.map((disc) => {
            const isActive = activeDiscipline === disc;
            return (
              <li key={disc}>
                <button
                  onClick={() => setActiveDiscipline(disc)}
                  className={`
                    w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                    ${isActive
                      ? "bg-[var(--ib-teal-light)] dark:bg-[var(--ib-accent)]/10 text-[var(--ib-accent)]"
                      : "text-[var(--ib-ink-muted)] dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5"
                    }
                  `}
                >
                  {disc}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* ── Main Content Area ── */}
      <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-[#0D1520] p-6 lg:p-8">
        
        <div className="max-w-6xl mx-auto space-y-6">
          <header className="mb-8">
            <h1 className="font-display font-semibold text-2xl text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
              <ShieldAlert size={24} className="text-[var(--ib-accent)]" />
              Risk Analysis: {activeDiscipline}
            </h1>
            <p className="text-sm text-[var(--ib-ink-subtle)] mt-1">
              AI-generated comprehensive risk evaluation based on historical execution data.
            </p>
          </header>

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-20 text-[var(--ib-ink-muted)] dark:text-gray-400">
              <Loader2 size={40} className="animate-spin mb-4 text-[var(--ib-accent)]" />
              <p className="text-sm font-medium animate-pulse">
                Analyzing historical data and extracting risk vectors...
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 p-6 rounded-2xl border border-red-200 dark:border-red-800/40">
              <p className="font-semibold text-sm">{error}</p>
              <button 
                onClick={() => setActiveDiscipline(activeDiscipline)} 
                className="mt-4 px-4 py-2 bg-red-100 dark:bg-red-900/40 rounded-lg text-sm font-medium hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors"
              >
                Retry Analysis
              </button>
            </div>
          )}

          {reports && !isLoading && (
            <div className="flex flex-col gap-6" style={{ animation: "fadeSlideUp 0.4s ease-out" }}>
              {/* 4 Box-sized Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <ReportTabButton
                  isActive={selectedReportType === "infrastructural_risk"}
                  onClick={() => setSelectedReportType("infrastructural_risk")}
                  title={reports.infrastructural_risk?.title || "Infrastructural Risk"}
                  icon={<Server size={20} />}
                  color="blue"
                />
                <ReportTabButton
                  isActive={selectedReportType === "completed_risk"}
                  onClick={() => setSelectedReportType("completed_risk")}
                  title={reports.completed_risk?.title || "Completed Activities Risk"}
                  icon={<CheckCircle size={20} />}
                  color="emerald"
                />
                <ReportTabButton
                  isActive={selectedReportType === "in_progress_risk"}
                  onClick={() => setSelectedReportType("in_progress_risk")}
                  title={reports.in_progress_risk?.title || "In-Progress Risk"}
                  icon={<Clock size={20} />}
                  color="amber"
                />
                <ReportTabButton
                  isActive={selectedReportType === "delay_risk"}
                  onClick={() => setSelectedReportType("delay_risk")}
                  title={reports.delay_risk?.title || "Delay Risk Analysis"}
                  icon={<AlertTriangle size={20} />}
                  color="red"
                />
              </div>

              {/* Tabular Data Display */}
              {reports[selectedReportType] && (
                <ReportTable
                  title={reports[selectedReportType].title}
                  columns={reports[selectedReportType].columns}
                  rows={reports[selectedReportType].rows}
                />
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ReportTabButton({ isActive, onClick, title, icon, color }) {
  const colorMap = {
    blue: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-900/30",
    emerald: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-900/30",
    amber: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/30",
    red: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/30"
  };

  const activeClass = isActive 
    ? `border-2 shadow-md ${colorMap[color]}` 
    : "border border-[var(--ib-navy)]/10 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-[#1A1A1A] text-[var(--ib-ink)] dark:text-gray-300";

  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-start gap-3 p-5 rounded-2xl transition-all h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] bg-white dark:bg-[#151515] ${activeClass}`}
    >
      <div className={`p-2 rounded-xl ${isActive ? 'bg-white/50 dark:bg-black/20' : colorMap[color]}`}>
        {icon}
      </div>
      <h3 className="font-semibold text-sm text-left leading-snug">
        {title}
      </h3>
    </button>
  );
}

function ReportTable({ title, columns, rows }) {
  if (!columns || !rows) return (
    <div className="p-8 text-center text-sm text-[var(--ib-ink-subtle)] bg-white dark:bg-[#1A1A1A] rounded-2xl border border-[var(--ib-navy)]/10 dark:border-white/10">
      No tabular data available for this report.
    </div>
  );

  return (
    <div className="bg-white dark:bg-[#1A1A1A] rounded-2xl border border-[var(--ib-navy)]/10 dark:border-white/10 shadow-sm overflow-hidden flex flex-col" style={{ animation: "fadeSlideUp 0.2s ease-out" }}>
      <div className="px-5 py-4 border-b border-[var(--ib-navy)]/5 dark:border-white/5 bg-[var(--ib-surface-panel)] dark:bg-[#0D1520]">
        <h3 className="font-semibold text-[1rem] text-[var(--ib-navy)] dark:text-white">{title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--ib-navy)]/10 dark:border-white/10 bg-gray-50 dark:bg-[#111111]">
              {columns.map((col, i) => (
                <th key={i} className="px-5 py-3 text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
            {rows.map((row, i) => (
              <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02] transition-colors">
                {row.map((cell, j) => (
                  <td key={j} className="px-5 py-4 text-sm text-[var(--ib-ink)] dark:text-gray-200">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-8 text-center text-sm text-[var(--ib-ink-subtle)]">
                  No records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
