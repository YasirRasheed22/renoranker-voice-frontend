// @ts-nocheck
// src/call.tsx — My AIO · Call Window
import { createRoot } from "react-dom/client";
import { useCallback, useMemo, useState } from "react";
import { useCallIPCState } from "./hooks/useCallIPC";
import TransferModal from "./components/TransferModal";
import CallLeadSaleModal from "./components/LeadSaleModal";
import "./index.css";
import {
  Mic, MicOff, Pause, Play,
  Phone, PhoneOff,
  ArrowRightLeft, UserPlus,
  Minus, X, Layers,
} from "lucide-react";

/* ─── design tokens (matches app theme) ─────────────── */
const P       = "#5B5BD6";
const P_H     = "#4747C2";
const P_LIGHT = "#EDEDFB";
const P_T     = "rgba(91,91,214,0.10)";
const TEXT    = "#0D0D12";
const MUTED   = "#9E9EAD";
const BORDER  = "rgba(0,0,0,0.07)";
const BG      = "#F6F7F9";

/* ─── helpers ────────────────────────────────────────── */
const fmt = (s: number) =>
  `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

const PALETTES = [
  { bg: "#EDEDFB", fg: "#5B5BD6" },
  { bg: "#DCFCE7", fg: "#16A34A" },
  { bg: "#FEF3C7", fg: "#D97706" },
  { bg: "#FCE7F3", fg: "#DB2777" },
  { bg: "#DBEAFE", fg: "#2563EB" },
  { bg: "#FFE4E6", fg: "#E11D48" },
  { bg: "#F3E8FF", fg: "#9333EA" },
];
function palette(name: string) {
  let h = 0;
  for (let i = 0; i < (name || "").length; i++) h = (h * 31 + name.charCodeAt(i)) % PALETTES.length;
  return PALETTES[h];
}

/* ═══════════════════════════════════════════════════════
   App
   ═══════════════════════════════════════════════════════ */
function CallDesktopApp() {
  const { state, sendAction, minimizeWindow, closeWindow } = useCallIPCState();
  const [showTransfer, setShowTransfer] = useState(false);
  const [selAgent, setSelAgent]         = useState<any>(null);
  const [showLead, setShowLead]         = useState(false);

  const displayName   = state.customerName   || state.incoming?.customerName || "Unknown Caller";
  const displayNumber = state.customerNumber || state.incoming?.from || "—";

  const isIncoming = state.status === "INCOMING";
  const isActive   = state.status === "ON_CALL" || state.status === "DIALING";
  const isOnCall   = state.status === "ON_CALL";

  const pal = palette(displayName);

  const statusMeta = useMemo(() => ({
    INCOMING: { label: "Incoming Call",    color: P,         bg: P_LIGHT         },
    DIALING:  { label: "Connecting…",      color: "#D97706", bg: "#FEF3C7"       },
    ON_CALL:  { label: "Call in Progress", color: "#16A34A", bg: "#DCFCE7"       },
  }[state.status] || { label: "Ready",    color: MUTED,     bg: BG              }), [state.status]);

  const handleTransfer = (p: any) => { sendAction({ type:"TRANSFER", payload:p }); setShowTransfer(false); setSelAgent(null); };
  const fetchContact   = useCallback((n: string) => sendAction({ type:"FETCH_CONTACT_INFO", payload:{ number:n } }), [sendAction]);
  const openLead       = () => { if (displayNumber !== "—") fetchContact(displayNumber); setShowLead(true); };

  return (
    <>
      <div style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        background: "#fff",
        overflow: "hidden",
        userSelect: "none",
        WebkitFontSmoothing: "antialiased",
      }}>

        {/* ══ TITLEBAR ════════════════════════════════════ */}
        <div style={{
          height: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 14px",
          background: "#fff",
          borderBottom: `1px solid ${BORDER}`,
          WebkitAppRegion: "drag",
          flexShrink: 0,
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8,
              background: `linear-gradient(135deg,${P},#818CF8)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: `0 2px 8px ${P_T}`,
            }}>
              <Layers size={14} color="#fff" strokeWidth={2} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: TEXT, letterSpacing: "-0.02em" }}>
              My AIO
            </span>
          </div>
          <div style={{ display:"flex", gap:4, WebkitAppRegion:"no-drag" }}>
            <TitleBtn icon={<Minus size={12}/>} onClick={minimizeWindow} />
            <TitleBtn icon={<X     size={12}/>} onClick={closeWindow} danger />
          </div>
        </div>

        {/* ══ CALLER CARD ═════════════════════════════════ */}
        <div style={{
          margin: "14px 14px 0",
          borderRadius: 18,
          background: BG,
          border: `1px solid ${BORDER}`,
          padding: "20px 16px 18px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0,
          flexShrink: 0,
          position: "relative",
          overflow: "hidden",
        }}>
          {/* subtle top accent line */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 3,
            background: `linear-gradient(90deg, ${pal.fg}00, ${pal.fg}CC, ${pal.fg}00)`,
            borderRadius: "18px 18px 0 0",
          }} />

          {/* status pill */}
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: statusMeta.bg,
            borderRadius: 9999,
            padding: "4px 12px",
            marginBottom: 16,
          }}>
            <PulseDot color={statusMeta.color} pulse={state.status !== "READY"} />
            <span style={{
              fontSize: 11.5, fontWeight: 700,
              color: statusMeta.color,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
            }}>
              {statusMeta.label}
            </span>
          </div>

          {/* avatar */}
          <div style={{ position:"relative", marginBottom: 14 }}>
            {isIncoming && (
              <>
                <div style={{ position:"absolute", inset:-10, borderRadius:"50%", background:`${pal.fg}15`, animation:"pr1 1.8s ease-out infinite" }} />
                <div style={{ position:"absolute", inset:-10, borderRadius:"50%", background:`${pal.fg}0A`, animation:"pr2 1.8s ease-out 0.6s infinite" }} />
              </>
            )}
            <div style={{
              width: 72, height: 72, borderRadius: "50%",
              background: pal.bg,
              border: `2px solid ${pal.fg}25`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 26, fontWeight: 800, color: pal.fg,
              position: "relative", zIndex: 1,
              boxShadow: `0 4px 16px ${pal.fg}22`,
            }}>
              {(displayName[0] || "?").toUpperCase()}
            </div>
          </div>

          {/* name */}
          <div style={{
            fontSize: 18, fontWeight: 800, color: TEXT,
            letterSpacing: "-0.03em", lineHeight: 1.2,
            textAlign: "center",
            maxWidth: 200, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
          }}>
            {displayName}
          </div>

          {/* number */}
          <div style={{
            fontSize: 12.5, color: MUTED,
            marginTop: 4,
            fontVariantNumeric: "tabular-nums",
            letterSpacing: "0.04em",
          }}>
            {displayNumber}
          </div>

          {/* timer */}
          {isActive && (
            <div style={{
              marginTop: 12,
              fontSize: 26, fontWeight: 700,
              color: P,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "0.06em",
            }}>
              {fmt(state.duration || 0)}
            </div>
          )}
        </div>

        {/* ══ BODY ════════════════════════════════════════ */}
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "14px 14px 14px",
        }}>
          <div>
            {/* mic / hold chips */}
            {isActive && (
              <div style={{ display:"flex", gap:8, marginBottom:16 }}>
                <StateChip
                  label={state.isMuted  ? "Muted"   : "Mic On"}
                  active={state.isMuted}
                  activeColor="#EF4444"
                  inactiveColor="#16A34A"
                />
                <StateChip
                  label={state.isOnHold ? "On Hold" : "Live"}
                  active={state.isOnHold}
                  activeColor="#D97706"
                  inactiveColor="#16A34A"
                />
              </div>
            )}

            {/* 4-button grid */}
            {isActive && (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
                <ActBtn
                  icon={state.isMuted   ? <MicOff size={18}/> : <Mic size={18}/>}
                  label={state.isMuted  ? "Unmute" : "Mute"}
                  active={state.isMuted}  activeColor="#EF4444"
                  onClick={() => sendAction({ type:"MUTE" })}
                />
                <ActBtn
                  icon={state.isOnHold  ? <Play  size={18}/> : <Pause size={18}/>}
                  label={state.isOnHold ? "Resume" : "Hold"}
                  active={state.isOnHold} activeColor="#D97706"
                  onClick={() => sendAction({ type:"HOLD" })}
                />
                <ActBtn
                  icon={<ArrowRightLeft size={18}/>}
                  label="Transfer"
                  onClick={() => setShowTransfer(true)}
                />
                <ActBtn
                  icon={<UserPlus size={18}/>}
                  label="Lead"
                  onClick={openLead}
                />
              </div>
            )}
          </div>

          {/* ── CTA area ── */}
          <div>
            {/* INCOMING: Decline + Accept */}
            {isIncoming && (
              <div style={{ display:"flex", justifyContent:"center", alignItems:"center", gap:32, paddingTop:4 }}>
                <PhoneEndBtn
                  label="Decline"
                  bg="#FEE2E2" iconColor="#DC2626"
                  shadow="rgba(220,38,38,0.20)"
                  icon={<PhoneOff size={22}/>} rotate
                  onClick={() => sendAction({ type:"REJECT" })}
                />
                <PhoneEndBtn
                  label="Accept"
                  bg="#DCFCE7" iconColor="#16A34A"
                  shadow="rgba(22,163,74,0.20)"
                  icon={<Phone size={22}/>}
                  onClick={() => sendAction({ type:"ACCEPT" })}
                />
              </div>
            )}

            {/* ON CALL: End */}
            {isActive && (
              <button
                onClick={() => sendAction({ type:"HANGUP" })}
                style={{
                  width: "100%",
                  marginTop: 14,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  background: "#DC2626",
                  border: "none", borderRadius: 13,
                  padding: "13px 0",
                  color: "#fff",
                  fontSize: 14, fontWeight: 700,
                  letterSpacing: "-0.01em",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  boxShadow: "0 4px 16px rgba(220,38,38,0.28)",
                  transition: "transform 0.14s, box-shadow 0.14s",
                }}
                onMouseEnter={e => { e.currentTarget.style.transform="translateY(-1px)"; e.currentTarget.style.boxShadow="0 8px 24px rgba(220,38,38,0.36)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform="none"; e.currentTarget.style.boxShadow="0 4px 16px rgba(220,38,38,0.28)"; }}
              >
                <PhoneOff size={15}/> End Call
              </button>
            )}

            {/* IDLE */}
            {!isIncoming && !isActive && (
              <div style={{ textAlign:"center", padding:"12px 0 4px" }}>
                <div style={{
                  width:44, height:44, borderRadius:"50%",
                  background:BG, border:`1px solid ${BORDER}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  margin:"0 auto 10px",
                }}>
                  <Phone size={18} color={MUTED}/>
                </div>
                <p style={{ fontSize:12.5, color:MUTED, fontWeight:500, lineHeight:1.5 }}>
                  Waiting for call activity…
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ══ FOOTER ══════════════════════════════════════ */}
        <div style={{
          height: 30,
          display: "flex", alignItems: "center", justifyContent: "center",
          borderTop: `1px solid ${BORDER}`,
          background: BG,
        }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: "#C4C4D4", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            My AIO Platform
          </span>
        </div>
      </div>

      {/* keyframes */}
      <style>{`
        @keyframes pr1 { 0%{transform:scale(1);opacity:.6} 100%{transform:scale(2.1);opacity:0} }
        @keyframes pr2 { 0%{transform:scale(1);opacity:.3} 100%{transform:scale(2.5);opacity:0} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.25} }
      `}</style>

      <TransferModal
        show={showTransfer}
        type="supervisor"
        agent={selAgent}
        setAgent={setSelAgent}
        onTransfer={handleTransfer}
        onCancel={() => { setShowTransfer(false); setSelAgent(null); }}
        agentList={state.agentList || []}
        contacts={state.contacts   || []}
      />
      <CallLeadSaleModal
        isOpen={showLead}
        onClose={() => setShowLead(false)}
        customerName={displayName}
        customerNumber={displayNumber}
        contactInfo={state.contactInfo || null}
        fetchContactInfo={fetchContact}
      />
    </>
  );
}

/* ═══════════════════════════════════════════════════════
   Sub-components
   ═══════════════════════════════════════════════════════ */

function TitleBtn({ icon, onClick, danger = false }: any) {
  const [h, setH] = useState(false);
  return (
    <button onClick={onClick} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
      style={{
        width:24, height:24, borderRadius:"50%", border:"none",
        background: h ? (danger?"#FEE2E2":"#F0F0FB") : "transparent",
        color: h ? (danger?"#DC2626":P) : MUTED,
        cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
        transition:"all 0.14s",
      }}>
      {icon}
    </button>
  );
}

function PulseDot({ color, pulse }: any) {
  return (
    <span
      style={{ width:7, height:7, borderRadius:"50%", background:color, display:"inline-block", flexShrink:0 }}
      className={pulse ? "blink" : ""}
    />
  );
}

function StateChip({ label, active, activeColor, inactiveColor }: any) {
  const c = active ? activeColor : inactiveColor;
  return (
    <div style={{
      display:"inline-flex", alignItems:"center", gap:5, flex:1, justifyContent:"center",
      background:`${c}10`, border:`1px solid ${c}28`, borderRadius:9999, padding:"5px 0",
    }}>
      <span style={{ width:6, height:6, borderRadius:"50%", background:c, flexShrink:0 }}/>
      <span style={{ fontSize:11, fontWeight:700, color:c, letterSpacing:"0.02em" }}>{label}</span>
    </div>
  );
}

function ActBtn({ icon, label, onClick, active=false, activeColor=P }: any) {
  const [h, setH] = useState(false);
  const bg    = active ? `${activeColor}12` : h ? P_T        : BG;
  const color = active ? activeColor        : h ? P           : "#6B6B7B";
  const border= active ? `1px solid ${activeColor}30` : h ? `1px solid rgba(91,91,214,0.20)` : `1px solid ${BORDER}`;
  return (
    <button
      onClick={onClick}
      onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
      style={{
        display:"flex", flexDirection:"column", alignItems:"center", gap:5,
        background:"transparent", border:"none", cursor:"pointer", padding:0, fontFamily:"inherit",
      }}
    >
      <div style={{
        width:50, height:50, borderRadius:14,
        background:bg, border, color,
        display:"flex", alignItems:"center", justifyContent:"center",
        transition:"all 0.14s, transform 0.12s",
        transform: h ? "translateY(-2px)" : "none",
        boxShadow: h ? "0 4px 12px rgba(91,91,214,0.12)" : "none",
      }}>
        {icon}
      </div>
      <span style={{ fontSize:10, fontWeight:600, color: active?activeColor:MUTED, letterSpacing:"0.01em" }}>
        {label}
      </span>
    </button>
  );
}

function PhoneEndBtn({ label, bg, iconColor, shadow, icon, onClick, rotate=false }: any) {
  const [h, setH] = useState(false);
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:9 }}>
      <button
        onClick={onClick}
        onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
        style={{
          width:64, height:64, borderRadius:"50%",
          background:bg, border:"none", cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center",
          boxShadow: h ? `0 8px 24px ${shadow}` : `0 4px 14px ${shadow}`,
          transform: h ? "translateY(-2px) scale(1.04)" : "none",
          transition:"all 0.15s",
          color: iconColor,
        }}
      >
        <span style={{ display:"flex", transform: rotate?"rotate(135deg)":"none" }}>{icon}</span>
      </button>
      <span style={{ fontSize:12, fontWeight:600, color:MUTED }}>{label}</span>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<CallDesktopApp />);
