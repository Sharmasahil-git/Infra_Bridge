"use client";

import { Calendar, TrendingUp, Clock, AlertTriangle, CheckCircle2, CalendarClock, ArrowUpRight } from "lucide-react";

export default function AnalyticsKPICards({
  plannedCompletionDate = "-",
  progressPercent = 0,
  delayDays = 0,
  expectedCompletionDate = "-",
  totalActivities = 0,
  completedActivities = 0,
}) {
  const isDelayed = delayDays > 0;
  const isCritical = delayDays > 20;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* ── 1. Planned Completion Date ── */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-5 shadow-xs hover:shadow-md transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider">
            Planned Completion
          </span>
          <div className="w-8 h-8 rounded-xl bg-[var(--ib-teal-light)] dark:bg-white/5 text-[var(--ib-teal)] dark:text-gray-300 flex items-center justify-center">
            <Calendar size={16} />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--ib-navy)] dark:text-white tabular-nums tracking-tight">
            {plannedCompletionDate}
          </h3>
          <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] flex items-center gap-1">
            <span>Global baseline target</span>
          </p>
        </div>
      </div>

      {/* ── 2. Progress ── */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-5 shadow-xs hover:shadow-md transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider">
            Progress
          </span>
          <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-950/30 text-[var(--ib-accent)] flex items-center justify-center">
            <TrendingUp size={16} />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--ib-navy)] dark:text-white tabular-nums tracking-tight">
              {progressPercent}%
            </h3>
            <span className="text-xs text-[var(--ib-ink-subtle)] tabular-nums">
              {completedActivities}/{totalActivities} tasks
            </span>
          </div>
          <div className="w-full h-2 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[var(--ib-accent)] to-[#FFB347] rounded-full transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── 3. Delay (till now) ── */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-5 shadow-xs hover:shadow-md transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider">
            Delay (till now)
          </span>
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              !isDelayed
                ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400"
                : isCritical
                ? "bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400"
                : "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
            }`}
          >
            {!isDelayed ? <CheckCircle2 size={16} /> : <Clock size={16} />}
          </div>
        </div>
        <div className="space-y-1">
          <h3
            className={`font-display font-bold text-xl sm:text-2xl tabular-nums tracking-tight ${
              !isDelayed
                ? "text-emerald-600 dark:text-emerald-400"
                : isCritical
                ? "text-rose-600 dark:text-rose-400"
                : "text-amber-600 dark:text-amber-400"
            }`}
          >
            {!isDelayed ? "On Schedule" : `+${delayDays} days`}
          </h3>
          <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
            {!isDelayed ? "Zero schedule slippage" : "Calculated time variance"}
          </p>
        </div>
      </div>

      {/* ── 4. Expected Completion Date ── */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 p-5 shadow-xs hover:shadow-md transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] uppercase tracking-wider">
            Expected Completion
          </span>
          <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <CalendarClock size={16} />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--ib-navy)] dark:text-white tabular-nums tracking-tight">
            {expectedCompletionDate}
          </h3>
          <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
            {isDelayed ? `Forecasted (+${delayDays}d slippage)` : "Target on track"}
          </p>
        </div>
      </div>
    </div>
  );
}
