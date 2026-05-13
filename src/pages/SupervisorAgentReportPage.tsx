// src/pages/SupervisorAgentReportPage.tsx
// @ts-nocheck
import React, { useState, useEffect, useMemo } from "react";
import { User, Mail, Phone, Search, ChevronLeft, ChevronRight, ArrowLeft, X } from "lucide-react";
import { motion } from "framer-motion";
import { useSearchParams, useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { toast } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

/* ─── types ──────────────────────────────────────────── */
interface Agent {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  status: "AVAILABLE" | "BUSY" | "OFFLINE" | "ON_CALL" | "PAUSED";
}

/* ─── shared styles ──────────────────────────────────── */
const card: React.CSSProperties = {
  background: "#fff",
  borderRadius: 16,
  border: "1px solid rgba(0,0,0,0.07)",
  boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  overflow: "hidden",
};

const thStyle: React.CSSProperties = {
  padding: "11px 16px",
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
  padding: "14px 16px",
  fontSize: 13.5,
  color: "#0D0D12",
  borderBottom: "1px solid rgba(0,0,0,0.05)",
};

/* ─── Avatar palette ─────────────────────────────────── */
const AVATAR_COLORS = ["#5B5BD6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#F97316"];
function nameColor(name: string) {
  let h = 0;
  for (let i = 0; i < (name || "").length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

/* ─── StatusBadge ────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toUpperCase();
  const isGreen  = s === "AVAILABLE";
  const isAmber  = s === "BUSY" || s === "ON_CALL";
  const isYellow = s === "PAUSED";
  const bg    = isGreen ? "#DCFCE7" : isAmber ? "#FEF3C7" : isYellow ? "#FEF9C3" : "#F3F4F6";
  const color = isGreen ? "#16A34A" : isAmber ? "#D97706" : isYellow ? "#CA8A04" : "#6B7280";
  const dot   = isGreen ? "#16A34A" : isAmber ? "#D97706" : isYellow ? "#CA8A04" : "#9CA3AF";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 11px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: bg, color }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: dot, flexShrink: 0 }} />
      {status}
    </span>
  );
}

const PAGE_SIZE = 10;

export default function SupervisorAgentReportPage() {
  const { teamId }        = useParams();
  const [searchParams]    = useSearchParams();
  const statusFromUrl     = searchParams.get("status");
  const navigate          = useNavigate();

  const [agents, setAgents]         = useState<Agent[]>([]);
  const [loading, setLoading]       = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    api.get(`/voice/team/${teamId}/reports/agents`, { params: { status: statusFromUrl || undefined } })
      .then(res => setAgents(res.data || []))
      .catch(() => toast.error("Failed to load agents"))
      .finally(() => setLoading(false));
  }, [statusFromUrl, teamId]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return agents;
    const q = searchQuery.toLowerCase();
    return agents.filter(a =>
      (a.name || "").toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q) ||
      (a.phoneNumber || "").toLowerCase().includes(q)
    );
  }, [agents, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setCurrentPage(1); }, [searchQuery]);

  const pageTitle =
    statusFromUrl === "AVAILABLE" ? "Available Agents" :
    statusFromUrl === "PAUSED"    ? "Paused Agents"    :
    statusFromUrl === "ON_CALL"   ? "On Call Agents"   : "All Agents";

  return (
    <div style={{ minHeight: "100vh", background: "#F6F7F9", paddingBottom: 48, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/team-dashboard")}
          style={{ width: 38, height: 38, borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <ArrowLeft size={17} color="#6B6B7B" />
        </motion.button>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>{pageTitle}</h1>
      </div>

      {/* ── Table card ── */}
      <div style={card}>

        {/* Toolbar */}
        <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          {/* Search */}
          <div style={{ position: "relative", flex: 1, maxWidth: 400 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9E9EAD", pointerEvents: "none" }} />
            <input
              type="text"
              placeholder="Search by name, email or phone…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ width: "100%", boxSizing: "border-box", padding: "9px 34px 9px 34px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", fontSize: 13.5, color: "#0D0D12", outline: "none", fontFamily: "inherit" }}
              onFocus={e => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={e  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex" }}>
                <X size={13} color="#9E9EAD" />
              </button>
            )}
          </div>
          <span style={{ fontSize: 12.5, color: "#9E9EAD", fontWeight: 600, whiteSpace: "nowrap" }}>
            {filtered.length} agent{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "56px 0" }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite", marginBottom: 10 }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <p style={{ margin: 0, fontSize: 13, color: "#9E9EAD" }}>Loading agents…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "56px 0" }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
              <User size={22} color="#5B5BD6" />
            </div>
            <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "#0D0D12" }}>
              {searchQuery ? `No agents match "${searchQuery}"` : "No agents found"}
            </p>
            <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>
              {searchQuery ? "Try a different search term" : "No agents found for this filter"}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Agent", "Email", "Phone", "Status"].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map(agent => {
                  const color    = nameColor(agent.name || "?");
                  const initials = (agent.name || "?").split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                  return (
                    <tr key={agent.id} style={{ transition: "background 0.12s" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "#FAFAFA")}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                    >
                      <td style={tdStyle}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color, flexShrink: 0 }}>
                            {initials}
                          </div>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>{agent.name || "—"}</span>
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Mail size={14} color="#9E9EAD" />
                          <span style={{ color: "#6B6B7B" }}>{agent.email || "—"}</span>
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Phone size={14} color="#9E9EAD" />
                          <span style={{ color: "#6B6B7B" }}>{agent.phoneNumber || "—"}</span>
                        </div>
                      </td>
                      <td style={tdStyle}><StatusBadge status={agent.status || "OFFLINE"} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderTop: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA" }}>
            <span style={{ fontSize: 12.5, color: "#9E9EAD" }}>
              {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: currentPage === 1 ? "not-allowed" : "pointer", opacity: currentPage === 1 ? 0.4 : 1 }}>
                <ChevronLeft size={15} />
              </motion.button>
              <span style={{ padding: "4px 14px", borderRadius: 8, background: "#5B5BD6", color: "#fff", fontSize: 13, fontWeight: 700 }}>{currentPage}</span>
              <span style={{ fontSize: 13, color: "#9E9EAD" }}>of {totalPages}</span>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: currentPage === totalPages ? "not-allowed" : "pointer", opacity: currentPage === totalPages ? 0.4 : 1 }}>
                <ChevronRight size={15} />
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
