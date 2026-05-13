// src/components/ActiveCallBar.tsx
// @ts-nocheck
import { motion } from "framer-motion";
import {
  Mic, MicOff, Pause, PlayCircle, PhoneOff,
  Plus, BookOpen, ArrowRightLeft, Ban,
} from "lucide-react";
import BlockNumberConfirmModal from "./BlockNumberConfirmModal";
import { useState } from "react";
import api from "../api";

interface ActiveCallBarProps {
  isMuted: boolean;
  isRecording?: boolean;
  isOnHold: boolean;
  isSupervisedMode?: boolean;
  duration: number;
  customerName: string;
  customerNumber: string;
  privileges?: any;
  onMute: () => void;
  onHold: () => void;
  onHangup: () => void;
  onAdd?: () => void;
  onNotes?: () => void;
  onMakeLead?: () => void;
  onBlock?: () => void;
}

const fmt = (s: number) =>
  `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

export function ActiveCallBar({
  isMuted,
  isOnHold,
  duration,
  customerName,
  customerNumber,
  privileges,
  onMute,
  onHold,
  onHangup,
  onAdd = () => {},
  onNotes = () => {},
  onMakeLead = () => {},
}: ActiveCallBarProps) {
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);

  const handleConfirmBlock = async (reason: string) => {
    setShowBlockConfirm(false);
    try {
      await api.post("/voice/block-number", { number: customerNumber, reason: reason || null });
      onHangup();
    } catch {
      alert("Failed to block number. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 22 }}
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        width: 300,
        zIndex: 9999,
        borderRadius: 22,
        background: "rgba(255,255,255,0.90)",
        backdropFilter: "blur(24px) saturate(200%)",
        WebkitBackdropFilter: "blur(24px) saturate(200%)",
        border: "1px solid rgba(255,255,255,0.60)",
        boxShadow: "0 8px 40px rgba(0,0,0,0.10), 0 0 0 1px rgba(0,0,0,0.05)",
        overflow: "hidden",
      }}
    >
      {/* ── Header: timer + hold badge ── */}
      <div
        style={{
          padding: "14px 18px 12px",
          borderBottom: "1px solid rgba(0,0,0,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Live dot */}
          <span
            style={{
              width: 8, height: 8,
              borderRadius: "50%",
              background: isOnHold ? "#D38A00" : "#17A363",
              display: "inline-block",
              boxShadow: isOnHold
                ? "0 0 0 3px rgba(211,138,0,0.20)"
                : "0 0 0 3px rgba(23,163,99,0.20)",
            }}
          />
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 18,
              fontWeight: 600,
              color: "#0D0D12",
              letterSpacing: "0.5px",
            }}
          >
            {fmt(duration)}
          </span>
        </div>

        {isOnHold && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.6px",
              background: "#FEF3C7",
              color: "#92400E",
              border: "1px solid rgba(211,138,0,0.18)",
              borderRadius: 9999,
              padding: "3px 10px",
            }}
          >
            On Hold
          </span>
        )}
      </div>

      {/* ── Caller info ── */}
      <div
        style={{
          padding: "12px 18px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            width: 40, height: 40,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #EDEDFB, #D8D8F7)",
            border: "1.5px solid rgba(91,91,214,0.18)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 15,
            fontWeight: 700,
            color: "#5B5BD6",
            flexShrink: 0,
          }}
        >
          {(customerName?.[0] || "?").toUpperCase()}
        </div>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#0D0D12",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {customerName || "Unknown"}
          </div>
          <div
            style={{
              fontSize: 11,
              color: "#9E9EAD",
              fontFamily: "monospace",
              marginTop: 1,
            }}
          >
            {customerNumber || "—"}
          </div>
        </div>
      </div>

      {/* ── Action buttons ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 6,
          padding: "8px 14px 12px",
        }}
      >
        <ActionBtn
          label={isMuted ? "Unmute" : "Mute"}
          icon={isMuted ? <MicOff size={16} /> : <Mic size={16} />}
          onClick={onMute}
          active={isMuted}
          activeBg="#FEE2E2"
          activeColor="#D0281A"
        />
        <ActionBtn
          label={isOnHold ? "Resume" : "Hold"}
          icon={isOnHold ? <PlayCircle size={16} /> : <Pause size={16} />}
          onClick={onHold}
          active={isOnHold}
          activeBg="#FEF3C7"
          activeColor="#92400E"
        />
        {privileges?.transcription && (
          <ActionBtn label="Notes" icon={<BookOpen size={16} />} onClick={onNotes} />
        )}
        {privileges?.transfer && (
          <ActionBtn label="Transfer" icon={<ArrowRightLeft size={16} />} onClick={onAdd} />
        )}
        <ActionBtn label="Lead" icon={<Plus size={16} />} onClick={onMakeLead} />
        <ActionBtn
          label="Block"
          icon={<Ban size={16} />}
          onClick={() => setShowBlockConfirm(true)}
          hoverBg="#FEE2E2"
          hoverColor="#D0281A"
        />
      </div>

      {/* ── Hang up ── */}
      <div
        style={{
          padding: "0 14px 14px",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <motion.button
          whileTap={{ scale: 0.93 }}
          whileHover={{ scale: 1.03 }}
          onClick={onHangup}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "#D0281A",
            color: "#fff",
            border: "none",
            borderRadius: 9999,
            padding: "10px 28px",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 4px 16px rgba(208,40,26,0.28)",
            fontFamily: "inherit",
          }}
        >
          <PhoneOff size={15} />
          End Call
        </motion.button>
      </div>

      <BlockNumberConfirmModal
        isOpen={showBlockConfirm}
        onClose={() => setShowBlockConfirm(false)}
        onConfirm={handleConfirmBlock}
        customerNumber={customerNumber}
      />
    </motion.div>
  );
}

/* ── Reusable action button ── */
function ActionBtn({
  icon,
  label,
  onClick,
  active = false,
  activeBg = "#EDEDFB",
  activeColor = "#5B5BD6",
  hoverBg,
  hoverColor,
}: any) {
  const [hovered, setHovered] = useState(false);

  const bg    = active ? activeBg    : hovered && hoverBg    ? hoverBg    : "#F6F7F9";
  const color = active ? activeColor : hovered && hoverColor ? hoverColor : "#6B6B7B";

  return (
    <motion.button
      whileTap={{ scale: 0.90 }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        background: bg,
        border: `1px solid ${active ? `${activeColor}28` : "rgba(0,0,0,0.07)"}`,
        borderRadius: 12,
        padding: "8px 4px",
        cursor: "pointer",
        transition: "all 120ms ease",
        color,
        fontFamily: "inherit",
      }}
    >
      {icon}
      <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.2px" }}>{label}</span>
    </motion.button>
  );
}
