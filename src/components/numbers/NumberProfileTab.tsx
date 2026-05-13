// src/components/numbers/NumberProfileTab.tsx
//@ts-nocheck
import React, { useEffect, useState } from "react";
import { Phone, Globe, Hash, Info, Calendar, Building2 } from "lucide-react";
import api from "../../api";

/* ─── styles ─────────────────────────────────────────── */
const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 11.5, fontWeight: 700,
  color: "#6B6B7B", marginBottom: 6, letterSpacing: "0.04em",
  textTransform: "uppercase",
};

const readonlyStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  padding: "10px 13px 10px 34px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.08)",
  background: "#F6F7F9", fontSize: 13.5,
  color: "#0D0D12", outline: "none",
  fontFamily: "inherit", cursor: "default",
};

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5, fontWeight: 800, color: "#9E9EAD",
  letterSpacing: "0.07em", textTransform: "uppercase",
  marginBottom: 14, display: "flex", alignItems: "center", gap: 7,
};

function ReadField({ label, icon: Icon, value }: any) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div style={{ position: "relative" }}>
        {Icon && (
          <Icon size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9E9EAD", pointerEvents: "none" }} />
        )}
        <input
          readOnly
          value={value ?? "—"}
          style={readonlyStyle}
        />
      </div>
    </div>
  );
}

function InfoRow({ label, value, accent }: any) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "11px 14px", borderRadius: 10, background: "#F6F7F9",
      border: "1px solid rgba(0,0,0,0.07)",
    }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</span>
      <span style={{ fontSize: 13.5, fontWeight: 600, color: accent ?? "#0D0D12" }}>{value ?? "—"}</span>
    </div>
  );
}

export default function NumberProfileTab({ numberId }: { numberId: string }) {
  const [data, setData]       = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/voice/numbers-list/${numberId}`)
      .then((res) => setData(res.data.data))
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

  const statusStyle = data?.status === "in-use"
    ? { bg: "rgba(16,185,129,0.10)", text: "#059669" }
    : { bg: "rgba(107,107,123,0.10)", text: "#6B6B7B" };

  const typeStyle = data?.type === "Toll-Free"
    ? { bg: "rgba(124,58,237,0.10)", text: "#7C3AED" }
    : { bg: "rgba(91,91,214,0.10)", text: "#5B5BD6" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Section title ── */}
      <div style={sectionTitle}><Phone size={12} /> Number Profile</div>

      {/* ── Fields ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <ReadField label="Phone Number"  icon={Phone}  value={data?.number}  />
        <ReadField label="Country"       icon={Globe}  value={data?.country === "US" ? "United States" : data?.country ?? "—"} />
        <ReadField label="Number Type"   icon={Hash}   value={data?.type}    />
        <ReadField label="Friendly Name" icon={Info}   value={data?.friendlyName ?? data?.number} />
      </div>

      {/* ── Status + Type badges ── */}
      <div style={{ display: "flex", gap: 10 }}>
        <div>
          <label style={{ ...labelStyle, marginBottom: 8 }}>Status</label>
          <span style={{ display: "inline-block", padding: "5px 14px", borderRadius: 8, background: statusStyle.bg, color: statusStyle.text, fontWeight: 700, fontSize: 12, letterSpacing: "0.05em", textTransform: "capitalize" }}>
            {data?.status ?? "unknown"}
          </span>
        </div>
        <div>
          <label style={{ ...labelStyle, marginBottom: 8 }}>Type</label>
          <span style={{ display: "inline-block", padding: "5px 14px", borderRadius: 8, background: typeStyle.bg, color: typeStyle.text, fontWeight: 700, fontSize: 12 }}>
            {data?.type ?? "—"}
          </span>
        </div>
      </div>

      {/* ── Purchase info ── */}
      <div>
        <div style={{ ...sectionTitle, marginBottom: 12 }}><Calendar size={12} /> Purchase Information</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <InfoRow label="Purchased On" value={data?.purchasedOn ? new Date(data.purchasedOn).toLocaleDateString() : "—"} />
          <InfoRow label="Provider"     value="Twilio" accent="#5B5BD6" />
          <InfoRow label="Region"       value={data?.region ?? "—"} />
          <InfoRow label="ISO Country"  value={data?.isoCountry ?? data?.country ?? "—"} />
        </div>
      </div>
    </div>
  );
}
