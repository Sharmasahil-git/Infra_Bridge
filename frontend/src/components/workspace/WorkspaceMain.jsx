"use client";

import { useState, useEffect } from "react";
import { Plus, Eye, CheckCircle2, FileText, X, Table2, ArrowRight } from "lucide-react";

import { createProject, uploadBaseline, analyzeScheduleFile } from "@/lib/api";

export default function WorkspaceMain({ onProjectSubmit }) {
  const [fileSelected, setFileSelected] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState({ headers: [], sample_data: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showPreview) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [showPreview]);

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileSelected(e.target.files[0]);
    }
  };

  const handlePreview = async () => {
    if (!fileSelected) return;
    try {
      // Pass 0 as dummy project_id for analysis
      const res = await analyzeScheduleFile(0, fileSelected);
      setPreviewData({ headers: res.headers, sample_data: res.sample_data });
      setShowPreview(true);
    } catch (err) {
      console.error("Preview failed:", err);
      alert("Failed to analyze file: " + err.message);
    }
  };

  const handleClosePreview = () => {
    setShowPreview(false);
  };

  const handleSubmit = async () => {
    if (!fileSelected) return;
    setIsSubmitting(true);
    try {
      const projectName = fileSelected.name.split('.')[0] || "New Project";
      const project = await createProject(projectName);
      await uploadBaseline(project.id, fileSelected);
      onProjectSubmit(); // trigger reload
      setFileSelected(null);
      setShowPreview(false);
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Failed to upload schedule: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    setFileSelected(null);
    setShowPreview(false);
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
                  <p className="text-xs text-[var(--ib-ink-subtle)] mt-1">{(fileSelected.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
                <button onClick={handleClear} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4 w-full">
                <button
                  onClick={handlePreview}
                  className="
                    flex-1 py-3 px-4 rounded-xl font-medium flex items-center justify-center gap-2
                    text-[var(--ib-navy)] dark:text-gray-300
                    bg-white dark:bg-[#222]
                    border border-[var(--ib-navy)]/15 dark:border-white/10
                    hover:border-[var(--ib-teal)] dark:hover:border-white/30
                    hover:bg-[var(--ib-surface-page)]
                    transition-all
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-teal)]
                  "
                >
                  <Eye size={16} />
                  Preview
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="
                    flex-1 py-3 px-4 rounded-xl font-semibold text-white flex justify-center items-center gap-2
                    bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)]
                    disabled:opacity-50 disabled:cursor-not-allowed
                    shadow-[0_4px_12px_rgba(240,122,32,0.25)]
                    transition-all
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] focus-visible:ring-offset-2
                  "
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Submit Project
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

        </div>
      </div>

      {/* ═══════════════════ PREVIEW MODAL ═══════════════════ */}
      {showPreview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="File preview"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm"
            onClick={handleClosePreview}
            style={{ animation: "fadeIn 0.2s ease-out" }}
          />

          {/* Modal */}
          <div
            className="
              relative z-10 w-full max-w-4xl max-h-[85vh]
              bg-white dark:bg-[#111827]
              rounded-2xl shadow-2xl
              border border-[var(--ib-navy)]/10 dark:border-white/10
              flex flex-col overflow-hidden
            "
            style={{ animation: "fadeSlideUp 0.25s ease-out" }}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ib-navy)]/8 dark:border-white/8 bg-[var(--ib-surface-panel)] dark:bg-[#0D1520] flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[var(--ib-teal)]/10 rounded-lg">
                  <Table2 size={18} className="text-[var(--ib-teal)]" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base text-[var(--ib-navy)] dark:text-white">
                    File Preview
                  </h3>
                  <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                    {fileSelected?.name}
                  </p>
                </div>
              </div>
              <button
                onClick={handleClosePreview}
                className="p-2 rounded-lg text-[var(--ib-ink-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                aria-label="Close preview"
              >
                <X size={18} />
              </button>
            </div>

            {/* Verification banner */}
            <div className="mx-6 mt-4 mb-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3.5 text-sm text-green-800 dark:text-green-300 flex items-center gap-3 flex-shrink-0">
              <CheckCircle2 size={18} className="text-green-600 dark:text-green-400 flex-shrink-0" />
              <p>Schedule analyzed successfully! Found <strong>{previewData.headers.length} columns</strong>. Please verify the sample data below before submitting.</p>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <table className="w-full text-left">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[var(--ib-surface-panel)] dark:bg-[#0D1520] border-b border-[var(--ib-navy)]/8 dark:border-white/8">
                    {previewData.headers.map((header, idx) => (
                      <th key={idx} className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
                  {previewData.sample_data.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-[var(--ib-teal-light)]/50 dark:hover:bg-white/[0.03] transition-colors duration-150"
                    >
                      {previewData.headers.map((header, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap">
                          {row[header]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modal footer */}
            <div className="px-6 py-4 border-t border-[var(--ib-navy)]/8 dark:border-white/8 bg-[var(--ib-surface-panel)]/50 dark:bg-[#0D1520]/50 flex items-center justify-between flex-shrink-0">
              <p className="text-xs text-[var(--ib-ink-subtle)]">
                Showing top {previewData.sample_data.length} sample rows
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleClosePreview}
                  className="
                    px-5 py-2.5 rounded-xl text-sm font-medium
                    text-[var(--ib-ink-muted)] dark:text-gray-300
                    bg-white dark:bg-[#222]
                    border border-[var(--ib-navy)]/15 dark:border-white/10
                    hover:border-[var(--ib-teal)] hover:bg-[var(--ib-surface-page)]
                    transition-all
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-teal)]
                  "
                >
                  Close
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="
                    px-6 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center gap-2
                    bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)]
                    disabled:opacity-50 disabled:cursor-not-allowed
                    shadow-[0_4px_12px_rgba(240,122,32,0.25)]
                    transition-all
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] focus-visible:ring-offset-2
                  "
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Submit Project
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
