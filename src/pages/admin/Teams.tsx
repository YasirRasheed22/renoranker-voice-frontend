// src/pages/admin/Teams.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Users } from "lucide-react";
import { toast, Toaster } from "react-hot-toast";

import TeamTable from "../../components/teams/TeamTable";
import CreateTeamModal from "../../components/teams/CreateTeamModal";
import api from "../../api";

export default function Teams() {
  const [teams, setTeams]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [showModal, setShowModal] = useState(false);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get("/voice/team");
      const teamData = response.data.data || response.data || [];
      const formattedTeams = teamData.map((team) => ({
        id:           team.id,
        name:         team.name,
        description:  team.description || "No description",
        agents:       team.members?.length || 0,
        queues:       0,
        supervisor:   team.supervisor?.name || "Not assigned",
        supervisorId: team.supervisorId,
        status:       team.status,
        createdAt:    team.createdAt,
      }));
      setTeams(formattedTeams);
    } catch (err) {
      console.error("Failed to load teams:", err);
      setError("Failed to load teams. Please try again.");
      toast.error("Could not fetch teams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTeams(); }, []);

  const addTeam = (newTeamFromServer) => {
    const formattedNewTeam = {
      id:           newTeamFromServer.id,
      name:         newTeamFromServer.name,
      description:  newTeamFromServer.description || "No description",
      agents:       newTeamFromServer.users?.length || 0,
      queues:       0,
      supervisor:   newTeamFromServer.supervisor?.name || "Not assigned",
      supervisorId: newTeamFromServer.supervisorId,
      status:       newTeamFromServer.status || "active",
    };
    setTeams((prev) => [...prev, formattedNewTeam]);
  };

  /* ── loading ── */
  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 0" }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  /* ── error ── */
  if (error) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 0", gap: 12 }}>
        <p style={{ color: "#E5534B", fontSize: 14, fontWeight: 600 }}>{error}</p>
        <motion.button
          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={fetchTeams}
          style={{ padding: "8px 20px", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          Retry
        </motion.button>
      </div>
    );
  }

  return (
    <>
      <Toaster position="top-right" />
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", maxWidth: 960 }}>

        {/* ── Page header ── */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Users size={20} color="#5B5BD6" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>Teams</h1>
              <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>Manage groups of agents and assign queues</p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => setShowModal(true)}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 20px", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: "0 2px 12px rgba(91,91,214,0.28)" }}
          >
            <Plus size={15} /> Create Team
          </motion.button>
        </div>

        {/* ── Table / Empty ── */}
        {teams.length === 0 ? (
          <div style={{
            background: "rgba(255,255,255,0.92)",
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            borderRadius: 18,
            border: "1px solid rgba(255,255,255,0.60)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
            padding: "60px 24px",
            textAlign: "center",
          }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(91,91,214,0.10)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <Users size={26} color="#5B5BD6" />
            </div>
            <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#0D0D12" }}>No teams yet</p>
            <p style={{ margin: "0 0 20px", fontSize: 13, color: "#9E9EAD" }}>Create your first team to get started</p>
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={() => setShowModal(true)}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 20px", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >
              <Plus size={14} /> Create Team
            </motion.button>
          </div>
        ) : (
          <TeamTable teams={teams} onRefresh={fetchTeams} />
        )}

        {/* ── Modal ── */}
        {showModal && (
          <CreateTeamModal
            onClose={() => setShowModal(false)}
            onSave={addTeam}
          />
        )}
      </div>
    </>
  );
}
