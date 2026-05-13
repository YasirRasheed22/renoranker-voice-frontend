// src/pages/TeamDashboard.tsx  (Supervisor Dashboard)
// @ts-nocheck
import React, { useState, useEffect } from "react";
import Select from "react-select";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, LineChart, Line, ResponsiveContainer,
} from "recharts";
import {
  Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed,
  Voicemail, Users, TrendingUp, BarChart3, Calendar,
  UserCheck, UserX, PhoneCall, Edit, Plus, X, Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../api";
import { toast } from "react-hot-toast";
import { io } from "socket.io-client";
import { API_URL } from "../main";
import { useNavigate } from "react-router-dom";
import LiveCallForAgent from "../components/LiveCallForAgent";

/* ─── styles ──────────────────────────────────────────── */
const card: React.CSSProperties = {
  background: "#fff",
  borderRadius: 16,
  border: "1px solid rgba(0,0,0,0.07)",
  boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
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
  singleValue:  (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13.5 }),
};

const selectStylesLight = {
  ...selectStyles,
  control: (p: any, s: any) => ({
    ...p,
    border: "1px solid rgba(255,255,255,0.25)",
    borderRadius: 10,
    padding: "2px 4px",
    boxShadow: s.isFocused ? "0 0 0 3px rgba(255,255,255,0.2)" : "none",
    "&:hover": { borderColor: "rgba(255,255,255,0.40)" },
    minHeight: 40,
    background: "rgba(255,255,255,0.15)",
    fontSize: 13.5,
  }),
  placeholder: (p: any) => ({ ...p, color: "rgba(255,255,255,0.7)", fontSize: 13.5 }),
  singleValue:  (p: any) => ({ ...p, color: "#fff", fontSize: 13.5 }),
  dropdownIndicator: (p: any) => ({ ...p, color: "rgba(255,255,255,0.7)" }),
  indicatorSeparator: () => ({ display: "none" }),
};

const dateRangeOptions = [
  { value: "today",     label: "Today"      },
  { value: "yesterday", label: "Yesterday"  },
  { value: "week",      label: "This Week"  },
  { value: "month",     label: "This Month" },
];

/* ─── StatCard ───────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, accent, onClick }: any) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
      onClick={onClick}
      style={{ ...card, padding: "18px 20px", cursor: onClick ? "pointer" : "default", position: "relative", overflow: "visible" }}
    >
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
    </motion.div>
  );
}

/* ─── Custom Chart Tooltip ───────────────────────────── */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 8px 24px rgba(0,0,0,0.10)", padding: "10px 14px", fontFamily: "'Inter', sans-serif" }}>
      <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: "#9E9EAD" }}>{label}</p>
      {payload.map((e: any) => (
        <p key={e.dataKey} style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: e.color }}>
          {e.name}: <span style={{ color: "#0D0D12" }}>{e.value}</span>
        </p>
      ))}
    </div>
  );
}

/* ─── Remove Confirm Toast ───────────────────────────── */
function RemoveToast({ name, onConfirm, onCancel, t }: any) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: "18px 20px", boxShadow: "0 12px 36px rgba(0,0,0,0.16)", border: "1px solid rgba(0,0,0,0.08)", maxWidth: 340, fontFamily: "'Inter',sans-serif" }}>
      <p style={{ margin: "0 0 6px", fontWeight: 700, fontSize: 14, color: "#0D0D12" }}>Remove Agent</p>
      <p style={{ margin: "0 0 16px", fontSize: 13, color: "#6B6B7B" }}>Remove <strong>{name}</strong> from the team?</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button onClick={() => { toast.dismiss(t.id); onCancel?.(); }}
          style={{ padding: "7px 16px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
          Cancel
        </button>
        <button onClick={() => { toast.dismiss(t.id); onConfirm(); }}
          style={{ padding: "7px 16px", borderRadius: 8, border: "none", background: "#EF4444", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
          Remove
        </button>
      </div>
    </div>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function TeamDashboard() {
  const user     = JSON.parse(localStorage.getItem("user") || "{}");
  const token    = localStorage.getItem("token") || "";
  const navigate = useNavigate();

  const [selectedTeam, setSelectedTeam]         = useState<any>(null);
  const [teamsOptions, setTeamsOptions]         = useState<any[]>([]);
  const [selectedDateRange, setSelectedDateRange] = useState(dateRangeOptions[2]);
  const [selectedAgent, setSelectedAgent]       = useState({ value: "all", label: "All Agents" });
  const [agentsOptions, setAgentsOptions]       = useState([{ value: "all", label: "All Agents" }]);
  const [showAddModal, setShowAddModal]         = useState(false);
  const [selectedAgentToAdd, setSelectedAgentToAdd] = useState<any>(null);
  const [allAgents, setAllAgents]               = useState<any[]>([]);
  const [removingAgentId, setRemovingAgentId]   = useState<any>(null);
  const [dashboardData, setDashboardData]       = useState<any>({
    today: { dialed:0, received:0, answered:0, missed:0, connected:0, voicemail:0 },
    overall: { dialed:0, received:0, answered:0, missed:0, connected:0, voicemail:0 },
    liveCalls: [], weeklyTrend: [], agentPerformance: [],
    agents: { total:0, available:0, onCall:0, paused:0 },
  });
  const [loading, setLoading]                   = useState(true);
  const [monitorCall, setMonitorCall]           = useState<any>(null);
  const [calls, setCalls]                       = useState<any[]>([]);

  const priv = selectedTeam?.privileges || dashboardData?.privileges || {};

  /* load teams */
  useEffect(() => {
    if (user?.supervisedTeams?.length > 0) {
      const options = user.supervisedTeams.map((team: any) => ({
        value: team.id, label: team.name,
        description: team.description,
        privileges: team.privileges?.[0] || {},
      }));
      setTeamsOptions(options);
      if (options.length >= 1) setSelectedTeam(options[0]);
    } else {
      toast.error("You don't have access to the team dashboard");
      navigate("/dashboard");
    }
  }, []);

  /* load agents when team changes */
  useEffect(() => {
    if (!selectedTeam?.value) return;
    api.get(`/voice/team/${selectedTeam.value}/agents`)
      .then(res => {
        if (res.data.success) {
          const opts = res.data.data.map((u: any) => ({ value: u.id, label: u.name }));
          setAgentsOptions([{ value: "all", label: "All Agents" }, ...opts]);
          setSelectedAgent({ value: "all", label: "All Agents" });
        }
      })
      .catch(() => toast.error("Failed to load team agents"));
  }, [selectedTeam]);

  /* fetch dashboard data */
  const fetchData = async () => {
    if (!selectedTeam?.value) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("dateRange", selectedDateRange.value);
      if (selectedAgent.value !== "all") params.append("agentId", selectedAgent.value);
      const res = await api.get(`/voice/team/${selectedTeam.value}/dashboard?${params}`);
      if (res.data.success) setDashboardData(res.data.data);
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [selectedTeam, selectedDateRange, selectedAgent]);

  /* fetch live calls */
  useEffect(() => {
    if (!selectedTeam?.value) return;
    api.get(`/voice/team/${selectedTeam.value}/fetch/live-calls`)
      .then(res => setCalls(res.data || []))
      .catch(() => {});
  }, [selectedTeam]);

  /* socket: live calls + agent status */
  useEffect(() => {
    if (!priv.listenLiveCalls) return;
    const socket = io(API_URL, { transports: ["websocket"] });
    socket.on("new-live-call", (call: any) => {
      if (call.agentTeamId === selectedTeam?.value) {
        setDashboardData((prev: any) => ({ ...prev, liveCalls: [...(prev.liveCalls || []), call] }));
      }
    });
    socket.on("live-call-ended", ({ conferenceName }: any) => {
      setDashboardData((prev: any) => ({
        ...prev,
        liveCalls: prev.liveCalls?.filter((c: any) => c.conferenceName !== conferenceName) || [],
      }));
      if (monitorCall?.conferenceName === conferenceName) { setMonitorCall(null); }
    });
    return () => { socket.disconnect(); };
  }, [priv.listenLiveCalls, selectedTeam]);

  useEffect(() => {
    if (!selectedTeam?.value) return;
    const socket = io(API_URL, { transports: ["websocket"] });
    socket.emit("join-team", { teamId: selectedTeam.value });
    socket.on("agentStatusUpdate", (payload: any) => {
      if (payload.teamId !== selectedTeam.value) return;
      setDashboardData((prev: any) => ({
        ...prev,
        agents: { ...prev.agents, ...payload.liveStats },
      }));
    });
    return () => { socket.emit("leave-team", { teamId: selectedTeam.value }); socket.disconnect(); };
  }, [selectedTeam]);

  /* helpers */
  const fetchAvailableAgents = async () => {
    try {
      const res = await api.get("/auth/all");
      const teamIds = new Set(dashboardData?.agents?.list?.map((a: any) => a.id) || []);
      setAllAgents(res.data.filter((u: any) => !teamIds.has(u.id) && u.role === "AGENT" && u.id !== user?.id));
    } catch { toast.error("Failed to load available agents"); }
  };

  const handleOpenAddModal = () => {
    fetchAvailableAgents();
    setShowAddModal(true);
    setSelectedAgentToAdd(null);
  };

  const handleAddAgent = async () => {
    if (!selectedAgentToAdd) return toast.error("Select an agent");
    const { id: agentId, name: agentName } = selectedAgentToAdd;
    setDashboardData((prev: any) => ({
      ...prev,
      agents: { ...prev.agents, list: [...(prev.agents?.list || []), { id: agentId, name: agentName, status: "AVAILABLE" }], total: (prev.agents?.total || 0) + 1 },
    }));
    try {
      await api.patch(`/voice/team/${selectedTeam.value}/assign-agent`, { agentId });
      toast.success(`${agentName} added to team`);
      setShowAddModal(false);
    } catch {
      toast.error("Failed to add agent");
      setDashboardData((prev: any) => ({
        ...prev,
        agents: { ...prev.agents, list: prev.agents.list.filter((a: any) => a.id !== agentId), total: prev.agents.total - 1 },
      }));
    }
  };

  const handleRemoveAgent = (agentId: any, agentName: string) => {
    toast.custom((t) => (
      <RemoveToast name={agentName} t={t} onConfirm={async () => {
        setRemovingAgentId(agentId);
        setDashboardData((prev: any) => ({
          ...prev,
          agents: { ...prev.agents, list: prev.agents.list.filter((a: any) => a.id !== agentId), total: prev.agents.total - 1 },
        }));
        try {
          await api.patch(`/voice/team/${selectedTeam.value}/remove-agent`, { agentId });
          toast.success(`${agentName} removed`);
        } catch {
          toast.error("Failed to remove agent");
          fetchData();
        } finally { setRemovingAgentId(null); }
      }} />
    ), { duration: Infinity });
  };

  const handleAgentStatClick = (status: string) => {
    const params = new URLSearchParams({ status, dateRange: selectedDateRange.value });
    if (selectedAgent?.value !== "all") params.append("agentId", selectedAgent.value);
    navigate(`/team/${selectedTeam.value}/agents?${params}`);
  };

  const handleCallStatClick = (type: string) => {
    const params = new URLSearchParams({ type, dateRange: selectedDateRange.value });
    if (selectedAgent?.value !== "all") params.append("agentId", selectedAgent.value);
    navigate(`/team/${selectedTeam.value}/calls?${params}`);
  };

  /* ─── Render ── */
  return (
    <div style={{ minHeight: "100vh", background: "#F6F7F9", fontFamily: "'Inter', -apple-system, sans-serif", paddingBottom: 48 }}>

      {/* ── Header ── */}
      <div style={{ background: "linear-gradient(135deg, #5B5BD6 0%, #4747C2 100%)", padding: "20px 24px", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 13, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <BarChart3 size={24} color="#fff" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#fff", letterSpacing: "-0.3px" }}>Supervisor Dashboard</h1>
              <p style={{ margin: 0, fontSize: 12.5, color: "rgba(255,255,255,0.75)" }}>Real-time team performance & call analytics</p>
            </div>
          </div>
          {/* Team selector */}
          <div style={{ width: 280 }}>
            <Select
              options={teamsOptions}
              value={selectedTeam}
              onChange={setSelectedTeam}
              placeholder="Select Team…"
              styles={selectStylesLight}
            />
          </div>
        </div>
      </div>

      <div style={{ padding: "0 24px" }}>

        {/* ── Agent status cards ── */}
        {priv?.manageAgentStatus && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
            <StatCard label="Total Agents" value={dashboardData?.agents?.total    || 0} icon={Users}     accent="#5B5BD6" onClick={() => handleAgentStatClick("all")}       />
            <StatCard label="Available"    value={dashboardData?.agents?.available || 0} icon={UserCheck} accent="#10B981" onClick={() => handleAgentStatClick("AVAILABLE")} />
            <StatCard label="On Call"      value={dashboardData?.agents?.onCall    || 0} icon={PhoneCall} accent="#F59E0B" onClick={() => handleAgentStatClick("ON_CALL")}   />
            <StatCard label="Paused"       value={dashboardData?.agents?.paused    || 0} icon={UserX}     accent="#EF4444" onClick={() => handleAgentStatClick("PAUSED")}    />
          </div>
        )}

        {/* ── Filters bar ── */}
        {selectedTeam && (
          <div style={{ ...card, padding: "18px 20px", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", flex: 1 }}>
                {/* Date Range */}
                <div style={{ minWidth: 200 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
                    <Calendar size={12} /> Date Range
                  </label>
                  <Select options={dateRangeOptions} value={selectedDateRange} onChange={setSelectedDateRange} styles={selectStyles} />
                </div>
                {/* Agent Filter */}
                <div style={{ minWidth: 200 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
                    <Users size={12} /> Agent
                  </label>
                  <Select options={agentsOptions} value={selectedAgent} onChange={setSelectedAgent} styles={selectStyles} />
                </div>
              </div>
              {/* Action buttons */}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {priv.editTeamSettings && (
                  <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={() => navigate("/team/edit/" + selectedTeam.value)}
                    style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 18px", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13.5, cursor: "pointer", boxShadow: "0 2px 10px rgba(91,91,214,0.28)" }}>
                    <Edit size={14} /> Edit Team
                  </motion.button>
                )}
                {priv.addMembers && (
                  <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={handleOpenAddModal}
                    style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 18px", borderRadius: 10, border: "none", background: "#10B981", color: "#fff", fontWeight: 700, fontSize: 13.5, cursor: "pointer", boxShadow: "0 2px 10px rgba(16,185,129,0.28)" }}>
                    <Plus size={14} /> Add Member
                  </motion.button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Loading ── */}
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 0" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite", margin: "0 auto 14px" }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <p style={{ margin: 0, fontSize: 14, color: "#9E9EAD" }}>Loading team dashboard…</p>
            </div>
          </div>
        ) : !selectedTeam ? (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <div style={{ width: 64, height: 64, borderRadius: 18, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <BarChart3 size={28} color="#5B5BD6" />
            </div>
            <p style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800, color: "#0D0D12" }}>Select a Team</p>
            <p style={{ margin: 0, fontSize: 13.5, color: "#9E9EAD" }}>Choose a team from the dropdown above to view real-time analytics</p>
          </div>
        ) : (
          <>
            {/* ── Live Calls ── */}
            {priv.listenLiveCalls && (
              <div style={{ background: "linear-gradient(135deg, #5B5BD6 0%, #4747C2 100%)", borderRadius: 16, padding: "18px 20px", marginBottom: 20, color: "#fff" }}>
                <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                  <PhoneCall size={18} /> Live Calls ({dashboardData?.liveCalls?.length || 0})
                </h3>
                <div style={{ maxHeight: 400, overflowY: "auto" }}>
                  <LiveCallForAgent calls={calls} />
                </div>
              </div>
            )}

            {/* ── Call stat cards ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 }}>
              {[
                { type: "dialed",    label: "Dialed",     icon: PhoneOutgoing, accent: "#8B5CF6", key: "dialed"    },
                { type: "received",  label: "Received",   icon: PhoneIncoming, accent: "#06B6D4", key: "received"  },
                { type: "answered",  label: "Answered",   icon: Phone,         accent: "#10B981", key: "answered"  },
                { type: "missed",    label: "Missed",     icon: PhoneMissed,   accent: "#EF4444", key: "missed"    },
                { type: "connected", label: "Connected",  icon: Users,         accent: "#5B5BD6", key: "connected" },
                { type: "voicemail", label: "Voicemail",  icon: Voicemail,     accent: "#F59E0B", key: "voicemail" },
              ].map(s => (
                <StatCard
                  key={s.type}
                  label={s.label}
                  value={dashboardData?.overall?.[s.key] || 0}
                  icon={s.icon}
                  accent={s.accent}
                  onClick={() => handleCallStatClick(s.type)}
                />
              ))}
            </div>

            {/* ── Charts ── */}
            {priv.monitorPerformance && dashboardData?.agentPerformance?.length > 0 && (
              <div style={{ ...card, padding: "20px 20px 16px", marginBottom: 20 }}>
                <p style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#0D0D12", display: "flex", alignItems: "center", gap: 8 }}>
                  <Users size={16} color="#5B5BD6" /> Agent Performance
                </p>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={dashboardData.agentPerformance} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9E9EAD" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#9E9EAD" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="calls" name="Calls" fill="#5B5BD6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {priv.viewDashboard && dashboardData?.weeklyTrend?.length > 0 && (
              <div style={{ ...card, padding: "20px 20px 16px" }}>
                <p style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#0D0D12", display: "flex", alignItems: "center", gap: 8 }}>
                  <TrendingUp size={16} color="#5B5BD6" /> Weekly Call Trend
                </p>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={dashboardData.weeklyTrend} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9E9EAD" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#9E9EAD" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12, color: "#6B6B7B", paddingTop: 10 }} />
                    <Line type="monotone" dataKey="calls"    name="Total Calls" stroke="#5B5BD6" strokeWidth={2.5} dot={{ r: 4, fill: "#5B5BD6", strokeWidth: 0 }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="answered" name="Answered"    stroke="#10B981" strokeWidth={2}   dot={{ r: 3, fill: "#10B981", strokeWidth: 0 }} />
                    <Line type="monotone" dataKey="missed"   name="Missed"      stroke="#EF4444" strokeWidth={2}   dot={{ r: 3, fill: "#EF4444", strokeWidth: 0 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Add Member Modal ── */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 20 }}
            onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              style={{ background: "#fff", borderRadius: 20, padding: "28px 28px 24px", width: "100%", maxWidth: 440, boxShadow: "0 24px 60px rgba(0,0,0,0.18)", fontFamily: "'Inter',sans-serif" }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(91,91,214,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Plus size={18} color="#5B5BD6" />
                  </div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0D0D12" }}>Add Agent to Team</h3>
                </div>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={() => setShowAddModal(false)}
                  style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.08)", background: "#F6F7F9", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <X size={15} color="#6B6B7B" />
                </motion.button>
              </div>

              <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Select Agent</label>
              <Select
                options={allAgents.map((a: any) => ({ value: a.id, label: `${a.name} (${a.email})`, agent: a }))}
                value={selectedAgentToAdd ? { value: selectedAgentToAdd.id, label: `${selectedAgentToAdd.name} (${selectedAgentToAdd.email})` } : null}
                onChange={(opt: any) => setSelectedAgentToAdd(opt ? allAgents.find((a: any) => a.id === opt.value) : null)}
                placeholder="Choose an agent…"
                isClearable
                styles={selectStyles}
              />

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 22 }}>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setShowAddModal(false)}
                  style={{ padding: "9px 20px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>
                  Cancel
                </motion.button>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleAddAgent}
                  disabled={!selectedAgentToAdd}
                  style={{ padding: "9px 24px", borderRadius: 10, border: "none", background: selectedAgentToAdd ? "#5B5BD6" : "#BBBBC8", color: "#fff", fontWeight: 700, fontSize: 13.5, cursor: selectedAgentToAdd ? "pointer" : "not-allowed", boxShadow: selectedAgentToAdd ? "0 2px 10px rgba(91,91,214,0.28)" : "none" }}>
                  Add Agent
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
