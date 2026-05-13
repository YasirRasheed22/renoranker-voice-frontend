// src/pages/admin/RecordingPage.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import DataTable from "../../components/shared/DataTable";
import type { ColumnDef } from "@tanstack/react-table";
import api from "../../api";
import Select from "react-select";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, PhoneIncoming, PhoneOutgoing, PhoneMissed,
  Play, X, Download, Clock, CheckCircle,
} from "lucide-react";
import InlineAudioPlayer from "../../components/teams/InlineAudioPlayer";
import { API_URL } from "../../main";
import { useAuth } from "../../context/AuthContext";

/* ─── shared styles ─────────────────────────────────────── */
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
  padding: "9px 13px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9", fontSize: 13,
  color: "#0D0D12", outline: "none", fontFamily: "inherit",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 11.5, fontWeight: 700,
  color: "#6B6B7B", marginBottom: 5, letterSpacing: "0.04em",
  textTransform: "uppercase",
};

const selectStyles = {
  control: (p: any, s: any) => ({
    ...p,
    border: "1px solid rgba(0,0,0,0.10)", borderRadius: 10,
    background: "#F6F7F9", minHeight: 40,
    boxShadow: s.isFocused ? "0 0 0 3px rgba(91,91,214,0.18)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.40)" },
    fontSize: 13,
  }),
  menu: (p: any) => ({
    ...p, borderRadius: 12, overflow: "hidden",
    boxShadow: "0 16px 40px rgba(0,0,0,0.14)", zIndex: 9999,
  }),
  option: (p: any, s: any) => ({
    ...p,
    background: s.isSelected ? "#5B5BD6" : s.isFocused ? "rgba(91,91,214,0.06)" : "white",
    color: s.isSelected ? "white" : "#0D0D12",
    fontSize: 13, padding: "9px 14px",
  }),
  singleValue: (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13 }),
  placeholder: (p: any) => ({ ...p, color: "#BBBBC8", fontSize: 13 }),
  indicatorSeparator: () => ({ display: "none" }),
};

/* ─── helpers ───────────────────────────────────────────── */
function fmtDuration(sec: number): string {
  if (!sec || sec <= 0) return "—";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60), s = sec % 60;
  if (m < 60) return s > 0 ? `${m}m ${s}s` : `${m}m`;
  const h = Math.floor(m / 60), rm = m % 60;
  return rm > 0 ? `${h}h ${rm}m` : `${h}h`;
}

function StatusPill({ type }: { type: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    connected:   { bg: "rgba(23,163,99,0.12)",  color: "#17A363", label: "Connected" },
    "no-answer": { bg: "rgba(23,163,99,0.12)",  color: "#17A363", label: "Connected" },
    missed:      { bg: "rgba(208,40,26,0.10)",  color: "#D0281A", label: "Missed" },
    failed:      { bg: "rgba(208,40,26,0.10)",  color: "#D0281A", label: "Failed" },
    completed:   { bg: "rgba(91,91,214,0.10)",  color: "#5B5BD6", label: "Completed" },
  };
  const s = map[type?.toLowerCase()] ?? { bg: "rgba(0,0,0,0.06)", color: "#6B6B7B", label: type || "Unknown" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px", borderRadius: 99, fontSize: 11.5,
      fontWeight: 700, background: s.bg, color: s.color,
    }}>
      {s.label}
    </span>
  );
}

/* ─── component ─────────────────────────────────────────── */
export default function RecordingPage() {
  const {user} = useAuth()
  const [logs, setLogs]     = useState<any[]>([]);
  const [stats, setStats]   = useState({ total: 0, dialed: 0, received: 0, missed: 0, connected: 0 });
  const [loading, setLoading] = useState(true);
  const [agentOptions, setAgentOptions] = useState<any[]>([{ value: "all", label: "All Agents" }]);
  const [filters, setFilters] = useState({
    dateRange: "today", customStart: "", customEnd: "",
    agentId: "all", status: "", fromNumber: "", toNumber: "",
    durationMin: "", durationMax: "",
  });
  const [modal, setModal] = useState<{ open: boolean; url?: string }>({ open: false });

  useEffect(() => {
    api.get("/voice/dashboard/agents").then((res) => {
      const opts = (res.data.agents || []).map((a: any) => ({ value: a.value ?? a.id, label: a.label ?? a.name }));
      setAgentOptions([{ value: "all", label: "All Agents" }, ...opts]);
    }).catch(() => {});
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get("/voice/call-logs", {
        params: {
          ...filters,
          durationMin: filters.durationMin ? Number(filters.durationMin) : undefined,
          durationMax: filters.durationMax ? Number(filters.durationMax) : undefined,
          hasRecording: true,
        },
      });
      setLogs(res.data.logs ?? []);
      setStats(res.data.stats ?? {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const set = (key: string, val: any) => setFilters((f) => ({ ...f, [key]: val }));

  const dateOptions = [
    { value: "today", label: "Today" },
    { value: "week",  label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "custom", label: "Custom Range" },
  ];

  const statusOptions = [
    { value: "",          label: "All Statuses" },
    { value: "completed", label: "Completed" },
    { value: "connected", label: "Connected" },
    { value: "missed",    label: "Missed" },
    { value: "failed",    label: "Failed" },
  ];

  const statCards = [
    { label: "Total Recordings", value: stats.total,     icon: Mic,          accent: "#5B5BD6" },
    { label: "Outbound",         value: stats.dialed,    icon: PhoneOutgoing, accent: "#5B5BD6" },
    { label: "Inbound",          value: stats.received,  icon: PhoneIncoming, accent: "#17A363" },
    { label: "Missed",           value: stats.missed,    icon: PhoneMissed,   accent: "#D0281A" },
    { label: "Connected",        value: stats.connected, icon: CheckCircle,   accent: "#17A363" },
  ];

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "startTime",
      header: "Date",
      cell: ({ row }) => (
        <span style={{ fontSize: 12.5, color: "#6B6B7B" }}>
          {new Date(row.original.startTime).toLocaleString()}
        </span>
      ),
    },
    {
      accessorKey: "direction",
      header: "Direction",
      cell: ({ row }) => {
        const dir = row.original.direction ?? "";
        const inbound = dir.toLowerCase() === "inbound";
        return (
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "3px 10px", borderRadius: 99, fontSize: 11.5, fontWeight: 700,
            background: inbound ? "rgba(23,163,99,0.10)" : "rgba(91,91,214,0.10)",
            color: inbound ? "#17A363" : "#5B5BD6",
          }}>
            {inbound ? <PhoneIncoming size={11} /> : <PhoneOutgoing size={11} />}
            {inbound ? "Inbound" : "Outbound"}
          </span>
        );
      },
    },
    { accessorKey: "number",    header: "From" },
    { accessorKey: "agentName", header: "Agent" },
    {
      accessorKey: "type",
      header: "Status",
      cell: ({ row }) => <StatusPill type={row.original.type} />,
    },
    {
      accessorKey: "duration",
      header: "Duration",
      cell: ({ row }) => (
        <span style={{
          fontFamily: "monospace", fontSize: 12.5,
          color: "#0D0D12", display: "flex", alignItems: "center", gap: 5,
        }}>
          <Clock size={11} style={{ color: "#BBBBC8" }} />
          {fmtDuration(row.original.duration)}
        </span>
      ),
    },
    {
      header: "Recording",
      cell: ({ row }) =>
        row.original.recordingUrl ? (
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
            onClick={() => setModal({ open: true, url: row.original.recordingUrl })}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "5px 13px", borderRadius: 8, border: "none", cursor: "pointer",
              background: "rgba(91,91,214,0.10)", color: "#5B5BD6",
              fontSize: 12, fontWeight: 700,
            }}
          >
            <Play size={12} /> Play
          </motion.button>
        ) : (
          <span style={{ fontSize: 12, color: "#BBBBC8" }}>—</span>
        ),
    },
  ];

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", minHeight: "100vh" }}>
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: "rgba(91,91,214,0.12)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Mic size={20} color="#5B5BD6" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>
              Recordings
            </h1>
            <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>
              All recorded calls with playback
            </p>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12, marginBottom: 20 }}>
        {statCards.map(({ label, value, icon: Icon, accent }) => (
          <motion.div
            key={label}
            whileHover={{ y: -2, boxShadow: "0 8px 28px rgba(0,0,0,0.10)" }}
            style={{ ...card, padding: "14px 16px" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: `${accent}18`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon size={14} color={accent} />
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {label}
              </span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.5px" }}>
              {value ?? 0}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filter bar */}
      <div style={{ ...card, padding: "16px 20px", marginBottom: 16 }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
          gap: 14, alignItems: "end",
        }}>
          {/* Date range */}
          <div>
            <label style={labelStyle}>Date Range</label>
            <Select
              options={dateOptions}
              value={dateOptions.find((o) => o.value === filters.dateRange) ?? dateOptions[0]}
              onChange={(opt) => set("dateRange", opt?.value ?? "today")}
              styles={selectStyles}
              menuPortalTarget={document.body}
            />
          </div>

          {/* Custom dates */}
          {filters.dateRange === "custom" && (
            <>
              <div>
                <label style={labelStyle}>Start Date</label>
                <input type="datetime-local" value={filters.customStart}
                  onChange={(e) => set("customStart", e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
                />
              </div>
              <div>
                <label style={labelStyle}>End Date</label>
                <input type="datetime-local" value={filters.customEnd}
                  onChange={(e) => set("customEnd", e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
                />
              </div>
            </>
          )}

          {/* Agent */}
          <div>
            <label style={labelStyle}>Agent</label>
            <Select
              options={agentOptions}
              value={agentOptions.find((o) => o.value === filters.agentId) ?? agentOptions[0]}
              onChange={(opt) => set("agentId", opt?.value ?? "all")}
              styles={selectStyles}
              menuPortalTarget={document.body}
            />
          </div>

          {/* Status */}
          <div>
            <label style={labelStyle}>Status</label>
            <Select
              options={statusOptions}
              value={statusOptions.find((o) => o.value === filters.status) ?? statusOptions[0]}
              onChange={(opt) => set("status", opt?.value ?? "")}
              styles={selectStyles}
              menuPortalTarget={document.body}
            />
          </div>

          {/* From */}
          <div>
            <label style={labelStyle}>From Number</label>
            <input type="text" value={filters.fromNumber} placeholder="+1234567890"
              onChange={(e) => set("fromNumber", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* To */}
          <div>
            <label style={labelStyle}>To Number</label>
            <input type="text" value={filters.toNumber} placeholder="+1234567890"
              onChange={(e) => set("toNumber", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* Duration min */}
          <div>
            <label style={labelStyle}>Min Duration (s)</label>
            <input type="number" min={0} placeholder="e.g. 30" value={filters.durationMin}
              onChange={(e) => set("durationMin", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* Duration max */}
          <div>
            <label style={labelStyle}>Max Duration (s)</label>
            <input type="number" min={0} placeholder="e.g. 300" value={filters.durationMax}
              onChange={(e) => set("durationMax", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* Apply */}
          <div>
            <label style={{ ...labelStyle, opacity: 0 }}>_</label>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={fetchLogs} disabled={loading}
              style={{
                width: "100%", padding: "10px 0", borderRadius: 10, border: "none",
                background: loading ? "#BBBBC8" : "#5B5BD6",
                color: "#fff", fontWeight: 700, fontSize: 13,
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              {loading ? "Loading…" : "Apply Filter"}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Table */}
      <DataTable columns={columns} data={logs} loading={loading} searchPlaceholder="Search recordings…" />

      {/* Recording modal */}
      <AnimatePresence>
        {modal.open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{
              position: "fixed", inset: 0, zIndex: 99999,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            {/* backdrop */}
            <div
              onClick={() => setModal({ open: false })}
              style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
            />
            {/* panel */}
            <motion.div
              initial={{ scale: 0.93, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.93, opacity: 0 }} transition={{ type: "spring", damping: 22, stiffness: 340 }}
              style={{ ...card, position: "relative", zIndex: 1, width: "90%", maxWidth: 480, padding: 24 }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 10,
                    background: "rgba(91,91,214,0.12)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Mic size={16} color="#5B5BD6" />
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: "#0D0D12" }}>
                    Call Recording
                  </span>
                </div>
                <button
                  onClick={() => setModal({ open: false })}
                  style={{
                    width: 30, height: 30, borderRadius: 8, border: "none",
                    background: "rgba(0,0,0,0.06)", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <X size={14} color="#6B6B7B" />
                </button>
              </div>

              {modal.url && (
                <InlineAudioPlayer
                  user={user}
                  src={`${API_URL}/voice/play-recording?recordingUrl=${encodeURIComponent(modal.url)}`}
                />
              )}

              <div style={{ marginTop: 18, display: "flex", justifyContent: "flex-end" }}>
                <motion.button
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setModal({ open: false })}
                  style={{
                    padding: "8px 20px", borderRadius: 9,
                    border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9",
                    color: "#6B6B7B", fontSize: 13, fontWeight: 600, cursor: "pointer",
                  }}
                >
                  Close
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
