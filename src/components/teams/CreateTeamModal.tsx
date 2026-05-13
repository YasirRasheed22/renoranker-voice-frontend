// src/components/teams/CreateTeamModal.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Users, User, FileText, ShieldCheck } from "lucide-react";
import Select from "react-select";
import { toast } from "react-hot-toast";
import api from "../../api";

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
};

/* ─── privilege labels ───────────────────────────────── */
const PRIVILEGE_LABELS: Record<string, string> = {
  viewDashboard:      "View Dashboard",
  addMembers:         "Add / Remove Members",
  listenLiveCalls:    "Listen to Live Calls",
  editTeamSettings:   "Edit Team Settings",
  monitorPerformance: "Monitor Performance",
  manageAgentStatus:  "Manage Agent Status",
  bargeCalls:         "Barge Calls",
  canListenRecording:  "Listen Agent Recordings",
  canAddLead:  "Can mark agent lead",
  
};

const DEFAULT_PRIVILEGES = {
  viewDashboard:      true,
  addMembers:         true,
  listenLiveCalls:    true,
  editTeamSettings:   false,
  monitorPerformance: true,
  manageAgentStatus:  false,
  bargeCalls:         false,
  bargeCalls:         false,
  canListenRecording: false,
  canAddLead: false,
};

/* ── Toggle switch ───────────────────────────────────── */
function Toggle({ name, checked, onChange }: { name: string; checked: boolean; onChange: (e: any) => void }) {
  return (
    <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", padding: "10px 14px", borderRadius: 10, background: checked ? "rgba(91,91,214,0.05)" : "#F6F7F9", border: `1px solid ${checked ? "rgba(91,91,214,0.20)" : "rgba(0,0,0,0.08)"}`, transition: "all 0.15s" }}>
      <span style={{ fontSize: 13, color: "#0D0D12", fontWeight: 500 }}>{PRIVILEGE_LABELS[name] ?? name}</span>
      <div
        onClick={() => onChange({ target: { name, checked: !checked } })}
        style={{
          position: "relative", width: 36, height: 20, borderRadius: 10,
          background: checked ? "#5B5BD6" : "#D5D5E0",
          transition: "background 0.2s", flexShrink: 0, cursor: "pointer",
        }}
      >
        <div style={{
          position: "absolute", top: 3, left: checked ? 18 : 3,
          width: 14, height: 14, borderRadius: "50%", background: "#fff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.20)", transition: "left 0.2s",
        }} />
      </div>
    </label>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function CreateTeamModal({ onClose, onSave }) {
  const [form, setForm]                       = useState({ name: "", description: "" });
  const [agents, setAgents]                   = useState([]);
  const [loadingAgents, setLoadingAgents]     = useState(true);
  const [submitting, setSubmitting]           = useState(false);
  const [selectedSupervisor, setSelectedSupervisor] = useState(null);
  const [privileges, setPrivileges]           = useState(DEFAULT_PRIVILEGES);

  useEffect(() => {
    (async () => {
      try {
        setLoadingAgents(true);
        const res = await api.get("/auth/all");
        const users = res.data || [];
        setAgents(users.map((u) => ({ value: u.id, label: u.name || "Unnamed User" })));
      } catch {
        toast.error("Failed to load supervisors list");
      } finally {
        setLoadingAgents(false);
      }
    })();
  }, []);

  const handlePrivilegeChange = (e: any) => {
    const { name, checked } = e.target;
    setPrivileges((prev) => ({ ...prev, [name]: checked }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim())     return toast.error("Team name is required");
    if (!selectedSupervisor)   return toast.error("Please select a supervisor");

    setSubmitting(true);
    try {
      const response = await api.post("/voice/team/create", {
        name:                form.name.trim(),
        description:         form.description.trim(),
        supervisorId:        selectedSupervisor.value,
        supervisorPrivileges: privileges,
      });
      onSave(response.data || { ...form, id: Date.now() });
      toast.success("Team created successfully!");
      onClose();
    } catch {
      toast.error("Failed to create team. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 9000,
          background: "rgba(13,13,18,0.45)",
          backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: "20px",
        }}
      >
        {/* Modal */}
        <motion.div
          key="modal"
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "100%", maxWidth: 580,
            maxHeight: "90vh", overflowY: "auto",
            background: "rgba(255,255,255,0.97)",
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.70)",
            boxShadow: "0 24px 64px rgba(0,0,0,0.18)",
            fontFamily: "'Inter', -apple-system, sans-serif",
          }}
        >
          {/* Header */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "20px 24px 18px",
            borderBottom: "1px solid rgba(0,0,0,0.07)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Users size={17} color="#5B5BD6" />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>Create New Team</h2>
                <p style={{ margin: 0, fontSize: 12, color: "#9E9EAD" }}>Set up a team and assign a supervisor</p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
              onClick={onClose}
              style={{ width: 30, height: 30, borderRadius: 8, border: "none", background: "#F0F0F5", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            >
              <X size={15} color="#6B6B7B" />
            </motion.button>
          </div>

          {/* Body */}
          <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Basic info section */}
            <div>
              <div style={sectionTitle}><Users size={12} /> Basic Information</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                {/* Team Name */}
                <div>
                  <label style={labelStyle}>Team Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    placeholder="e.g. Sales Team A"
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={inputStyle}
                    onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
                    onBlur={(e)  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
                  />
                </div>

                {/* Supervisor */}
                <div>
                  <label style={labelStyle}>Supervisor *</label>
                  <Select
                    options={agents}
                    value={selectedSupervisor}
                    onChange={setSelectedSupervisor}
                    styles={selectStyles}
                    placeholder={loadingAgents ? "Loading…" : "Select supervisor"}
                    isDisabled={loadingAgents}
                  />
                </div>
              </div>

              {/* Description */}
              <div style={{ marginTop: 14 }}>
                <label style={labelStyle}>Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  placeholder="Brief description of this team…"
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
                  onBlur={(e)  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
                />
              </div>
            </div>

            {/* Privileges section */}
            <div>
              <div style={sectionTitle}><ShieldCheck size={12} /> Supervisor Privileges</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {Object.keys(privileges).map((key) => (
                  <Toggle
                    key={key}
                    name={key}
                    checked={privileges[key]}
                    onChange={handlePrivilegeChange}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{
            display: "flex", justifyContent: "flex-end", gap: 10,
            padding: "16px 24px 20px",
            borderTop: "1px solid rgba(0,0,0,0.07)",
          }}>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={onClose}
              style={{ padding: "10px 20px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleSubmit}
              disabled={submitting}
              style={{ padding: "10px 24px", borderRadius: 10, border: "none", background: submitting ? "#BBBBC8" : "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: submitting ? "not-allowed" : "pointer", boxShadow: submitting ? "none" : "0 2px 10px rgba(91,91,214,0.28)" }}
            >
              {submitting ? "Creating…" : "Create Team"}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
