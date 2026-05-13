// src/components/numbers/NumberCapabilitiesTab.tsx
//@ts-nocheck
import React, { useEffect, useState } from "react";
import { Phone, MessageSquare, Image, CheckCircle2, XCircle, Shield } from "lucide-react";
import api from "../../api";

/* ─── capability definitions ─────────────────────────── */
const CAPS = [
  {
    key: "VOICE",
    label: "Voice Calls",
    description: "Make and receive phone calls",
    icon: Phone,
    accent: "#5B5BD6",
  },
  {
    key: "SMS",
    label: "SMS Messaging",
    description: "Send and receive text messages",
    icon: MessageSquare,
    accent: "#10B981",
  },
  {
    key: "MMS",
    label: "MMS Messaging",
    description: "Send and receive picture messages",
    icon: Image,
    accent: "#F59E0B",
  },
];

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5, fontWeight: 800, color: "#9E9EAD",
  letterSpacing: "0.07em", textTransform: "uppercase",
  marginBottom: 18, display: "flex", alignItems: "center", gap: 7,
};

export default function NumberCapabilitiesTab({ numberId }: { numberId: string }) {
  const [caps, setCaps]       = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/voice/numbers-list/${numberId}`)
      .then((res) => setCaps(res.data.data?.capabilities ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [numberId]);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 0" }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif" }}>
      <div style={sectionTitle}><Shield size={12} /> Capabilities</div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
        {CAPS.map(({ key, label, description, icon: Icon, accent }) => {
          const enabled = caps.includes(key);
          return (
            <div
              key={key}
              style={{
                padding: "20px 18px", borderRadius: 14,
                background: enabled ? `${accent}0A` : "#FAFAFC",
                border: `1px solid ${enabled ? `${accent}28` : "rgba(0,0,0,0.08)"}`,
                transition: "all 0.15s",
                opacity: enabled ? 1 : 0.7,
              }}
            >
              {/* Icon row */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 11,
                  background: enabled ? `${accent}18` : "rgba(0,0,0,0.06)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon size={18} color={enabled ? accent : "#C4C4CF"} />
                </div>
                {enabled
                  ? <CheckCircle2 size={18} color="#10B981" />
                  : <XCircle    size={18} color="#C4C4CF" />
                }
              </div>

              {/* Labels */}
              <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: enabled ? "#0D0D12" : "#9E9EAD" }}>{label}</p>
              <p style={{ margin: "0 0 12px", fontSize: 12, color: "#9E9EAD", lineHeight: 1.4 }}>{description}</p>

              {/* Badge */}
              <span style={{
                display: "inline-block", padding: "3px 10px", borderRadius: 6,
                background: enabled ? `${accent}14` : "rgba(0,0,0,0.06)",
                color: enabled ? accent : "#9E9EAD",
                fontWeight: 700, fontSize: 11.5, letterSpacing: "0.04em",
              }}>
                {enabled ? "Enabled" : "Disabled"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Summary row */}
      <div style={{ marginTop: 20, padding: "12px 16px", borderRadius: 10, background: "#F6F7F9", border: "1px solid rgba(0,0,0,0.07)", display: "flex", alignItems: "center", gap: 8 }}>
        <CheckCircle2 size={14} color="#5B5BD6" />
        <span style={{ fontSize: 12.5, color: "#6B6B7B" }}>
          <strong style={{ color: "#0D0D12" }}>{caps.length}</strong> of {CAPS.length} capabilities enabled on this number
        </span>
      </div>
    </div>
  );
}
