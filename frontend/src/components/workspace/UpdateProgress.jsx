"use client";

import { useState, useEffect } from "react";
import {
  UploadCloud,
  Mic,
  Bot,
  FileText,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  PenLine,
  MicOff,
  Send,
  ChevronRight,
  Zap,
  XCircle,
} from "lucide-react";

import { extractProgressFromFile, extractProgressFromText, saveBulkProgress, fetchActivities } from "@/lib/api";
import RejectedResolutionView from "@/components/workspace/RejectedResolutionView";

const HIGH_CONFIDENCE_THRESHOLD = 85;

/* ─── AI Chat mock messages ─────────────────────────────────────────────────── */
const INITIAL_CHAT = [
  {
    role: "assistant",
    text: "Hi! I'm your InfraBridge AI assistant. Ask me about project progress, delays, or upload a report and I'll extract the data automatically.",
  },
];

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function UpdateProgress({ projectId }) {
  /* panel state */
  const [activePanel, setActivePanel] = useState(null); // "upload" | "voice" | "chat"

  /* upload flow */
  const [uploadFile, setUploadFile] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [tableData, setTableData] = useState([]);
  const [extracted, setExtracted] = useState(false);

  /* voice */
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");

  /* chat */
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT);
  const [chatInput, setChatInput] = useState("");

  /* ── upload handlers ── */
  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadFile(e.target.files[0]);
    }
  };
  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleExtract = async () => {
    if (!uploadFile) return;
    setIsExtracting(true);
    try {
      const response = await extractProgressFromFile(projectId, uploadFile);
      const itemsWithUid = (response.items || []).map((item, idx) => ({
        ...item,
        uid: item.uid || `${item.id}-${idx}`,
        discipline: item.discipline || "Civil",
        source_text: item.source_text || `Daily site report log: "${item.task}" - reported ${item.progress}% complete.`
      }));
      setTableData(itemsWithUid);
      setExtracted(true);
      setActivePanel(null);
    } catch (err) {
      console.error(err);
      alert("Failed to extract progress: " + err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleLoadSampleData = () => {
    const samples = [
      {
        id: "CV-101",
        uid: "sample-1",
        task: "Foundation Excavation & Piling",
        discipline: "Civil",
        start: "2024-05-01",
        end: "2024-05-25",
        progress: 90,
        confidence: 92,
        source_text: "Daily site report log: 'Piling excavation completed 90% along pier grid lines A to D.'",
      },
      {
        id: "ME-204",
        uid: "sample-2",
        task: "Chilled Water Pipe Spool Installation",
        discipline: "Mechanical",
        start: "2024-05-15",
        end: "2024-06-10",
        progress: 45,
        confidence: 58,
        source_text: "Site memo: 'Piping contractor completed 45% of chilled water riser spool run on Level 2.'",
      },
      {
        id: "EL-308",
        uid: "sample-3",
        task: "Main Switchgear Busduct Cable Pulling",
        discipline: "Electrical",
        start: "2024-05-20",
        end: "2024-06-15",
        progress: 35,
        confidence: 62,
        source_text: "Electrical progress note: 'Crews pulled feeder cables for main switchgear board, reaching 35% installation.'",
      },
    ];
    setTableData(samples);
    setExtracted(true);
    setActivePanel(null);
  };

  const [saveBanner, setSaveBanner] = useState(null);

  const handleSaveAll = async (itemsToSave) => {
    if (!itemsToSave || itemsToSave.length === 0) {
      alert("No approved updates to save. Review manual items or check auto-updates.");
      return;
    }
    try {
      const res = await saveBulkProgress(projectId, itemsToSave);
      setSaveBanner({
        count: itemsToSave.length,
        message: res?.message || `Successfully saved ${itemsToSave.length} progress updates to the project!`
      });
    } catch (err) {
      alert("Failed to save progress: " + err.message);
    }
  };

  /* ── voice handler ── */
  const toggleRecording = () => {
    if (!isRecording) {
      setIsRecording(true);
      setVoiceNote("");
      // Simulate transcript after 3s
      setTimeout(() => {
        setIsRecording(false);
        setVoiceNote(
          "Pile driving is approximately 78% complete. Steel erection delayed by 2 weeks due to supplier issues. MEP mechanical on schedule."
        );
      }, 3000);
    } else {
      setIsRecording(false);
    }
  };

  /* ── chat handler ── */
  const handleChatSend = async () => {
    if (!chatInput.trim()) return;
    const currentInput = chatInput;
    const userMsg = { role: "user", text: currentInput };
    
    // Add user message immediately
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    
    // Add temporary thinking message
    const tempId = Date.now();
    setChatMessages((prev) => [...prev, { id: tempId, role: "assistant", text: "Thinking...", isTyping: true }]);

    try {
      const response = await extractProgressFromText(projectId, currentInput);
      
      // Remove thinking message
      setChatMessages((prev) => prev.filter(msg => msg.id !== tempId));

      const replyMsg = {
        role: "assistant",
        text: response.message
      };
      
      const manualItem = {
        uid: `chat-${Date.now()}`,
        id: response.matched_activity_id,
        task: response.matched_activity_description || "Unknown Task",
        discipline: response.extracted_discipline || "General",
        start: response.extracted_start,
        end: response.extracted_end,
        progress: response.extracted_progress ?? 0,
        confidence: Math.round(response.confidence_score * 100),
        source_text: `Chat Input: "${currentInput}"`
      };

      // If low confidence, do NOT push to tableData automatically
      if (response.confidence_score <= 0.8) {
        replyMsg.manualItem = manualItem;
      } else {
        // High confidence: push directly to table data
        setTableData(prev => {
          // ensure we don't add duplicate uids, though unlikely with Date.now()
          return [...prev, manualItem];
        });
        setExtracted(true);
      }
      
      setChatMessages((prev) => [...prev, replyMsg]);

    } catch (err) {
      // Remove thinking message
      setChatMessages((prev) => prev.filter(msg => msg.id !== tempId));
      setChatMessages((prev) => [...prev, { role: "assistant", text: `Error: ${err.message || "Failed to process chat update."}` }]);
    }
  };

  const handleManualReview = (manualItem) => {
    setTableData(prev => [...prev, manualItem]);
    setExtracted(true);
    setActivePanel(null); // Return to main table view
  };

  /* ── empty state ── */
  if (!extracted && !isExtracting) {
    return (
      <Layout
        activePanel={activePanel}
        setActivePanel={setActivePanel}
        uploadFile={uploadFile}
        setUploadFile={setUploadFile}
        handleFileSelect={handleFileSelect}
        handleDrop={handleDrop}
        handleExtract={handleExtract}
        isExtracting={isExtracting}
        isRecording={isRecording}
        toggleRecording={toggleRecording}
        voiceNote={voiceNote}
        chatMessages={chatMessages}
        chatInput={chatInput}
        setChatInput={setChatInput}
        handleChatSend={handleChatSend}
        handleManualReview={handleManualReview}
      >
        <EmptyState onUpload={() => setActivePanel("upload")} onLoadSample={handleLoadSampleData} />
      </Layout>
    );
  }

  /* ── loading state ── */
  if (isExtracting) {
    return (
      <Layout
        activePanel={activePanel}
        setActivePanel={setActivePanel}
        uploadFile={uploadFile}
        setUploadFile={setUploadFile}
        handleFileSelect={handleFileSelect}
        handleDrop={handleDrop}
        handleExtract={handleExtract}
        isExtracting={isExtracting}
        isRecording={isRecording}
        toggleRecording={toggleRecording}
        voiceNote={voiceNote}
        chatMessages={chatMessages}
        chatInput={chatInput}
        setChatInput={setChatInput}
        handleChatSend={handleChatSend}
        handleManualReview={handleManualReview}
      >
        <ExtractingState />
      </Layout>
    );
  }

  /* ── data table state ── */
  return (
    <Layout
      activePanel={activePanel}
      setActivePanel={setActivePanel}
      uploadFile={uploadFile}
      setUploadFile={setUploadFile}
      handleFileSelect={handleFileSelect}
      handleDrop={handleDrop}
      handleExtract={handleExtract}
      isExtracting={isExtracting}
      isRecording={isRecording}
      toggleRecording={toggleRecording}
      voiceNote={voiceNote}
      chatMessages={chatMessages}
      chatInput={chatInput}
      setChatInput={setChatInput}
      handleChatSend={handleChatSend}
      handleManualReview={handleManualReview}
    >
      <ProgressTable
        data={tableData}
        projectId={projectId}
        onSave={handleSaveAll}
        saveBanner={saveBanner}
        onDataChange={setTableData}
      />
    </Layout>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Outer layout — action panel + main area                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */
function Layout({
  children,
  activePanel,
  setActivePanel,
  uploadFile,
  setUploadFile,
  handleFileSelect,
  handleDrop,
  handleExtract,
  isExtracting,
  isRecording,
  toggleRecording,
  voiceNote,
  chatMessages,
  chatInput,
  setChatInput,
  handleChatSend,
  handleManualReview,
}) {
  const tools = [
    { key: "upload", icon: UploadCloud, label: "Upload Files", desc: "Reports & documents" },
    { key: "voice", icon: Mic, label: "Voice Note", desc: "Record progress update" },
    { key: "chat", icon: Bot, label: "AI Assistant", desc: "Chat to update progress" },
  ];

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Left Action Panel ── */}
      <aside className="w-[72px] flex-shrink-0 bg-white dark:bg-[#111827] border-r border-[var(--ib-navy)]/8 dark:border-white/8 flex flex-col items-center py-6 gap-3 z-10">
        {tools.map(({ key, icon: Icon, label }) => {
          const isActive = activePanel === key;
          return (
            <button
              key={key}
              onClick={() => setActivePanel(isActive ? null : key)}
              title={label}
              className={`
                relative flex flex-col items-center justify-center w-12 h-12 rounded-xl
                transition-all duration-200 group
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]
                ${isActive
                  ? "bg-[var(--ib-accent)] text-white shadow-[var(--ib-shadow-btn)]"
                  : "text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white"
                }
              `}
            >
              <Icon size={20} />
              {/* Tooltip */}
              <span className="absolute left-full ml-3 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--ib-navy)] dark:bg-white text-white dark:text-[var(--ib-navy)] whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50 shadow-lg">
                {label}
              </span>
            </button>
          );
        })}
      </aside>

      {/* ── Slide-out expanded panel ── */}
      {activePanel && (
        <div
          className="w-80 flex-shrink-0 bg-white dark:bg-[#111827] border-r border-[var(--ib-navy)]/8 dark:border-white/8 flex flex-col overflow-hidden"
          style={{ animation: "fadeSlideUp 0.2s ease-out" }}
        >
          {/* Panel header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--ib-navy)]/8 dark:border-white/8 bg-[var(--ib-surface-panel)] dark:bg-[#0D1520]">
            <span className="font-display font-semibold text-sm text-[var(--ib-navy)] dark:text-white">
              {activePanel === "upload" && "Upload Files"}
              {activePanel === "voice" && "Voice Note"}
              {activePanel === "chat" && "AI Assistant"}
            </span>
            <button
              onClick={() => setActivePanel(null)}
              className="p-1.5 rounded-lg text-[var(--ib-ink-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <X size={15} />
            </button>
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto p-4">
            {activePanel === "upload" && (
              <UploadPanel
                uploadFile={uploadFile}
                setUploadFile={setUploadFile}
                handleFileSelect={handleFileSelect}
                handleDrop={handleDrop}
                handleExtract={handleExtract}
                isExtracting={isExtracting}
              />
            )}
            {activePanel === "voice" && (
              <VoicePanel
                isRecording={isRecording}
                toggleRecording={toggleRecording}
                voiceNote={voiceNote}
              />
            )}
            {activePanel === "chat" && (
              <ChatPanel
                messages={chatMessages}
                input={chatInput}
                setInput={setChatInput}
                onSend={handleChatSend}
                onManualReview={handleManualReview}
              />
            )}
          </div>
        </div>
      )}

      {/* ── Main content area ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden bg-[var(--ib-surface-page)] dark:bg-[#0A0A0A]">
        {children}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Upload Panel                                                              */
/* ═══════════════════════════════════════════════════════════════════════════ */
function UploadPanel({ uploadFile, setUploadFile, handleFileSelect, handleDrop, handleExtract, isExtracting }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
        Upload your progress report, site photos, or documents. The AI will extract and match progress against your baseline.
      </p>

      {!uploadFile ? (
        <label
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-[var(--ib-teal)]/30 dark:border-[var(--ib-teal)]/20 rounded-2xl p-8 cursor-pointer hover:border-[var(--ib-accent)]/50 hover:bg-[var(--ib-teal-light)]/30 dark:hover:bg-white/3 transition-all text-center"
        >
          <div className="w-12 h-12 bg-[var(--ib-teal-light)] dark:bg-[var(--ib-accent)]/10 rounded-xl flex items-center justify-center">
            <UploadCloud size={22} className="text-[var(--ib-accent)]" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--ib-navy)] dark:text-white">Drop file here</p>
            <p className="text-xs text-[var(--ib-ink-subtle)] mt-0.5">or click to browse</p>
          </div>
          <span className="text-[10px] text-[var(--ib-ink-subtle)]">PDF, XLSX, XER, CSV · Max 50MB</span>
          <input type="file" className="sr-only" onChange={handleFileSelect} />
        </label>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="bg-[var(--ib-surface-page)] dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-xl p-3 flex items-center gap-3">
            <div className="p-2 bg-[var(--ib-teal)]/10 rounded-lg">
              <FileText size={18} className="text-[var(--ib-teal)]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200 truncate">{uploadFile.name}</p>
              <p className="text-[10px] text-[var(--ib-ink-subtle)]">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <button
              onClick={() => setUploadFile(null)}
              className="p-1 text-gray-400 hover:text-red-500 rounded-md transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <button
            onClick={handleExtract}
            disabled={isExtracting}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] disabled:opacity-60 shadow-[0_4px_12px_rgba(240,122,32,0.25)] transition-all flex items-center justify-center gap-2"
          >
            {isExtracting ? (
              <><Loader2 size={15} className="animate-spin" /> Extracting…</>
            ) : (
              <><Sparkles size={15} /> Extract with AI</>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Voice Panel                                                               */
/* ═══════════════════════════════════════════════════════════════════════════ */
function VoicePanel({ isRecording, toggleRecording, voiceNote }) {
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] text-center">
        Record a voice note about site progress. The AI will transcribe and apply updates.
      </p>

      <button
        onClick={toggleRecording}
        className={`
          w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300
          focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--ib-accent)]/40
          ${isRecording
            ? "bg-red-500 shadow-[0_0_0_8px_rgba(239,68,68,0.2)] animate-pulse"
            : "bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] shadow-[var(--ib-shadow-btn)]"
          }
        `}
      >
        {isRecording ? (
          <MicOff size={28} className="text-white" />
        ) : (
          <Mic size={28} className="text-white" />
        )}
      </button>

      <p className="text-xs font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
        {isRecording ? "Recording… tap to stop" : voiceNote ? "Recording complete" : "Tap to start recording"}
      </p>

      {voiceNote && (
        <div className="w-full bg-[var(--ib-surface-page)] dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-xl p-3">
          <p className="text-[10px] font-semibold text-[var(--ib-ink-muted)] uppercase tracking-wider mb-1.5">Transcript</p>
          <p className="text-xs text-[var(--ib-ink)] dark:text-gray-300 leading-relaxed">{voiceNote}</p>
          <button className="mt-3 w-full py-2 rounded-lg text-xs font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] transition-colors flex items-center justify-center gap-1.5">
            <CheckCircle2 size={13} /> Apply to Progress
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Chat Panel                                                                */
/* ═══════════════════════════════════════════════════════════════════════════ */
function ChatPanel({ messages, input, setInput, onSend, onManualReview }) {
  return (
    <div className="flex flex-col h-full gap-3" style={{ minHeight: "360px" }}>
      {/* Messages */}
      <div className="flex-1 flex flex-col gap-2.5 overflow-y-auto">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`
                max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed
                ${msg.role === "user"
                  ? "bg-[var(--ib-accent)] text-white rounded-br-sm"
                  : "bg-[var(--ib-surface-panel)] dark:bg-[#1A1A1A] text-[var(--ib-ink)] dark:text-gray-200 border border-[var(--ib-navy)]/8 dark:border-white/8 rounded-bl-sm"
                }
              `}
            >
              {msg.text}
              {msg.manualItem && (
                 <button 
                   onClick={() => onManualReview(msg.manualItem)}
                   className="mt-2 w-full py-1.5 rounded-lg text-[11px] font-semibold text-white bg-[var(--ib-navy)] hover:bg-[var(--ib-navy)]/80 transition-colors shadow-sm"
                 >
                   Review Manually
                 </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 border-t border-[var(--ib-navy)]/8 dark:border-white/8 pt-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSend()}
          placeholder="Type a progress update…"
          className="flex-1 bg-[var(--ib-surface-page)] dark:bg-[#1A1A1A] border border-[var(--ib-navy)]/10 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-[var(--ib-ink)] dark:text-gray-200 placeholder:text-[var(--ib-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--ib-accent)]"
        />
        <button
          onClick={onSend}
          className="w-8 h-8 rounded-xl bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] text-white flex items-center justify-center transition-colors flex-shrink-0"
        >
          <Send size={13} />
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Empty State                                                               */
/* ═══════════════════════════════════════════════════════════════════════════ */
function EmptyState({ onUpload, onLoadSample }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] px-6 text-center">
      <div className="w-20 h-20 rounded-2xl bg-[var(--ib-teal-light)] dark:bg-[var(--ib-accent)]/10 flex items-center justify-center mb-6">
        <UploadCloud size={36} className="text-[var(--ib-accent)]" />
      </div>
      <h2 className="font-display font-semibold text-xl text-[var(--ib-navy)] dark:text-white mb-2">
        No Progress Data Yet
      </h2>
      <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] max-w-sm mb-8">
        Upload a progress report and the AI will automatically extract and match activities against your baseline schedule.
      </p>
      <div className="flex items-center gap-3 flex-wrap justify-center">
        <button
          onClick={onUpload}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] shadow-[var(--ib-shadow-btn)] transition-all"
        >
          <UploadCloud size={16} /> Upload Progress Report
        </button>
        {onLoadSample && (
          <button
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-[var(--ib-navy)] dark:text-white bg-white dark:bg-[#1f2937] border border-[var(--ib-navy)]/15 dark:border-white/15 hover:bg-gray-50 dark:hover:bg-white/5 transition-all shadow-xs"
          >
            <Sparkles size={16} className="text-[var(--ib-accent)]" /> Quick Demo with Sample Data
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  AI Extracting State                                                       */
/* ═══════════════════════════════════════════════════════════════════════════ */
function ExtractingState() {
  const steps = [
    "Parsing document structure…",
    "Extracting activity data…",
    "Matching against baseline schedule…",
    "Computing confidence scores…",
  ];
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 550);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] px-6 text-center gap-6">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-4 border-[var(--ib-accent)]/20 animate-ping" />
        <div className="absolute inset-0 rounded-full border-4 border-t-[var(--ib-accent)] border-[var(--ib-accent)]/10 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles size={28} className="text-[var(--ib-accent)]" />
        </div>
      </div>
      <div>
        <h2 className="font-display font-semibold text-xl text-[var(--ib-navy)] dark:text-white mb-2">
          AI Extracting Progress
        </h2>
        <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
          {steps[step]}
        </p>
      </div>
      <div className="flex flex-col gap-2 w-full max-w-xs">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
              i < step ? "bg-emerald-500" : i === step ? "bg-[var(--ib-accent)]" : "bg-[var(--ib-navy)]/10 dark:bg-white/10"
            }`}>
              {i < step && <CheckCircle2 size={10} className="text-white" />}
              {i === step && <Loader2 size={10} className="text-white animate-spin" />}
            </div>
            <span className={`text-xs transition-colors duration-300 ${
              i <= step
                ? "text-[var(--ib-ink)] dark:text-gray-200 font-medium"
                : "text-[var(--ib-ink-subtle)]"
            }`}>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Progress Table                                                            */
/* ═══════════════════════════════════════════════════════════════════════════ */
function ProgressTable({ data, projectId, onSave, saveBanner, onDataChange }) {
  const [currentData, setCurrentData] = useState(data);
  const [manualRows, setManualRows] = useState([]);
  const [rejectedRows, setRejectedRows] = useState([]);
  const [filterType, setFilterType] = useState("all"); // "all" | "auto" | "manual" | "rejected"
  const [reviewRow, setReviewRow] = useState(null);
  const [resolvingRow, setResolvingRow] = useState(null);
  const [scheduleActivities, setScheduleActivities] = useState([]);
  const [toastMsg, setToastMsg] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setCurrentData(data);
  }, [data]);

  // Load baseline schedule activities for matching
  useEffect(() => {
    let isMounted = true;
    const loadSchedule = async () => {
      if (!projectId) return;
      try {
        const grouped = await fetchActivities(projectId);
        const flatActs = [];
        for (const [disc, acts] of Object.entries(grouped || {})) {
          (acts || []).forEach((a) => {
            flatActs.push({
              id: a.id,
              activity_id: a.activity_id,
              task: a.description,
              description: a.description,
              start: a.planned_start,
              end: a.planned_end,
              planned_start: a.planned_start,
              planned_end: a.planned_end,
              duration: a.baseline_duration ? `${a.baseline_duration} days` : "-",
              baseline_duration: a.baseline_duration,
              cumulative_progress: a.cumulative_progress ?? 0,
              status: a.status || "Planned",
              discipline: disc,
            });
          });
        }
        if (isMounted && flatActs.length > 0) {
          setScheduleActivities(flatActs);
        }
      } catch (e) {
        console.warn("Could not fetch baseline activities", e);
      }
    };
    loadSchedule();
    return () => {
      isMounted = false;
    };
  }, [projectId]);

  // Fallback activities across disciplines if no baseline file has been uploaded yet
  const effectiveScheduleActivities = (scheduleActivities.length > 0)
    ? scheduleActivities
    : [
        { id: 101, activity_id: "CV-101", task: "Foundation Excavation & Piling", description: "Foundation Excavation & Piling", discipline: "Civil", start: "2024-05-01", end: "2024-05-25", baseline_duration: 25, cumulative_progress: 80, status: "In Progress" },
        { id: 102, activity_id: "CV-102", task: "Subgrade Compaction & Soil Stabilization", description: "Subgrade Compaction & Soil Stabilization", discipline: "Civil", start: "2024-05-15", end: "2024-06-05", baseline_duration: 21, cumulative_progress: 30, status: "In Progress" },
        { id: 103, activity_id: "CV-103", task: "Concrete Pier Cap Pouring", description: "Concrete Pier Cap Pouring", discipline: "Civil", start: "2024-06-01", end: "2024-06-20", baseline_duration: 19, cumulative_progress: 0, status: "Planned" },
        { id: 201, activity_id: "ME-201", task: "Chilled Water Primary Piping Loop", description: "Chilled Water Primary Piping Loop", discipline: "Mechanical", start: "2024-05-10", end: "2024-06-12", baseline_duration: 33, cumulative_progress: 40, status: "In Progress" },
        { id: 202, activity_id: "ME-202", task: "Air Handling Unit (AHU) Duct Installation", description: "Air Handling Unit (AHU) Duct Installation", discipline: "Mechanical", start: "2024-05-25", end: "2024-06-30", baseline_duration: 36, cumulative_progress: 15, status: "Planned" },
        { id: 301, activity_id: "EL-301", task: "Substation 11kV Feeder Cable Routing", description: "Substation 11kV Feeder Cable Routing", discipline: "Electrical", start: "2024-05-12", end: "2024-06-08", baseline_duration: 27, cumulative_progress: 60, status: "In Progress" },
        { id: 302, activity_id: "EL-302", task: "Transformer Bay Secondary Busbar Connection", description: "Transformer Bay Secondary Busbar Connection", discipline: "Electrical", start: "2024-06-02", end: "2024-06-24", baseline_duration: 22, cumulative_progress: 10, status: "Planned" },
      ];

  // Resolution Action 1: Match to existing schedule activity
  const handleResolveMatch = (rejectedRowItem, matchedAct) => {
    const rowKey = rejectedRowItem.uid || rejectedRowItem.id;
    setRejectedRows((prev) => prev.filter((k) => k !== rowKey));
    setManualRows((prev) => [...new Set([...prev, rowKey])]);

    const updated = currentData.map((r) => {
      const rk = r.uid || r.id;
      if (rk === rowKey) {
        return {
          ...r,
          id: matchedAct.activity_id || matchedAct.id,
          task: matchedAct.task || matchedAct.description,
          discipline: matchedAct.discipline || r.discipline,
          confidence: 95,
        };
      }
      return r;
    });

    setCurrentData(updated);
    if (onDataChange) onDataChange(updated);
    setResolvingRow(null);
    setFilterType("all");
    setToastMsg({
      type: "match",
      message: `Discrepancy resolved: Successfully mapped report line to ${matchedAct.activity_id || matchedAct.id} (${matchedAct.task || matchedAct.description}).`,
    });
  };

  // Resolution Action 2: Add new activity & map
  const handleResolveNewActivity = (rejectedRowItem, newAct) => {
    const rowKey = rejectedRowItem.uid || rejectedRowItem.id;
    setScheduleActivities((prev) => [...prev, newAct]);
    setRejectedRows((prev) => prev.filter((k) => k !== rowKey));
    setManualRows((prev) => [...new Set([...prev, rowKey])]);

    const updated = currentData.map((r) => {
      const rk = r.uid || r.id;
      if (rk === rowKey) {
        return {
          ...r,
          id: newAct.activity_id,
          task: newAct.description || newAct.task,
          start: newAct.planned_start || r.start,
          end: newAct.planned_end || r.end,
          progress: newAct.cumulative_progress ?? r.progress,
          discipline: newAct.discipline || r.discipline,
          confidence: 100,
        };
      }
      return r;
    });

    setCurrentData(updated);
    if (onDataChange) onDataChange(updated);
    setResolvingRow(null);
    setFilterType("all");
    setToastMsg({
      type: "create",
      message: `Brand new activity ${newAct.activity_id} created under ${newAct.discipline} and mapped to this report line.`,
    });
  };

  // If navigating to detail view to resolve discrepancy:
  if (resolvingRow) {
    return (
      <RejectedResolutionView
        projectId={projectId}
        rejectedRow={resolvingRow}
        scheduleActivities={effectiveScheduleActivities}
        onBack={() => setResolvingRow(null)}
        onResolveMatch={handleResolveMatch}
        onResolveNewActivity={handleResolveNewActivity}
      />
    );
  }

  const rejectedCount = currentData.filter((r) => rejectedRows.includes(r.uid || r.id)).length;
  const autoCount = currentData.filter(
    (r) => r.confidence >= HIGH_CONFIDENCE_THRESHOLD && !rejectedRows.includes(r.uid || r.id)
  ).length;
  const manualCount = currentData.filter(
    (r) =>
      r.confidence < HIGH_CONFIDENCE_THRESHOLD &&
      !rejectedRows.includes(r.uid || r.id) &&
      !manualRows.includes(r.uid || r.id)
  ).length;

  const approvedItems = currentData.filter((row) => {
    const rowKey = row.uid || row.id;
    if (rejectedRows.includes(rowKey)) return false;
    const isHigh = row.confidence >= HIGH_CONFIDENCE_THRESHOLD;
    return isHigh || manualRows.includes(rowKey);
  });

  const filteredData = currentData.filter((row) => {
    const rowKey = row.uid || row.id;
    const isRejected = rejectedRows.includes(rowKey);
    const isHigh = row.confidence >= HIGH_CONFIDENCE_THRESHOLD;

    if (filterType === "rejected") return isRejected;
    if (filterType === "auto") return isHigh && !isRejected;
    if (filterType === "manual") return !isHigh && !isRejected;
    return true;
  });

  const handleFilterClick = (type) => {
    setFilterType((prev) => (prev === type ? "all" : type));
  };

  return (
    <div className="p-5 sm:p-8 max-w-[1400px] mx-auto w-full relative">
      {/* Toast Notification after resolution */}
      {toastMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/40 flex items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-sky-900 dark:text-sky-200">
                {toastMsg.message}
              </h4>
              <p className="text-xs text-sky-700 dark:text-sky-400 mt-0.5">
                The discrepancy has been resolved and the activity update is now approved for saving.
              </p>
            </div>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="text-sky-600 dark:text-sky-400 hover:text-sky-800 p-1 rounded"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Banner when saved */}
      {saveBanner && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                {saveBanner.message}
              </h4>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                Baseline activities updated in database. You can now view the latest progress KPIs and charts in the <strong>Analytics Dashboard</strong> tab!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-xl sm:text-2xl text-[var(--ib-navy)] dark:text-white mb-1">
            Progress Update
          </h2>
          <p className="text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
            AI-extracted progress matched against your baseline schedule.
          </p>
        </div>
        {/* Actions & Filters */}
        <div className="flex flex-col sm:items-end gap-3">
          <button
            onClick={async () => {
              if (approvedItems.length === 0) {
                alert("No approved updates to save. Review manual items or check auto-updates.");
                return;
              }
              setIsSaving(true);
              await onSave(approvedItems);
              setIsSaving(false);
            }}
            disabled={isSaving || approvedItems.length === 0}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] disabled:opacity-50 shadow-[0_4px_12px_rgba(240,122,32,0.25)] transition-all"
          >
            {isSaving ? "Saving..." : `Save All Updates (${approvedItems.length})`} <ChevronRight size={14} />
          </button>

          {/* Button Group with Auto, Manual, and Rejected */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => handleFilterClick("auto")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filterType === "auto"
                  ? "bg-emerald-100 dark:bg-emerald-900/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300"
                  : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
              }`}
            >
              <Zap size={11} /> {autoCount} Auto-update
            </button>
            <button
              onClick={() => handleFilterClick("manual")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filterType === "manual"
                  ? "bg-amber-100 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                  : "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40 hover:bg-amber-100 dark:hover:bg-amber-900/30"
              }`}
            >
              <PenLine size={11} /> {manualCount} Manual review
            </button>
            <button
              onClick={() => handleFilterClick("rejected")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filterType === "rejected"
                  ? "bg-rose-100 dark:bg-rose-900/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300"
                  : "bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40 hover:bg-rose-100 dark:hover:bg-rose-900/30"
              }`}
            >
              <XCircle size={11} /> {rejectedCount} Rejected
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[var(--ib-surface-card)] dark:bg-[#111827] rounded-2xl border border-[var(--ib-navy)]/8 dark:border-white/8 shadow-[var(--ib-shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left" style={{ minWidth: "860px" }}>
            <thead>
              <tr className="bg-[var(--ib-surface-panel)] dark:bg-[#0D1520] border-b border-[var(--ib-navy)]/8 dark:border-white/8">
                {["Task ID", "Task Name", "Start Date", "End Date", "Progress", "Confidence Match", "Status / Action"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ib-navy)]/5 dark:divide-white/5">
              {filteredData.map((row, idx) => {
                const isHigh = row.confidence >= HIGH_CONFIDENCE_THRESHOLD;
                const rowKey = row.uid || `${row.id}-${idx}`;
                const isManualDone = manualRows.includes(rowKey);
                const isRejected = rejectedRows.includes(rowKey);

                return (
                  <tr
                    key={rowKey}
                    onClick={() => {
                      if (isRejected) setResolvingRow(row);
                    }}
                    className={`transition-colors duration-150 ${
                      isRejected
                        ? "cursor-pointer bg-rose-500/[0.04] dark:bg-rose-500/[0.08] hover:bg-rose-500/[0.1] dark:hover:bg-rose-500/[0.15]"
                        : "hover:bg-[var(--ib-teal-light)]/40 dark:hover:bg-white/[0.025]"
                    }`}
                  >
                    {/* Task ID */}
                    <td className="px-5 py-4 text-sm font-mono font-medium text-[var(--ib-accent)]">
                      {row.id}
                    </td>
                    {/* Task Name */}
                    <td className="px-5 py-4 text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200 max-w-[220px]">
                      <div className="line-clamp-2">{row.task}</div>
                      {row.discipline && (
                        <span className="inline-block mt-0.5 text-[10px] uppercase font-semibold text-[var(--ib-ink-subtle)] bg-[var(--ib-navy)]/5 dark:bg-white/5 px-1.5 py-0.5 rounded">
                          {row.discipline}
                        </span>
                      )}
                    </td>
                    {/* Start Date */}
                    <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                      {row.start || "-"}
                    </td>
                    {/* End Date */}
                    <td className="px-5 py-4 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] whitespace-nowrap tabular-nums">
                      {row.end || "-"}
                    </td>
                    {/* Progress bar */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5 min-w-[100px]">
                        <div className="flex-1 h-1.5 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--ib-accent)] to-[#FFB347] transition-all duration-700"
                            style={{ width: `${row.progress}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-[var(--ib-ink)] dark:text-gray-300 tabular-nums w-8 text-right">
                          {row.progress}%
                        </span>
                      </div>
                    </td>
                    {/* Confidence */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              isHigh
                                ? "bg-gradient-to-r from-emerald-400 to-emerald-500"
                                : "bg-gradient-to-r from-amber-400 to-amber-500"
                            }`}
                            style={{ width: `${row.confidence}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            isHigh
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {row.confidence}%
                        </span>
                      </div>
                    </td>
                    {/* Status / Action — conditional */}
                    <td className="px-5 py-4">
                      {isHigh ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                          <Zap size={11} /> Auto-update
                        </span>
                      ) : isManualDone ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-900/20 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800/40">
                          <CheckCircle2 size={11} /> Accepted
                        </span>
                      ) : isRejected ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setResolvingRow(row);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors shadow-xs"
                          title="Click to resolve discrepancy"
                        >
                          <XCircle size={12} /> Resolve Discrepancy
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setReviewRow(row);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                        >
                          <PenLine size={11} /> Update Manually
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-8 text-center text-sm text-[var(--ib-ink-subtle)]">
                    {filterType === "rejected"
                      ? "No rejected activities currently. Items rejected during manual review will appear here."
                      : "No activities match the current filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table footer */}
        <div className="px-5 py-3 bg-[var(--ib-surface-panel)]/50 dark:bg-[#0D1520]/50 border-t border-[var(--ib-navy)]/5 dark:border-white/5 flex items-center justify-between flex-wrap gap-2">
          <p className="text-xs text-[var(--ib-ink-subtle)]">
            {filteredData.length} activities · Confidence threshold: {HIGH_CONFIDENCE_THRESHOLD}%
          </p>
          {rejectedCount > 0 && filterType !== "rejected" && (
            <button
              onClick={() => setFilterType("rejected")}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
            >
              <XCircle size={12} /> View {rejectedCount} rejected {rejectedCount === 1 ? "activity" : "activities"} awaiting resolution
            </button>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {reviewRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="bg-white dark:bg-[#1A1A1A] rounded-2xl shadow-xl max-w-lg w-full border border-[var(--ib-navy)]/10 dark:border-white/10 overflow-hidden"
            style={{ animation: "fadeSlideUp 0.2s ease-out" }}
          >
            <div className="px-6 py-4 border-b border-[var(--ib-navy)]/10 dark:border-white/10 flex items-center justify-between bg-[var(--ib-surface-panel)] dark:bg-[#0D1520]">
              <h3 className="font-display font-semibold text-lg text-[var(--ib-navy)] dark:text-white">
                Manual Review
              </h3>
              <button
                onClick={() => setReviewRow(null)}
                className="p-1.5 rounded-lg text-[var(--ib-ink-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                    Task ID
                  </p>
                  <p className="font-mono text-sm font-medium text-[var(--ib-accent)]">
                    {reviewRow.id}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                    Confidence
                  </p>
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    {reviewRow.confidence}%
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                    Task Name
                  </p>
                  <p className="text-sm font-medium text-[var(--ib-ink)] dark:text-gray-200">
                    {reviewRow.task}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                    Actual Start Date
                  </p>
                  <input
                    type="date"
                    value={reviewRow.start || ""}
                    onChange={(e) => setReviewRow({ ...reviewRow, start: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-[var(--ib-navy)]/20 dark:border-white/20 rounded-lg bg-transparent text-[var(--ib-ink)] dark:text-gray-300 focus:ring-1 focus:ring-[var(--ib-accent)] outline-none transition-colors"
                  />
                </div>
                <div>
                  <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                    Actual End Date
                  </p>
                  <input
                    type="date"
                    value={reviewRow.end || ""}
                    onChange={(e) => setReviewRow({ ...reviewRow, end: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-[var(--ib-navy)]/20 dark:border-white/20 rounded-lg bg-transparent text-[var(--ib-ink)] dark:text-gray-300 focus:ring-1 focus:ring-[var(--ib-accent)] outline-none transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-[var(--ib-ink-subtle)] uppercase tracking-wider mb-1">
                    Extracted Progress
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="flex-1 h-2 bg-[var(--ib-navy)]/10 dark:bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${reviewRow.progress}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-[var(--ib-ink)] dark:text-gray-300">
                      {reviewRow.progress}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Exact source report line preview in manual review */}
              {reviewRow.source_text && (
                <div className="p-3 bg-gray-50 dark:bg-[#111827] rounded-xl border border-[var(--ib-navy)]/10 dark:border-white/10">
                  <p className="text-[10px] uppercase font-semibold text-[var(--ib-ink-subtle)] mb-1">
                    Report Extract
                  </p>
                  <p className="text-xs italic text-[var(--ib-ink-muted)] dark:text-gray-300">
                    "{reviewRow.source_text}"
                  </p>
                </div>
              )}

              <div className="bg-amber-50 dark:bg-amber-900/10 p-3 rounded-xl border border-amber-200 dark:border-amber-800/30 flex gap-3 mt-4">
                <AlertTriangle
                  size={18}
                  className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
                />
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  The extracted progress has a low confidence match ({reviewRow.confidence}%). You can accept this update, or reject it to resolve discrepancies in the "Rejected" tab.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[var(--ib-navy)]/10 dark:border-white/10 bg-gray-50 dark:bg-[#111111] flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  const rowKey = reviewRow.uid || reviewRow.id;
                  setRejectedRows((prev) => [...new Set([...prev, rowKey])]);
                  setReviewRow(null);
                  setFilterType("rejected");
                }}
                className="px-4 py-2 rounded-xl text-sm font-medium text-red-600 bg-white dark:bg-[#1A1A1A] border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shadow-sm"
              >
                Reject Update
              </button>
              <button
                onClick={() => {
                  const rowKey = reviewRow.uid || reviewRow.id;
                  setManualRows((prev) => [...new Set([...prev, rowKey])]);
                  
                  const updated = currentData.map((r) => {
                    const rk = r.uid || r.id;
                    if (rk === rowKey) {
                      return { ...r, start: reviewRow.start, end: reviewRow.end };
                    }
                    return r;
                  });
                  setCurrentData(updated);
                  if (onDataChange) onDataChange(updated);
                  
                  setReviewRow(null);
                }}
                className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm flex items-center gap-2"
              >
                <CheckCircle2 size={16} /> Accept Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

