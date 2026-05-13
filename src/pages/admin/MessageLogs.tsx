// src/pages/admin/MessageLogs.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import DataTable from "../../components/shared/DataTable";
import type { ColumnDef } from "@tanstack/react-table";
import api from "../../api";
import Select from "react-select";
import { motion } from "framer-motion";
import {
  MessageSquare, ArrowDownCircle, ArrowUpCircle,
  CheckCircle, XCircle, MessageCircle, X,
} from "lucide-react";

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

/* ─── status pill ───────────────────────────────────────── */
function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    delivered:   { bg: "rgba(23,163,99,0.12)",  color: "#17A363" },
    received:    { bg: "rgba(23,163,99,0.12)",  color: "#17A363" },
    sent:        { bg: "rgba(91,91,214,0.10)",  color: "#5B5BD6" },
    accepted:    { bg: "rgba(91,91,214,0.10)",  color: "#5B5BD6" },
    failed:      { bg: "rgba(208,40,26,0.10)",  color: "#D0281A" },
    undelivered: { bg: "rgba(211,138,0,0.12)",  color: "#D38A00" },
  };
  const key = status?.toLowerCase() ?? "";
  const s = map[key] ?? { bg: "rgba(0,0,0,0.06)", color: "#6B6B7B" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "3px 10px", borderRadius: 99,
      fontSize: 11.5, fontWeight: 700,
      background: s.bg, color: s.color,
    }}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : "—"}
    </span>
  );
}

/* ─── body tooltip modal ─────────────────────────────────── */
function BodyModal({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: "fixed", inset: 0, zIndex: 99999,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={onClose}
        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.40)", backdropFilter: "blur(4px)" }}
      />
      <motion.div
        initial={{ scale: 0.93, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.93, opacity: 0 }} transition={{ type: "spring", damping: 22, stiffness: 340 }}
        style={{ ...card, position: "relative", zIndex: 1, width: "90%", maxWidth: 440, padding: 22 }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8,
              background: "rgba(91,91,214,0.12)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <MessageCircle size={14} color="#5B5BD6" />
            </div>
            <span style={{ fontSize: 14, fontWeight: 800, color: "#0D0D12" }}>Message Body</span>
          </div>
          <button onClick={onClose} style={{
            width: 28, height: 28, borderRadius: 8, border: "none",
            background: "rgba(0,0,0,0.06)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <X size={13} color="#6B6B7B" />
          </button>
        </div>
        <div style={{
          padding: "12px 14px", borderRadius: 10,
          background: "#F6F7F9", fontSize: 13, color: "#0D0D12",
          lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word",
          maxHeight: 300, overflowY: "auto",
        }}>
          {text || "(empty)"}
        </div>
        <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={onClose}
            style={{
              padding: "7px 18px", borderRadius: 9,
              border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9",
              color: "#6B6B7B", fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}
          >
            Close
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── main component ─────────────────────────────────────── */
export default function MessageLogs() {
  const [logs, setLogs]     = useState<any[]>([]);
  const [stats, setStats]   = useState({ total: 0, inbound: 0, outbound: 0, delivered: 0, failed: 0 });
  const [loading, setLoading] = useState(true);
  const [agents, setAgents]   = useState<any[]>([]);
  const [bodyModal, setBodyModal] = useState<{ open: boolean; text: string }>({ open: false, text: "" });
  const [filters, setFilters] = useState({
    customStart: "", customEnd: "",
    agentId: "all", status: "",
    fromNumber: "", toNumber: "",
  });

  useEffect(() => {
    api.get("/voice/dashboard/agents").then((res) => {
      const opts = (res.data.agents || []).map((a: any) => ({ value: a.value ?? a.id, label: a.label ?? a.name }));
      setAgents([{ value: "all", label: "All Agents" }, ...opts]);
    }).catch(() => {});
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get("/voice/messaging-logs", { params: filters });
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

  const statusOptions = [
    { value: "",            label: "All Statuses" },
    { value: "delivered",   label: "Delivered" },
    { value: "sent",        label: "Sent" },
    { value: "received",    label: "Received" },
    { value: "failed",      label: "Failed" },
    { value: "undelivered", label: "Undelivered" },
  ];

  const statCards = [
    { label: "Total",     value: stats.total,                        icon: MessageSquare,  accent: "#5B5BD6" },
    { label: "Inbound",   value: stats.inbound,                      icon: ArrowDownCircle, accent: "#17A363" },
    { label: "Outbound",  value: stats.outbound,                     icon: ArrowUpCircle,   accent: "#5B5BD6" },
    { label: "Delivered", value: (stats.delivered ?? 0) + (stats.inbound ?? 0), icon: CheckCircle, accent: "#17A363" },
    { label: "Failed",    value: stats.failed,                       icon: XCircle,         accent: "#D0281A" },
  ];

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => (
        <span style={{ fontSize: 12.5, color: "#6B6B7B" }}>
          {new Date(row.original.date).toLocaleString()}
        </span>
      ),
    },
    {
      accessorKey: "direction",
      header: "Direction",
      cell: ({ row }) => {
        const inbound = row.original.direction?.toLowerCase() === "inbound";
        return (
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "3px 10px", borderRadius: 99, fontSize: 11.5, fontWeight: 700,
            background: inbound ? "rgba(23,163,99,0.10)" : "rgba(91,91,214,0.10)",
            color: inbound ? "#17A363" : "#5B5BD6",
          }}>
            {inbound ? <ArrowDownCircle size={11} /> : <ArrowUpCircle size={11} />}
            {inbound ? "Inbound" : "Outbound"}
          </span>
        );
      },
    },
    { accessorKey: "from", header: "From" },
    { accessorKey: "to",   header: "To" },
    {
      accessorKey: "body",
      header: "Body",
      cell: ({ row }) => {
        const text = row.original.body || "";
        const preview = text.length > 40 ? text.slice(0, 40) + "…" : text;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12.5, color: "#6B6B7B" }}>{preview || "(empty)"}</span>
            {text && (
              <motion.button
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                onClick={() => setBodyModal({ open: true, text })}
                style={{
                  width: 24, height: 24, borderRadius: 6, border: "none",
                  background: "rgba(91,91,214,0.10)", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}
                title="View full message"
              >
                <MessageCircle size={12} color="#5B5BD6" />
              </motion.button>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusPill status={row.original.status} />,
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
            <MessageSquare size={20} color="#5B5BD6" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>
              Messaging Logs
            </h1>
            <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>
              Inbound &amp; outbound SMS history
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
          {/* Start */}
          <div>
            <label style={labelStyle}>Start Date &amp; Time</label>
            <input type="datetime-local" value={filters.customStart}
              onChange={(e) => set("customStart", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* End */}
          <div>
            <label style={labelStyle}>End Date &amp; Time</label>
            <input type="datetime-local" value={filters.customEnd}
              onChange={(e) => set("customEnd", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* From */}
          <div>
            <label style={labelStyle}>From</label>
            <input type="text" value={filters.fromNumber} placeholder="+1234567890"
              onChange={(e) => set("fromNumber", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
          </div>

          {/* To */}
          <div>
            <label style={labelStyle}>To</label>
            <input type="text" value={filters.toNumber} placeholder="+1234567890"
              onChange={(e) => set("toNumber", e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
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

          {/* Agent */}
          <div>
            <label style={labelStyle}>Agent</label>
            <Select
              options={agents}
              value={agents.find((o) => o.value === filters.agentId) ?? agents[0]}
              onChange={(opt) => set("agentId", opt?.value ?? "all")}
              styles={selectStyles}
              menuPortalTarget={document.body}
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
      <DataTable columns={columns} data={logs} loading={loading} searchPlaceholder="Search messages…" />

      {/* Body modal */}
      {bodyModal.open && (
        <BodyModal text={bodyModal.text} onClose={() => setBodyModal({ open: false, text: "" })} />
      )}
    </div>
  );
}
