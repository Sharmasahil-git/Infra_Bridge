"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { BarChart3, Clock, Layers, ShieldCheck, TrendingUp, AlertTriangle } from "lucide-react";

// Custom dark/light aware tooltip
function CustomTooltip({ active, payload, label, unit = "%" }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md p-3 rounded-xl shadow-xl border border-[var(--ib-navy)]/10 dark:border-white/10 text-xs space-y-1 z-50">
        <p className="font-semibold text-[var(--ib-ink)] dark:text-white mb-1.5 border-b border-gray-100 dark:border-gray-800 pb-1">
          {label}
        </p>
        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span>{entry.name}:</span>
            </span>
            <span className="font-mono font-semibold text-[var(--ib-ink)] dark:text-gray-200">
              {entry.value}
              {unit}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export default function DisciplineComparisonCharts({ disciplinesData = {}, onSelectDiscipline }) {
  // Aggregate chart data from all disciplines (excluding "All Disciplines" pseudo-key)
  const chartData = useMemo(() => {
    return Object.entries(disciplinesData)
      .filter(([name]) => name !== "All Disciplines")
      .map(([name, acts]) => {
        const total = acts.length;
        const progressList = acts.map((a) => a.cumulative_progress ?? a.progress ?? 0);
        const avgProgress = total > 0 ? Math.round(progressList.reduce((a, b) => a + b, 0) / total) : 0;

        const completed = acts.filter((a) => a.status === "Completed" || a.progress >= 100).length;
        const delayed = acts.filter((a) => a.status === "Delayed" || (a.schedule_variance || 0) > 0).length;
        const inProgress = acts.filter(
          (a) =>
            a.status === "In Progress" ||
            ((a.cumulative_progress ?? a.progress ?? 0) > 0 && (a.cumulative_progress ?? a.progress ?? 0) < 100)
        ).length;
        const planned = Math.max(0, total - completed - inProgress - delayed);

        // Actual delays
        const delays = acts.map((a) => Math.max(0, a.schedule_variance || 0));
        const maxDelay = delays.length > 0 ? Math.max(...delays) : 0;

        // Try to estimate target progress based on date interpolation
        let expectedAvgProgress = 0;
        const today = new Date().getTime();
        
        const validActs = acts.filter(a => a.planned_start && a.planned_end);
        if (validActs.length > 0) {
          const expectedProgressList = validActs.map(a => {
             const start = new Date(a.planned_start).getTime();
             const end = new Date(a.planned_end).getTime();
             if (today < start) return 0;
             if (today > end) return 100;
             return Math.round(((today - start) / (end - start)) * 100);
          });
          expectedAvgProgress = Math.round(expectedProgressList.reduce((a, b) => a + b, 0) / validActs.length);
        } else {
           // Fallback to actual progress if no dates
           expectedAvgProgress = avgProgress;
        }

        return {
          discipline: name,
          shortName: name.length > 14 ? name.substring(0, 12) + "…" : name,
          progress: avgProgress,
          plannedTarget: expectedAvgProgress,
          delayDays: maxDelay,
          completed,
          inProgress,
          delayed,
          planned,
          total,
          completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        };
      });
  }, [disciplinesData]);

  // Radar chart data for multi-dimensional performance
  const radarData = useMemo(() => {
    return chartData.map((d) => ({
      discipline: d.shortName,
      Progress: d.progress,
      Health: Math.max(10, 100 - d.delayDays * 3),
      Completion: d.completionRate,
    }));
  }, [chartData]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Chart 1: Progress by Discipline ── */}
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <BarChart3 size={18} className="text-[var(--ib-accent)]" />
                <span>Progress by Discipline</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Current completion vs planned target across project disciplines
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/30 text-[var(--ib-accent)]">
              Cross-discipline
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
                  unit="%"
                />
                <Tooltip content={<CustomTooltip unit="%" />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ fontSize: "11px", paddingBottom: "8px" }}
                />
                <Bar
                  dataKey="progress"
                  name="Actual Progress"
                  fill="#F07A20"
                  radius={[6, 6, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => onSelectDiscipline && onSelectDiscipline(entry.discipline)}
                />
                <Bar
                  dataKey="plannedTarget"
                  name="Planned Target"
                  fill="#00A896"
                  radius={[6, 6, 0, 0]}
                  opacity={0.7}
                  cursor="pointer"
                  onClick={(entry) => onSelectDiscipline && onSelectDiscipline(entry.discipline)}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Chart 2: Delay by Discipline ── */}
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <Clock size={18} className="text-rose-500" />
                <span>Delay by Discipline (Days)</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Calculated schedule slippage variance per discipline
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400">
              Slippage Impact
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
                  unit="d"
                />
                <Tooltip content={<CustomTooltip unit=" days" />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ fontSize: "11px", paddingBottom: "8px" }}
                />
                <Bar
                  dataKey="delayDays"
                  name="Delay Variance"
                  fill="#EF4444"
                  radius={[6, 6, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => onSelectDiscipline && onSelectDiscipline(entry.discipline)}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Chart 3: Activity Status Distribution across Disciplines ── */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <Layers size={18} className="text-[var(--ib-teal)]" />
                <span>Activity Status Distribution by Discipline</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Breakdown of task states across all project disciplines
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
                />
                <Tooltip content={<CustomTooltip unit=" tasks" />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ fontSize: "11px", paddingBottom: "8px" }}
                />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#10B981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#3B82F6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="delayed" name="Delayed" stackId="a" fill="#EF4444" radius={[0, 0, 0, 0]} />
                <Bar dataKey="planned" name="Planned" stackId="a" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Chart 4: Discipline Performance Radar ── */}
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <TrendingUp size={18} className="text-[var(--ib-accent)]" />
                <span>Discipline Health Radar</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Relative progress vs health balance
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-1 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid opacity={0.2} />
                <PolarAngleAxis dataKey="discipline" tick={{ fontSize: 10, fill: "currentColor" }} className="text-[var(--ib-ink-muted)]" />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                <Radar name="Progress %" dataKey="Progress" stroke="#F07A20" fill="#F07A20" fillOpacity={0.4} />
                <Radar name="Health Index" dataKey="Health" stroke="#00A896" fill="#00A896" fillOpacity={0.3} />
                <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: "11px" }} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
