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
  AreaChart,
  Area,
} from "recharts";
import { BarChart2, Clock, Layers, TrendingUp, CheckCircle2 } from "lucide-react";

// Custom Tooltip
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

export default function LevelDrillDownCharts({ discipline, activities = [] }) {
  // Group activities dynamically by Planned Start Month
  const levelData = useMemo(() => {
    if (!activities || activities.length === 0) return [];

    // Group activities by month and year of planned_start
    const groups = {};
    const noDateGroup = [];

    activities.forEach((act) => {
      if (act.planned_start) {
        try {
          const date = new Date(act.planned_start);
          const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
          if (!groups[monthYear]) {
            groups[monthYear] = { name: monthYear, acts: [], dateVal: date.getTime() };
          }
          groups[monthYear].acts.push(act);
        } catch (e) {
          noDateGroup.push(act);
        }
      } else {
        noDateGroup.push(act);
      }
    });

    // Sort chronologically
    const sortedGroups = Object.values(groups).sort((a, b) => a.dateVal - b.dateVal);
    if (noDateGroup.length > 0) {
      sortedGroups.push({ name: "Unscheduled", acts: noDateGroup, dateVal: Infinity });
    }

    return sortedGroups
      .map((group, i) => {
        const tierActs = group.acts;
        if (tierActs.length === 0) return null;

        const count = tierActs.length;
        const progressList = tierActs.map((a) => a.cumulative_progress ?? a.progress ?? 0);
        const avgProgress = Math.round(progressList.reduce((a, b) => a + b, 0) / count);

        const completed = tierActs.filter((a) => a.status === "Completed" || a.progress >= 100).length;
        const delayed = tierActs.filter((a) => a.status === "Delayed" || (a.schedule_variance || 0) > 0).length;
        const inProgress = tierActs.filter(
          (a) =>
            a.status === "In Progress" ||
            ((a.cumulative_progress ?? a.progress ?? 0) > 0 && (a.cumulative_progress ?? a.progress ?? 0) < 100)
        ).length;
        const planned = Math.max(0, count - completed - inProgress - delayed);

        // Actual delays
        const delays = tierActs.map((a) => Math.max(0, a.schedule_variance || 0));
        const maxDelay = delays.length > 0 ? Math.max(...delays) : 0;

        // Try to estimate target progress (for demo we'll use a simple time-based metric if today > planned_start)
        let expectedAvgProgress = 0;
        const today = new Date().getTime();
        
        const validActs = tierActs.filter(a => a.planned_start && a.planned_end);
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
          level: `Phase ${i + 1}`,
          levelName: group.name,
          shortName: group.name,
          progress: avgProgress,
          plannedTarget: expectedAvgProgress,
          delayDays: maxDelay,
          completed,
          inProgress,
          delayed,
          planned,
          total: count,
          duration: tierActs.reduce((acc, curr) => acc + (curr.baseline_duration || 0), 0),
        };
      })
      .filter(Boolean);
  }, [activities]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Chart 1: Progress by Level ── */}
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <BarChart2 size={18} className="text-[var(--ib-accent)]" />
                <span>Progress by Level · {discipline}</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Actual completion vs planned target for each tier in this discipline
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/30 text-[var(--ib-accent)]">
              Level Drill-down
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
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
                <Bar dataKey="progress" name="Actual Progress" fill="#F07A20" radius={[6, 6, 0, 0]} />
                <Bar dataKey="plannedTarget" name="Planned Target" fill="#00A896" radius={[6, 6, 0, 0]} opacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Chart 2: Delay by Level ── */}
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <Clock size={18} className="text-rose-500" />
                <span>Delay by Level (Days)</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Time slippage variance across tiers in {discipline}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400">
              Tier Variance
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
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
                <Bar dataKey="delayDays" name="Delay Days" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Chart 3: Status Breakdown by Level ── */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <Layers size={18} className="text-[var(--ib-teal)]" />
                <span>Task Status Breakdown by Level</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Distribution of Completed, In Progress, Delayed, and Planned tasks
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-[var(--ib-ink-subtle)]"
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
                <Bar dataKey="completed" name="Completed" stackId="b" fill="#10B981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="inProgress" name="In Progress" stackId="b" fill="#3B82F6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="delayed" name="Delayed" stackId="b" fill="#EF4444" radius={[0, 0, 0, 0]} />
                <Bar dataKey="planned" name="Planned" stackId="b" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Chart 4: Level Cumulative Velocity ── */}
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
                <TrendingUp size={18} className="text-[var(--ib-accent)]" />
                <span>Level Velocity Profile</span>
              </h3>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5">
                Progress trajectory across sequential tiers
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={levelData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <defs>
                  <linearGradient id="colorProgress" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F07A20" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#F07A20" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: "currentColor" }} className="text-[var(--ib-ink-subtle)]" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "currentColor" }} className="text-[var(--ib-ink-subtle)]" unit="%" />
                <Tooltip content={<CustomTooltip unit="%" />} />
                <Area type="monotone" dataKey="progress" stroke="#F07A20" strokeWidth={2.5} fillOpacity={1} fill="url(#colorProgress)" name="Progress" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
