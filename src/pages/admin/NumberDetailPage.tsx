// src/pages/admin/NumberDetailPage.tsx
// @ts-nocheck
import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Phone, Settings, Users, Shield, Activity } from "lucide-react";
import { Toaster } from "react-hot-toast";

import NumberProfileTab       from "../../components/numbers/NumberProfileTab";
import NumberAssignmentTab    from "../../components/numbers/NumberAssignmentTab";
import NumberCapabilitiesTab  from "../../components/numbers/NumberCapabilitiesTab";
import NumberAnalyticsTab     from "../../components/numbers/NumberAnalyticsTab";
import NumberConfigurationTab from "../../components/numbers/NumberConfigurationTab";

/* ─── tabs ───────────────────────────────────────────── */
const TABS = [
  { id: "profile",       label: "Profile",       icon: Settings  },
  { id: "assignment",    label: "Assignment",     icon: Users     },
  { id: "capabilities",  label: "Capabilities",   icon: Shield    },
  { id: "analytics",     label: "Analytics",      icon: Activity  },
  { id: "configuration", label: "Configuration",  icon: Settings  },
];

/* ─── shared card style ──────────────────────────────── */
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
};

export default function NumberDetailPage() {
  const { id: numberId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("profile");

  return (
    <>
      <Toaster position="top-right" />
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", maxWidth: 960 }}>

        {/* ── Header ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/admin/numbers")}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
          >
            <ArrowLeft size={14} /> Back
          </motion.button>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Phone size={20} color="#5B5BD6" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px" }}>Phone Number Details</h1>
              <p style={{ margin: 0, fontSize: 12, color: "#9E9EAD" }}>ID: {numberId}</p>
            </div>
          </div>
        </div>

        {/* ── Tab bar ── */}
        <div style={{ ...card, padding: "6px 8px", marginBottom: 16, display: "inline-flex", flexWrap: "wrap", gap: 4 }}>
          {TABS.map(({ id: tabId, label, icon: Icon }) => {
            const active = activeTab === tabId;
            return (
              <motion.button
                key={tabId}
                whileHover={{ scale: active ? 1 : 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab(tabId)}
                style={{
                  display: "flex", alignItems: "center", gap: 7,
                  padding: "8px 16px", borderRadius: 10, border: "none",
                  background: active ? "#5B5BD6" : "transparent",
                  color: active ? "#fff" : "#6B6B7B",
                  fontWeight: 700, fontSize: 13, cursor: "pointer",
                  boxShadow: active ? "0 2px 10px rgba(91,91,214,0.25)" : "none",
                  transition: "all 0.18s",
                }}
              >
                <Icon size={14} />
                {label}
              </motion.button>
            );
          })}
        </div>

        {/* ── Tab content ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            style={{ ...card, padding: "24px" }}
          >
            {activeTab === "profile"       && <NumberProfileTab       numberId={numberId} />}
            {activeTab === "assignment"    && <NumberAssignmentTab    numberId={numberId} />}
            {activeTab === "capabilities"  && <NumberCapabilitiesTab  numberId={numberId} />}
            {activeTab === "analytics"     && <NumberAnalyticsTab     numberId={numberId} />}
            {activeTab === "configuration" && <NumberConfigurationTab numberId={numberId} />}
          </motion.div>
        </AnimatePresence>

      </div>
    </>
  );
}
