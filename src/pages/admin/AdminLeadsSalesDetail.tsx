//@ts-nocheck
import React, { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Phone, Pencil, Trash2, Calendar,
  ChevronDown, Mail, PhoneMissed, PhoneIncoming,
  PhoneOutgoing, ClipboardList, BadgeCheck, AlertTriangle,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast, Toaster } from "react-hot-toast";
import LeadSaleSidebar from "../../components/leads/LeadSaleSidebar";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import Select from "react-select";

/* ─── shared styles ─────────────────────────────────── */
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
};

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  padding: "9px 12px", borderRadius: 9,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9", fontSize: 13,
  color: "#0D0D12", outline: "none",
  fontFamily: "inherit", transition: "border-color 0.15s",
};

const labelSt: React.CSSProperties = {
  display: "block", fontSize: 11, fontWeight: 700,
  color: "#9E9EAD", marginBottom: 5, letterSpacing: "0.05em",
  textTransform: "uppercase",
};

const thStyle: React.CSSProperties = {
  padding: "11px 14px", fontSize: 10.5, fontWeight: 800,
  color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.06em",
  textAlign: "left", background: "#FAFAFC",
  borderBottom: "1px solid rgba(0,0,0,0.06)", whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "11px 14px", fontSize: 13,
  color: "#0D0D12", borderBottom: "1px solid rgba(0,0,0,0.045)",
  verticalAlign: "middle",
};

/* ─── react-select styles ────────────────────────────── */
const selectStyles = {
  control: (p: any, s: any) => ({
    ...p, border: "1px solid rgba(0,0,0,0.10)", borderRadius: 9,
    background: "#F6F7F9", minHeight: 38,
    boxShadow: s.isFocused ? "0 0 0 3px rgba(91,91,214,0.18)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.40)" }, fontSize: 13,
  }),
  menu: (p: any) => ({
    ...p, borderRadius: 12, overflow: "hidden",
    boxShadow: "0 16px 40px rgba(0,0,0,0.14)", zIndex: 9999,
  }),
  option: (p: any, s: any) => ({
    ...p,
    background: s.isSelected ? "#5B5BD6" : s.isFocused ? "rgba(91,91,214,0.06)" : "white",
    color: s.isSelected ? "white" : "#0D0D12", fontSize: 13, padding: "9px 14px",
  }),
  singleValue: (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13 }),
  placeholder: (p: any) => ({ ...p, color: "#BBBBC8", fontSize: 13 }),
  indicatorSeparator: () => ({ display: "none" }),
};

/* ─── date labels ────────────────────────────────────── */
const DATE_LABELS: Record<string, string> = {
  all: "All Time", today: "Today", week: "This Week",
  month: "This Month", custom: "Custom Range",
};

/* ─── helpers ────────────────────────────────────────── */
function formatDateNice(ds: string) {
  if (!ds) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(ds)).replace(/,/, "").replace(/(\d{2}) (\w+) (\d{4}) at /, "$1 $2 $3 ");
}

function CallIcon({ log }: any) {
  if (log.isVoicemail)                                                              return <Mail         size={15} color="#8B5CF6" />;
  if (log.status === "no-answer" || log.status === "busy" || log.type === "missed") return <PhoneMissed  size={15} color="#EF4444" />;
  if (log.direction === "inbound")                                                  return <PhoneIncoming size={15} color="#10B981" />;
  return                                                                                   <PhoneOutgoing size={15} color="#5B5BD6" />;
}

type DataType = "leads" | "sales" | "calls";

/* ─── delete confirm toast ───────────────────────────── */
function DeleteToast({ t, label, onConfirm }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: "16px 18px", boxShadow: "0 16px 48px rgba(0,0,0,0.18)", border: "1px solid rgba(0,0,0,0.08)", maxWidth: 360, fontFamily: "Inter, sans-serif", display: "flex", gap: 12, alignItems: "flex-start" }}>
      <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(229,83,75,0.10)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <AlertTriangle size={16} color="#E5534B" />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ margin: "0 0 4px", fontSize: 13.5, fontWeight: 700, color: "#0D0D12" }}>Delete {label}?</p>
        <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#6B6B7B" }}>This action cannot be undone.</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => toast.dismiss(t.id)}
            style={{ padding: "6px 14px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>
            Cancel
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => { toast.dismiss(t.id); onConfirm(); }}
            style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: "#E5534B", color: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>
            Yes, Delete
          </motion.button>
        </div>
      </div>
    </div>
  );
}

/* ─── date picker dropdown ───────────────────────────── */
function DatePickerDropdown({ dateFilter, setDateFilter, customStart, setCustomStart, customEnd, setCustomEnd, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 240, zIndex: 999, background: "rgba(255,255,255,0.98)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderRadius: 14, border: "1px solid rgba(0,0,0,0.09)", boxShadow: "0 16px 40px rgba(0,0,0,0.14)", padding: "8px", fontFamily: "inherit" }}
      onClick={(e) => e.stopPropagation()}
    >
      {["all", "today", "week", "month"].map((f) => (
        <button key={f} onClick={() => { setDateFilter(f); setCustomStart(""); setCustomEnd(""); onClose(); }}
          style={{ width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8, border: "none", background: dateFilter === f ? "rgba(91,91,214,0.08)" : "transparent", color: dateFilter === f ? "#5B5BD6" : "#0D0D12", fontWeight: dateFilter === f ? 700 : 500, fontSize: 13, cursor: "pointer" }}>
          {DATE_LABELS[f]}
        </button>
      ))}
      <button onClick={() => setDateFilter("custom")}
        style={{ width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8, border: "none", background: dateFilter === "custom" ? "rgba(91,91,214,0.08)" : "transparent", color: dateFilter === "custom" ? "#5B5BD6" : "#0D0D12", fontWeight: dateFilter === "custom" ? 700 : 500, fontSize: 13, cursor: "pointer" }}>
        Custom Range
      </button>
      {dateFilter === "custom" && (
        <div style={{ padding: "10px 8px 4px", borderTop: "1px solid rgba(0,0,0,0.07)", marginTop: 6, display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label style={labelSt}>Start</label>
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={inputStyle} onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")} onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")} />
          </div>
          <div>
            <label style={labelSt}>End</label>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={inputStyle} onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")} onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")} />
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => { if (customStart && customEnd) onClose(); }}
            disabled={!customStart || !customEnd}
            style={{ padding: "8px 0", borderRadius: 9, border: "none", background: customStart && customEnd ? "#5B5BD6" : "#BBBBC8", color: "#fff", fontWeight: 700, fontSize: 13, cursor: customStart && customEnd ? "pointer" : "not-allowed" }}>
            Apply
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

/* ─── disposition badge colours ──────────────────────── */
function DispositionBadge({ name }: { name: string }) {
  return (
    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 6, background: "rgba(245,158,11,0.10)", color: "#D97706", fontWeight: 700, fontSize: 11.5 }}>
      {name || "—"}
    </span>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function AdminLeadsSalesDetail() {
  const { token }   = useAuth();
  const navigate    = useNavigate();
  const pickerRef   = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [dataType, setDataType]           = useState<DataType>((searchParams.get("type") as DataType) || "leads");
  const [dateFilter, setDateFilter]       = useState(searchParams.get("dateFilter") || "week");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStart, setCustomStart]     = useState(searchParams.get("customStart") || "");
  const [customEnd, setCustomEnd]         = useState(searchParams.get("customEnd") || "");
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [agents, setAgents]               = useState<any[]>([]);
  const [page, setPage]                   = useState(1);
  const [limit, setLimit]                 = useState(15);
  const [records, setRecords]             = useState<any[]>([]);
  const [totalPages, setTotalPages]       = useState(1);
  const [loading, setLoading]             = useState(false);
  const [hoveredRow, setHoveredRow]       = useState<any>(null);

  const [selectedItem, setSelectedItem]   = useState<any>(null);
  const [sidebarItemType, setSidebarItemType] = useState<"leads" | "sales" | null>(null);
  const [sidebarOpen, setSidebarOpen]     = useState(false);

  /* close picker on outside click */
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowDatePicker(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  /* load agents */
  useEffect(() => {
    api.get("/auth/all").then((res) => {
      const list = res.data.map((u: any) => ({ value: u.id, label: u.name || u.email }));
      setAgents([{ value: null, label: "All Agents" }, ...list]);
      const agentId = searchParams.get("agentId");
      if (agentId) { const f = list.find((a: any) => a.value === Number(agentId)); if (f) setSelectedAgent(f); }
    }).catch(() => toast.error("Failed to load agents"));
  }, []);

  /* sync URL */
  useEffect(() => {
    const p: any = { type: dataType, dateFilter };
    if (dateFilter === "custom") { if (customStart) p.customStart = customStart; if (customEnd) p.customEnd = customEnd; }
    if (selectedAgent?.value) p.agentId = selectedAgent.value;
    setSearchParams(p);
  }, [dataType, dateFilter, customStart, customEnd, selectedAgent]);

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString(), type: dataType, dateFilter });
    if (dateFilter === "custom" && customStart && customEnd) { params.append("startDate", customStart); params.append("endDate", customEnd); }
    if (selectedAgent?.value) params.append("agentId", selectedAgent.value);
    try {
      const res = await api.get(`/voice/leads/detail?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      setRecords(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch { toast.error("Failed to load records"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [dataType, page, limit, dateFilter, customStart, customEnd, selectedAgent]);

  const handleDelete = (id: number) => {
    const label = dataType === "leads" ? "lead" : "sale";
    toast.custom((t) => (
      <DeleteToast t={t} label={label} onConfirm={async () => {
        const loadingId = toast.loading(`Deleting ${label}…`);
        try {
          const url = dataType === "sales" ? `/voice/sales/delete/${id}` : `/voice/leads/delete/${id}`;
          await api.delete(url);
          toast.success(`${label.charAt(0).toUpperCase() + label.slice(1)} deleted`, { id: loadingId });
          fetchData();
        } catch (e: any) {
          toast.error(e.message || `Failed to delete ${label}`, { id: loadingId });
        }
      }} />
    ), { duration: Infinity, position: "top-center" });
  };

  const pageTitle: Record<DataType, string> = {
    leads: "Leads Detail View", sales: "Sales Detail View", calls: "Calls Detail View",
  };

  const dateLabel = dateFilter === "custom" && customStart && customEnd
    ? `${customStart} → ${customEnd}`
    : DATE_LABELS[dateFilter] ?? "Filter";

  const colCount = dataType === "calls" ? 6 : 7;

  return (
    <>
      <Toaster position="top-right" />
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", maxWidth: 1200, paddingBottom: 40 }}>

        {/* ── Header ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/admin/leads")}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            <ArrowLeft size={14} /> Back
          </motion.button>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {dataType === "leads" ? <ClipboardList size={20} color="#5B5BD6" /> : <BadgeCheck size={20} color="#5B5BD6" />}
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>{pageTitle[dataType]}</h1>
              <p style={{ margin: 0, fontSize: 12, color: "#9E9EAD" }}>{records.length} records · page {page} of {totalPages}</p>
            </div>
          </div>
        </div>

        {/* ── Filters bar ── */}
        <div style={{ ...card, padding: "14px 18px", marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>

          {/* Left: rows per page */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12.5, color: "#9E9EAD", fontWeight: 600 }}>Show</span>
            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
              style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", fontSize: 13, color: "#0D0D12", outline: "none", cursor: "pointer" }}>
              {[10, 15, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span style={{ fontSize: 12.5, color: "#9E9EAD", fontWeight: 600 }}>per page</span>
          </div>

          {/* Right: date + agent */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Date picker */}
            <div ref={pickerRef} style={{ position: "relative" }}>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => setShowDatePicker((v) => !v)}
                style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#0D0D12", fontWeight: 600, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
                <Calendar size={13} color="#9E9EAD" /> {dateLabel} <ChevronDown size={13} color="#9E9EAD" />
              </motion.button>
              <AnimatePresence>
                {showDatePicker && (
                  <DatePickerDropdown
                    dateFilter={dateFilter} setDateFilter={setDateFilter}
                    customStart={customStart} setCustomStart={setCustomStart}
                    customEnd={customEnd}   setCustomEnd={setCustomEnd}
                    onClose={() => setShowDatePicker(false)}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Agent selector */}
            <div style={{ width: 200 }}>
              <Select value={selectedAgent} onChange={setSelectedAgent} options={agents} placeholder="All Agents" styles={selectStyles} />
            </div>
          </div>
        </div>

        {/* ── Table ── */}
        <div style={{ ...card, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={thStyle}>{dataType === "calls" ? "Direction" : "Client Name"}</th>
                  <th style={thStyle}>Phone</th>
                  {dataType === "leads" && (<><th style={thStyle}>Disposition</th><th style={thStyle}>Next Follow-up</th></>)}
                  {dataType === "sales" && (<><th style={thStyle}>Services</th><th style={thStyle}>Amount</th></>)}
                  {dataType === "calls" && (<><th style={thStyle}>Duration</th><th style={thStyle}>Status</th></>)}
                  <th style={thStyle}>Agent</th>
                  <th style={thStyle}>Created</th>
                  {dataType !== "calls" && <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={colCount} style={{ textAlign: "center", padding: "48px 0" }}>
                      <div style={{ width: 28, height: 28, margin: "0 auto", borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
                      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={colCount} style={{ textAlign: "center", padding: "56px 0", color: "#9E9EAD" }}>
                      <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600, color: "#6B6B7B" }}>No {dataType} found</p>
                      <p style={{ margin: 0, fontSize: 12.5 }}>Try adjusting your filters</p>
                    </td>
                  </tr>
                ) : (
                  records.map((item: any) => (
                    <tr key={item.id}
                      style={{ background: hoveredRow === item.id ? "rgba(91,91,214,0.025)" : "transparent", transition: "background 0.12s", cursor: "default" }}
                      onMouseEnter={() => setHoveredRow(item.id)}
                      onMouseLeave={() => setHoveredRow(null)}
                    >
                      {/* Name / direction */}
                      <td style={{ ...tdStyle, fontWeight: 600 }}>
                        {dataType === "calls"
                          ? <div style={{ display: "flex", alignItems: "center", gap: 6 }}><CallIcon log={item} /></div>
                          : item.clientName}
                      </td>

                      {/* Phone */}
                      <td style={tdStyle}>
                        <span style={{ fontSize: 13, color: "#6B6B7B" }}>
                          {dataType === "calls"
                            ? (item.direction === "inbound" ? item.fromNumber : item.toNumber) || "—"
                            : item.clientPhone}
                        </span>
                      </td>

                      {/* Type-specific columns */}
                      {dataType === "leads" && (
                        <>
                          <td style={tdStyle}><DispositionBadge name={item.disposition?.name} /></td>
                          <td style={{ ...tdStyle, fontSize: 12.5, color: "#6B6B7B" }}>{item.nextFollowupDate ? formatDateNice(item.nextFollowupDate) : "—"}</td>
                        </>
                      )}
                      {dataType === "sales" && (
                        <>
                          <td style={{ ...tdStyle, color: "#6B6B7B" }}>{item.services?.join(", ") || "—"}</td>
                          <td style={{ ...tdStyle, fontWeight: 700, color: "#059669" }}>${item.amount || 0} {item.currency || "USD"}</td>
                        </>
                      )}
                      {dataType === "calls" && (
                        <>
                          <td style={{ ...tdStyle, color: "#6B6B7B" }}>{item.duration ? `${item.duration}s` : "0s"}</td>
                          <td style={tdStyle}>
                            <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 6, background: item.status === "completed" ? "rgba(16,185,129,0.10)" : "rgba(229,83,75,0.10)", color: item.status === "completed" ? "#059669" : "#E5534B", fontWeight: 700, fontSize: 11.5, textTransform: "capitalize" }}>
                              {item.status || "—"}
                            </span>
                          </td>
                        </>
                      )}

                      {/* Agent */}
                      <td style={{ ...tdStyle, color: "#6B6B7B" }}>{item.addedBy?.name || item.user?.name || "—"}</td>

                      {/* Created */}
                      <td style={{ ...tdStyle, fontSize: 12.5, color: "#9E9EAD" }}>{formatDateNice(item.createdAt)}</td>

                      {/* Actions */}
                      {dataType !== "calls" && (
                        <td style={{ ...tdStyle, textAlign: "right" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
                            {dataType !== "sales" && (
                              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                                onClick={() => navigate(`/admin/lead/single/${item.id}`)}
                                style={{ width: 30, height: 30, borderRadius: 8, border: "none", background: "rgba(91,91,214,0.08)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                                <Pencil size={13} color="#5B5BD6" />
                              </motion.button>
                            )}
                            <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                              onClick={() => handleDelete(item.id)}
                              style={{ width: 30, height: 30, borderRadius: 8, border: "none", background: "rgba(229,83,75,0.08)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                              <Trash2 size={13} color="#E5534B" />
                            </motion.button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 18px", borderTop: "1px solid rgba(0,0,0,0.06)", background: "#FAFAFC", flexWrap: "wrap", gap: 10 }}>
              <span style={{ fontSize: 12.5, color: "#9E9EAD" }}>
                Page <strong style={{ color: "#0D0D12" }}>{page}</strong> of <strong style={{ color: "#0D0D12" }}>{totalPages}</strong>
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                  disabled={page === 1} onClick={() => setPage((p) => p - 1)}
                  style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid rgba(0,0,0,0.09)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.38 : 1 }}>
                  <ChevronLeft size={14} color="#6B6B7B" />
                </motion.button>
                <span style={{ padding: "4px 12px", borderRadius: 8, background: "rgba(91,91,214,0.10)", color: "#5B5BD6", fontWeight: 700, fontSize: 13 }}>{page}</span>
                <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                  disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}
                  style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid rgba(0,0,0,0.09)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.38 : 1 }}>
                  <ChevronRight size={14} color="#6B6B7B" />
                </motion.button>
              </div>
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <LeadSaleSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          item={selectedItem}
          itemType={sidebarItemType}
          onSaveSuccess={fetchData}
        />
      </div>
    </>
  );
}
