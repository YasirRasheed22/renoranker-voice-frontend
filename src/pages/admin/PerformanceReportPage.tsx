// src/pages/admin/PerformanceReportPage.tsx
// @ts-nocheck
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Filter, ChevronDown, ArrowLeft, Users, ClipboardList,
  BadgeCheck, DollarSign, TrendingUp, PhoneCall, PhoneMissed,
  FileSpreadsheet, FileText, Search, X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import api from "../../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import { useNavigate } from "react-router-dom";
import { formatToCurrency } from "../../main";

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

/* ─── Avatar palette ─────────────────────────────────── */
const AVATAR_COLORS = ["#5B5BD6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#F97316"];
function nameColor(name: string) {
  let h = 0;
  for (let i = 0; i < (name || "").length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

/* ─── StatCard ───────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, accent }: any) {
  return (
    <div style={{ ...card, padding: "16px 18px", position: "relative", overflow: "visible" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, borderRadius: "16px 16px 0 0", background: accent }} />
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${accent}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={18} color={accent} />
        </div>
        <div>
          <p style={{ margin: "0 0 2px", fontSize: 11, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>{value}</p>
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
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#0D0D12", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
        <Filter size={14} color="#9E9EAD" />{label}<ChevronDown size={13} color="#9E9EAD" />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.15 }}
            style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 260, background: "#fff", borderRadius: 14, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 12px 36px rgba(0,0,0,0.12)", zIndex: 9999, overflow: "hidden" }}>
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
                        <input type="date" value={val} onChange={e => set(e.target.value)}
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

/* ─── main component ─────────────────────────────────── */
export default function PerformanceReportPage() {
  const { token } = useAuth();
  const navigate  = useNavigate();

  const [dateFilter, setDateFilter]   = useState<DateFilter>("week");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd]     = useState("");
  const [agentFilter, setAgentFilter] = useState<any>(null);
  const [agentsList, setAgentsList]   = useState<any[]>([]);
  const [reportData, setReportData]   = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [stats, setStats] = useState({
    totalLeads: 0, totalSales: 0, totalSaleAmount: 0,
    dialed: 0, received: 0, connected: 0, missed: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  /* fetch agents list */
  useEffect(() => {
    if (!token) return;
    api.get("/auth/all")
      .then(res => setAgentsList(res.data.map((a: any) => ({ value: a.id, label: a.name || a.email }))))
      .catch(console.error);
  }, [token]);

  /* fetch report — no pagination, limit=1000 to get all rows */
  const fetchData = async () => {
    setIsFetching(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append("page",       "1");
      params.append("limit",      "1000");
      params.append("dateFilter", dateFilter);
      params.append("agentId",    agentFilter?.value ?? "");
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate",   customEnd);
      }

      const res  = await api.get(`/voice/reports/agents?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = res.data.data || [];
      setReportData(data);

      /* aggregate stats from the returned rows */
      const agg = data.reduce((acc: any, item: any) => {
        acc.totalLeads      += item.totalLeads      || 0;
        acc.totalSales      += item.totalSales      || 0;
        acc.totalSaleAmount += item.totalSaleAmount || 0;
        acc.dialed          += item.dialed          || 0;
        acc.received        += item.received        || 0;
        acc.connected       += item.connected       || 0;
        acc.missed          += item.missed          || 0;
        return acc;
      }, { totalLeads: 0, totalSales: 0, totalSaleAmount: 0, dialed: 0, received: 0, connected: 0, missed: 0 });
      setStats(agg);
    } catch {
      setError("Failed to load agent report. Please try again.");
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  useEffect(() => { if (token) fetchData(); }, [token, dateFilter, customStart, customEnd, agentFilter]);

  /* dynamic disposition columns */
  const dispositionColumns = reportData.length > 0 ? (reportData[0].dispositionStats || []) : [];

  /* client-side search by agent name */
  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return reportData;
    const q = searchQuery.toLowerCase();
    return reportData.filter(item => (item.agentName || "").toLowerCase().includes(q));
  }, [reportData, searchQuery]);

  /* exports */
  const downloadExcel = () => {
    if (!filteredData.length) return;
    const rows = filteredData.map(item => {
      const base: any = {
        AgentName: item.agentName, Dialed: item.dialed, Received: item.received,
        Connected: item.connected, Missed: item.missed,
        TotalLeads: item.totalLeads, TotalSales: item.totalSales, SaleAmount: item.totalSaleAmount,
      };
      dispositionColumns.forEach((d: any) => {
        const found = item.dispositionStats?.find((x: any) => x.id === d.id);
        base[d.name] = found?.count || 0;
      });
      return base;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Agent Report");
    XLSX.writeFile(wb, `Agent_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const downloadPDF = () => {
    if (!filteredData.length) return;
    const doc  = new jsPDF();
    doc.setFontSize(14);
    doc.text("Agent Performance Report", 105, 16, { align: "center" });
    const head = [["Agent", "Dialed", "Received", "Connected", "Missed", "Leads", "Sales", "Amount", ...dispositionColumns.map((d: any) => d.name)]];
    const body = filteredData.map(item => [
      item.agentName, item.dialed, item.received, item.connected, item.missed,
      item.totalLeads, item.totalSales, item.totalSaleAmount,
      ...dispositionColumns.map((d: any) => {
        const found = item.dispositionStats?.find((x: any) => x.id === d.id);
        return found?.count || 0;
      }),
    ]);
    autoTable(doc, { head, body, startY: 24, theme: "grid", styles: { fontSize: 8 }, headStyles: { fillColor: [91, 91, 214] } });
    doc.save(`Agent_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const colSpan = 8 + dispositionColumns.length;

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
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>Agent Performance Report</h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ width: 220 }}>
            <Select
              options={[{ value: null, label: "All Agents" }, ...agentsList]}
              value={agentFilter || { value: null, label: "All Agents" }}
              styles={selectStyles} onChange={setAgentFilter} isSearchable
            />
          </div>
          <DatePickerDropdown
            dateFilter={dateFilter} setDateFilter={setDateFilter}
            customStart={customStart} setCustomStart={setCustomStart}
            customEnd={customEnd} setCustomEnd={setCustomEnd}
          />
        </div>
      </div>

      {/* ── Stat cards (7) ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        <StatCard label="Total Leads"  value={stats.totalLeads}                        icon={ClipboardList} accent="#5B5BD6" />
        <StatCard label="Dialed"       value={stats.dialed}                             icon={TrendingUp}    accent="#8B5CF6" />
        <StatCard label="Received"     value={stats.received}                           icon={Users}         accent="#06B6D4" />
        <StatCard label="Connected"    value={stats.connected}                          icon={PhoneCall}     accent="#10B981" />
        <StatCard label="Missed"       value={stats.missed}                             icon={PhoneMissed}   accent="#EF4444" />
        <StatCard label="Total Sales"  value={stats.totalSales}                        icon={BadgeCheck}    accent="#F59E0B" />
        <StatCard label="Sale Amount"  value={formatToCurrency(stats.totalSaleAmount)} icon={DollarSign}    accent="#10B981" />
      </div>

      {/* ── Table card ── */}
      <div style={card}>

        {/* ── Toolbar: title + search + export buttons ── */}
        <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA" }}>
          {/* row 1: title + exports */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12" }}>
              {agentFilter?.value ? "Agent Details" : "All Agents Performance"}
              {filteredData.length > 0 && (
                <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 600, color: "#9E9EAD" }}>
                  ({filteredData.length} agent{filteredData.length !== 1 ? "s" : ""})
                </span>
              )}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={downloadExcel} disabled={!filteredData.length || isFetching}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.08)", color: "#059669", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!filteredData.length || isFetching) ? 0.5 : 1 }}>
                <FileSpreadsheet size={13} /> Excel
              </motion.button>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={downloadPDF} disabled={!filteredData.length || isFetching}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.08)", color: "#DC2626", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!filteredData.length || isFetching) ? 0.5 : 1 }}>
                <FileText size={13} /> PDF
              </motion.button>
            </div>
          </div>

          {/* row 2: search bar */}
          <div style={{ position: "relative", maxWidth: 380 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9E9EAD", pointerEvents: "none" }} />
            <input
              type="text"
              placeholder="Search agent by name…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ width: "100%", boxSizing: "border-box", padding: "9px 36px 9px 34px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", fontSize: 13.5, color: "#0D0D12", outline: "none", fontFamily: "inherit", transition: "border-color 0.15s" }}
              onFocus={e  => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={e   => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex", alignItems: "center" }}>
                <X size={13} color="#9E9EAD" />
              </button>
            )}
          </div>
        </div>

        {/* ── Table ── */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Agent", "Dialed", "Received", "Connected", "Missed", "Total Leads", "Total Sales", "Sale Amount"].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
                {dispositionColumns.map((d: any) => (
                  <th key={d.id} style={{ ...thStyle, color: "#5B5BD6" }}>{d.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading || isFetching ? (
                <tr>
                  <td colSpan={colSpan} style={{ ...tdStyle, textAlign: "center", padding: "56px 0" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite", margin: "0 auto 10px" }} />
                    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                    <p style={{ margin: 0, fontSize: 13, color: "#9E9EAD" }}>Loading agent report…</p>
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
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} style={{ ...tdStyle, textAlign: "center", padding: "56px 0" }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                      {searchQuery ? <Search size={22} color="#5B5BD6" /> : <Users size={22} color="#5B5BD6" />}
                    </div>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0D0D12" }}>
                      {searchQuery ? `No agents match "${searchQuery}"` : "No data found"}
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#9E9EAD" }}>
                      {searchQuery ? "Try a different name" : "No agent data found for the selected filters"}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredData.map(item => {
                  const color    = nameColor(item.agentName || "?");
                  const initials = (item.agentName || "?").split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                  return (
                    <tr key={item.agentId} style={{ transition: "background 0.12s" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "#FAFAFA")}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                    >
                      {/* Agent with avatar */}
                      <td style={tdStyle}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 30, height: 30, borderRadius: 8, background: `${color}18`, border: `1px solid ${color}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color, flexShrink: 0 }}>
                            {initials}
                          </div>
                          <span style={{ fontWeight: 600 }}>{item.agentName || "Unknown"}</span>
                        </div>
                      </td>
                      <td style={tdStyle}>{item.dialed}</td>
                      <td style={tdStyle}>{item.received}</td>
                      <td style={tdStyle}><span style={{ fontWeight: 700, color: "#10B981" }}>{item.connected}</span></td>
                      <td style={tdStyle}><span style={{ fontWeight: 700, color: "#EF4444" }}>{item.missed}</span></td>
                      <td style={tdStyle}>{item.totalLeads}</td>
                      <td style={{ ...tdStyle, fontWeight: 700, color: "#5B5BD6" }}>{item.totalSales}</td>
                      <td style={{ ...tdStyle, fontWeight: 700 }}>{formatToCurrency(item.totalSaleAmount) || "—"}</td>

                      {/* Dynamic disposition columns */}
                      {dispositionColumns.map((d: any) => {
                        const found = item.dispositionStats?.find((x: any) => x.id === d.id);
                        const count = found?.count || 0;
                        return (
                          <td key={d.id} style={{ ...tdStyle, color: count > 0 ? "#5B5BD6" : "#9E9EAD", fontWeight: count > 0 ? 700 : 400 }}>
                            {count}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* footer hint when data is shown */}
        {!isLoading && !isFetching && filteredData.length > 0 && (
          <div style={{ padding: "10px 20px", borderTop: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA", textAlign: "right" }}>
            <span style={{ fontSize: 12, color: "#9E9EAD" }}>
              Showing {filteredData.length} agent{filteredData.length !== 1 ? "s" : ""}
              {searchQuery ? ` matching "${searchQuery}"` : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
