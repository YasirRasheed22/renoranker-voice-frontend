// src/pages/AdminDashboard.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import Select from "react-select";
import io from "socket.io-client";
import {
  Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed, Voicemail,
  Users, UserCheck, UserX, Clock, TrendingUp, BarChart3, PieChart, Activity,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../main";
import LiveCallsTable from "../components/LiveCallsTable";
import { useNavigate } from "react-router-dom";
import { DateInput } from "../components/ui/AppDatePicker";

const dateRangeOptions = [
  { value: "today",     label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week",      label: "This Week" },
  { value: "month",     label: "This Month" },
  { value: "custom",    label: "Custom Range" },
];

type ChartView = "line" | "bar" | "donut";

const selectStyles = {
  control: (p: any, s: any) => ({
    ...p,
    border: `1px solid ${s.isFocused ? "rgba(91,91,214,0.40)" : "rgba(0,0,0,0.09)"}`,
    borderRadius: 10,
    padding: "1px 4px",
    minHeight: 38,
    background: "#F6F7F9",
    boxShadow: s.isFocused ? "0 0 0 3px rgba(91,91,214,0.10)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.30)" },
    fontFamily: "inherit",
    fontSize: 13,
  }),
  menu: (p: any) => ({
    ...p, borderRadius: 12, boxShadow: "0 12px 28px rgba(0,0,0,0.12)", zIndex: 9999, marginTop: 4,
  }),
  option: (p: any, s: any) => ({
    ...p,
    background: s.isSelected ? "#5B5BD6" : s.isFocused ? "rgba(91,91,214,0.07)" : "#fff",
    color: s.isSelected ? "#fff" : "#0D0D12",
    fontSize: 13, padding: "9px 14px",
  }),
  singleValue: (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13 }),
  placeholder: (p: any) => ({ ...p, color: "#9E9EAD", fontSize: 13 }),
};

const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.90)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
  fontFamily: "'Inter', -apple-system, sans-serif",
};

const inputStyle: React.CSSProperties = {
  padding: "8px 12px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.09)", background: "#F6F7F9",
  fontSize: 13, color: "#0D0D12", outline: "none", fontFamily: "inherit",
  width: "100%", boxSizing: "border-box",
};

export default function AdminDashboard() {
  const { token } = useAuth();
  const navigate  = useNavigate();

  const [selectedDateRange, setSelectedDateRange] = useState(dateRangeOptions[0]);
  const [selectedAgent, setSelectedAgent]         = useState<any>({ value: "all", label: "All Agents" });
  const [agents, setAgents]                       = useState<any[]>([{ value: "all", label: "All Agents" }]);
  const [liveCalls, setLiveCalls]                 = useState<any[]>([]);
  const [showCustomRange, setShowCustomRange]     = useState(false);
  const [customStart, setCustomStart]             = useState("");
  const [customEnd, setCustomEnd]                 = useState("");
  const [chartView, setChartView]                 = useState<ChartView>("line");
  const [liveStats, setLiveStats]                 = useState<any>(null);
  const [callStats, setCallStats]                 = useState<any>(null);
  const [chartData, setChartData]                 = useState<any[]>([]);
  const [donutData, setDonutData]                 = useState<any[]>([]);
  const [loading, setLoading]                     = useState(true);
  const [error, setError]                         = useState<string | null>(null);

  // Socket
  useEffect(() => {
    const socket = io(API_URL, { transports: ["websocket"], autoConnect: true });
    socket.on("agentStatusUpdate", (d: any) => setLiveStats(d.liveStats));
    socket.on("admin-live-calls",  (d: any[]) => setLiveCalls(d));
    socket.on("admin-call-started", (d: any) => setLiveCalls((p) => [...p, d.call]));
    socket.on("admin-call-ended",   ({ conferenceName }: any) =>
      setLiveCalls((p) => p.filter((c) => c.conferenceName !== conferenceName)),
    );
    return () => { socket.disconnect(); };
  }, []);

  // Duration ticker
  useEffect(() => {
    const t = setInterval(() => setLiveCalls((p) => p.map((c) => ({ ...c, duration: c.duration + 1 }))), 1000);
    return () => clearInterval(t);
  }, []);

  // Agents
  useEffect(() => {
    if (!token) return;
    api.get("/voice/dashboard/agents").then((res) => {
      const opts = res.data.agents.map((a: any) => ({ value: a.value, label: a.label }));
      setLiveStats(res.data.liveStats);
      setAgents([{ value: "all", label: "All Agents" }, ...opts]);
    });
  }, [token]);

  // Main data
  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.append("dateRange", selectedDateRange.value);
    if (selectedDateRange.value === "custom" && customStart && customEnd) {
      params.append("customStart", customStart);
      params.append("customEnd", customEnd);
    }
    if (selectedAgent.value !== "all") params.append("agentId", selectedAgent.value);

    Promise.all([
      api.get(`/voice/dashboard/call-stats?${params}`, { headers: { Authorization: `Bearer ${token}` } }),
      api.get(`/voice/dashboard/charts?${params}`,     { headers: { Authorization: `Bearer ${token}` } }),
    ]).then(([statusRes, chartsRes]) => {
      const stats = statusRes.data.callStats;
      setCallStats(stats);
      setChartData(chartsRes.data.lineBarData || []);
      setDonutData([
        { name: "Dialed",   value: stats.dialed,           color: "#5B5BD6" },
        { name: "Answered", value: stats.answered,          color: "#17A363" },
        { name: "Missed",   value: stats.missed,            color: "#D0281A" },
        { name: "Voicemail",value: stats.voicemail || 0,    color: "#D38A00" },
      ]);
    }).catch((err: any) => {
      setError(err.response?.data?.message || "Failed to load dashboard data");
    }).finally(() => setLoading(false));
  }, [token, selectedDateRange, selectedAgent, customStart, customEnd]);

  useEffect(() => { setShowCustomRange(selectedDateRange.value === "custom"); }, [selectedDateRange]);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", flexDirection: "column", gap: 16 }}>
      <div style={{ width: 40, height: 40, border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
      <span style={{ fontSize: 14, color: "#9E9EAD", fontFamily: "inherit" }}>Loading dashboard…</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error) return (
    <div style={{ padding: 24, fontFamily: "inherit" }}>
      <div style={{ ...card, padding: 32, textAlign: "center" }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: "#D0281A" }}>Error</div>
        <div style={{ fontSize: 13, color: "#6B6B7B", marginTop: 8 }}>{error}</div>
        <button onClick={() => window.location.reload()} style={{
          marginTop: 20, padding: "9px 22px", borderRadius: 10,
          background: "#5B5BD6", color: "#fff", border: "none", fontWeight: 600,
          cursor: "pointer", fontSize: 13,
        }}>Retry</button>
      </div>
    </div>
  );

  const liveStatCards = liveStats ? [
    { label: "Ready",   value: liveStats.readyAgents,  icon: UserCheck, color: "#17A363", bg: "#DCFCE7", route: "/admin/agents/status/ready" },
    { label: "Paused",  value: liveStats.pausedAgents, icon: UserX,     color: "#D38A00", bg: "#FEF3C7", route: "/admin/agents/status/paused" },
    { label: "On Call", value: liveStats.onCallAgents, icon: Phone,     color: "#5B5BD6", bg: "#EDEDFB", route: "/admin/agents/status/oncall" },
  ] : [];

  const callStatCards = callStats ? [
    { label: "Dialed",    value: callStats.dialed,    icon: PhoneOutgoing, color: "#5B5BD6", bg: "#EDEDFB" },
    { label: "Received",  value: callStats.received,  icon: PhoneIncoming, color: "#17A363", bg: "#DCFCE7" },
    { label: "Answered",  value: callStats.answered,  icon: Phone,         color: "#0D9488", bg: "#F0FDFA" },
    { label: "Missed",    value: callStats.missed,    icon: PhoneMissed,   color: "#D0281A", bg: "#FEE2E2" },
    { label: "Connected", value: callStats.connected, icon: Users,         color: "#A21CAF", bg: "#FDF4FF" },
    { label: "Voicemail", value: callStats.voicemail, icon: Voicemail,     color: "#D38A00", bg: "#FEF3C7" },
  ] : [];

  const sectionLabel: React.CSSProperties = {
    fontSize: 11, fontWeight: 700, color: "#9E9EAD",
    textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12,
  };

  return (
    <div style={{ padding: 24, fontFamily: "'Inter', -apple-system, sans-serif", display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Page header */}
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color: "#0D0D12", letterSpacing: "-0.03em" }}>Admin Dashboard</div>
        <div style={{ fontSize: 13, color: "#9E9EAD", marginTop: 3 }}>Real-time & historical call centre analytics</div>
      </div>

      {/* Live agent status */}
      {liveStats && (
        <div>
          <div style={sectionLabel}>Live Agent Status</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
            {liveStatCards.map((item) => (
              <div
                key={item.label}
                onClick={() => navigate(item.route)}
                style={{
                  ...card, padding: "16px 20px", cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 14,
                  transition: "transform 0.14s, box-shadow 0.14s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
                  (e.currentTarget as HTMLDivElement).style.boxShadow = "0 8px 28px rgba(0,0,0,0.11)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                  (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 24px rgba(0,0,0,0.07)";
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: item.bg, flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <item.icon size={20} style={{ color: item.color }} />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#9E9EAD", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{item.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: "#0D0D12", lineHeight: 1.2, marginTop: 2 }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div style={{ ...card, padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 160px", minWidth: 160 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#9E9EAD", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Date Range</div>
            <Select
              options={dateRangeOptions}
              value={selectedDateRange}
              onChange={(opt: any) => setSelectedDateRange(opt)}
              styles={selectStyles}
              menuPortalTarget={document.body}
            />
          </div>

          {showCustomRange && (
            <>
              <div style={{ flex: "1 1 130px" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#9E9EAD", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>From</div>
                <DateInput value={customStart} onChange={(val) => setCustomStart(val)} style={inputStyle} />
              </div>
              <div style={{ flex: "1 1 130px" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#9E9EAD", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>To</div>
                <DateInput value={customEnd} onChange={(val) => setCustomEnd(val)} style={inputStyle} />
              </div>
            </>
          )}

          <div style={{ flex: "1 1 160px", minWidth: 160 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#9E9EAD", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Agent</div>
            <Select
              options={agents}
              value={selectedAgent}
              onChange={setSelectedAgent}
              styles={selectStyles}
              menuPortalTarget={document.body}
            />
          </div>
        </div>

        <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(0,0,0,0.06)", fontSize: 12, color: "#9E9EAD" }}>
          Showing: <strong style={{ color: "#5B5BD6" }}>{selectedDateRange.label}</strong>
          {showCustomRange && customStart && customEnd && <span style={{ color: "#5B5BD6" }}> ({customStart} → {customEnd})</span>}
          {" · "}
          <strong style={{ color: "#5B5BD6" }}>{selectedAgent.label}</strong>
        </div>
      </div>

      {/* Call stats */}
      {callStats && (
        <div>
          <div style={sectionLabel}>Call Statistics</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
            {callStatCards.map((stat) => (
              <div key={stat.label} style={{ ...card, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10,
                  background: stat.bg, flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <stat.icon size={17} style={{ color: stat.color }} />
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: "#9E9EAD", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{stat.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "#0D0D12", marginTop: 1 }}>{stat.value ?? 0}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chart */}
      <div style={{ ...card, padding: "20px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <TrendingUp size={18} style={{ color: "#5B5BD6" }} />
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0D0D12" }}>
              {selectedAgent.value === "all" ? "Team Performance Overview" : `${selectedAgent.label}'s Performance`}
            </div>
          </div>

          {/* Chart type switcher */}
          <div style={{ display: "flex", background: "#F6F7F9", borderRadius: 10, padding: 4, gap: 2 }}>
            {([
              { type: "line",  icon: Activity  },
              { type: "bar",   icon: BarChart3  },
              { type: "donut", icon: PieChart   },
            ] as const).map((btn) => (
              <button
                key={btn.type}
                onClick={() => setChartView(btn.type)}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center",
                  width: 34, height: 34, borderRadius: 8, border: "none",
                  background: chartView === btn.type ? "#fff" : "transparent",
                  color: chartView === btn.type ? "#5B5BD6" : "#9E9EAD",
                  cursor: "pointer",
                  boxShadow: chartView === btn.type ? "0 1px 4px rgba(0,0,0,0.10)" : "none",
                  transition: "all 0.12s",
                }}
              >
                <btn.icon size={16} />
              </button>
            ))}
          </div>
        </div>

        <div style={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            {chartView === "line" ? (
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9E9EAD" }} />
                <YAxis tick={{ fontSize: 11, fill: "#9E9EAD" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 8px 24px rgba(0,0,0,0.10)" }} />
                <Legend />
                <Line type="monotone" dataKey="dialed"   stroke="#5B5BD6" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="answered" stroke="#17A363" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="missed"   stroke="#D0281A" strokeWidth={2.5} dot={false} />
              </LineChart>
            ) : chartView === "bar" ? (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9E9EAD" }} />
                <YAxis tick={{ fontSize: 11, fill: "#9E9EAD" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)" }} />
                <Legend />
                <Bar dataKey="dialed"   fill="#5B5BD6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="answered" fill="#17A363" radius={[4, 4, 0, 0]} />
                <Bar dataKey="missed"   fill="#D0281A" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <RechartsPieChart>
                <Pie data={donutData} cx="50%" cy="50%" innerRadius={80} outerRadius={130} paddingAngle={5} dataKey="value">
                  {donutData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)" }} />
                <Legend />
              </RechartsPieChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
