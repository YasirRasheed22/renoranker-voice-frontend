// src/components/numbers/NumberAssignmentTab.tsx
//@ts-nocheck
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Edit2, X, Save, UserX, Users } from "lucide-react";
import Select from "react-select";
import { toast } from "react-hot-toast";
import api from "../../api";

/* ─── styles ─────────────────────────────────────────── */
const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 11.5, fontWeight: 700,
  color: "#6B6B7B", marginBottom: 6, letterSpacing: "0.04em",
  textTransform: "uppercase",
};

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5, fontWeight: 800, color: "#9E9EAD",
  letterSpacing: "0.07em", textTransform: "uppercase",
  marginBottom: 14, display: "flex", alignItems: "center", gap: 7,
};

const selectStyles = {
  control: (p: any, s: any) => ({
    ...p,
    border: "1px solid rgba(0,0,0,0.10)", borderRadius: 10,
    background: "#F6F7F9", minHeight: 42,
    boxShadow: s.isFocused ? "0 0 0 3px rgba(91,91,214,0.18)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.40)" },
    fontSize: 13.5,
  }),
  menu: (p: any) => ({
    ...p, borderRadius: 12, overflow: "hidden",
    boxShadow: "0 16px 40px rgba(0,0,0,0.14)", zIndex: 9999,
  }),
  option: (p: any, s: any) => ({
    ...p,
    background: s.isSelected ? "#5B5BD6" : s.isFocused ? "rgba(91,91,214,0.06)" : "white",
    color: s.isSelected ? "white" : "#0D0D12",
    fontSize: 13.5, padding: "9px 14px",
  }),
  singleValue: (p: any) => ({ ...p, color: "#0D0D12", fontSize: 13.5 }),
  placeholder: (p: any) => ({ ...p, color: "#BBBBC8", fontSize: 13.5 }),
  indicatorSeparator: () => ({ display: "none" }),
  clearIndicator: (p: any) => ({ ...p, color: "#9E9EAD", "&:hover": { color: "#E5534B" } }),
};

/* ─── assign modal ───────────────────────────────────── */
function AssignModal({ current, agents, loadingAgents, onClose, onSave, onUnassign, saving }) {
  const [selected, setSelected] = useState<any>(
    current ? { value: current.id, label: current.name } : null
  );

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
            width: "100%", maxWidth: 440,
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
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <User size={16} color="#5B5BD6" />
              </div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0D0D12" }}>
                {current ? "Change Assignment" : "Assign Number"}
              </p>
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
            <Select
              options={agents}
              value={selected}
              onChange={setSelected}
              placeholder="Search or select agent…"
              isSearchable
              isClearable
              isLoading={loadingAgents}
              styles={selectStyles}
            />
          </div>

          {/* Footer */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "14px 22px 20px", borderTop: "1px solid rgba(0,0,0,0.07)" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={onClose} disabled={saving}
                style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => selected && onSave(selected)}
                disabled={saving || !selected}
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 0", borderRadius: 10, border: "none", background: saving || !selected ? "#BBBBC8" : "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: saving || !selected ? "not-allowed" : "pointer", boxShadow: saving || !selected ? "none" : "0 2px 10px rgba(91,91,214,0.28)" }}
              >
                <Save size={13} /> {saving ? "Saving…" : "Save Assignment"}
              </motion.button>
            </div>

            {/* Unassign link */}
            {current && (
              <button
                onClick={onUnassign}
                disabled={saving}
                style={{ background: "none", border: "none", color: "#E5534B", fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0, textAlign: "center", textDecoration: "underline" }}
              >
                Unassign this number
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function NumberAssignmentTab({ numberId }: { numberId: string }) {
  const [number, setNumber]             = useState<any>(null);
  const [loading, setLoading]           = useState(true);
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [agents, setAgents]             = useState<any[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [saving, setSaving]             = useState(false);

  const fetchNumber = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/voice/numbers-list/${numberId}`);
      setNumber(res.data.data);
    } catch {
      toast.error("Failed to load number details");
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async () => {
    try {
      setLoadingAgents(true);
      const res = await api.get("/auth/available");
      const options = res.data
        .filter((u: any) => u.phoneNumber === null && u.role === "AGENT")
        .map((u: any) => ({ value: u.id, label: u.name || u.email || `User ${u.id}` }));
      setAgents(options);
    } catch {
      toast.error("Failed to load agents");
      setAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  };

  useEffect(() => { fetchNumber(); }, [numberId]);

  const openModal = () => { fetchAgents(); setIsModalOpen(true); };

  const handleAssign = async (selectedAgent: any) => {
    setSaving(true);
    try {
      await api.post(`/auth/assign-number/${selectedAgent.value}`, { numberId });
      await fetchNumber();
      setIsModalOpen(false);
      toast.success("Number assigned successfully");
    } catch {
      toast.error("Failed to assign number");
    } finally {
      setSaving(false);
    }
  };

  const handleUnassign = async () => {
    if (!window.confirm("Are you sure you want to unassign this number?")) return;
    setSaving(true);
    try {
      await api.post("/auth/assign-number/null", { numberId });
      await fetchNumber();
      setIsModalOpen(false);
      toast.success("Number unassigned");
    } catch {
      toast.error("Failed to unassign number");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 0" }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  const assigned = number?.assignedTo;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Header row ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={sectionTitle}><Users size={12} /> Assignment</div>
        <motion.button
          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={openModal}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer", boxShadow: "0 2px 10px rgba(91,91,214,0.26)" }}
        >
          <Edit2 size={13} />
          {assigned ? "Change Agent" : "Assign Agent"}
        </motion.button>
      </div>

      {/* ── Assignment card ── */}
      <div style={{
        padding: "18px 20px", borderRadius: 14,
        background: assigned ? "rgba(91,91,214,0.04)" : "#FAFAFC",
        border: `1px solid ${assigned ? "rgba(91,91,214,0.18)" : "rgba(0,0,0,0.08)"}`,
      }}>
        {assigned ? (
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16, fontWeight: 800, color: "#5B5BD6" }}>
              {assigned.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
            <div>
              <p style={{ margin: "0 0 2px", fontWeight: 700, fontSize: 14, color: "#0D0D12" }}>{assigned.name}</p>
              {assigned.email && (
                <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>{assigned.email}</p>
              )}
            </div>
            <span style={{ marginLeft: "auto", padding: "3px 10px", borderRadius: 6, background: "rgba(16,185,129,0.10)", color: "#059669", fontWeight: 700, fontSize: 11.5 }}>
              Assigned
            </span>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 11, background: "rgba(0,0,0,0.05)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <UserX size={18} color="#C4C4CF" />
            </div>
            <div>
              <p style={{ margin: "0 0 2px", fontSize: 13.5, fontWeight: 700, color: "#6B6B7B" }}>Not assigned</p>
              <p style={{ margin: 0, fontSize: 12, color: "#9E9EAD" }}>Click "Assign Agent" to link this number to a user</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Modal ── */}
      {isModalOpen && (
        <AssignModal
          current={assigned}
          agents={agents}
          loadingAgents={loadingAgents}
          onClose={() => setIsModalOpen(false)}
          onSave={handleAssign}
          onUnassign={handleUnassign}
          saving={saving}
        />
      )}
    </div>
  );
}
