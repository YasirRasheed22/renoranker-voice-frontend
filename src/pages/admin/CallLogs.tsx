// src/pages/admin/CallLogs.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import DataTable from "../../components/shared/DataTable";
import type { ColumnDef } from "@tanstack/react-table";
import api from "../../api";
import { PhoneIncoming, PhoneOutgoing, PhoneMissed, Phone, Users, X, Download, SlidersHorizontal } from "lucide-react";
import Select from "react-select";
import { API_URL } from "../../main";
import InlineAudioPlayer from "../../components/teams/InlineAudioPlayer";
import { useAuth } from "../../context/AuthContext";

// ─── Shared styles ────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.90)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
};

const inputStyle: React.CSSProperties = {
  padding: "8px 12px", borderRadius: 10, width: "100%", boxSizing: "border-box",
  border: "1px solid rgba(0,0,0,0.09)", background: "#F6F7F9",
  fontSize: 13, color: "#0D0D12", outline: "none", fontFamily: "inherit",
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: "#9E9EAD",
  textTransform: "uppercase", letterSpacing: "0.06em",
  display: "block", marginBottom: 6,
};

const selectStyles = {
  control: (p: any, s: any) => ({
    ...p,
    border: `1px solid ${s.isFocused ? "rgba(91,91,214,0.40)" : "rgba(0,0,0,0.09)"}`,
    borderRadius: 10, padding: "1px 4px", minHeight: 38,
    background: "#F6F7F9", boxShadow: s.isFocused ? "0 0 0 3px rgba(91,91,214,0.10)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.30)" }, fontFamily: "inherit", fontSize: 13,
  }),
  menu: (p: any) => ({ ...p, borderRadius: 12, boxShadow: "0 12px 28px rgba(0,0,0,0.12)", zIndex: 9999, marginTop: 4 }),
  option: (p: any, s: any) => ({
    ...p, background: s.isSelected ? "#5B5BD6" : s.isFocused ? "rgba(91,91,214,0.07)" : "#fff",
    color: s.isSelected ? "#fff" : "#0D0D12", fontSize: 13, padding: "9px 14px",
  }),
  singleValue: (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13 }),
  placeholder: (p: any) => ({ ...p, color: "#9E9EAD", fontSize: 13 }),
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const s = Math.floor(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), r = s % 60;
  if (m < 60) return r > 0 ? `${m}m ${r}s` : `${m}m`;
  const h = Math.floor(m / 60), rm = m % 60;
  return `${h}h ${rm > 0 ? `${rm}m` : ""}`.trim();
}

// ─── Status pill ──────────────────────────────────────────────────────────────
function StatusPill({ type }: { type: string }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    connected:  { label: "Connected",  color: "#17A363", bg: "#DCFCE7" },
    "no-answer":{ label: "Connected",  color: "#17A363", bg: "#DCFCE7" },
    missed:     { label: "Missed",     color: "#D0281A", bg: "#FEE2E2" },
    voicemail:  { label: "Voicemail",  color: "#D38A00", bg: "#FEF3C7" },
  };
  const c = map[type] ?? { label: type || "—", color: "#6B6B7B", bg: "rgba(0,0,0,0.06)" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "3px 10px", borderRadius: 20,
      fontSize: 11, fontWeight: 600,
      color: c.color, background: c.bg,
    }}>
      {c.label}
    </span>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CallLogs() {
  const {user} = useAuth();
  const [logs, setLogs]           = useState<any[]>([]);
  const [stats, setStats]         = useState({ total: 0, outbound: 0, inbound: 0, missed: 0, connected: 0 });
  const [loading, setLoading]     = useState(true);
  const [agentOptions, setAgentOptions] = useState<any[]>([{ value: "all", label: "All Agents" }]);
  const [recordingModal, setRecordingModal] = useState<{ open: boolean; recordingUrl?: string }>({ open: false });

  const [filters, setFilters] = useState({
    dateRange: "today", customStart: "", customEnd: "",
    agentId: "all", status: "", fromNumber: "", toNumber: "",
    durationMin: "", durationMax: "",
  });

  const dateOptions    = [
    { value: "today",  label: "Today" },
    { value: "week",   label: "This Week" },
    { value: "month",  label: "This Month" },
    { value: "custom", label: "Custom" },
  ];
  const statusOptions  = [
    { value: "",          label: "All Statuses" },
    { value: "connected", label: "Connected" },
    { value: "missed",    label: "Missed" },
  ];

  useEffect(() => {
    api.get("/voice/dashboard/agents").then((res) => {
      const opts = res.data.agents.map((a: any) => ({ value: a.value, label: a.label }));
      setAgentOptions([{ value: "all", label: "All Agents" }, ...opts]);
    }).catch(console.error);
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get("/voice/call-logs", {
        params: {
          ...filters,
          durationMin: filters.durationMin ? Number(filters.durationMin) : undefined,
          durationMax: filters.durationMax ? Number(filters.durationMax) : undefined,
        },
      });
      setLogs(res.data.logs);
      setStats(res.data.stats);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLogs(); }, []);

  const set = (k: string, v: any) => setFilters((p) => ({ ...p, [k]: v }));

  // ─── Columns ──────────────────────────────────────────────────────────────
  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "number",
      header: "From",
      cell: ({ row }) => (
        <div style={{ fontSize: 13, fontWeight: 500, color: "#0D0D12", fontFamily: "monospace" }}>
          {row.original.number || "—"}
        </div>
      ),
    },
    {
      accessorKey: "agentName",
      header: "Agent",
      cell: ({ row }) => (
        <div style={{ fontSize: 13, color: "#0D0D12" }}>{row.original.agentName || "—"}</div>
      ),
    },
    {
      accessorKey: "direction",
      header: "Direction",
      cell: ({ row }) => {
        const isIn = row.original.direction === "inbound";
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{
              width: 24, height: 24, borderRadius: "50%",
              background: isIn ? "#DCFCE7" : "#EDEDFB",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {isIn
                ? <PhoneIncoming size={12} style={{ color: "#17A363" }} />
                : <PhoneOutgoing size={12} style={{ color: "#5B5BD6" }} />}
            </div>
            <span style={{ fontSize: 12, fontWeight: 500, color: "#6B6B7B", textTransform: "capitalize" }}>
              {row.original.direction}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "type",
      header: "Status",
      cell: ({ row }) => <StatusPill type={row.original.type} />,
    },
    {
      accessorKey: "duration",
      header: "Duration",
      cell: ({ row }) => (
        <span style={{ fontSize: 12, color: "#6B6B7B", fontFamily: "monospace" }}>
          {fmtDuration(row.original.duration)}
        </span>
      ),
    },
    {
      accessorKey: "startTime",
      header: "Date & Time",
      cell: ({ row }) => (
        <span style={{ fontSize: 12, color: "#6B6B7B" }}>
          {row.original.startTime ? new Date(row.original.startTime).toLocaleString() : "—"}
        </span>
      ),
    },
    {
      header: "Recording",
      cell: ({ row }) => row.original.recordingUrl ? (
        <button
          onClick={() => setRecordingModal({ open: true, recordingUrl: row.original.recordingUrl })}
          style={{
            display: "inline-flex", alignItems: "center", gap: 5,
            padding: "4px 12px", borderRadius: 8,
            background: "rgba(91,91,214,0.10)", color: "#5B5BD6",
            border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600,
            fontFamily: "inherit",
          }}
        >
          ▶ Play
        </button>
      ) : <span style={{ fontSize: 12, color: "#BBBBC8" }}>—</span>,
    },
  ];

  // ─── Stat cards ───────────────────────────────────────────────────────────
  const statCards = [
    { label: "Total",     value: stats.total,     icon: Phone,         color: "#5B5BD6", bg: "#EDEDFB" },
    { label: "Outbound",  value: stats.outbound,  icon: PhoneOutgoing, color: "#5B5BD6", bg: "#EDEDFB" },
    { label: "Inbound",   value: stats.inbound,   icon: PhoneIncoming, color: "#17A363", bg: "#DCFCE7" },
    { label: "Missed",    value: stats.missed,    icon: PhoneMissed,   color: "#D0281A", bg: "#FEE2E2" },
    { label: "Connected", value: stats.connected, icon: Users,         color: "#0D9488", bg: "#F0FDFA" },
  ];

  return (
    <div style={{ padding: 24, fontFamily: "'Inter', -apple-system, sans-serif", display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#0D0D12", letterSpacing: "-0.02em" }}>Call Logs</div>
          <div style={{ fontSize: 12, color: "#9E9EAD", marginTop: 2 }}>Full history of all inbound & outbound calls</div>
        </div>
        <button
          onClick={() => {}}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "8px 16px", borderRadius: 10,
            border: "1px solid rgba(0,0,0,0.08)", background: "#F6F7F9",
            fontSize: 12, fontWeight: 600, color: "#6B6B7B", cursor: "pointer", fontFamily: "inherit",
          }}
        >
          <Download size={13} /> Export CSV
        </button>
      </div>

      {/* Stat pills */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
        {statCards.map((s) => (
          <div key={s.label} style={{ ...card, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <s.icon size={15} style={{ color: s.color }} />
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#0D0D12", marginTop: 1 }}>{s.value ?? 0}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div style={{ ...card, padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
          <SlidersHorizontal size={14} style={{ color: "#9E9EAD" }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.07em" }}>Filters</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 14, alignItems: "end" }}>
          <div>
            <label style={labelStyle}>Date Range</label>
            <Select
              options={dateOptions}
              value={dateOptions.find((o) => o.value === filters.dateRange) || dateOptions[0]}
              onChange={(o: any) => set("dateRange", o?.value || "today")}
              styles={selectStyles} menuPortalTarget={document.body}
            />
          </div>

          {filters.dateRange === "custom" && (
            <>
              <div>
                <label style={labelStyle}>Start</label>
                <input type="date" value={filters.customStart} onChange={(e) => set("customStart", e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>End</label>
                <input type="date" value={filters.customEnd} onChange={(e) => set("customEnd", e.target.value)} style={inputStyle} />
              </div>
            </>
          )}

          <div>
            <label style={labelStyle}>Status</label>
            <Select
              options={statusOptions}
              value={statusOptions.find((o) => o.value === filters.status)}
              onChange={(o: any) => set("status", o?.value || "")}
              styles={selectStyles} menuPortalTarget={document.body}
            />
          </div>

          <div>
            <label style={labelStyle}>Agent</label>
            <Select
              options={agentOptions}
              value={agentOptions.find((o) => o.value === filters.agentId)}
              onChange={(o: any) => set("agentId", o?.value || "all")}
              styles={selectStyles} menuPortalTarget={document.body}
            />
          </div>

          <div>
            <label style={labelStyle}>From Number</label>
            <input type="text" value={filters.fromNumber} onChange={(e) => set("fromNumber", e.target.value)} placeholder="+1234567890" style={inputStyle} />
          </div>

          <div>
            <label style={labelStyle}>To Number</label>
            <input type="text" value={filters.toNumber} onChange={(e) => set("toNumber", e.target.value)} placeholder="+1234567890" style={inputStyle} />
          </div>

          <div>
            <label style={labelStyle}>Duration (s)</label>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="number" min={0} placeholder="Min" value={filters.durationMin} onChange={(e) => set("durationMin", e.target.value)} style={{ ...inputStyle, width: "calc(50% - 3px)" }} />
              <span style={{ color: "#BBBBC8", fontSize: 12 }}>–</span>
              <input type="number" min={0} placeholder="Max" value={filters.durationMax} onChange={(e) => set("durationMax", e.target.value)} style={{ ...inputStyle, width: "calc(50% - 3px)" }} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button
              onClick={fetchLogs}
              disabled={loading}
              style={{
                width: "100%", padding: "9px 0", borderRadius: 10, border: "none",
                background: loading ? "rgba(91,91,214,0.40)" : "#5B5BD6",
                color: "#fff", fontSize: 13, fontWeight: 700,
                cursor: loading ? "wait" : "pointer", fontFamily: "inherit",
                boxShadow: loading ? "none" : "0 4px 14px rgba(91,91,214,0.28)",
                transition: "all 0.14s",
              }}
            >
              {loading ? "Loading…" : "Apply Filters"}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <DataTable columns={columns} data={logs} loading={loading} searchPlaceholder="Search calls…" />

      {/* Recording modal */}
      {recordingModal.open && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 99999,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.38)", backdropFilter: "blur(12px)",
        }}>
          <div style={{
            ...card, width: "100%", maxWidth: 480, padding: 24, position: "relative",
            fontFamily: "inherit",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12" }}>Call Recording</div>
              <button
                onClick={() => setRecordingModal({ open: false })}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.08)", background: "#F6F7F9", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#6B6B7B" }}
              >
                <X size={15} />
              </button>
            </div>
            {recordingModal.recordingUrl && (
              <InlineAudioPlayer user={user} src={`${API_URL}/voice/play-recording?recordingUrl=${encodeURIComponent(recordingModal.recordingUrl)}`} />
            )}
            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setRecordingModal({ open: false })}
                style={{ padding: "8px 20px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", background: "#F6F7F9", color: "#6B6B7B", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
