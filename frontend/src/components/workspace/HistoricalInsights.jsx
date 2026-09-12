"use client";

import { useState } from "react";
import { Search, Sparkles, AlertCircle, FileText, BarChart3, Clock, Loader2, Download } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { jsPDF } from "jspdf";

export default function HistoricalInsights({ projectId, project }) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [insightData, setInsightData] = useState(null);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setIsSearching(true);
    setHasSearched(false);
    
    // Simulate API call
    setTimeout(() => {
      setIsSearching(false);
      setHasSearched(true);
    }, 2500);
  };

  const handleDownloadReport = () => {
    const doc = new jsPDF();
    let yPos = 20;
    
    // Title
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Historical Insight Report", 20, yPos);
    yPos += 10;
    
    // Query & Date
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Query: ${query}`, 20, yPos);
    yPos += 7;
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, yPos);
    yPos += 15;
    
    // AI Summary
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("--- AI SUMMARY ---", 20, yPos);
    yPos += 8;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    if (!insightData) return;
    const summaryLines = doc.splitTextToSize(insightData.summary || "", 170);
    doc.text(summaryLines, 20, yPos);
    yPos += (summaryLines.length * 5) + 10;
    
    // Evidence
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("--- HISTORICAL EVIDENCE SOURCES ---", 20, yPos);
    yPos += 8;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    (insightData.evidence || []).forEach((e) => {
      doc.text(`- ${e.label}`, 20, yPos);
      yPos += 7;
    });
    yPos += 5;
    
    // Data Analysis
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("--- DATA ANALYSIS (Planned vs Actual Days) ---", 20, yPos);
    yPos += 8;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    (insightData.chartData || []).forEach((d) => {
      doc.text(`${d.name}: Planned = ${d.planned}, Actual = ${d.actual}`, 20, yPos);
      yPos += 7;
    });
    
    doc.save(`historical_insight_${new Date().getTime()}.pdf`);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[var(--ib-surface-page)] overflow-y-auto">
      {/* ── Header ── */}
      <div className="px-8 pt-8 pb-4">
        <h2 className="text-2xl font-display font-bold text-[var(--ib-navy)] dark:text-white flex items-center gap-2">
          <Sparkles className="text-[var(--ib-accent)]" size={24} />
          Historical Insights
        </h2>
        <p className="text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mt-1">
          Query historical project execution patterns and past bottlenecks.
        </p>
      </div>

      {/* ── Search Interface ── */}
      <div className={`px-8 transition-all duration-500 ease-in-out ${hasSearched ? "py-4" : "py-24"}`}>
        <form onSubmit={handleSearch} className="max-w-3xl mx-auto relative group">
          {/* Subtle background glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-[var(--ib-accent)] to-[var(--ib-teal)] rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500" />
          
          <div className="relative bg-white dark:bg-[#1A1A1A] rounded-2xl shadow-sm flex items-center p-2 border border-[var(--ib-navy)]/10 dark:border-white/10">
            <div className="pl-4 text-[var(--ib-accent)] flex-shrink-0 animate-pulse">
              <Sparkles size={24} />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about past projects... (e.g., Why is Civil Piling usually delayed?)"
              className="w-full bg-transparent border-none text-[var(--ib-navy)] dark:text-white placeholder:text-[var(--ib-ink-subtle)] px-4 py-3 sm:py-4 text-base sm:text-lg focus:outline-none"
              disabled={isSearching}
            />
            <button
              type="submit"
              disabled={isSearching || !query.trim()}
              className="
                bg-[var(--ib-navy)] dark:bg-white text-white dark:text-[var(--ib-navy)] 
                hover:bg-[var(--ib-navy-hover)] dark:hover:bg-gray-200 
                font-semibold py-2.5 px-6 rounded-xl whitespace-nowrap 
                transition-colors disabled:opacity-50 flex-shrink-0 mr-1
              "
            >
              {isSearching ? "Searching..." : "Generate Insight"}
            </button>
          </div>
        </form>

        {isSearching && (
          <div className="mt-8 flex flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="w-12 h-12 bg-white dark:bg-[#1A1A1A] rounded-full shadow-md flex items-center justify-center mb-4">
              <Loader2 className="animate-spin text-[var(--ib-accent)]" size={24} />
            </div>
            <p className="text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] font-medium animate-pulse">
              Gemini is analyzing historical DailyProgressReport records...
            </p>
          </div>
        )}
      </div>

      {/* ── Results Dashboard ── */}
      {hasSearched && !isSearching && insightData && (
        <div className="px-8 pb-12 animate-in fade-in slide-in-from-bottom-8 duration-700 max-w-5xl mx-auto w-full flex flex-col gap-6">
          
          {/* AI Summary Card */}
          <div className="bg-white dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-[var(--ib-accent)]/10 rounded-xl text-[var(--ib-accent)] flex-shrink-0">
                  <Sparkles size={24} />
                </div>
                <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white">
                  AI Summary
                </h3>
              </div>
              <button
                onClick={handleDownloadReport}
                className="
                  flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium
                  text-[var(--ib-navy)] dark:text-gray-300
                  bg-[var(--ib-teal-light)] dark:bg-white/5
                  hover:bg-[var(--ib-teal)]/20 dark:hover:bg-white/10
                  transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-teal)]
                "
              >
                <Download size={16} />
                <span className="hidden sm:inline">Download Report</span>
              </button>
            </div>
            <div className="pl-0 sm:pl-[60px]">
              <div className="text-[var(--ib-ink)] dark:text-gray-300 leading-relaxed space-y-3 whitespace-pre-wrap">
                {insightData.summary}
              </div>
            </div>
          </div>

          {/* Data Visualization Section */}
          <div className="bg-white dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-[var(--ib-teal)]/10 rounded-xl text-[var(--ib-teal)] flex-shrink-0">
                <BarChart3 size={20} />
              </div>
              <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white">
                Historical Duration Analysis: Planned vs. Actual
              </h3>
            </div>
            
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={insightData.chartData}
                  margin={{ top: 20, right: 30, left: 0, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150, 150, 150, 0.2)" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ib-ink-muted)', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ib-ink-muted)', fontSize: 12 }}
                    dx={-10}
                    label={{ value: 'Days', angle: -90, position: 'insideLeft', fill: 'var(--ib-ink-muted)', dy: 40 }}
                  />
                  <RechartsTooltip 
                    cursor={{ fill: 'rgba(150, 150, 150, 0.1)' }}
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: 'none', 
                      boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                      backgroundColor: 'var(--ib-surface-panel)',
                      color: 'var(--ib-ink)'
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ paddingTop: '20px' }} 
                    iconType="circle"
                  />
                  <Bar dataKey="planned" name="Planned Duration" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  <Bar dataKey="actual" name="Actual Duration" fill="#F97316" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Historical Evidence / Source Table */}
          <div className="bg-white dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-gray-500/10 rounded-xl text-gray-500 flex-shrink-0">
                <FileText size={20} />
              </div>
              <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white">
                Historical Evidence Sources
              </h3>
            </div>
            
            <p className="text-[var(--ib-ink-subtle)] text-sm mb-4">
              The AI synthesized this response based on the following past project records:
            </p>
            
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {(insightData.evidence || []).map((source) => (
                <div 
                  key={source.id}
                  className="flex items-center gap-2 px-3.5 py-2 bg-[var(--ib-surface-page)] dark:bg-[#111111] border border-[var(--ib-navy)]/5 dark:border-white/5 rounded-lg text-sm text-[var(--ib-ink)] dark:text-gray-300 hover:border-[var(--ib-teal)]/50 transition-colors cursor-default"
                >
                  <Clock size={14} className="text-[var(--ib-ink-subtle)]" />
                  {source.label}
                </div>
              ))}
            </div>
          </div>

        </div>
      )}
      
      {hasSearched && !isSearching && !insightData && (
        <div className="flex flex-col items-center justify-center py-16 animate-in fade-in duration-700">
           <div className="w-16 h-16 bg-gray-100 dark:bg-[#1A1A1A] rounded-full flex items-center justify-center mb-4">
             <AlertCircle className="text-gray-400" size={32} />
           </div>
           <h3 className="text-lg font-semibold text-[var(--ib-navy)] dark:text-gray-200">No Historical Insights Found</h3>
           <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-sm text-center">
             We couldn't find any relevant historical data matching your query.
           </p>
        </div>
      )}
    </div>
  );
}
