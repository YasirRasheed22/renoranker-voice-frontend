// src/pages/admin/Reports.tsx
//@ts-nocheck
import React from "react";
import { motion } from "framer-motion";
import {
  PhoneOutgoing, PhoneIncoming, MessageSquare, Activity,
  BarChart3, ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

/* ─── styles ─────────────────────────────────────────── */
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
};

const reports = [
  {
    id: "outbound",
    title: "Outbound Calls",
    description: "Track all outbound call activity, durations, and outcomes by agent or team.",
    icon: PhoneOutgoing,
    accent: "#5B5BD6",
    bg: "rgba(91,91,214,0.10)",
    route: "/admin/reports/outbound",
  },
  {
    id: "inbound",
    title: "Inbound Calls",
    description: "Review inbound call volume, wait times, answered vs missed breakdowns.",
    icon: PhoneIncoming,
    accent: "#17A363",
    bg: "rgba(23,163,99,0.10)",
    route: "/admin/reports/inbound",
  },
  {
    id: "messaging",
    title: "Messaging",
    description: "SMS delivery stats, inbound vs outbound message volume and status breakdown.",
    icon: MessageSquare,
    accent: "#D38A00",
    bg: "rgba(211,138,0,0.10)",
    route: "/admin/reports/messages",
  },
  {
    id: "performance",
    title: "Performance",
    description: "Agent-level KPIs: calls handled, talk time, wrap-up, and conversion rates.",
    icon: Activity,
    accent: "#C2410C",
    bg: "rgba(194,65,12,0.10)",
    route: "/admin/reports/performance",
  },
];

export default function ReportingDashboard() {
  const navigate = useNavigate();

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", minHeight: "100vh" }}>
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: "rgba(91,91,214,0.12)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <BarChart3 size={20} color="#5B5BD6" />
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>
            Reports
          </h1>
          <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>
            Select a report to dive into detailed analytics
          </p>
        </div>
      </div>

      {/* Report cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: 16,
      }}>
        {reports.map((report, idx) => (
          <motion.div
            key={report.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.06 }}
            whileHover={{ y: -3, boxShadow: "0 12px 32px rgba(0,0,0,0.12)" }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(report.route)}
            style={{ ...card, padding: "20px 20px 18px", cursor: "pointer" }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              {/* Icon */}
              <div style={{
                width: 44, height: 44, borderRadius: 13,
                background: report.bg,
                display: "flex", alignItems: "center", justifyContent: "center",
                marginBottom: 14, flexShrink: 0,
              }}>
                <report.icon size={20} color={report.accent} />
              </div>

              {/* Arrow */}
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: "rgba(0,0,0,0.04)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <ChevronRight size={14} color="#9E9EAD" />
              </div>
            </div>

            <div style={{ fontSize: 15, fontWeight: 800, color: "#0D0D12", marginBottom: 6 }}>
              {report.title}
            </div>
            <div style={{ fontSize: 12.5, color: "#9E9EAD", lineHeight: 1.55 }}>
              {report.description}
            </div>

            {/* Bottom accent line */}
            <div style={{
              marginTop: 16, height: 3, borderRadius: 99,
              background: `linear-gradient(90deg, ${report.accent}, ${report.accent}44)`,
              width: "40%",
            }} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
