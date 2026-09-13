"use client";

import { useState } from "react";
import { Search, Sparkles, AlertCircle, FileText, BarChart3, Clock, Loader2, Download, ChevronRight, ArrowRight } from "lucide-react";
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
import { fetchHistoricalInsights } from "@/lib/api";

const SUGGESTED_QUERIES = [
  {
    title: "Civil Work Delays",
    query: "Why are civil piling and excavation works frequently delayed?",
    icon: <BarChart3 size={18} className="text-blue-500" />
  },
  {
    title: "Mechanical Dependencies",
    query: "Analyze how delays in equipment delivery impacted mechanical erection.",
    icon: <Clock size={18} className="text-orange-500" />
  },
  {
    title: "Supplier Bottlenecks",
    query: "Identify the top 3 suppliers that caused schedule slippage in past projects.",
    icon: <AlertCircle size={18} className="text-red-500" />
  },
  {
    title: "Commissioning Risks",
    query: "What are the common risks during the final commissioning phase?",
    icon: <Sparkles size={18} className="text-teal-500" />
  }
];

export default function HistoricalInsights({ projectId, project }) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [insightData, setInsightData] = useState(null);

  const handleSearch = async (searchQuery = query) => {
    if (!searchQuery.trim()) return;
    setQuery(searchQuery);
    setIsSearching(true);
    setHasSearched(false);
    
    try {
      const data = await fetchHistoricalInsights(projectId, searchQuery);
      setInsightData(data);
    } catch (err) {
      console.error("Failed to fetch historical insights:", err);
      // Fallback for UI testing if backend fails
      setInsightData({
        summary: "Unable to retrieve insights from the backend AI engine at this time. Please verify your connection or try a different query.",
        evidence: [],
        chartData: []
      });
    } finally {
      setIsSearching(false);
      setHasSearched(true);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  const handleDownloadReport = () => {
    const doc = new jsPDF();
    let yPos = 20;
    
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Historical Insight Report", 20, yPos);
    yPos += 10;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Query: ${query}`, 20, yPos);
    yPos += 7;
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, yPos);
    yPos += 15;
    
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
    <div className="w-full h-full flex flex-col bg-gray-50/50 dark:bg-[#0B1120] overflow-y-auto">
      
      {/* ── Header ── */}
      <div className="px-8 pt-10 pb-6 max-w-5xl mx-auto w-full">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 text-xs font-semibold mb-6 shadow-sm">
          <Sparkles size={14} className="text-blue-500" />
          <span>AI Insights Engine</span>
        </div>
        <h2 className="text-3xl font-display font-bold text-gray-900 dark:text-white tracking-tight">
          Ask InfraBridge
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2 text-base max-w-2xl leading-relaxed">
          Query execution patterns, past bottlenecks, and learn from historical delays to keep your current project on track.
        </p>
      </div>

      {/* ── Search Interface ── */}
      <div className={`px-8 transition-all duration-500 ease-out max-w-5xl mx-auto w-full ${hasSearched ? "py-2" : "py-10"}`}>
        <form onSubmit={onSubmit} className="relative group">
          <div className="relative bg-white dark:bg-[#111827] rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex items-center p-2 transition-all focus-within:border-blue-500/50 focus-within:ring-4 focus-within:ring-blue-500/10">
            <div className="pl-4 pr-3 text-gray-400 dark:text-gray-500 flex-shrink-0">
              <Search size={22} strokeWidth={2} />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="E.g., Compare Civil vs. Mechanical delays..."
              className="w-full bg-transparent border-none text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-600 px-2 py-3 text-lg font-medium focus:outline-none"
              disabled={isSearching}
            />
            <button
              type="submit"
              disabled={isSearching || !query.trim()}
              className="
                bg-gray-900 hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100
                text-white 
                font-semibold py-2.5 px-6 rounded-lg whitespace-nowrap 
                transition-all disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 ml-2
              "
            >
              {isSearching ? (
                <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={18} /> Analyzing</span>
              ) : "Generate"}
            </button>
          </div>
        </form>

        {/* Suggested Prompts (Hidden once searched to save space) */}
        {!hasSearched && !isSearching && (
          <div className="mt-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Sparkles size={14} /> Suggested Queries
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SUGGESTED_QUERIES.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSearch(item.query)}
                  className="flex items-start gap-4 p-4 text-left bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl hover:border-gray-300 dark:hover:border-gray-700 hover:shadow-sm transition-all group"
                >
                  <div className="mt-0.5 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 transition-colors">
                    {item.icon}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-200 text-sm mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      "{item.query}"
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-gray-300 dark:text-gray-700 group-hover:text-blue-500 mt-2 transition-colors transform group-hover:translate-x-1" />
                </button>
              ))}
            </div>
          </div>
        )}

        {isSearching && (
          <div className="mt-16 flex flex-col items-center justify-center animate-in fade-in duration-500">
            <Loader2 className="animate-spin text-blue-500 mb-4" size={32} />
            <p className="text-gray-900 dark:text-white font-medium">
              Analyzing historical records...
            </p>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Cross-referencing daily progress reports with baselines.</p>
          </div>
        )}
      </div>

      {/* ── Results Dashboard ── */}
      {hasSearched && !isSearching && insightData && (
        <div className="px-8 pb-16 animate-in fade-in slide-in-from-bottom-8 duration-700 max-w-5xl mx-auto w-full flex flex-col gap-6">
          
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Analysis Results</h3>
            <button
              onClick={handleDownloadReport}
              className="
                flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                text-gray-700 dark:text-gray-200
                bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800
                hover:bg-gray-50 dark:hover:bg-gray-800
                transition-all shadow-sm
              "
            >
              <Download size={16} />
              <span>Export PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* AI Synthesis Card */}
            <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 shadow-sm flex flex-col h-full">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100 dark:border-gray-800">
                <Sparkles size={20} className="text-blue-500" />
                <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                  Executive Synthesis
                </h3>
              </div>
              <div className="prose prose-sm dark:prose-invert max-w-none flex-1">
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {insightData.summary}
                </p>
              </div>
            </div>

            {/* Historical Evidence Sources */}
            <div className="lg:col-span-1 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 shadow-sm flex flex-col h-full">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100 dark:border-gray-800">
                <FileText size={20} className="text-gray-500" />
                <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                  Sources
                </h3>
              </div>
              
              <div className="flex flex-col gap-2 flex-1 overflow-y-auto pr-1">
                {(insightData.evidence || []).map((source) => (
                  <div 
                    key={source.id}
                    className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-sm text-gray-700 dark:text-gray-300 border border-transparent hover:border-gray-200 dark:hover:border-gray-700 transition-colors cursor-default"
                  >
                    <Clock size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <span className="font-medium leading-tight">{source.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Data Visualization Section */}
          <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
              <BarChart3 size={20} className="text-teal-500" />
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                Historical Duration Analysis
              </h3>
            </div>
            
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={insightData.chartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  barSize={40}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150, 150, 150, 0.2)" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B7280', fontSize: 12, fontWeight: 500 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B7280', fontSize: 12, fontWeight: 500 }}
                  />
                  <RechartsTooltip 
                    cursor={{ fill: 'rgba(150, 150, 150, 0.1)' }}
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: '1px solid rgba(150,150,150,0.2)', 
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      backgroundColor: 'var(--ib-surface-card)'
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ paddingTop: '20px' }} 
                    iconType="circle"
                  />
                  <Bar dataKey="planned" name="Planned Duration" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="actual" name="Actual Duration" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}
      
      {hasSearched && !isSearching && (!insightData || !insightData.summary) && (
        <div className="flex flex-col items-center justify-center py-16 animate-in fade-in duration-500">
           <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
             <AlertCircle className="text-gray-400" size={28} />
           </div>
           <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-200">No Insights Found</h3>
           <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-sm text-center">
             We couldn't find relevant historical data matching your query.
           </p>
        </div>
      )}
    </div>
  );
}
