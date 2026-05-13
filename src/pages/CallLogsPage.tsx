// pages/CallLogsPage.tsx
// @ts-nocheck
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed,
  Clock, Mail, MessageCircle, Filter,
  ChevronDown, ChevronLeft, ChevronRight, Plus, Search, X, Mic,
  Calendar,
} from "lucide-react";
import { DateInput } from "../components/ui/AppDatePicker";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { format } from "date-fns";
import { useCall } from "../context/CallContext";
import { useFloatingChat } from "../context/FloatingChatContext";
import { io } from "socket.io-client";
import { API_URL } from "../main";
import { motion, AnimatePresence } from "framer-motion";
import LeadSaleModal from "../components/LeadSaleModalv1";
import { Toaster } from "react-hot-toast";
import TranscriptionSidebar from "../components/TranscriptionSidebar";
import { useSendEmailModal } from "../components/useSendEmailModal";
import { useNavigate } from "react-router-dom";

/* ─── types ──────────────────────────────────────────── */
type CallType   = "all" | "incoming" | "outgoing" | "missed" | "voicemail";
type DateFilter = "all" | "today" | "week" | "month" | "custom";

/* ─── helpers ────────────────────────────────────────── */
const formatDuration = (s: number) =>
  s >= 3600
    ? `${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m`
    : `${Math.floor(s/60)}m ${(s%60).toString().padStart(2,"0")}s`;

const formatDate = (d: string) => {
  const date = new Date(d);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const formatTime = (d: string) =>
  new Date(d).toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" });

const formatFullDate = (d: string) =>
  new Date(d).toLocaleDateString("en-US", { year:"numeric", month:"long", day:"numeric" });

/* ─── Call type meta ─────────────────────────────────── */
function getCallMeta(log: any) {
  const isMissed   = log.type === "missed" || log.status === "no-answer" || log.status === "busy";
  const isVoicemail = log.isVoicemail || log.type === "voicemail";
  const isInbound  = log.direction === "inbound";

  if (isVoicemail)
    return { icon: Mic,          color: "#8B5CF6", bg: "rgba(139,92,246,0.10)", label: "Voicemail",  textColor: "#8B5CF6" };
  if (isMissed)
    return { icon: PhoneMissed,  color: "#EF4444", bg: "rgba(239,68,68,0.10)",  label: "Missed",     textColor: "#EF4444" };
  if (isInbound)
    return { icon: PhoneIncoming, color: "#10B981", bg: "rgba(16,185,129,0.10)", label: "Incoming",  textColor: "#10B981" };
  return   { icon: PhoneOutgoing, color: "#5B5BD6", bg: "rgba(91,91,214,0.10)",  label: "Outgoing",  textColor: "#5B5BD6" };
}

/* ─── Action icon button ─────────────────────────────── */
function ActBtn({ icon: Icon, color, bg, onClick, title }: any) {
  return (
    <motion.button
      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }}
      onClick={e => { e.stopPropagation(); onClick?.(); }}
      title={title}
      style={{
        width: 32, height: 32, borderRadius: 9, border: "none",
        background: bg, color, display: "flex", alignItems: "center",
        justifyContent: "center", cursor: "pointer", flexShrink: 0,
      }}
    >
      <Icon size={14} />
    </motion.button>
  );
}

/* ─── DatePickerDropdown ─────────────────────────────── */
function DatePickerDropdown({ dateFilter, setDateFilter, customStart, setCustomStart, customEnd, setCustomEnd }: any) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const presets: { key: DateFilter; label: string }[] = [
    { key:"all",   label:"All Time"  },
    { key:"today", label:"Today"     },
    { key:"week",  label:"This Week" },
    { key:"month", label:"This Month"},
  ];

  const activeLabel =
    dateFilter === "custom" && customStart && customEnd
      ? `${format(new Date(customStart),"MMM d")} – ${format(new Date(customEnd),"MMM d")}`
      : presets.find(p => p.key === dateFilter)?.label ?? "Custom";

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <motion.button
        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
        onClick={() => setOpen(o => !o)}
        style={{
          display: "flex", alignItems: "center", gap: 7,
          padding: "8px 14px", background: "#fff",
          border: "1px solid rgba(0,0,0,0.10)", borderRadius: 10,
          cursor: "pointer", fontSize: 13, color: "#0D0D12", fontWeight: 600,
          fontFamily: "inherit",
        }}
      >
        <Filter size={13} color="#9E9EAD" />
        {activeLabel}
        <ChevronDown size={12} color="#9E9EAD"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity:0, y:-6, scale:0.97 }} animate={{ opacity:1, y:0, scale:1 }}
            exit={{ opacity:0, y:-6, scale:0.97 }} transition={{ duration:0.14 }}
            style={{
              position: "absolute", top: "calc(100% + 8px)", right: 0, width: 230,
              background: "#fff", borderRadius: 14, border: "1px solid rgba(0,0,0,0.08)",
              boxShadow: "0 12px 36px rgba(0,0,0,0.12)", zIndex: 999, overflow: "hidden",
            }}
          >
            <div style={{ padding: "8px 6px" }}>
              {presets.map(({ key, label }) => (
                <button key={key}
                  onClick={() => { setDateFilter(key); setCustomStart(""); setCustomEnd(""); setOpen(false); }}
                  style={{
                    display: "block", width: "100%", textAlign: "left",
                    padding: "9px 12px", borderRadius: 8, border: "none",
                    cursor: "pointer", fontSize: 13.5, fontFamily: "inherit",
                    fontWeight: dateFilter === key ? 700 : 500,
                    background: dateFilter === key ? "rgba(91,91,214,0.09)" : "transparent",
                    color: dateFilter === key ? "#5B5BD6" : "#0D0D12",
                  }}>
                  {label}
                </button>
              ))}
              <button
                onClick={() => setDateFilter("custom")}
                style={{
                  display: "block", width: "100%", textAlign: "left",
                  padding: "9px 12px", borderRadius: 8, border: "none",
                  cursor: "pointer", fontSize: 13.5, fontFamily: "inherit",
                  fontWeight: dateFilter === "custom" ? 700 : 500,
                  background: dateFilter === "custom" ? "rgba(91,91,214,0.09)" : "transparent",
                  color: dateFilter === "custom" ? "#5B5BD6" : "#0D0D12",
                }}>
                Custom Range
              </button>
            </div>

            <AnimatePresence>
              {dateFilter === "custom" && (
                <motion.div
                  initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }}
                  exit={{ height:0, opacity:0 }}
                  style={{ overflow:"hidden", borderTop:"1px solid rgba(0,0,0,0.07)" }}
                >
                  <div style={{ padding: "12px 14px 10px" }}>
                    {[
                      { label:"Start Date", val:customStart, set:setCustomStart },
                      { label:"End Date",   val:customEnd,   set:setCustomEnd   },
                    ].map(({ label, val, set }) => (
                      <div key={label} style={{ marginBottom: 10 }}>
                        <label style={{ display:"block", fontSize:11, fontWeight:700, color:"#9E9EAD", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>{label}</label>
                        <DateInput value={val} onChange={(v) => set(v)}
                          style={{ width:"100%", boxSizing:"border-box", padding:"8px 10px", borderRadius:8, border:"1px solid rgba(0,0,0,0.10)", background:"#F6F7F9", fontSize:13, color:"#0D0D12", outline:"none", fontFamily:"inherit" }} />
                      </div>
                    ))}
                    <motion.button
                      whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                      onClick={() => { if (customStart && customEnd) setOpen(false); }}
                      disabled={!customStart || !customEnd}
                      style={{
                        width:"100%", padding:"9px", borderRadius:9, border:"none",
                        background: (!customStart||!customEnd) ? "#BBBBC8" : "#5B5BD6",
                        color:"#fff", fontWeight:700, fontSize:13, fontFamily:"inherit",
                        cursor: (!customStart||!customEnd) ? "not-allowed" : "pointer", marginTop:2,
                      }}>
                      Apply Range
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────── */
export default function CallLogsPage() {
  const { openChat }                            = useFloatingChat();
  const { openSendEmailModal, SendEmailModal }  = useSendEmailModal();
  const socketRef                               = useRef<any>(null);
  const { user, token }                         = useAuth();
  const canComposeEmail = user?.role === "ADMIN" || user?.additionalRole?.composeEmail === true;
  const { startCall, resetMissed, missedCount } = useCall();
  const navigate                                = useNavigate();

  const [logs, setLogs]                         = useState<any[]>([]);
  const [filteredLogs, setFilteredLogs]         = useState<any[]>([]);
  const [activeTab, setActiveTab]               = useState<CallType>("all");
  const [dateFilter, setDateFilter]             = useState<DateFilter>("week");
  const [customStart, setCustomStart]           = useState("");
  const [customEnd, setCustomEnd]               = useState("");
  const [loading, setLoading]                   = useState(true);
  const [page, setPage]                         = useState(1);
  const [limit, setLimit]                       = useState(10);
  const [totalPages, setTotalPages]             = useState(1);
  const [selectedLog, setSelectedLog]           = useState<any>(null);
  const [transcript, setTranscript]             = useState<any>(null);
  const [transLoading, setTransLoading]         = useState(false);
  const [showSidebar, setShowSidebar]           = useState(false);
  const [isLeadModalOpen, setIsLeadModalOpen]   = useState(false);
  const [contactName, setContactName]           = useState("");
  const [contactPhone, setContactPhone]         = useState("");
  const [contactInfo, setContactInfo]           = useState<any>(null);
  const [searchQuery, setSearchQuery]           = useState("");
  const [expandedLog, setExpandedLog]           = useState<string | null>(null);

  /* ── Socket ── */
  useEffect(() => { resetMissed(); }, [missedCount]);

  useEffect(() => {
    if (!user?.id || !token) return;
    if (!socketRef.current) {
      socketRef.current = io(API_URL, { path:"/socket.io", transports:["websocket"], auth:{ token } });
      socketRef.current.emit("joinUserRoom", user.id);
    }
    const onNew = (newLog: any) => {
      if (newLog.agent_id !== user.id) return;
      setLogs(prev => {
        if (prev.some(l => l.sessionId === newLog.sessionId || l.callSid === newLog.callSid)) return prev;
        return [newLog, ...prev];
      });
    };
    socketRef.current.on("onCallLogsUpdates", onNew);
    return () => { socketRef.current?.off("onCallLogsUpdates", onNew); };
  }, [user?.id, token]);

  /* ── Fetch ── */
  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("page", String(page));
      params.append("limit", String(limit));
      params.append("tab", activeTab);
      if (dateFilter !== "all") params.append("filter", dateFilter);
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }
      const res = await api.get(`/voice/logs?${params}`, { headers:{ Authorization:`Bearer ${token}` } });
      setLogs(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { setPage(1); }, [activeTab, dateFilter, customStart, customEnd]);
  useEffect(() => { if (token) fetchLogs(); }, [token, page, limit, activeTab, dateFilter, customStart, customEnd]);

  /* ── Client filter + search ── */
  useEffect(() => {
    let f = logs;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      f = f.filter(l =>
        (l.contactName || "").toLowerCase().includes(q) ||
        (l.number || l.from || l.to || "").includes(q)
      );
    }
    setFilteredLogs(f);
  }, [logs, searchQuery]);

  /* ── Lead actions ── */
  const fetchContactInfo = useCallback(async (number: string) => {
    if (!number) return;
    try {
      const { data } = await api.get(`/contacts/lookup?number=${number}`, { headers:{ Authorization:`Bearer ${token}` } });
      setContactInfo({ name: data.callerName, address: data.address || "" });
    } catch { setContactInfo(null); }
  }, [token]);

  const toggleLeadModal = async (name: string, phone: string) => {
    setContactName(name); setContactPhone(phone);
    try {
      const res = await api.post("/voice/leads/phone", { phone });
      if (res.data.leads?.[0]?.id) { navigate("/lead/single/" + res.data.leads[0].id); return; }
      setIsLeadModalOpen(true);
    } catch(e) { console.error(e); }
  };

  /* ── Tab config ── */
  const TABS: { key: CallType; label: string; icon: any; accent: string }[] = [
    { key:"all",       label:"All",       icon: Phone,        accent:"#5B5BD6" },
    { key:"incoming",  label:"Incoming",  icon: PhoneIncoming, accent:"#10B981" },
    { key:"outgoing",  label:"Outgoing",  icon: PhoneOutgoing, accent:"#5B5BD6" },
    { key:"missed",    label:"Missed",    icon: PhoneMissed,   accent:"#EF4444" },
    { key:"voicemail", label:"Voicemail", icon: Mic,           accent:"#8B5CF6" },
  ];

  const counts = {
    all:       logs.length,
    incoming:  logs.filter(l => l.direction==="inbound" && l.type==="connected").length,
    outgoing:  logs.filter(l => l.direction==="outbound").length,
    missed:    logs.filter(l => l.type==="missed").length,
    voicemail: logs.filter(l => l.isVoicemail || l.type==="voicemail").length,
  };

  /* ─────────────────────────────────────────────────────────────────────────── */
  return (
    <>
      <Toaster position="top-right" />

      <div style={{ minHeight:"100vh", background:"#F6F7F9", fontFamily:"'Inter',-apple-system,sans-serif" }}>

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.35 }}
          style={{ background:"#fff", borderBottom:"1px solid rgba(0,0,0,0.07)", padding:"16px 24px" }}
        >
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:14, flexWrap:"wrap" }}>
            {/* Title */}
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:38, height:38, borderRadius:11, background:"rgba(91,91,214,0.10)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Phone size={18} color="#5B5BD6" />
              </div>
              <div>
                <h1 style={{ fontSize:18, fontWeight:800, color:"#0D0D12", margin:0, letterSpacing:"-0.02em" }}>Call History</h1>
                <p style={{ color:"#9E9EAD", fontSize:12, margin:0, fontWeight:500 }}>
                  {filteredLogs.length} call{filteredLogs.length!==1?"s":""} · {activeTab === "all" ? "All Types" : TABS.find(t=>t.key===activeTab)?.label}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              {/* Search */}
              <div style={{ position:"relative" }}>
                <Search size={14} style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", color:"#9E9EAD", pointerEvents:"none" }} />
                <input
                  type="text" placeholder="Search calls…"
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    paddingLeft:32, paddingRight: searchQuery ? 30 : 12,
                    paddingTop:8, paddingBottom:8,
                    border:"1px solid rgba(0,0,0,0.10)", borderRadius:10,
                    fontSize:13, color:"#0D0D12", background:"#F6F7F9",
                    outline:"none", width:210, fontFamily:"inherit", transition:"border 0.15s",
                  }}
                  onFocus={e => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
                  onBlur={e  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")}
                    style={{ position:"absolute", right:9, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", display:"flex", padding:2 }}>
                    <X size={13} color="#9E9EAD" />
                  </button>
                )}
              </div>
              <DatePickerDropdown
                dateFilter={dateFilter} setDateFilter={setDateFilter}
                customStart={customStart} setCustomStart={setCustomStart}
                customEnd={customEnd} setCustomEnd={setCustomEnd}
              />
            </div>
          </div>
        </motion.div>

        {/* ── Tabs ── */}
        <div style={{ background:"#fff", borderBottom:"1px solid rgba(0,0,0,0.07)", padding:"0 24px" }}>
          <div style={{ display:"flex", gap:2, overflowX:"auto" }}>
            {TABS.map(({ key, label, icon:Icon, accent }) => {
              const isActive = activeTab === key;
              const count    = counts[key as keyof typeof counts];
              const isMissed = key === "missed";
              const badgeCount = isMissed && missedCount > 0 ? missedCount : count;

              return (
                <button
                  key={key}
                  onClick={() => { setActiveTab(key as CallType); if (isMissed) resetMissed(); }}
                  style={{
                    display:"flex", alignItems:"center", gap:7,
                    padding:"13px 16px", border:"none", background:"none",
                    cursor:"pointer", fontSize:13.5, fontWeight: isActive ? 700 : 500,
                    color: isActive ? accent : "#9E9EAD",
                    borderBottom: isActive ? `2.5px solid ${accent}` : "2.5px solid transparent",
                    transition:"all 0.15s", marginBottom:-1, whiteSpace:"nowrap",
                    fontFamily:"inherit",
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = "#0D0D12"; }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = "#9E9EAD"; }}
                >
                  <div style={{
                    width:22, height:22, borderRadius:6,
                    background: isActive ? `${accent}18` : "transparent",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    transition:"background 0.15s",
                  }}>
                    <Icon size={13} color={isActive ? accent : "currentColor"} />
                  </div>
                  {label}
                  {count > 0 && (
                    <span style={{
                      fontSize:10.5, fontWeight:700, padding:"1px 7px", borderRadius:20,
                      minWidth:20, textAlign:"center",
                      background: isActive
                        ? `${accent}18`
                        : (isMissed && missedCount > 0 ? "#FEE2E2" : "rgba(0,0,0,0.06)"),
                      color: isActive
                        ? accent
                        : (isMissed && missedCount > 0 ? "#DC2626" : "#9E9EAD"),
                    }}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Content ── */}
        <div style={{ padding:"20px 24px" }}>
          {loading ? (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"80px 0", gap:12 }}>
              <div style={{ width:36, height:36, borderRadius:"50%", border:"3px solid rgba(91,91,214,0.15)", borderTopColor:"#5B5BD6", animation:"spin 0.7s linear infinite" }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <span style={{ color:"#9E9EAD", fontSize:13 }}>Loading calls…</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <motion.div
              initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
              style={{ textAlign:"center", padding:"80px 0" }}
            >
              <div style={{ width:56, height:56, borderRadius:16, background:"rgba(91,91,214,0.08)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
                <Phone size={24} color="#5B5BD6" />
              </div>
              <p style={{ color:"#0D0D12", fontWeight:700, fontSize:15, margin:"0 0 6px" }}>No calls found</p>
              <p style={{ color:"#9E9EAD", fontSize:13, margin:0 }}>Try adjusting your filters or date range</p>
            </motion.div>
          ) : (
            <>
              <motion.div
                initial="hidden" animate="visible"
                variants={{ hidden:{ opacity:1 }, visible:{ opacity:1, transition:{ staggerChildren:0.05 } } }}
                style={{ display:"flex", flexDirection:"column", gap:8 }}
              >
                <AnimatePresence mode="popLayout">
                  {filteredLogs.map((log, index) => {
                    const name     = log.contactName || "Unknown Caller";
                    const phone    = log.number || log.from || log.to;
                    const meta     = getCallMeta(log);
                    const logKey   = log.sessionId || log.callSid || String(index);
                    const isExpanded = expandedLog === logKey;
                    const isMissed = meta.label === "Missed";
                    const CallIcon = meta.icon;

                    return (
                      <motion.div
                        key={logKey}
                        initial={{ opacity:0, y:10, scale:0.99 }}
                        animate={{ opacity:1, y:0, scale:1 }}
                        exit={{ opacity:0, x:-16 }}
                        transition={{ type:"spring", stiffness:180, damping:22 }}
                        layout
                        style={{
                          background:"#fff", borderRadius:14,
                          border:`1px solid ${isExpanded ? "rgba(91,91,214,0.18)" : "rgba(0,0,0,0.07)"}`,
                          overflow:"hidden", transition:"border-color 0.15s, box-shadow 0.15s",
                        }}
                        onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 3px 16px rgba(0,0,0,0.07)")}
                        onMouseLeave={e => (e.currentTarget.style.boxShadow = "none")}
                      >
                        {/* ── Main Row ── */}
                        <div
                          style={{ display:"flex", alignItems:"center", gap:14, padding:"13px 16px", cursor:"pointer" }}
                          onClick={() => setExpandedLog(isExpanded ? null : logKey)}
                        >
                          {/* Call-type icon tile */}
                          <div style={{
                            width:42, height:42, borderRadius:12, flexShrink:0,
                            background: meta.bg,
                            display:"flex", alignItems:"center", justifyContent:"center",
                          }}>
                            <CallIcon size={19} color={meta.color} />
                          </div>

                          {/* Info */}
                          <div style={{ flex:1, minWidth:0 }}>
                            {/* Name row */}
                            <div style={{ display:"flex", alignItems:"center", gap:7 }}>
                              <span style={{
                                fontSize:14, fontWeight:700, letterSpacing:"-0.01em",
                                color: isMissed ? "#EF4444" : "#0D0D12",
                                overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
                              }}>
                                {name}
                              </span>
                              {log.isBlocked && (
                                <span style={{ fontSize:10.5, background:"#FEE2E2", color:"#DC2626", padding:"1px 7px", borderRadius:20, fontWeight:700, flexShrink:0 }}>Blocked</span>
                              )}
                            </div>
                            {/* Meta row */}
                            <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:3, flexWrap:"wrap" }}>
                              {phone && (
                                <span style={{ fontSize:12, color:"#9E9EAD", fontFamily:"monospace, monospace" }}>{phone}</span>
                              )}
                              {phone && <span style={{ color:"rgba(0,0,0,0.15)", fontSize:11 }}>·</span>}
                              <span style={{ fontSize:12, color:"#9E9EAD" }}>
                                {formatDate(log.startTime)}, {formatTime(log.startTime)}
                              </span>
                              {log.duration > 0 && (
                                <>
                                  <span style={{ color:"rgba(0,0,0,0.15)", fontSize:11 }}>·</span>
                                  <span style={{ fontSize:12, color:"#9E9EAD", display:"flex", alignItems:"center", gap:3 }}>
                                    <Clock size={10} />{formatDuration(log.duration)}
                                  </span>
                                </>
                              )}
                            </div>
                            {/* Voicemail transcription preview */}
                            {log.isVoicemail && log.transcription && (
                              <p style={{
                                fontSize:12, color:"#8B5CF6", margin:"5px 0 0",
                                fontStyle:"italic", lineHeight:1.4,
                                overflow:"hidden", display:"-webkit-box",
                                WebkitLineClamp:1, WebkitBoxOrient:"vertical",
                              }}>
                                "{log.transcription.slice(0,90)}{log.transcription.length>90?"…":""}"
                              </p>
                            )}
                          </div>

                          {/* Actions */}
                          <div style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0 }} onClick={e => e.stopPropagation()}>
                            <ActBtn icon={Phone}         color="#5B5BD6" bg="rgba(91,91,214,0.10)"   onClick={() => startCall(phone)}                      title="Call back"  />
                            <ActBtn icon={MessageCircle} color="#10B981" bg="rgba(16,185,129,0.10)"  onClick={() => openChat(phone, log.contactName)}       title="Send SMS"   />
                            {canComposeEmail && (
                              <ActBtn icon={Mail} color="#F59E0B" bg="rgba(245,158,11,0.10)" onClick={() => openSendEmailModal(["customer"])} title="Send Email" />
                            )}
                            <ActBtn icon={Plus}          color="#8B5CF6" bg="rgba(139,92,246,0.10)"  onClick={() => toggleLeadModal(log.contactName,phone)} title="Add Lead"   />
                            <div style={{ width:26, height:26, display:"flex", alignItems:"center", justifyContent:"center", color:"#C8C8D4", transform: isExpanded?"rotate(180deg)":"none", transition:"transform 0.22s", marginLeft:2 }}>
                              <ChevronDown size={14} />
                            </div>
                          </div>
                        </div>

                        {/* ── Expanded Panel ── */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }}
                              exit={{ height:0, opacity:0 }} transition={{ duration:0.22 }}
                              style={{ overflow:"hidden" }}
                            >
                              <div style={{ borderTop:"1px solid rgba(0,0,0,0.06)", background:"#FAFAFA", padding:"14px 20px" }}>
                                {/* Detail grid */}
                                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(130px, 1fr))", gap:"10px 20px" }}>
                                  {[
                                    { label:"Phone",     value: phone || "—" },
                                    { label:"Direction", value: log.direction==="inbound" ? "Incoming" : "Outgoing" },
                                    { label:"Type",      value: meta.label },
                                    { label:"Duration",  value: log.duration>0 ? formatDuration(log.duration) : "—" },
                                    { label:"Date",      value: formatFullDate(log.startTime) },
                                    { label:"Time",      value: formatTime(log.startTime) },
                                  ].map(({ label, value }) => (
                                    <div key={label}>
                                      <div style={{ fontSize:10.5, color:"#9E9EAD", fontWeight:700, marginBottom:3, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</div>
                                      <div style={{ fontSize:13, color:"#0D0D12", fontWeight:600 }}>{value}</div>
                                    </div>
                                  ))}
                                </div>

                                {/* Voicemail transcription full — only for voicemails */}
                                {log.isVoicemail && log.transcription && (
                                  <div style={{ marginTop:14 }}>
                                    <div style={{ fontSize:10.5, color:"#8B5CF6", fontWeight:700, marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em", display:"flex", alignItems:"center", gap:5 }}>
                                      <Mic size={11} /> Transcription
                                    </div>
                                    <p style={{ margin:0, fontSize:13, color:"#6B6B7B", fontStyle:"italic", lineHeight:1.65, background:"rgba(139,92,246,0.05)", borderRadius:9, padding:"10px 14px", border:"1px solid rgba(139,92,246,0.12)" }}>
                                      "{log.transcription}"
                                    </p>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {/* ── Pagination ── */}
              {totalPages > 1 && (
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:20, flexWrap:"wrap", gap:12 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:12.5, color:"#9E9EAD", fontWeight:600 }}>Rows per page:</span>
                    <select value={limit} onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}
                      style={{ padding:"5px 10px", borderRadius:8, border:"1px solid rgba(0,0,0,0.10)", background:"#fff", fontSize:13, color:"#0D0D12", cursor:"pointer", outline:"none" }}>
                      {[10,20,50,100].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <motion.button whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
                      disabled={page===1}
                      onClick={() => setPage(p => Math.max(p-1,1))}
                      style={{ width:32, height:32, borderRadius:8, border:"1px solid rgba(0,0,0,0.10)", background:"#fff", display:"flex", alignItems:"center", justifyContent:"center", cursor: page===1?"not-allowed":"pointer", opacity: page===1?0.4:1 }}>
                      <ChevronLeft size={15} />
                    </motion.button>
                    <span style={{ padding:"4px 14px", borderRadius:8, background:"#5B5BD6", color:"#fff", fontSize:13, fontWeight:700 }}>{page}</span>
                    <span style={{ fontSize:13, color:"#9E9EAD" }}>of {totalPages}</span>
                    <motion.button whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
                      disabled={page===totalPages}
                      onClick={() => setPage(p => Math.min(p+1,totalPages))}
                      style={{ width:32, height:32, borderRadius:8, border:"1px solid rgba(0,0,0,0.10)", background:"#fff", display:"flex", alignItems:"center", justifyContent:"center", cursor: page===totalPages?"not-allowed":"pointer", opacity: page===totalPages?0.4:1 }}>
                      <ChevronRight size={15} />
                    </motion.button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      <LeadSaleModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        customerName={contactName}
        customerNumber={contactPhone}
        contactInfo={contactInfo}
        fetchContactInfo={fetchContactInfo}
      />
      <TranscriptionSidebar
        isOpen={showSidebar}
        onClose={() => { setShowSidebar(false); setTranscript(null); setSelectedLog(null); }}
        transcript={transcript}
        recordingUrl={selectedLog ? `${API_URL}/voice/play-recording?recordingUrl=${encodeURIComponent(selectedLog.recordingUrl)}` : ""}
        loading={transLoading}
      />
      {SendEmailModal}
    </>
  );
}
