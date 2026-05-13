//@ts-nocheck
import React, { useEffect, useRef, useState } from "react";
import {
  User, Phone, DollarSign, TrendingUp,
  ClipboardList, BadgeCheck, Calendar,
  ChevronDown, X, BarChart2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import LeadSaleSidebar from "../components/leads/LeadSaleSidebar";
import { useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import Select from "react-select";
import { toast, Toaster } from "react-hot-toast";
import { DateInput } from "../components/ui/AppDatePicker";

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

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5, fontWeight: 800, color: "#9E9EAD",
  letterSpacing: "0.07em", textTransform: "uppercase",
  display: "flex", alignItems: "center", gap: 7,
};

/* ─── react-select theme ─────────────────────────────── */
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

/* ─── chart colours ──────────────────────────────────── */
const PIE_COLORS = ["#5B5BD6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"];

/* ─── date label map ─────────────────────────────────── */
const DATE_LABELS: Record<string, string> = {
  all: "All Time", today: "Today", week: "This Week",
  month: "This Month", custom: "Custom Range",
};

/* ─── custom tooltip ─────────────────────────────────── */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 8px 24px rgba(0,0,0,0.10)", padding: "10px 14px", fontFamily: "Inter, sans-serif" }}>
      <p style={{ margin: "0 0 6px", fontSize: 11.5, fontWeight: 700, color: "#9E9EAD" }}>{label}</p>
      {payload.map((e: any) => (
        <p key={e.dataKey} style={{ margin: "2px 0 0", fontSize: 13, fontWeight: 700, color: e.color }}>
          {e.name}: <span style={{ color: "#0D0D12" }}>{e.value}</span>
        </p>
      ))}
    </div>
  );
}

/* ─── stat card ──────────────────────────────────────── */
const STAT_META = [
  { type: "leads",   label: "Total Leads",  icon: ClipboardList, accent: "#5B5BD6" },
  { type: "sales",   label: "Total Sales",  icon: BadgeCheck,    accent: "#10B981" },
  { type: "revenue", label: "Revenue",      icon: DollarSign,    accent: "#8B5CF6" },
  { type: "calls",   label: "Total Calls",  icon: Phone,         accent: "#F59E0B" },
];

/* ─── date picker dropdown ───────────────────────────── */
function DatePickerDropdown({ dateFilter, setDateFilter, customStart, setCustomStart, customEnd, setCustomEnd, onClose }) {
  const presets = ["all", "today", "week", "month"];
  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      style={{
        position: "absolute", top: "calc(100% + 8px)", right: 0,
        width: 240, zIndex: 999,
        background: "rgba(255,255,255,0.98)",
        backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
        borderRadius: 14, border: "1px solid rgba(0,0,0,0.09)",
        boxShadow: "0 16px 40px rgba(0,0,0,0.14)",
        padding: "8px",
        fontFamily: "inherit",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {presets.map((f) => (
        <button key={f} onClick={() => { setDateFilter(f); setCustomStart(""); setCustomEnd(""); onClose(); }}
          style={{ width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8, border: "none", background: dateFilter === f ? "rgba(91,91,214,0.08)" : "transparent", color: dateFilter === f ? "#5B5BD6" : "#0D0D12", fontWeight: dateFilter === f ? 700 : 500, fontSize: 13, cursor: "pointer" }}
        >
          {DATE_LABELS[f]}
        </button>
      ))}
      <button onClick={() => setDateFilter("custom")}
        style={{ width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8, border: "none", background: dateFilter === "custom" ? "rgba(91,91,214,0.08)" : "transparent", color: dateFilter === "custom" ? "#5B5BD6" : "#0D0D12", fontWeight: dateFilter === "custom" ? 700 : 500, fontSize: 13, cursor: "pointer" }}
      >
        Custom Range
      </button>

      {dateFilter === "custom" && (
        <div style={{ padding: "10px 8px 4px", borderTop: "1px solid rgba(0,0,0,0.07)", marginTop: 6, display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label style={labelSt}>Start</label>
            <DateInput value={customStart} onChange={(val) => setCustomStart(val)} style={inputStyle} />
          </div>
          <div>
            <label style={labelSt}>End</label>
            <DateInput value={customEnd} onChange={(val) => setCustomEnd(val)} style={inputStyle} />
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => { if (customStart && customEnd) onClose(); }}
            disabled={!customStart || !customEnd}
            style={{ padding: "8px 0", borderRadius: 9, border: "none", background: customStart && customEnd ? "#5B5BD6" : "#BBBBC8", color: "#fff", fontWeight: 700, fontSize: 13, cursor: customStart && customEnd ? "pointer" : "not-allowed" }}
          >
            Apply
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function AdminLeadsDashboard() {
  const { token } = useAuth();
  const navigate  = useNavigate();
  const pickerRef = useRef<HTMLDivElement>(null);

  const [dateFilter, setDateFilter]       = useState("week");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStart, setCustomStart]     = useState("");
  const [customEnd, setCustomEnd]         = useState("");
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [agents, setAgents]               = useState<any[]>([]);

  const [stats, setStats]                 = useState({ totalLeads: 0, totalSales: 0, totalRevenue: 0, totalCalls: 0 });
  const [chartData, setChartData]         = useState<any[]>([]);
  const [dispositionData, setDispositionData] = useState<any[]>([]);
  const [loading, setLoading]             = useState(true);

  const [selectedItem, setSelectedItem]   = useState<any>(null);
  const [itemType, setItemType]           = useState<"lead" | "sale" | null>(null);
  const [sidebarOpen, setSidebarOpen]     = useState(false);

  /* close picker on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowDatePicker(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    api.get("/voice/dashboard/agents")
      .then((res) => {
        const opts = res.data.agents.map((a: any) => ({ value: a.value, label: a.label }));
        setAgents([{ value: null, label: "All Agents" }, ...opts]);
      })
      .catch(() => toast.error("Could not load agents list"));
  }, []);

  const fetchAllData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ dateFilter });
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }
      if (selectedAgent?.value) params.append("agentId", selectedAgent.value);

      const statsRes = await api.get(`/voice/leads-sales/stats?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(statsRes.data.stats || {});
      setChartData(statsRes.data.trend || []);
      setDispositionData(statsRes.data.dispositions || []);
    } catch {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, [token, dateFilter, customStart, customEnd, selectedAgent]);

  const goToDetail = (type: string) => {
    if (type === "revenue") return;
    const params = new URLSearchParams({
      type, dateFilter,
      ...(dateFilter === "custom" && customStart ? { customStart } : {}),
      ...(dateFilter === "custom" && customEnd   ? { customEnd   } : {}),
      ...(selectedAgent?.value ? { agentId: selectedAgent.value.toString() } : {}),
    });
    navigate(`/admin/leads/detail?${params}`);
  };

  const dateLabel = dateFilter === "custom" && customStart && customEnd
    ? `${customStart} → ${customEnd}`
    : DATE_LABELS[dateFilter] ?? "Filter";

  const statValues = [
    stats.totalLeads,
    stats.totalSales,
    stats.totalRevenue ? `$${stats.totalRevenue}` : "$0",
    stats.totalCalls,
  ];

  return (
    <>
      <Toaster position="top-right" />
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", maxWidth: 1200, paddingBottom: 40 }}>

        {/* ── Header ── */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>Leads & Sales Dashboard</h1>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#9E9EAD" }}>Track conversions, revenue and agent performance</p>
          </div>

          {/* Filters row */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {/* Agent selector */}
            <div style={{ width: 210 }}>
              <Select
                value={selectedAgent}
                onChange={setSelectedAgent}
                options={agents}
                placeholder="All Agents"
                styles={selectStyles}
              />
            </div>

            {/* Date picker */}
            <div ref={pickerRef} style={{ position: "relative" }}>
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => setShowDatePicker((v) => !v)}
                style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 14px", borderRadius: 9, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#0D0D12", fontWeight: 600, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}
              >
                <Calendar size={13} color="#9E9EAD" />
                {dateLabel}
                <ChevronDown size={13} color="#9E9EAD" />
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
          </div>
        </div>

        {/* ── Stat cards ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 22 }}>
          {STAT_META.map(({ type, label, icon: Icon, accent }, i) => (
            <motion.div
              key={type}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              whileHover={{ scale: type !== "revenue" ? 1.025 : 1 }}
              onClick={() => goToDetail(type)}
              style={{
                ...card, padding: "18px 20px",
                cursor: type !== "revenue" ? "pointer" : "default",
                overflow: "hidden", position: "relative",
              }}
            >
              {/* accent top bar */}
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: accent, borderRadius: "18px 18px 0 0" }} />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: `${accent}16`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon size={20} color={accent} />
                </div>
                <div style={{ textAlign: "right" }}>
                  <p style={{ margin: "0 0 3px", fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
                  <p style={{ margin: 0, fontSize: 26, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.5px" }}>
                    {loading ? "—" : statValues[i]}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── Charts ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>

          {/* Trend line chart */}
          <div style={{ ...card, padding: "20px 18px" }}>
            <div style={{ ...sectionTitle, marginBottom: 18 }}><TrendingUp size={13} /> Performance Trend</div>
            {loading ? (
              <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
                <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              </div>
            ) : chartData.length === 0 ? (
              <div style={{ height: 280, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <BarChart2 size={28} color="#C4C4CF" />
                <p style={{ fontSize: 13, color: "#9E9EAD" }}>No trend data for this period</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData} margin={{ top: 6, right: 16, left: 0, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9E9EAD" }} axisLine={false} tickLine={false} angle={-30} textAnchor="end" height={48} />
                  <YAxis tick={{ fontSize: 11, fill: "#9E9EAD" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <Line type="monotone" dataKey="leads" stroke="#5B5BD6" strokeWidth={2.5} name="Leads" dot={{ r: 3, fill: "#5B5BD6", strokeWidth: 0 }} activeDot={{ r: 6, fill: "#5B5BD6", stroke: "rgba(91,91,214,0.25)", strokeWidth: 5 }} />
                  <Line type="monotone" dataKey="sales" stroke="#10B981" strokeWidth={2.5} name="Sales" dot={{ r: 3, fill: "#10B981", strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Disposition pie chart */}
          <div style={{ ...card, padding: "20px 18px" }}>
            <div style={{ ...sectionTitle, marginBottom: 18 }}><BarChart2 size={13} /> Disposition Breakdown</div>
            {loading ? (
              <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
              </div>
            ) : dispositionData.length === 0 ? (
              <div style={{ height: 280, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <BarChart2 size={28} color="#C4C4CF" />
                <p style={{ fontSize: 13, color: "#9E9EAD" }}>No disposition data for this period</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={dispositionData} cx="50%" cy="45%" innerRadius={60} outerRadius={100} dataKey="value" paddingAngle={3}>
                    {dispositionData.map((_: any, idx: number) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 8px 24px rgba(0,0,0,0.10)", fontFamily: "Inter, sans-serif", fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <LeadSaleSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          item={selectedItem}
          itemType={itemType}
          onSaveSuccess={fetchAllData}
        />
      </div>
    </>
  );
}
