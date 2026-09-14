import React from "react";
import { ArrowLeft, Clock, User, Bot, FileText, CheckCircle2, FileCheck, Circle } from "lucide-react";

export default function ActivityAuditTrail({ activity, onBack }) {
  // Use events from the activity, fallback to an empty array
  const events = activity?.events || [];

  const getConfidenceColor = (score) => {
    if (score >= 90) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800";
    if (score >= 70) return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800";
    return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800";
  };

  const getActorIcon = (type) => {
    switch (type) {
      case "ai": return <Bot size={16} className="text-[var(--ib-accent)]" />;
      case "user": return <User size={16} className="text-blue-500" />;
      case "system": return <FileCheck size={16} className="text-slate-500" />;
      default: return <User size={16} />;
    }
  };

  const formatDate = (iso) => {
    if (!iso) return "";
    let validIso = iso;
    if (!iso.endsWith('Z') && !iso.includes('+') && !iso.match(/-\d{2}:\d{2}$/)) {
      validIso = iso + 'Z';
    }
    const d = new Date(validIso);
    return d.toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
      timeZone: "Asia/Kolkata"
    }) + " IST";
  };

  return (
    <div className="flex flex-col h-full w-full bg-[var(--ib-surface-page)] overflow-hidden" style={{ animation: "fadeSlideUp 0.3s ease-out" }}>
      {/* ── Header ── */}
      <div className="bg-white dark:bg-[#1A1A1A] border-b border-[var(--ib-navy)]/10 dark:border-white/10 px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 flex-shrink-0 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors"
            title="Back to Baseline Schedule"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-display font-semibold text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
              <span className="text-[var(--ib-accent)] font-mono text-lg bg-[var(--ib-teal-light)]/30 dark:bg-[var(--ib-accent)]/10 px-2 py-0.5 rounded-md">
                {activity.activity_id || String(activity.id).padStart(3, "0")}
              </span>
              {activity.task}
            </h1>
            <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-0.5 ml-1">
              Audit Trail & Provenance
            </p>
          </div>
        </div>
      </div>

      {/* ── Timeline Content ── */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="max-w-4xl mx-auto w-full relative">
          
          {/* Vertical line connecting nodes */}
          <div className="absolute left-8 top-8 bottom-8 w-px bg-[var(--ib-navy)]/10 dark:bg-white/10 transform -translate-x-1/2 z-0 hidden sm:block"></div>

          <div className="space-y-8 relative z-10">
            {events.map((event, index) => (
              <div key={event.id} className="flex flex-col sm:flex-row gap-6">
                
                {/* Timeline node marker (Desktop) */}
                <div className="hidden sm:flex flex-col items-center mt-1 w-16 flex-shrink-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-white dark:bg-[#111827] border-2 border-[var(--ib-navy)]/10 dark:border-[var(--ib-navy)]/50 shadow-sm z-10`}>
                    {getActorIcon(event.actorType)}
                  </div>
                </div>

                {/* Event Card */}
                <div className="flex-1 bg-[var(--ib-surface-card)] dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-sm hover:shadow-[var(--ib-shadow-card)] transition-shadow overflow-hidden">
                  
                  {/* Card Header */}
                  <div className="px-5 py-4 border-b border-[var(--ib-navy)]/5 dark:border-white/5 bg-[var(--ib-surface-panel)]/50 dark:bg-[#0D1520]/50 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-[var(--ib-navy)] dark:text-gray-100 flex items-center gap-2">
                        <span className="sm:hidden">{getActorIcon(event.actorType)}</span>
                        {event.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] font-medium">
                        <span className="flex items-center gap-1">
                          <User size={13} className="opacity-70" />
                          {event.actor}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-[var(--ib-navy)]/20 dark:bg-gray-700"></span>
                        <span className="flex items-center gap-1">
                          <FileText size={13} className="opacity-70" />
                          {event.method}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2">
                       <span className="flex items-center gap-1.5 text-xs font-mono text-[var(--ib-ink-muted)] dark:text-gray-400 bg-[var(--ib-surface-page)] dark:bg-gray-800/50 px-2 py-1 rounded-md">
                        <Clock size={12} />
                        {formatDate(event.timestamp)}
                      </span>
                      {event.actorType === "ai" && event.details?.confidence !== undefined && (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide ${getConfidenceColor(event.details.confidence)}`}>
                          {event.details.confidence}% Confidence
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5">
                    {event.context && (
                      <div className="text-sm text-[var(--ib-ink)] dark:text-gray-300 leading-relaxed mb-4">
                        {event.context}
                      </div>
                    )}

                    {/* Extracted Details */}
                    {event.details && Object.keys(event.details).length > 0 && (
                      <div className="bg-[var(--ib-surface-page)] dark:bg-gray-900/50 rounded-xl border border-[var(--ib-navy)]/5 dark:border-gray-800 p-4 mb-4">
                        <p className="text-xs font-semibold text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-2">Event Details</p>
                        <div className="flex flex-col gap-1.5 text-sm font-mono text-[var(--ib-ink)] dark:text-gray-300">
                          {Object.entries(event.details).map(([key, value]) => {
                            if (key === 'confidence') return null; // Already shown in header
                            if (value === null || value === undefined) return null;
                            return (
                              <div key={key} className="flex flex-col sm:flex-row sm:gap-2">
                                <span className="text-[var(--ib-ink-muted)] dark:text-gray-500 sm:w-32">{key.replace('_', ' ')}:</span>
                                <span className="font-medium">{String(value)}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    
                    {/* Diff Viewer (if applicable) */}
                    {event.diff && (
                      <div className="bg-[var(--ib-surface-page)] dark:bg-gray-900/50 rounded-xl border border-[var(--ib-navy)]/5 dark:border-gray-800 p-4">
                        <p className="text-xs font-semibold text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-2">Changes Made</p>
                        <div className="flex items-center gap-4 text-sm font-mono">
                          <div className="flex flex-col">
                            <span className="text-xs text-gray-400 dark:text-gray-500 mb-1">{event.diff.field}</span>
                            <div className="flex items-center gap-3">
                              <span className="px-2 py-1 rounded bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 line-through">
                                {event.diff.old}
                              </span>
                              <span className="text-gray-400">→</span>
                              <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 font-medium">
                                {event.diff.new}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
