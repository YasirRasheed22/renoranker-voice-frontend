// pages/AgentKPIs.tsx
//@ts-nocheck
import React, { useEffect, useRef, useState, useMemo } from "react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import {
  Filter,
  ChevronDown,
  RefreshCw,
  User,
  Phone,
  Target,
  Award,
  Clock,
  TrendingUp,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  BarChart3,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { DateInput } from "../components/ui/AppDatePicker";

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const DATE_LABELS = {
  all: "All Time",
  today: "Today",
  week: "This Week",
  month: "This Month",
  custom: "Custom Range",
};

const inputStyle = {
  width: "100%",
  padding: "6px 8px",
  borderRadius: 6,
  border: "1px solid #D0D5DD",
  fontSize: 12,
  outline: "none",
  boxSizing: "border-box",
  background: "#fff",
};

function StatCard({ title, value, icon: Icon, bg, tc, onClick }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      style={{
        background: "#fff",
        border: "1px solid #EAECF0",
        borderRadius: 12,
        padding: "18px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        cursor: onClick ? "pointer" : "default",
      }}
      whileHover={onClick ? { y: -2 } : {}}
      transition={{ duration: 0.15 }}
    >
      <div>
        <p
          style={{
            fontSize: 12,
            color: "#667085",
            fontWeight: 500,
            margin: "0 0 6px",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {title}
        </p>
        <p
          style={{
            fontSize: 26,
            fontWeight: 700,
            color: "#101828",
            margin: 0,
            letterSpacing: "-0.02em",
          }}
        >
          {value}
        </p>
      </div>

      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={18} style={{ color: tc }} />
      </div>
    </motion.div>
  );
}

export default function AgentKPIs() {
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === "ADMIN";
  const isAgent = user?.role === "AGENT";

  const [ownKpis, setOwnKpis] = useState(null);
  const [allAgentsKpis, setAllAgentsKpis] = useState([]);
  const [kpiPage, setKpiPage] = useState(0);
  const KPI_PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);

  const [dateFilter, setDateFilter] = useState("week");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const datePickerRef = useRef(null);

  const fetchOwnKPIs = async () => {
    try {
      const params = new URLSearchParams();
      if (dateFilter !== "all") params.append("filter", dateFilter);
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }

      const res = await api.get(`/voice/agent/kpis?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOwnKpis(res.data);
    } catch (err) {
      console.error("Failed to fetch own KPIs:", err);
    }
  };

  const fetchAllAgentsKPIs = async () => {
    try {
      const params = new URLSearchParams();
      if (dateFilter !== "all") params.append("filter", dateFilter);
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }

      const res = await api.get(`/voice/admin/agents/kpis?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAllAgentsKpis(res.data || []);
    } catch (err) {
      console.error("Failed to fetch all agents KPIs:", err);
    }
  };

  useEffect(() => {
    if (!token || (!isAdmin && !isAgent)) return;

    setLoading(true);

    if (isAgent) {
      fetchOwnKPIs().finally(() => setLoading(false));
    } else if (isAdmin) {
      Promise.all([fetchOwnKPIs(), fetchAllAgentsKPIs()]).finally(() =>
        setLoading(false)
      );
    }
  }, [token, user, dateFilter, customStart, customEnd]);

  useEffect(() => {
    const handler = (e) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (!user || (!isAgent && !isAdmin)) {
    return <div style={{ padding: 24 }}>Access Denied</div>;
  }

  const getDisplayDate = () => {
    if (dateFilter === "custom" && customStart && customEnd) {
      return `${format(new Date(customStart), "dd MMM yyyy")} – ${format(
        new Date(customEnd),
        "dd MMM yyyy"
      )}`;
    }
    return DATE_LABELS[dateFilter] || "Select Period";
  };

  const pagedAgents = useMemo(
    () => allAgentsKpis.slice(kpiPage * KPI_PAGE_SIZE, (kpiPage + 1) * KPI_PAGE_SIZE),
    [allAgentsKpis, kpiPage]
  );
  const kpiPageCount = Math.ceil(allAgentsKpis.length / KPI_PAGE_SIZE);

  const ownDispositionData = ownKpis
    ? {
        labels: ownKpis?.current?.dispositionStats?.map((d) => d.name) || [],
        datasets: [
          {
            label: "Leads by Disposition",
            data: ownKpis?.current?.dispositionStats?.map((d) => d.count) || [],
            backgroundColor:
              ownKpis?.current?.dispositionStats?.map((d) => d.color || "#3b82f6") || [],
            borderRadius: 6,
          },
        ],
      }
    : null;

  const ownDispositionOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  const adminComparisonData =
    allAgentsKpis.length > 0
      ? {
          labels: allAgentsKpis.slice(0, 8).map((a) => a.agent?.name?.split(" ")[0] || "Agent"),
          datasets: [
            {
              label: "Sales Closed",
              data: allAgentsKpis.slice(0, 8).map((a) => a.kpis?.salesClosed || 0),
              backgroundColor: "#10B981",
              borderRadius: 6,
            },
            {
              label: "Total Leads",
              data: allAgentsKpis.slice(0, 8).map((a) => a.kpis?.totalLeads || 0),
              backgroundColor: "#5B5BD6",
              borderRadius: 6,
            },
          ],
        }
      : null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8F9FC",
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #EAECF0",
          padding: "20px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#101828",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            {isAgent ? "Agent KPIs" : "Team KPIs"}
          </h1>
          <p style={{ color: "#667085", fontSize: 13, margin: "2px 0 0" }}>
            {getDisplayDate()}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* Date filter */}
          <div ref={datePickerRef} style={{ position: "relative" }}>
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "8px 14px",
                background: "#fff",
                border: "1px solid #D0D5DD",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
                color: "#344054",
                fontWeight: 500,
              }}
            >
              <Filter size={14} style={{ color: "#667085" }} />
              {getDisplayDate()}
              <ChevronDown
                size={13}
                style={{
                  color: "#667085",
                  transform: showDatePicker ? "rotate(180deg)" : "none",
                  transition: "transform 0.2s",
                }}
              />
            </button>

            <AnimatePresence>
              {showDatePicker && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  style={{
                    position: "absolute",
                    top: "calc(100% + 6px)",
                    right: 0,
                    background: "#fff",
                    border: "1px solid #EAECF0",
                    borderRadius: 12,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
                    zIndex: 100,
                    padding: 8,
                    minWidth: 210,
                  }}
                >
                  {["all", "today", "week", "month"].map((f) => (
                    <button
                      key={f}
                      onClick={() => {
                        setDateFilter(f);
                        setShowDatePicker(false);
                        setCustomStart("");
                        setCustomEnd("");
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "none",
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: dateFilter === f ? 600 : 400,
                        background: dateFilter === f ? "#EFF6FF" : "transparent",
                        color: dateFilter === f ? "#5B5BD6" : "#344054",
                      }}
                    >
                      {DATE_LABELS[f]}
                    </button>
                  ))}

                  <button
                    onClick={() => setDateFilter("custom")}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "none",
                      cursor: "pointer",
                      fontSize: 13,
                      fontWeight: dateFilter === "custom" ? 600 : 400,
                      background: dateFilter === "custom" ? "#EFF6FF" : "transparent",
                      color: dateFilter === "custom" ? "#5B5BD6" : "#344054",
                    }}
                  >
                    Custom Range
                  </button>

                  {dateFilter === "custom" && (
                    <div
                      style={{
                        padding: "10px 8px 4px",
                        borderTop: "1px solid #F2F4F7",
                        marginTop: 4,
                      }}
                    >
                      <label
                        style={{
                          fontSize: 11,
                          color: "#667085",
                          fontWeight: 500,
                          display: "block",
                          marginBottom: 4,
                        }}
                      >
                        Start Date
                      </label>
                      <DateInput
                        value={customStart}
                        onChange={(val) => setCustomStart(val)}
                        style={{ ...inputStyle, marginBottom: 8 }}
                      />

                      <label
                        style={{
                          fontSize: 11,
                          color: "#667085",
                          fontWeight: 500,
                          display: "block",
                          marginBottom: 4,
                        }}
                      >
                        End Date
                      </label>
                      <DateInput
                        value={customEnd}
                        onChange={(val) => setCustomEnd(val)}
                        style={{ ...inputStyle, marginBottom: 8 }}
                      />

                      <button
                        onClick={() => {
                          if (customStart && customEnd) setShowDatePicker(false);
                        }}
                        disabled={!customStart || !customEnd}
                        style={{
                          width: "100%",
                          padding: "7px",
                          borderRadius: 7,
                          border: "none",
                          background:
                            customStart && customEnd ? "#5B5BD6" : "#E5E7EB",
                          color: customStart && customEnd ? "#fff" : "#9CA3AF",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor:
                            customStart && customEnd ? "pointer" : "not-allowed",
                        }}
                      >
                        Apply Range
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={() => {
              if (isAgent) fetchOwnKPIs();
              else Promise.all([fetchOwnKPIs(), fetchAllAgentsKPIs()]);
            }}
            disabled={loading}
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              border: "1px solid #D0D5DD",
              background: "#fff",
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#344054",
            }}
          >
            <RefreshCw
              size={16}
              style={{
                animation: loading ? "spin 0.8s linear infinite" : "none",
              }}
            />
          </button>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      </div>

      <div style={{ padding: "24px 28px" }}>
        {loading ? (
          <div style={{ padding: "80px 0", textAlign: "center" }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                border: "3px solid #DBEAFE",
                borderTopColor: "#5B5BD6",
                animation: "spin 0.7s linear infinite",
                margin: "0 auto 12px",
              }}
            />
            <p style={{ fontSize: 13, color: "#98A2B3", margin: 0 }}>
              Loading performance data...
            </p>
          </div>
        ) : (
          <>
            {isAgent && ownKpis && (
              <>
                {/* Stat cards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 16,
                    marginBottom: 24,
                  }}
                >
                  <StatCard
                    title="Total Leads"
                    value={ownKpis?.current?.totalLeads || 0}
                    icon={User}
                    bg="#EFF6FF"
                    tc="#4747C2"
                    onClick={() => navigate(`/kpi-detail/totalLeads?filter=${dateFilter}`)}
                  />
                  <StatCard
                    title="Sales Closed"
                    value={ownKpis?.current?.salesClosed || 0}
                    icon={Award}
                    bg="#F0FDF4"
                    tc="#15803D"
                    onClick={() => navigate(`/kpi-detail/salesClosed?filter=${dateFilter}`)}
                  />
                  <StatCard
                    title="Total Calls"
                    value={ownKpis?.current?.totalCalls || 0}
                    icon={Phone}
                    bg="#FFF7ED"
                    tc="#C2410C"
                    onClick={() => navigate(`/kpi-detail/totalCalls?filter=${dateFilter}`)}
                  />
                  <StatCard
                    title="Dispositions"
                    value={ownKpis?.current?.dispositionStats?.length || 0}
                    icon={Target}
                    bg="#F5F3FF"
                    tc="#7C3AED"
                  />
                </div>

                {/* Dynamic disposition cards */}
                {ownKpis?.current?.dispositionStats?.length > 0 && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 16,
                      marginBottom: 24,
                    }}
                  >
                    {ownKpis.current.dispositionStats.map((dispo, idx) => (
                      <motion.div
                        key={dispo.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                      >
                        <StatCard
                          title={dispo.name}
                          value={dispo.count}
                          icon={Target}
                          bg="#FFF7ED"
                          tc="#EA580C"
                          onClick={() =>
                            navigate(
                              `/kpi-detail/disposition?dispositionId=${dispo.id}&filter=${dateFilter}`
                            )
                          }
                        />
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Chart */}
                <div
                  style={{
                    background: "#fff",
                    border: "1px solid #EAECF0",
                    borderRadius: 12,
                    overflow: "hidden",
                    marginBottom: 24,
                  }}
                >
                  <div
                    style={{
                      padding: "14px 20px",
                      borderBottom: "1px solid #EAECF0",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <BarChart3 size={16} style={{ color: "#667085" }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#344054" }}>
                      Performance Overview
                    </span>
                  </div>

                  <div style={{ padding: 20, height: 320 }}>
                    {ownDispositionData ? (
                      <Bar data={ownDispositionData} options={ownDispositionOptions} />
                    ) : (
                      <div
                        style={{
                          height: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#98A2B3",
                          fontSize: 13,
                        }}
                      >
                        No chart data available
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {isAdmin && (
              <>
                {/* Admin summary cards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 16,
                    marginBottom: 24,
                  }}
                >
                  <StatCard
                    title="Agents"
                    value={allAgentsKpis.length}
                    icon={User}
                    bg="#EFF6FF"
                    tc="#4747C2"
                  />
                  <StatCard
                    title="Total Leads"
                    value={allAgentsKpis.reduce((a, c) => a + (c?.kpis?.totalLeads || 0), 0)}
                    icon={Target}
                    bg="#F5F3FF"
                    tc="#7C3AED"
                  />
                  <StatCard
                    title="Sales Closed"
                    value={allAgentsKpis.reduce((a, c) => a + (c?.kpis?.salesClosed || 0), 0)}
                    icon={Award}
                    bg="#F0FDF4"
                    tc="#15803D"
                  />
                  <StatCard
                    title="Total Calls"
                    value={allAgentsKpis.reduce((a, c) => a + (c?.kpis?.totalCalls || 0), 0)}
                    icon={Phone}
                    bg="#FFF7ED"
                    tc="#C2410C"
                  />
                </div>

                {/* Agents table */}
                <div
                  style={{
                    background: "#fff",
                    border: "1px solid #EAECF0",
                    borderRadius: 12,
                    overflow: "hidden",
                    marginBottom: 24,
                  }}
                >
                  <div
                    style={{
                      padding: "14px 20px",
                      borderBottom: "1px solid #EAECF0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#344054" }}>
                      All Agents
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        color: "#98A2B3",
                        background: "#F9FAFB",
                        border: "1px solid #EAECF0",
                        borderRadius: 20,
                        padding: "2px 10px",
                      }}
                    >
                      {allAgentsKpis.length} records
                    </span>
                  </div>

                  {allAgentsKpis.length === 0 ? (
                    <div style={{ padding: "60px 0", textAlign: "center" }}>
                      <User
                        size={32}
                        style={{
                          color: "#D0D5DD",
                          margin: "0 auto 10px",
                          display: "block",
                        }}
                      />
                      <p
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                          color: "#344054",
                          margin: "0 0 4px",
                        }}
                      >
                        No agent performance data available
                      </p>
                      <p style={{ fontSize: 13, color: "#98A2B3", margin: 0 }}>
                        Try adjusting your date filter
                      </p>
                    </div>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr style={{ background: "#F9FAFB" }}>
                            <th
                              style={{
                                padding: "10px 20px",
                                textAlign: "left",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#667085",
                                letterSpacing: "0.05em",
                                textTransform: "uppercase",
                                whiteSpace: "nowrap",
                              }}
                            >
                              Agent
                            </th>
                            <th
                              style={{
                                padding: "10px 20px",
                                textAlign: "center",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#667085",
                                letterSpacing: "0.05em",
                                textTransform: "uppercase",
                              }}
                            >
                              Leads
                            </th>
                            <th
                              style={{
                                padding: "10px 20px",
                                textAlign: "center",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#667085",
                                letterSpacing: "0.05em",
                                textTransform: "uppercase",
                              }}
                            >
                              Sales
                            </th>
                            <th
                              style={{
                                padding: "10px 20px",
                                textAlign: "center",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#667085",
                                letterSpacing: "0.05em",
                                textTransform: "uppercase",
                              }}
                            >
                              Calls
                            </th>
                            {(allAgentsKpis[0]?.kpis?.dispositionStats || []).map((d) => (
                              <th
                                key={d.id}
                                style={{
                                  padding: "10px 20px",
                                  textAlign: "center",
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: "#667085",
                                  letterSpacing: "0.05em",
                                  textTransform: "uppercase",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {d.name}
                              </th>
                            ))}
                            <th
                              style={{
                                padding: "10px 20px",
                                textAlign: "right",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#667085",
                                letterSpacing: "0.05em",
                                textTransform: "uppercase",
                              }}
                            >
                              
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {pagedAgents.map((item, idx) => (
                            <motion.tr
                              key={item.agent.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: idx * 0.03 }}
                              style={{
                                borderTop: "1px solid #F2F4F7",
                                transition: "background 0.12s",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = "#F9FAFB";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = "transparent";
                              }}
                            >
                              <td style={{ padding: "13px 20px", whiteSpace: "nowrap" }}>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 10,
                                  }}
                                >
                                  <div
                                    style={{
                                      width: 34,
                                      height: 34,
                                      borderRadius: "50%",
                                      background: "#EFF6FF",
                                      color: "#4747C2",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: 12,
                                      fontWeight: 600,
                                      flexShrink: 0,
                                    }}
                                  >
                                    {(item.agent.name || "A")
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                  <span
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 600,
                                      color: "#101828",
                                    }}
                                  >
                                    {item.agent.name || "—"}
                                  </span>
                                </div>
                              </td>

                              <td
                                style={{
                                  padding: "13px 20px",
                                  textAlign: "center",
                                  fontSize: 13,
                                  color: "#344054",
                                  cursor: "pointer",
                                }}
                                onClick={() =>
                                  navigate(
                                    `/admin/kpi-detail/totalLeads?agentId=${item.agent.id}&filter=${dateFilter}${
                                      dateFilter === "custom"
                                        ? `&startDate=${customStart}&endDate=${customEnd}`
                                        : ""
                                    }`
                                  )
                                }
                              >
                                {item.kpis.totalLeads || 0}
                              </td>

                              <td
                                style={{
                                  padding: "13px 20px",
                                  textAlign: "center",
                                  fontSize: 13,
                                  color: "#16A34A",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                                onClick={() =>
                                  navigate(
                                    `/admin/kpi-detail/salesClosed?agentId=${item.agent.id}&filter=${dateFilter}${
                                      dateFilter === "custom"
                                        ? `&startDate=${customStart}&endDate=${customEnd}`
                                        : ""
                                    }`
                                  )
                                }
                              >
                                {item.kpis.salesClosed || 0}
                              </td>

                              <td
                                style={{
                                  padding: "13px 20px",
                                  textAlign: "center",
                                  fontSize: 13,
                                  color: "#344054",
                                  cursor: "pointer",
                                }}
                                onClick={() =>
                                  navigate(
                                    `/admin/kpi-detail/totalCalls?agentId=${item.agent.id}&filter=${dateFilter}${
                                      dateFilter === "custom"
                                        ? `&startDate=${customStart}&endDate=${customEnd}`
                                        : ""
                                    }`
                                  )
                                }
                              >
                                {item.kpis.totalCalls || 0}
                              </td>

                              {(item.kpis.dispositionStats || []).map((d) => (
                                <td
                                  key={d.id}
                                  onClick={() =>
                                    navigate(
                                      `/admin/kpi-detail/disposition?agentId=${item.agent.id}&dispositionId=${d.id}&filter=${dateFilter}`
                                    )
                                  }
                                  style={{
                                    padding: "13px 20px",
                                    textAlign: "center",
                                    fontSize: 13,
                                    color: "#344054",
                                    cursor: "pointer",
                                  }}
                                >
                                  {d.count}
                                </td>
                              ))}

                              <td style={{ padding: "13px 20px", textAlign: "right" }}>
                                <ChevronRight size={14} style={{ color: "#D0D5DD" }} />
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination */}
                  {allAgentsKpis.length > KPI_PAGE_SIZE && (
                    <div style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "12px 20px", borderTop: "1px solid #F2F4F7", flexWrap: "wrap", gap: 8,
                    }}>
                      <span style={{ fontSize: 12, color: "#98A2B3" }}>
                        Showing{" "}
                        <strong style={{ color: "#101828" }}>{kpiPage * KPI_PAGE_SIZE + 1}</strong>
                        {" – "}
                        <strong style={{ color: "#101828" }}>{Math.min((kpiPage + 1) * KPI_PAGE_SIZE, allAgentsKpis.length)}</strong>
                        {" of "}
                        <strong style={{ color: "#101828" }}>{allAgentsKpis.length}</strong>
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                          onClick={() => setKpiPage((p) => Math.max(0, p - 1))}
                          disabled={kpiPage === 0}
                          style={{ width: 30, height: 30, borderRadius: 7, border: "1px solid #EAECF0", background: "#fff", cursor: kpiPage === 0 ? "not-allowed" : "pointer", opacity: kpiPage === 0 ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#344054" }}
                        >
                          <ArrowLeft size={13} />
                        </button>
                        <span style={{ padding: "4px 12px", borderRadius: 7, background: "#EFF6FF", color: "#5B5BD6", fontSize: 12, fontWeight: 700 }}>
                          {kpiPage + 1} / {kpiPageCount}
                        </span>
                        <button
                          onClick={() => setKpiPage((p) => Math.min(kpiPageCount - 1, p + 1))}
                          disabled={kpiPage >= kpiPageCount - 1}
                          style={{ width: 30, height: 30, borderRadius: 7, border: "1px solid #EAECF0", background: "#fff", cursor: kpiPage >= kpiPageCount - 1 ? "not-allowed" : "pointer", opacity: kpiPage >= kpiPageCount - 1 ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#344054" }}
                        >
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Chart */}
                {adminComparisonData && (
                  <div
                    style={{
                      background: "#fff",
                      border: "1px solid #EAECF0",
                      borderRadius: 12,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "14px 20px",
                        borderBottom: "1px solid #EAECF0",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <TrendingUp size={16} style={{ color: "#667085" }} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: "#344054" }}>
                        Top Agents – Performance Comparison
                      </span>
                    </div>

                    <div style={{ padding: 20, height: 340 }}>
                      <Bar
                        data={adminComparisonData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          scales: {
                            y: { beginAtZero: true },
                          },
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {!loading && (
          <div
            style={{
              marginTop: 18,
              textAlign: "center",
              fontSize: 12,
              color: "#98A2B3",
            }}
          >
            Data reflects leads, calls, follow-ups and sales in selected time range • Last updated{" "}
            {format(new Date(), "dd MMM yyyy hh:mm a")}
          </div>
        )}
      </div>
    </div>
  );
}