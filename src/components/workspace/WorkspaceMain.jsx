"use client";

import { useState } from "react";
import { Plus, UploadCloud, Eye, CheckCircle2, FileText, X } from "lucide-react";

export default function WorkspaceMain({ onProjectSubmit }) {
  const [fileSelected, setFileSelected] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mock file selection
  const handleFileSelect = (e) => {
    // In a real app, e.target.files[0]
    setFileSelected({ name: "Q3_Baseline_Schedule_v2.xer", size: "2.4 MB" });
    setPreviewMode(false);
  };

  const handlePreview = () => {
    setPreviewMode(true);
  };

  const handleSubmit = () => {
    setIsSubmitting(true);
    // Simulate API delay
    setTimeout(() => {
      onProjectSubmit(`Project ${Math.floor(Math.random() * 1000)}`);
      setFileSelected(null);
      setPreviewMode(false);
      setIsSubmitting(false);
    }, 800);
  };

  const handleClear = () => {
    setFileSelected(null);
    setPreviewMode(false);
  };

  return (
    <main className="flex-1 h-full bg-white dark:bg-[#0A0A0A] relative overflow-y-auto flex flex-col">
      <div className="max-w-4xl w-full mx-auto p-8 sm:p-12 mt-10">

        <div className="mb-10 text-center">
          <h1 className="text-3xl font-display font-bold text-[var(--ib-navy)] dark:text-white mb-3">
            Upload Baseline Schedule
          </h1>
          <p className="text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] text-lg">
            Add your Primavera P6 or MS Project file to initialize a new project workspace.
          </p>
        </div>

        {/* ── Upload Widget ── */}
        <div className="w-full bg-[var(--ib-surface-page)] dark:bg-[#111] border-2 border-dashed border-[var(--ib-teal)]/30 dark:border-[var(--ib-teal)]/20 rounded-3xl p-10 sm:p-16 transition-all duration-300 relative overflow-hidden group">

          {/* Subtle background glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--ib-teal)]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

          {!fileSelected ? (
            <div className="flex flex-col items-center text-center relative z-10">
              <div className="w-20 h-20 bg-white dark:bg-[#1A1A1A] shadow-md rounded-full flex items-center justify-center mb-6 group-hover:scale-110 group-hover:shadow-[var(--ib-shadow-card-hover)] transition-all duration-300">
                <Plus size={36} className="text-[var(--ib-teal)]" />
              </div>
              <h3 className="text-xl font-semibold text-[var(--ib-navy)] dark:text-gray-200 mb-2">
                Drag & Drop or Click to Upload
              </h3>
              <p className="text-sm text-[var(--ib-ink-subtle)] max-w-sm mb-8">
                Supported formats: .xls, .csv (Max size: 50MB)
              </p>

              <label className="relative inline-flex cursor-pointer items-center justify-center rounded-full bg-[var(--ib-navy)] dark:bg-white px-8 py-3.5 text-sm font-semibold text-white dark:text-[var(--ib-navy)] hover:bg-[var(--ib-navy-hover)] dark:hover:bg-gray-100 transition-colors shadow-sm focus-within:ring-2 focus-within:ring-[var(--ib-accent)] focus-within:ring-offset-2">
                <span>Select File</span>
                <input type="file" className="sr-only" onChange={handleFileSelect} />
              </label>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center relative z-10 w-full max-w-md mx-auto">

              {/* Selected File Card */}
              <div className="w-full bg-white dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-2xl p-5 mb-8 flex items-start gap-4 text-left shadow-sm">
                <div className="p-3 bg-[var(--ib-teal)]/10 text-[var(--ib-teal)] rounded-xl">
                  <FileText size={24} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <h4 className="font-semibold text-[var(--ib-ink)] dark:text-gray-200 truncate">{fileSelected.name}</h4>
                  <p className="text-xs text-[var(--ib-ink-subtle)] mt-1">{fileSelected.size}</p>
                </div>
                <button onClick={handleClear} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              {previewMode && (
                <div className="w-full bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-8 text-sm text-green-800 dark:text-green-300 flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-green-600 dark:text-green-400 flex-shrink-0" />
                  <p className="text-left">Schedule verified! Contains 1,204 activities across 14 WBS levels. Ready for import.</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-4 w-full">
                <button
                  onClick={handlePreview}
                  disabled={previewMode}
                  className="flex-1 py-3 px-4 rounded-xl font-medium text-[var(--ib-navy)] dark:text-gray-300 bg-white dark:bg-[#222] border border-[var(--ib-navy)]/15 dark:border-white/10 hover:border-[var(--ib-teal)] dark:hover:border-white/30 hover:bg-[var(--ib-surface-page)] disabled:opacity-50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-teal)]"
                >
                  {previewMode ? "Previewed" : "Preview"}
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !previewMode}
                  className="flex-1 py-3 px-4 rounded-xl font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_12px_rgba(240,122,32,0.25)] transition-all flex justify-center items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] focus-visible:ring-offset-2"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "Submit Project"
                  )}
                </button>
              </div>

            </div>
          )}

        </div>
      </div>
    </main>
  );
}
