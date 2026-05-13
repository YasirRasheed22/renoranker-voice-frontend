// src/components/LiveCallsTable.tsx
// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PhoneIncoming, PhoneOutgoing, PhoneOff,
  Volume2, VolumeX, Ear, User, Radio,
} from "lucide-react";
import api from "../api";
import { toast } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { Device } from "@twilio/voice-sdk";
import { API_URL } from "../main";
import { io } from "socket.io-client";

/* ── helpers ────────────────────────────────────────── */
const fmt = (s: number) =>
  `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

/* ── design tokens ──────────────────────────────────── */
const PRIMARY   = "#5B5BD6";
const PRIMARY_T = "rgba(91,91,214,0.10)";
const CARD_BG   = "#fff";
const BORDER    = "rgba(0,0,0,0.07)";

/* ══════════════════════════════════════════════════════
   LiveCallsTable  (admin view)
   ══════════════════════════════════════════════════════ */
export default function LiveCallsTable({ calls }: { calls: any[] }) {
  const { token, user } = useAuth();

  // ── REFS (never stale in callbacks) ──────────────────
  const monitorDeviceRef  = useRef<Device | null>(null);
  const activeCallRef     = useRef<any>(null);

  const [monitorCall, setMonitorCall] = useState<{
    conferenceName: string;
    agentName: string;
    customerNumber: string;
  } | null>(null);
  const [monitorDuration, setMonitorDuration] = useState(0);
  const [speakerOn, setSpeakerOn] = useState(true);

  /* ── Twilio device (admin) — stored in ref ── */
  useEffect(() => {
    if (user.role !== "ADMIN") return;

    const setup = async () => {
      try {
        const { data } = await api.get(`/token/sip?identity=${user.sipIdentity}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const device = new Device(data.token, {
          codecPreferences: ["opus", "pcmu"],
          enableRingingState: false,
          fakeLocalDTMF: true,
          closeProtection: true,
        });

        // ✅ Store device in ref so stopMonitor can reach it
        monitorDeviceRef.current = device;

        device.on("incoming", (call) => {
          // ✅ Store call in ref (never stale)
          activeCallRef.current = call;
          call.accept();
          call.mute(true); // silent monitor

          // auto-cleanup when Twilio ends the call from server side
          call.on("disconnect", () => {
            cleanupMonitor();
          });
        });

        await device.register();
      } catch (err) {
        console.error("Monitor device init failed", err);
      }
    };

    setup();

    return () => {
      // full cleanup on unmount
      hardCleanup();
    };
  }, []);

  /* ── Socket ── */
  useEffect(() => {
    const socket = io(API_URL, { transports: ["websocket"], autoConnect: true });
    socket.on("admin-call-ended", () => {
      cleanupMonitor();
      toast("Call ended");
    });
    return () => { socket.disconnect(); };
  }, []);

  /* ── Monitor timer ── */
  useEffect(() => {
    if (!monitorCall) return;
    const i = setInterval(() => setMonitorDuration(d => d + 1), 1000);
    return () => clearInterval(i);
  }, [monitorCall]);

  /* ── Hard cleanup: kills call + device + mic tracks ── */
  const hardCleanup = async () => {
    try {
      // 1. Kill the active Twilio call via ref
      if (activeCallRef.current) {
        activeCallRef.current.removeAllListeners();
        activeCallRef.current.disconnect();
        activeCallRef.current = null;
      }

      // 2. Disconnect all calls on device
      monitorDeviceRef.current?.disconnectAll();

      // 3. Destroy device (releases mic)
      monitorDeviceRef.current?.destroy();
      monitorDeviceRef.current = null;

      // 4. Belt-and-suspenders: stop any live audio tracks
      if (navigator.mediaDevices?.enumerateDevices) {
        const stream = await navigator.mediaDevices
          .getUserMedia({ audio: true })
          .catch(() => null);
        stream?.getTracks().forEach(t => t.stop());
      }
    } catch (err) {
      console.warn("Monitor cleanup error:", err);
    }
  };

  /* ── State-only reset (UI) ── */
  const cleanupMonitor = () => {
    setMonitorCall(null);
    setMonitorDuration(0);
    setSpeakerOn(true);
  };

  /* ── Full stop: hard cleanup + UI reset ── */
  const stopMonitor = async () => {
    await hardCleanup();
    cleanupMonitor();
  };

  /* ── Start monitoring a call ── */
  const handleMonitor = async (call: any) => {
    try {
      await api.post(
        `/voice/admin/calls/${call.conferenceName}/monitor`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMonitorCall({
        conferenceName: call.conferenceName,
        agentName: call.agentName || "—",
        customerNumber: call.customerNumber || "—",
      });
      setMonitorDuration(0);
      setSpeakerOn(true);
      toast.success("Listening to call…");
    } catch {
      toast.error("Failed to join call");
    }
  };

  /* ── empty state ── */
  if (!calls.length) {
    return (
      <div
        style={{
          background: CARD_BG,
          border: `1px solid ${BORDER}`,
          borderRadius: 16,
          padding: "32px 20px",
          textAlign: "center",
          marginTop: 16,
        }}
      >
        <Radio size={28} color="#D0D5DD" style={{ marginBottom: 10 }} />
        <div style={{ fontSize: 14, color: "#9E9EAD", fontWeight: 500 }}>
          No active calls right now
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ── Main card ── */}
      <div
        style={{
          background: CARD_BG,
          border: `1px solid ${BORDER}`,
          borderRadius: 18,
          boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
          marginTop: 16,
          overflow: "hidden",
        }}
      >
        {/* header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "16px 20px",
            borderBottom: `1px solid ${BORDER}`,
          }}
        >
          {/* live pulse */}
          <span
            style={{
              width: 9, height: 9,
              borderRadius: "50%",
              background: "#17A363",
              boxShadow: "0 0 0 3px rgba(23,163,99,0.22)",
              display: "inline-block",
              animation: "livePulse 1.6s ease-in-out infinite",
            }}
          />
          <span style={{ fontWeight: 700, fontSize: 15, color: "#0D0D12" }}>
            Live Calls
          </span>
          <span
            style={{
              background: "rgba(23,163,99,0.10)",
              color: "#17A363",
              border: "1px solid rgba(23,163,99,0.20)",
              borderRadius: 9999,
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 9px",
            }}
          >
            {calls.length}
          </span>
        </div>

        {/* table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Agent", "Customer", "Direction", "Status", ""].map(h => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "10px 18px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#9E9EAD",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      borderBottom: `1px solid ${BORDER}`,
                      background: "#FAFAFA",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {calls.map((call, i) => (
                <CallRow
                  key={call.conferenceName}
                  call={call}
                  isLast={i === calls.length - 1}
                  onMonitor={() => handleMonitor(call)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Monitor modal ── */}
      <AnimatePresence>
        {monitorCall && (
          <MonitorModal
            agentName={monitorCall.agentName}
            customerNumber={monitorCall.customerNumber}
            conferenceName={monitorCall.conferenceName}
            duration={monitorDuration}
            speakerOn={speakerOn}
            onToggleSpeaker={() => {
              const next = !speakerOn;
              // use ref — never stale inside callback
              activeCallRef.current?.mute(next);
              setSpeakerOn(!next);
            }}
            onStop={stopMonitor}
          />
        )}
      </AnimatePresence>

      {/* pulse keyframes */}
      <style>{`
        @keyframes livePulse {
          0%, 100% { box-shadow: 0 0 0 3px rgba(23,163,99,0.22); }
          50%       { box-shadow: 0 0 0 6px rgba(23,163,99,0.08); }
        }
      `}</style>
    </>
  );
}

/* ── Table row ──────────────────────────────────────── */
function CallRow({ call, isLast, onMonitor }: any) {
  const [hovered, setHovered] = useState(false);
  const isInbound = call.direction === "inbound";

  const cell: React.CSSProperties = {
    padding: "14px 18px",
    fontSize: 13,
    color: "#0D0D12",
    borderBottom: isLast ? "none" : "1px solid rgba(0,0,0,0.05)",
    background: hovered ? "#FAFBFF" : "#fff",
    transition: "background 0.12s",
    verticalAlign: "middle",
  };

  return (
    <tr
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Agent */}
      <td style={cell}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div
            style={{
              width: 32, height: 32,
              borderRadius: "50%",
              background: "linear-gradient(135deg,#EDEDFB,#D8D8F7)",
              border: "1.5px solid rgba(91,91,214,0.18)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, fontWeight: 700, color: "#5B5BD6", flexShrink: 0,
            }}
          >
            {(call.agentName?.[0] || "?").toUpperCase()}
          </div>
          <span style={{ fontWeight: 600, color: "#0D0D12" }}>
            {call.agentName || "—"}
          </span>
        </div>
      </td>

      {/* Customer */}
      <td style={cell}>
        <span style={{ fontFamily: "monospace", fontSize: 12.5, color: "#4B4B5A" }}>
          {call.customerNumber || "—"}
        </span>
      </td>

      {/* Direction */}
      <td style={cell}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: isInbound ? "rgba(59,130,246,0.08)" : "rgba(23,163,99,0.08)",
            color: isInbound ? "#2563EB" : "#15803D",
            border: `1px solid ${isInbound ? "rgba(59,130,246,0.18)" : "rgba(23,163,99,0.18)"}`,
            borderRadius: 9999,
            padding: "3px 10px",
            fontSize: 11.5,
            fontWeight: 600,
          }}
        >
          {isInbound
            ? <><PhoneIncoming size={12} /> Inbound</>
            : <><PhoneOutgoing size={12} /> Outbound</>
          }
        </div>
      </td>

      {/* Status */}
      <td style={cell}>
        <span
          style={{
            background: "rgba(23,163,99,0.10)",
            color: "#17A363",
            border: "1px solid rgba(23,163,99,0.20)",
            borderRadius: 9999,
            padding: "3px 10px",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          Live
        </span>
      </td>

      {/* Action */}
      <td style={{ ...cell, textAlign: "right" }}>
        <ListenBtn onClick={onMonitor} />
      </td>
    </tr>
  );
}

/* ── Listen button ── */
function ListenBtn({ onClick }: { onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        background: hov ? PRIMARY_T : "rgba(91,91,214,0.06)",
        color: PRIMARY,
        border: `1px solid rgba(91,91,214,0.20)`,
        borderRadius: 9,
        padding: "6px 14px",
        fontSize: 12.5,
        fontWeight: 600,
        cursor: "pointer",
        fontFamily: "inherit",
        transition: "all 0.12s",
      }}
    >
      <Ear size={13} />
      Listen
    </button>
  );
}

/* ── Monitor modal ─────────────────────────────────── */
function MonitorModal({
  agentName, customerNumber, conferenceName,
  duration, speakerOn, onToggleSpeaker, onStop,
}: any) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        style={{
          background: "#fff",
          borderRadius: 22,
          width: "100%",
          maxWidth: 420,
          boxShadow: "0 24px 64px rgba(0,0,0,0.18)",
          overflow: "hidden",
        }}
      >
        {/* gradient header */}
        <div
          style={{
            background: "linear-gradient(135deg,#5B5BD6,#7B7BE8)",
            padding: "22px 22px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40, height: 40,
                borderRadius: "50%",
                background: "rgba(255,255,255,0.18)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <Ear size={20} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>
                Monitoring Live Call
              </div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.70)", marginTop: 1 }}>
                Silent · No one can hear you
              </div>
            </div>
          </div>

          {/* duration */}
          <div
            style={{
              background: "rgba(255,255,255,0.18)",
              borderRadius: 9999,
              padding: "4px 12px",
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 15,
              fontWeight: 600,
              color: "#fff",
              letterSpacing: "0.5px",
            }}
          >
            {fmt(duration)}
          </div>
        </div>

        {/* body */}
        <div style={{ padding: "20px 22px" }}>
          {/* info rows */}
          <InfoRow icon={<User size={14} color="#9E9EAD" />} label="Agent" value={agentName} />
          <InfoRow
            icon={
              <div
                style={{
                  width: 14, height: 14,
                  borderRadius: "50%",
                  background: "#17A363",
                  boxShadow: "0 0 0 3px rgba(23,163,99,0.22)",
                }}
              />
            }
            label="Customer"
            value={customerNumber}
            mono
          />
          <InfoRow
            icon={<Ear size={14} color="#9E9EAD" />}
            label="Conference"
            value={conferenceName}
            mono
          />

          {/* controls */}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            {/* speaker toggle */}
            <SpeakerBtn speakerOn={speakerOn} onClick={onToggleSpeaker} />

            {/* stop */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={onStop}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                background: "#D0281A",
                color: "#fff",
                border: "none",
                borderRadius: 12,
                padding: "12px 20px",
                fontSize: 13.5,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: "0 4px 14px rgba(208,40,26,0.26)",
              }}
            >
              <PhoneOff size={15} />
              Stop Listening
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function InfoRow({ icon, label, value, mono = false }: any) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 0",
        borderBottom: "1px solid rgba(0,0,0,0.05)",
      }}
    >
      <div style={{ width: 20, display: "flex", justifyContent: "center" }}>{icon}</div>
      <span style={{ fontSize: 12, color: "#9E9EAD", width: 80, flexShrink: 0 }}>{label}</span>
      <span
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: "#0D0D12",
          fontFamily: mono ? "monospace" : "inherit",
        }}
      >
        {value || "—"}
      </span>
    </div>
  );
}

function SpeakerBtn({ speakerOn, onClick }: { speakerOn: boolean; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        background: speakerOn
          ? (hov ? "rgba(245,158,11,0.15)" : "rgba(245,158,11,0.10)")
          : (hov ? "rgba(0,0,0,0.08)" : "#F6F7F9"),
        color: speakerOn ? "#92400E" : "#6B6B7B",
        border: `1px solid ${speakerOn ? "rgba(245,158,11,0.30)" : "rgba(0,0,0,0.08)"}`,
        borderRadius: 12,
        padding: "12px 16px",
        fontSize: 13,
        fontWeight: 600,
        cursor: "pointer",
        fontFamily: "inherit",
        transition: "all 0.12s",
      }}
    >
      {speakerOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
      {speakerOn ? "Speaker On" : "Muted"}
    </motion.button>
  );
}
