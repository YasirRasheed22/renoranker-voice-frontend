// src/pages/admin/MessagesReportPage.tsx
// @ts-nocheck
import React, { useEffect, useRef, useState } from "react";
import {
  Filter, ChevronDown, ChevronLeft, ChevronRight,
  ArrowLeft, MessageSquare, ArrowDownLeft, ArrowUpRight,
  FileSpreadsheet, FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import api from "../../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import { DateInput } from "../../components/ui/AppDatePicker";
import { Link, useNavigate } from "react-router-dom";

/* ─── types ──────────────────────────────────────────── */
type DateFilter = "all" | "today" | "week" | "month" | "custom";

/* ─── shared styles ──────────────────────────────────── */
const card: React.CSSProperties = {
  background: "#fff",
  borderRadius: 16,
  border: "1px solid rgba(0,0,0,0.07)",
  boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  overflow: "hidden",
};

const thStyle: React.CSSProperties = {
  padding: "11px 14px",
  fontSize: 11,
  fontWeight: 700,
  color: "#9E9EAD",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  textAlign: "left",
  background: "#FAFAFA",
  borderBottom: "1px solid rgba(0,0,0,0.07)",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "13px 14px",
  fontSize: 13,
  color: "#0D0D12",
  borderBottom: "1px solid rgba(0,0,0,0.05)",
};

const selectStyles = {
  control: (p: any, s: any) => ({
    ...p,
    border: "1px solid rgba(0,0,0,0.10)",
    borderRadius: 10,
    padding: "2px 4px",
    boxShadow: s.isFocused ? "0 0 0 3px rgba(91,91,214,0.15)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.35)" },
    minHeight: 40,
    background: "#F6F7F9",
    fontSize: 13.5,
  }),
  menu: (p: any) => ({
    ...p, borderRadius: 10,
    boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
    zIndex: 99999,
    border: "1px solid rgba(0,0,0,0.08)",
  }),
  option: (p: any, s: any) => ({
    ...p,
    background: s.isSelected ? "#5B5BD6" : s.isFocused ? "#F0F0FF" : "#fff",
    color: s.isSelected ? "#fff" : "#0D0D12",
    fontSize: 13.5, padding: "9px 14px",
  }),
  placeholder: (p: any) => ({ ...p, color: "#9E9EAD", fontSize: 13.5 }),
  singleValue:  (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13.5 }),
};

/* ─── helpers ────────────────────────────────────────── */
function formatDateNice(str: string) {
  if (!str) return "—";
  const d = new Date(str);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }).format(d).replace(/,/, "").replace(/(\d{2}) (\w+) (\d{4}) at /, "$1 $2 $3 ");
}

/* ─── StatCard ───────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, accent }: any) {
  return (
    <div style={{ ...card, padding: "18px 20px", position: "relative", overflow: "visible" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, borderRadius: "16px 16px 0 0", background: accent }} />
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: `${accent}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={20} color={accent} />
        </div>
        <div>
          <p style={{ margin: "0 0 2px", fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
          <p style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>{value}</p>
        </div>
      </div>
    </div>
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

  const label =
    dateFilter === "all"   ? "All Time"   :
    dateFilter === "today" ? "Today"      :
    dateFilter === "week"  ? "This Week"  :
    dateFilter === "month" ? "This Month" :
    (customStart && customEnd) ? `${customStart} → ${customEnd}` : "Custom Range";

  const presets: DateFilter[] = ["all", "today", "week", "month"];
  const presetLabels: Record<string, string> = { all: "All Time", today: "Today", week: "This Week", month: "This Month" };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
        onClick={() => setOpen(o => !o)}
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#0D0D12", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
      >
        <Filter size={14} color="#9E9EAD" />{label}<ChevronDown size={13} color="#9E9EAD" />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.15 }}
            style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 260, background: "#fff", borderRadius: 14, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 12px 36px rgba(0,0,0,0.12)", zIndex: 9999, overflow: "hidden" }}
          >
            <div style={{ padding: "8px 6px" }}>
              {presets.map(f => (
                <button key={f} onClick={() => { setDateFilter(f); setCustomStart(""); setCustomEnd(""); setOpen(false); }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: dateFilter === f ? 700 : 500, background: dateFilter === f ? "rgba(91,91,214,0.09)" : "transparent", color: dateFilter === f ? "#5B5BD6" : "#0D0D12", fontFamily: "inherit" }}>
                  {presetLabels[f]}
                </button>
              ))}
              <button onClick={() => setDateFilter("custom")}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: dateFilter === "custom" ? 700 : 500, background: dateFilter === "custom" ? "rgba(91,91,214,0.09)" : "transparent", color: dateFilter === "custom" ? "#5B5BD6" : "#0D0D12", fontFamily: "inherit" }}>
                Custom Range
              </button>
            </div>

            <AnimatePresence>
              {dateFilter === "custom" && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden", borderTop: "1px solid rgba(0,0,0,0.07)" }}>
                  <div style={{ padding: "14px 14px 10px" }}>
                    {[{ label: "Start Date", val: customStart, set: setCustomStart }, { label: "End Date", val: customEnd, set: setCustomEnd }].map(({ label: lbl, val, set }) => (
                      <div key={lbl} style={{ marginBottom: 10 }}>
                        <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#9E9EAD", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.05em" }}>{lbl}</label>
                        <DateInput value={val} onChange={(v) => set(v)}
                          style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", fontSize: 13, color: "#0D0D12", outline: "none", fontFamily: "inherit" }} />
                      </div>
                    ))}
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => { if (customStart && customEnd) setOpen(false); }}
                      disabled={!customStart || !customEnd}
                      style={{ width: "100%", padding: "9px", borderRadius: 9, border: "none", background: (!customStart || !customEnd) ? "#BBBBC8" : "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: (!customStart || !customEnd) ? "not-allowed" : "pointer", marginTop: 4, fontFamily: "inherit" }}>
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

/* ─── DirectionBadge ─────────────────────────────────── */
function DirectionBadge({ direction }: { direction: string }) {
  const isOut = direction === "outbound";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 9px", borderRadius: 20, fontSize: 11.5, fontWeight: 700, background: isOut ? "rgba(91,91,214,0.10)" : "rgba(139,92,246,0.10)", color: isOut ? "#5B5BD6" : "#7C3AED", textTransform: "capitalize" }}>
      {isOut ? <ArrowUpRight size={11} /> : <ArrowDownLeft size={11} />}
      {direction || "—"}
    </span>
  );
}

/* ─── StatusBadge ────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  const isGreen = s === "delivered" || s === "sent";
  const isRed   = s === "failed" || s === "undelivered";
  const bg    = isGreen ? "#DCFCE7" : isRed ? "#FEE2E2" : "#FEF3C7";
  const color = isGreen ? "#16A34A" : isRed ? "#DC2626" : "#D97706";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20, fontSize: 11.5, fontWeight: 700, background: bg, color, textTransform: "capitalize" }}>
      {status || "unknown"}
    </span>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function MessagesReportPage() {
  const { token } = useAuth();
  const navigate  = useNavigate();

  const [page, setPage]               = useState(1);
  const [limit, setLimit]             = useState(10);
  const [dateFilter, setDateFilter]   = useState<DateFilter>("week");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd]     = useState("");
  const [messagesData, setMessagesData] = useState<any[]>([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [isFetching, setIsFetching]   = useState(false);
  const [totalPages, setTotalPages]   = useState(1);
  const [error, setError]             = useState<string | null>(null);
  const [agentFilter, setAgentFilter] = useState<any>(null);
  const [agentsList, setAgentsList]   = useState<any[]>([]);
  const [directionFilter, setDirectionFilter] = useState<any>({ value: "all", label: "All Directions" });
  const [stats, setStats] = useState({ total: 0, inbound: 0, outbound: 0 });

  useEffect(() => { setPage(1); }, [limit, dateFilter, customStart, customEnd, agentFilter, directionFilter]);

  useEffect(() => {
    if (!token) return;
    api.get("/auth/all", { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setAgentsList(res.data.map((a: any) => ({ value: a.id, label: a.name || a.email }))))
      .catch(console.error);
  }, [token]);

  const fetchData = async () => {
    setIsFetching(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append("page", String(page));
      params.append("limit", String(limit));
      params.append("dateFilter", dateFilter);
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }
      if (agentFilter?.value) params.append("agentId", agentFilter.value);
      if (directionFilter?.value && directionFilter.value !== "all") params.append("direction", directionFilter.value);

      const res = await api.get(`/voice/reports/messages?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      setMessagesData(res.data.data || []);
      setStats(res.data.stats || { total: 0, inbound: 0, outbound: 0 });
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch {
      setError("Failed to load messages. Please try again.");
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  useEffect(() => { if (token) fetchData(); }, [token, page, limit, dateFilter, customStart, customEnd, agentFilter, directionFilter]);

  const downloadExcel = () => {
    if (!messagesData.length) return;
    const ws = XLSX.utils.json_to_sheet(messagesData.map(m => ({
      From: m.fromName || m.from, To: m.toName || m.to,
      Direction: m.direction, Message: m.body?.substring(0, 100) || "",
      Status: m.status, Date: formatDateNice(m.createdAt),
      Agent: m.agent?.name || "System",
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Messages");
    XLSX.writeFile(wb, `Messages_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const downloadPDF = () => {
    if (!messagesData.length) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Messages Report", 105, 20, { align: "center" });
    autoTable(doc, {
      head: [["From", "To", "Direction", "Message", "Status", "Date", "Agent"]],
      body: messagesData.map(m => [
        m.fromName || m.from, m.toName || m.to, m.direction,
        (m.body || "").substring(0, 60) + ((m.body?.length > 60) ? "…" : ""),
        m.status, formatDateNice(m.createdAt), m.agent?.name || "System",
      ]),
      startY: 30, theme: "grid",
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [91, 91, 214] },
    });
    doc.save(`Messages_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F6F7F9", paddingBottom: 48, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/admin/reports")}
            style={{ width: 38, height: 38, borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <ArrowLeft size={17} color="#6B6B7B" />
          </motion.button>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>Messages Report</h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ width: 200 }}>
            <Select
              options={[{ value: null, label: "All Agents" }, ...agentsList]}
              value={agentFilter || { value: null, label: "All Agents" }}
              styles={selectStyles} onChange={setAgentFilter} isSearchable
            />
          </div>
          <div style={{ width: 190 }}>
            <Select
              styles={selectStyles}
              options={[
                { value: "all",      label: "All Directions" },
                { value: "inbound",  label: "Inbound"        },
                { value: "outbound", label: "Outbound"       },
              ]}
              value={directionFilter}
              onChange={setDirectionFilter}
            />
          </div>
          <DatePickerDropdown
            dateFilter={dateFilter} setDateFilter={setDateFilter}
            customStart={customStart} setCustomStart={setCustomStart}
            customEnd={customEnd} setCustomEnd={setCustomEnd}
          />
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
        <StatCard label="Total Messages" value={stats.total   ?? 0} icon={MessageSquare} accent="#5B5BD6" />
        <StatCard label="Inbound"        value={stats.inbound ?? 0} icon={ArrowDownLeft}  accent="#8B5CF6" />
        <StatCard label="Outbound"       value={stats.outbound ?? 0} icon={ArrowUpRight}  accent="#06B6D4" />
      </div>

      {/* ── Table card ── */}
      <div style={card}>
        {/* Table toolbar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12" }}>SMS / Messages Log</span>
          <div style={{ display: "flex", gap: 8 }}>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={downloadExcel} disabled={!messagesData.length || isFetching}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.08)", color: "#059669", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!messagesData.length || isFetching) ? 0.5 : 1 }}>
              <FileSpreadsheet size={13} /> Excel
            </motion.button>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={downloadPDF} disabled={!messagesData.length || isFetching}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.08)", color: "#DC2626", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!messagesData.length || isFetching) ? 0.5 : 1 }}>
              <FileText size={13} /> PDF
            </motion.button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["From", "To", "Direction", "Message", "Status", "Date", "Agent"].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading || isFetching ? (
                <tr>
                  <td colSpan={7} style={{ ...tdStyle, textAlign: "center", padding: "56px 0" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite", margin: "0 auto 10px" }} />
                    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                    <p style={{ margin: 0, fontSize: 13, color: "#9E9EAD" }}>Loading messages…</p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} style={{ ...tdStyle, textAlign: "center", padding: "48px 0" }}>
                    <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#EF4444" }}>{error}</p>
                    <motion.button whileHover={{ scale: 1.03 }} onClick={fetchData}
                      style={{ padding: "8px 20px", borderRadius: 9, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                      Retry
                    </motion.button>
                  </td>
                </tr>
              ) : messagesData.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ ...tdStyle, textAlign: "center", padding: "56px 0" }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                      <MessageSquare size={22} color="#5B5BD6" />
                    </div>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0D0D12" }}>No messages found</p>
                    <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#9E9EAD" }}>No messages found for the selected period</p>
                  </td>
                </tr>
              ) : (
                messagesData.map(msg => (
                  <tr key={msg.id} style={{ transition: "background 0.12s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#FAFAFA")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={tdStyle}>{msg.fromName || msg.from || "—"}</td>
                    <td style={tdStyle}>{msg.toName   || msg.to   || "—"}</td>
                    <td style={tdStyle}><DirectionBadge direction={msg.direction} /></td>
                    <td style={{ ...tdStyle, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#6B6B7B" }} title={msg.body}>
                      {msg.body || "—"}
                    </td>
                    <td style={tdStyle}><StatusBadge status={msg.status} /></td>
                    <td style={{ ...tdStyle, color: "#6B6B7B", whiteSpace: "nowrap" }}>{formatDateNice(msg.createdAt)}</td>
                    <td style={tdStyle}>
                      {msg?.agent?.id ? (
                        <Link to={`/admin/agents/view/${msg.agent.id}`}
                          style={{ color: "#5B5BD6", fontWeight: 600, textDecoration: "none" }}
                          onMouseEnter={e => (e.currentTarget.style.textDecoration = "underline")}
                          onMouseLeave={e => (e.currentTarget.style.textDecoration = "none")}>
                          {msg.agent.name}
                        </Link>
                      ) : (
                        <span style={{ color: "#9E9EAD" }}>System</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderTop: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA", flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12.5, color: "#9E9EAD", fontWeight: 600 }}>Rows per page:</span>
              <select value={limit} onChange={e => setLimit(Number(e.target.value))}
                style={{ padding: "5px 10px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", fontSize: 13, color: "#0D0D12", cursor: "pointer", outline: "none" }}>
                {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                disabled={page === 1 || isFetching}
                onClick={() => setPage(p => p - 1)}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1 }}>
                <ChevronLeft size={15} />
              </motion.button>
              <span style={{ padding: "4px 14px", borderRadius: 8, background: "#5B5BD6", color: "#fff", fontSize: 13, fontWeight: 700 }}>{page}</span>
              <span style={{ fontSize: 13, color: "#9E9EAD" }}>of {totalPages}</span>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                disabled={page === totalPages || isFetching}
                onClick={() => setPage(p => p + 1)}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1 }}>
                <ChevronRight size={15} />
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
