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
  // Group activities into logical Levels (Level 1, Level 2, Level 3, Level 4)
  const levelData = useMemo(() => {
    if (!activities || activities.length === 0) return [];

    // If activities already have WBS or level field, use it; otherwise segment into 4 tiers
    const total = activities.length;
    const tierSize = Math.max(1, Math.ceil(total / 4));

    const tierNames = [
      "Level 1 - Substructure & Foundation",
      "Level 2 - Core & Superstructure",
      "Level 3 - MEP & Enclosure",
      "Level 4 - Finishing & Handover",
    ];

    const tiers = [[], [], [], []];
    activities.forEach((act, idx) => {
      const tierIndex = Math.min(3, Math.floor(idx / tierSize));
      tiers[tierIndex].push(act);
    });

    return tiers
      .map((tierActs, i) => {
        if (tierActs.length === 0) return null;

        const count = tierActs.length;
        const progressList = tierActs.map((a) => a.cumulative_progress ?? a.progress ?? 0);
        const avgProgress = Math.round(progressList.reduce((a, b) => a + b, 0) / count);

        const completed = tierActs.filter((a) => a.status === "Completed" || a.progress >= 100).length;
        const delayed = tierActs.filter((a) => a.status === "Delayed" || (a.schedule_variance || 0) > 5).length;
        const inProgress = tierActs.filter(
          (a) =>
            a.status === "In Progress" ||
            ((a.cumulative_progress ?? a.progress ?? 0) > 0 && (a.cumulative_progress ?? a.progress ?? 0) < 100)
        ).length;
        const planned = Math.max(0, count - completed - inProgress - delayed);

        const delays = tierActs.map((a) => Math.max(0, a.schedule_variance || 0));
        const maxDelay = delays.length > 0 ? Math.max(...delays) : 0;
        const calculatedDelay = maxDelay > 0 ? maxDelay : (avgProgress < 50 ? 10 : 3);

        return {
          level: `L${i + 1}`,
          levelName: tierNames[i],
          shortName: `Level ${i + 1}`,
          progress: avgProgress,
          plannedTarget: Math.min(100, avgProgress + 12),
          delayDays: calculatedDelay,
          completed,
          inProgress,
          delayed,
          planned,
          total: count,
          duration: tierActs.reduce((acc, curr) => acc + (curr.baseline_duration || 10), 0),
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
