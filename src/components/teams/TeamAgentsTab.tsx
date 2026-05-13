// src/components/teams/TeamAgentsTab.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Trash2, Plus, X, Users } from "lucide-react";
import api from "../../api";
import { toast } from "react-hot-toast";

/* ─── styles ─────────────────────────────────────────── */
const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  padding: "10px 13px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9", fontSize: 13.5,
  color: "#0D0D12", outline: "none",
  fontFamily: "inherit", transition: "border-color 0.15s",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 11.5, fontWeight: 700,
  color: "#6B6B7B", marginBottom: 6, letterSpacing: "0.04em",
  textTransform: "uppercase",
};

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5, fontWeight: 800, color: "#9E9EAD",
  letterSpacing: "0.07em", textTransform: "uppercase",
  display: "flex", alignItems: "center", gap: 7,
};

const thStyle: React.CSSProperties = {
  padding: "10px 16px", fontSize: 11, fontWeight: 800,
  color: "#9E9EAD", textTransform: "uppercase",
  letterSpacing: "0.06em", textAlign: "left",
  background: "#FAFAFC", borderBottom: "1px solid rgba(0,0,0,0.06)",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderBottom: "1px solid rgba(0,0,0,0.045)",
  fontSize: 13, color: "#0D0D12",
};

/* ─── status badge colours ───────────────────────────── */
const statusStyle = (status: string): React.CSSProperties => {
  if (status === "AVAILABLE")                       return { bg: "rgba(16,185,129,0.10)",  text: "#059669" };
  if (status === "BUSY" || status === "ON_CALL")    return { bg: "rgba(245,158,11,0.10)",  text: "#D97706" };
  return                                                   { bg: "rgba(107,107,123,0.10)", text: "#6B6B7B" };
};

/* ─── avatar colour from name ───────────────────────── */
const palette = ["#5B5BD6","#7C3AED","#0EA5E9","#10B981","#F59E0B","#EF4444"];
const avatarColor = (name: string) => palette[(name?.charCodeAt(0) ?? 0) % palette.length];

/* ─── add-agent modal ────────────────────────────────── */
function AddAgentModal({ allAgents, onClose, onAdd }) {
  const [selected, setSelected] = useState<any>(null);
  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 9000,
          background: "rgba(13,13,18,0.45)",
          backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        }}
      >
        <motion.div
          key="modal"
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "100%", maxWidth: 420,
            background: "rgba(255,255,255,0.97)",
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            borderRadius: 20, border: "1px solid rgba(255,255,255,0.70)",
            boxShadow: "0 24px 64px rgba(0,0,0,0.18)",
            fontFamily: "'Inter', -apple-system, sans-serif",
          }}
        >
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px 16px", borderBottom: "1px solid rgba(0,0,0,0.07)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Plus size={15} color="#5B5BD6" />
              </div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0D0D12" }}>Add Agent to Team</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
              onClick={onClose}
              style={{ width: 28, height: 28, borderRadius: 7, border: "none", background: "#F0F0F5", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            >
              <X size={13} color="#6B6B7B" />
            </motion.button>
          </div>

          {/* Body */}
          <div style={{ padding: "18px 22px" }}>
            <label style={labelStyle}>Select Agent</label>
            <select
              value={selected?.id ?? ""}
              onChange={(e) => {
                const ag = allAgents.find((a) => String(a.id) === e.target.value);
                setSelected(ag ?? null);
              }}
              style={{ ...inputStyle }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={(e)  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            >
              <option value="">— Select an agent —</option>
              {allAgents.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({a.email})</option>
              ))}
            </select>
          </div>

          {/* Footer */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "14px 22px 18px", borderTop: "1px solid rgba(0,0,0,0.07)" }}>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={onClose}
              style={{ padding: "9px 18px", borderRadius: 9, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={() => selected && onAdd(selected)}
              disabled={!selected}
              style={{ padding: "9px 20px", borderRadius: 9, border: "none", background: selected ? "#5B5BD6" : "#BBBBC8", color: "#fff", fontWeight: 700, fontSize: 13, cursor: selected ? "pointer" : "not-allowed", boxShadow: selected ? "0 2px 10px rgba(91,91,214,0.26)" : "none" }}
            >
              Add to Team
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function TeamAgentsTab({ team }) {
  const [agents, setAgents]             = useState([]);
  const [allAgents, setAllAgents]       = useState([]);
  const [loading, setLoading]           = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [removingId, setRemovingId]     = useState<any>(null);
  const [hoveredRow, setHoveredRow]     = useState<any>(null);

  const fetchTeamAgents = async () => {
    if (!team?.id) return;
    try {
      setLoading(true);
      const res = await api.get(`/voice/team/${team.id}`);
      if (res.data.success) {
        const members = res.data.data.members || [];
        setAgents(members.map((m) => ({ ...m.user, roleInTeam: m.roleInTeam, addedAt: m.addedAt })));
      }
    } catch {
      toast.error("Could not load agents");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAgents = async () => {
    try {
      const res = await api.get("/auth/all");
      const users = res.data || [];
      const filtered = users.filter((u) => u.id !== team.supervisorId);
      const assignedIds = new Set(agents.map((a) => a.id));
      setAllAgents(filtered.filter((u) => !assignedIds.has(u.id)));
    } catch {
      toast.error("Failed to load available agents");
    }
  };

  useEffect(() => { fetchTeamAgents(); }, [team?.id]);

  const handleOpenAddModal = () => {
    fetchAllAgents();
    setAddModalOpen(true);
  };

  const handleAddAgent = async (agent) => {
    setAgents((prev) => [...prev, agent]);
    setAddModalOpen(false);
    try {
      await api.patch(`/voice/team/${team.id}/assign-agent`, { agentId: agent.id });
      toast.success(`${agent.name} added to team`);
      fetchTeamAgents();
    } catch {
      toast.error("Failed to add agent");
      setAgents((prev) => prev.filter((a) => a.id !== agent.id));
    }
  };

  const handleRemoveAgent = async (agentId, agentName) => {
    if (!window.confirm(`Remove ${agentName} from this team?`)) return;
    setRemovingId(agentId);
    setAgents((prev) => prev.filter((a) => a.id !== agentId));
    try {
      await api.patch(`/voice/team/${team.id}/remove-agent`, { agentId });
      toast.success(`${agentName} removed from team`);
      fetchTeamAgents();
    } catch {
      toast.error("Failed to remove agent");
      fetchTeamAgents();
    } finally {
      setRemovingId(null);
    }
  };

  /* ── loading ── */
  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 0" }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={sectionTitle}>
          <Users size={12} /> Team Agents
          <span style={{ marginLeft: 4, padding: "2px 8px", borderRadius: 6, background: "rgba(91,91,214,0.10)", color: "#5B5BD6", fontSize: 11, fontWeight: 800 }}>
            {agents.length}
          </span>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={handleOpenAddModal}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer", boxShadow: "0 2px 10px rgba(91,91,214,0.26)" }}
        >
          <Plus size={13} /> Add Agent
        </motion.button>
      </div>

      {/* ── Empty state ── */}
      {agents.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 24px", borderRadius: 14, background: "#FAFAFC", border: "1px dashed rgba(0,0,0,0.10)" }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
            <Users size={22} color="#5B5BD6" />
          </div>
          <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "#0D0D12" }}>No agents assigned</p>
          <p style={{ margin: "0 0 16px", fontSize: 13, color: "#9E9EAD" }}>Add agents to this team to get started</p>
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={handleOpenAddModal}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
          >
            <Plus size={13} /> Add Agent
          </motion.button>
        </div>
      ) : (
        /* ── Table ── */
        <div style={{ borderRadius: 14, border: "1px solid rgba(0,0,0,0.07)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Agent</th>
                <th style={thStyle}>Email</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Status</th>
                <th style={{ ...thStyle, textAlign: "right" }}></th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => {
                const sc = statusStyle(agent.status);
                const color = avatarColor(agent.name || "");
                return (
                  <tr
                    key={agent.id}
                    style={{ background: hoveredRow === agent.id ? "rgba(91,91,214,0.025)" : "transparent", transition: "background 0.12s" }}
                    onMouseEnter={() => setHoveredRow(agent.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                  >
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 9, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 12, fontWeight: 800, color }}>
                          {(agent.name || "?").charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 13.5, color: "#0D0D12" }}>{agent.name}</span>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: "#6B6B7B" }}>{agent.email}</td>
                    <td style={{ ...tdStyle, textAlign: "center" }}>
                      <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 6, background: sc.bg, color: sc.text, fontWeight: 700, fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        {agent.status || "Unknown"}
                      </span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: "right" }}>
                      <motion.button
                        whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                        onClick={() => handleRemoveAgent(agent.id, agent.name)}
                        disabled={removingId === agent.id}
                        style={{ width: 30, height: 30, borderRadius: 8, border: "none", background: "rgba(229,83,75,0.08)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: removingId === agent.id ? "not-allowed" : "pointer", opacity: removingId === agent.id ? 0.5 : 1 }}
                      >
                        <Trash2 size={13} color="#E5534B" />
                      </motion.button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Add modal ── */}
      {addModalOpen && (
        <AddAgentModal
          allAgents={allAgents}
          onClose={() => setAddModalOpen(false)}
          onAdd={handleAddAgent}
        />
      )}
    </div>
  );
}
