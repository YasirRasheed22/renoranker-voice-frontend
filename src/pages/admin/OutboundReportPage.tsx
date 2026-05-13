// src/pages/admin/OutboundReportPage.tsx
// @ts-nocheck
import React, { useEffect, useRef, useState } from "react";
import {
  Filter, ChevronDown, ChevronLeft, ChevronRight,
  Download, ArrowLeft, Phone, PhoneCall, PhoneOff,
  FileSpreadsheet, FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import api from "../../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import { useNavigate } from "react-router-dom";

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
  whiteSpace: "nowrap",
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
    ...p,
    borderRadius: 10,
    boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
    zIndex: 99999,
    border: "1px solid rgba(0,0,0,0.08)",
  }),
  option: (p: any, s: any) => ({
    ...p,
    background: s.isSelected ? "#5B5BD6" : s.isFocused ? "#F0F0FF" : "#fff",
    color: s.isSelected ? "#fff" : "#0D0D12",
    fontSize: 13.5,
    padding: "9px 14px",
  }),
  placeholder: (p: any) => ({ ...p, color: "#9E9EAD", fontSize: 13.5 }),
  singleValue: (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13.5 }),
};

/* ─── helpers ────────────────────────────────────────── */
function secondsToHms(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0 sec";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (total < 60) return `${total} sec`;
  if (h === 0) return s > 0 ? `${m} min ${s} sec` : `${m} min`;
  return [h > 0 && `${h} hr`, m > 0 && `${m} min`, s > 0 && `${s} sec`].filter(Boolean).join(" ");
}

function formatDateNice(str: string) {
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
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const label =
    dateFilter === "all" ? "All Time" :
    dateFilter === "today" ? "Today" :
    dateFilter === "week" ? "This Week" :
    dateFilter === "month" ? "This Month" :
    (customStart && customEnd) ? `${customStart} → ${customEnd}` : "Custom Range";

  const presets: DateFilter[] = ["all", "today", "week", "month"];
  const presetLabels: Record<string, string> = { all: "All Time", today: "Today", week: "This Week", month: "This Month" };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <motion.button
        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
        onClick={() => setOpen(o => !o)}
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#0D0D12", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
      >
        <Filter size={14} color="#9E9EAD" />
        {label}
        <ChevronDown size={13} color="#9E9EAD" />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 260, background: "#fff", borderRadius: 14, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 12px 36px rgba(0,0,0,0.12)", zIndex: 9999, overflow: "hidden" }}
          >
            <div style={{ padding: "8px 6px" }}>
              {presets.map(f => (
                <button key={f} onClick={() => { setDateFilter(f); setCustomStart(""); setCustomEnd(""); setOpen(false); }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: dateFilter === f ? 700 : 500, background: dateFilter === f ? "rgba(91,91,214,0.09)" : "transparent", color: dateFilter === f ? "#5B5BD6" : "#0D0D12", fontFamily: "inherit" }}
                >
                  {presetLabels[f]}
                </button>
              ))}
              <button onClick={() => setDateFilter("custom")}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: dateFilter === "custom" ? 700 : 500, background: dateFilter === "custom" ? "rgba(91,91,214,0.09)" : "transparent", color: dateFilter === "custom" ? "#5B5BD6" : "#0D0D12", fontFamily: "inherit" }}
              >
                Custom Range
              </button>
            </div>

            <AnimatePresence>
              {dateFilter === "custom" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  style={{ overflow: "hidden", borderTop: "1px solid rgba(0,0,0,0.07)" }}
                >
                  <div style={{ padding: "14px 14px 10px" }}>
                    {[{ label: "Start Date", val: customStart, set: setCustomStart }, { label: "End Date", val: customEnd, set: setCustomEnd }].map(({ label: lbl, val, set }) => (
                      <div key={lbl} style={{ marginBottom: 10 }}>
                        <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#9E9EAD", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.05em" }}>{lbl}</label>
                        <input type="date" value={val} onChange={e => set(e.target.value)}
                          style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", fontSize: 13, color: "#0D0D12", outline: "none", fontFamily: "inherit" }}
                        />
                      </div>
                    ))}
                    <motion.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => { if (customStart && customEnd) setOpen(false); }}
                      disabled={!customStart || !customEnd}
                      style={{ width: "100%", padding: "9px", borderRadius: 9, border: "none", background: (!customStart || !customEnd) ? "#BBBBC8" : "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: (!customStart || !customEnd) ? "not-allowed" : "pointer", marginTop: 4, fontFamily: "inherit" }}
                    >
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

/* ─── StatusBadge ────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  const isGreen = s === "connected" || s === "answered" || s === "completed";
  const isRed = s === "missed" || s === "no-answer" || s === "failed" || s === "busy";
  const bg = isGreen ? "#DCFCE7" : isRed ? "#FEE2E2" : "#FEF3C7";
  const color = isGreen ? "#16A34A" : isRed ? "#DC2626" : "#D97706";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20, fontSize: 11.5, fontWeight: 700, background: bg, color, textTransform: "capitalize" }}>
      {status || "unknown"}
    </span>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function OutboundReportPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dateFilter, setDateFilter] = useState<DateFilter>("week");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [outboundData, setOutboundData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [agentFilter, setAgentFilter] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<any>(null);
  const [agentsList, setAgentsList] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalOutbound: 0, connected: 0, notConnected: 0 });

  useEffect(() => { setPage(1); }, [limit, dateFilter, customStart, customEnd, agentFilter, statusFilter]);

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
      if (statusFilter?.value) params.append("callStatus", statusFilter.value);

      const res = await api.get(`/voice/reports/outbound?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      setOutboundData(res.data.data || []);
      setStats(res.data.stats);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch {
      setError("Failed to load outbound calls. Please try again.");
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  useEffect(() => { if (token) fetchData(); }, [token, page, limit, dateFilter, customStart, customEnd, agentFilter, statusFilter]);

  const downloadExcel = () => {
    if (!outboundData.length) return;
    const ws = XLSX.utils.json_to_sheet(outboundData.map(item => ({
      ID: item.id, From: item.agentName || item.from, To: item.contactName || item.to,
      Duration: secondsToHms(item.duration), Status: item.status,
      Date: formatDateNice(item.startTime || item.date || item.createdAt),
      Agent: item.agentName || "Unknown",
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Outbound Calls");
    XLSX.writeFile(wb, `Outbound_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const downloadPDF = () => {
    if (!outboundData.length) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Outbound Calls Report", 105, 20, { align: "center" });
    autoTable(doc, {
      head: [["ID", "From", "To", "Duration", "Status", "Date", "Agent"]],
      body: outboundData.map(item => [
        item.id, item.agentName || item.from, item.contactName || item.to,
        secondsToHms(item.duration), item.status,
        formatDateNice(item.startTime || item.date || item.createdAt),
        item.agentName || "Unknown",
      ]),
      startY: 30, theme: "grid",
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [91, 91, 214] },
    });
    doc.save(`Outbound_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const colSpan = 7;

  return (
    <div style={{ minHeight: "100vh", background: "#F6F7F9", paddingBottom: 48, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/admin/reports")}
            style={{ width: 38, height: 38, borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
          >
            <ArrowLeft size={17} color="#6B6B7B" />
          </motion.button>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>Outbound Report</h1>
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
                { value: null, label: "All Status" },
                { value: "connected", label: "Connected" },
                { value: "not_connected", label: "Not Connected" },
              ]}
              value={statusFilter || { value: null, label: "All Status" }}
              onChange={setStatusFilter}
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
        <StatCard label="Total Outbound" value={stats.totalOutbound} icon={Phone}     accent="#5B5BD6" />
        <StatCard label="Connected"       value={stats.connected}     icon={PhoneCall} accent="#10B981" />
        <StatCard label="Not Connected"   value={stats.notConnected}  icon={PhoneOff}  accent="#EF4444" />
      </div>

      {/* ── Table card ── */}
      <div style={card}>
        {/* Table header bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12" }}>Outbound Calls</span>
          <div style={{ display: "flex", gap: 8 }}>
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={downloadExcel}
              disabled={!outboundData.length || isFetching}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.08)", color: "#059669", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!outboundData.length || isFetching) ? 0.5 : 1 }}
            >
              <FileSpreadsheet size={13} /> Excel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={downloadPDF}
              disabled={!outboundData.length || isFetching}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.08)", color: "#DC2626", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!outboundData.length || isFetching) ? 0.5 : 1 }}
            >
              <FileText size={13} /> PDF
            </motion.button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["ID", "From", "To", "Duration", "Status", "Date", "Agent"].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading || isFetching ? (
                <tr>
                  <td colSpan={colSpan} style={{ ...tdStyle, textAlign: "center", padding: "56px 0" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite", margin: "0 auto 10px" }} />
                    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                    <p style={{ margin: 0, fontSize: 13, color: "#9E9EAD" }}>Loading outbound calls…</p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={colSpan} style={{ ...tdStyle, textAlign: "center", padding: "48px 0" }}>
                    <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#EF4444" }}>{error}</p>
                    <motion.button whileHover={{ scale: 1.03 }} onClick={fetchData}
                      style={{ padding: "8px 20px", borderRadius: 9, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                      Retry
                    </motion.button>
                  </td>
                </tr>
              ) : outboundData.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} style={{ ...tdStyle, textAlign: "center", padding: "56px 0", color: "#9E9EAD" }}>
                    No outbound calls found for the selected period
                  </td>
                </tr>
              ) : (
                outboundData.map(item => (
                  <tr key={item.id} style={{ transition: "background 0.12s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#FAFAFA")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ ...tdStyle, color: "#9E9EAD", fontSize: 12 }}>{item.id}</td>
                    <td style={tdStyle}>{item.agentName || item.from}</td>
                    <td style={tdStyle}>{item.contactName || item.to}</td>
                    <td style={{ ...tdStyle, color: "#6B6B7B" }}>{secondsToHms(item.duration) || "—"}</td>
                    <td style={tdStyle}><StatusBadge status={item.status} /></td>
                    <td style={{ ...tdStyle, color: "#6B6B7B" }}>{formatDateNice(item.startTime || item.date || item.createdAt)}</td>
                    <td style={tdStyle}>{item.agentName || "Unknown"}</td>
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
