// src/components/numbers/NumberConfigurationTab.tsx
// @ts-nocheck
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Globe, MessageSquare, Phone, Save, RefreshCw } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";

/* ─── styles ─────────────────────────────────────────── */
const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  padding: "10px 13px 10px 34px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9", fontSize: 13.5,
  color: "#0D0D12", outline: "none",
  fontFamily: "inherit", transition: "border-color 0.15s",
};

const selectStyle: React.CSSProperties = {
  padding: "10px 13px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9", fontSize: 13.5,
  color: "#0D0D12", outline: "none",
  fontFamily: "inherit", cursor: "pointer",
  transition: "border-color 0.15s",
  width: "100%",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 11.5, fontWeight: 700,
  color: "#6B6B7B", marginBottom: 6, letterSpacing: "0.04em",
  textTransform: "uppercase",
};

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5, fontWeight: 800, color: "#9E9EAD",
  letterSpacing: "0.07em", textTransform: "uppercase",
  marginBottom: 16, display: "flex", alignItems: "center", gap: 7,
};

/* ─── url + method pair ──────────────────────────────── */
function UrlRow({ urlKey, methodKey, label, config, onChange }: any) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 10 }}>
      <div>
        <label style={labelStyle}>{label}</label>
        <div style={{ position: "relative" }}>
          <Globe size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9E9EAD", pointerEvents: "none" }} />
          <input
            type="url"
            name={urlKey}
            value={config[urlKey]}
            onChange={onChange}
            placeholder="https://…"
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
            onBlur={(e)  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
          />
        </div>
      </div>
      <div>
        <label style={labelStyle}>Method</label>
        <select
          name={methodKey}
          value={config[methodKey]}
          onChange={onChange}
          style={selectStyle}
          onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
          onBlur={(e)  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
        >
          <option value="POST">POST</option>
          <option value="GET">GET</option>
        </select>
      </div>
    </div>
  );
}

/* ─── main component ─────────────────────────────────── */
const DEFAULT_CONFIG = {
  voiceUrl: "", voiceMethod: "POST",
  voiceFallbackUrl: "", voiceFallbackMethod: "POST",
  statusCallback: "", statusCallbackMethod: "POST",
  smsUrl: "", smsMethod: "POST",
  smsFallbackUrl: "", smsFallbackMethod: "POST",
};

export default function NumberConfigurationTab({ numberId }: { numberId: string }) {
  const [config, setConfig]   = useState(DEFAULT_CONFIG);
  const [original, setOriginal] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    api.get(`/voice/numbers-list/${numberId}`)
      .then((res) => {
        const d = res.data.data?.configuration ?? {};
        const loaded = {
          voiceUrl:              d.voiceUrl              ?? "",
          voiceMethod:           d.voiceMethod           ?? "POST",
          voiceFallbackUrl:      d.voiceFallbackUrl      ?? "",
          voiceFallbackMethod:   d.voiceFallbackMethod   ?? "POST",
          statusCallback:        d.statusCallback        ?? "",
          statusCallbackMethod:  d.statusCallbackMethod  ?? "POST",
          smsUrl:                d.smsUrl                ?? "",
          smsMethod:             d.smsMethod             ?? "POST",
          smsFallbackUrl:        d.smsFallbackUrl        ?? "",
          smsFallbackMethod:     d.smsFallbackMethod     ?? "POST",
        };
        setConfig(loaded);
        setOriginal(loaded);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [numberId]);

  const handleChange = (e: any) =>
    setConfig((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleReset = () => setConfig(original);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch(`/voice/numbers/${numberId}/config`, config);
      setOriginal(config);
      toast.success("Configuration saved");
    } catch {
      toast.error("Failed to save configuration");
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Voice section ── */}
      <div>
        <div style={sectionTitle}><Phone size={12} /> Voice (Incoming Calls)</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <UrlRow
            urlKey="voiceUrl"          methodKey="voiceMethod"
            label="Voice URL"          config={config} onChange={handleChange}
          />
          <UrlRow
            urlKey="voiceFallbackUrl"  methodKey="voiceFallbackMethod"
            label="Fallback Voice URL" config={config} onChange={handleChange}
          />
          <UrlRow
            urlKey="statusCallback"    methodKey="statusCallbackMethod"
            label="Status Callback URL" config={config} onChange={handleChange}
          />
        </div>
      </div>

      {/* ── Divider ── */}
      <div style={{ height: 1, background: "rgba(0,0,0,0.07)" }} />

      {/* ── SMS section ── */}
      <div>
        <div style={sectionTitle}><MessageSquare size={12} /> Messaging (SMS)</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <UrlRow
            urlKey="smsUrl"           methodKey="smsMethod"
            label="SMS URL"           config={config} onChange={handleChange}
          />
          <UrlRow
            urlKey="smsFallbackUrl"   methodKey="smsFallbackMethod"
            label="Fallback SMS URL"  config={config} onChange={handleChange}
          />
        </div>
      </div>

      {/* ── Actions ── */}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <motion.button
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          type="button" onClick={handleReset} disabled={saving}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          <RefreshCw size={13} /> Reset
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          type="button" onClick={handleSave} disabled={saving}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 24px", borderRadius: 10, border: "none", background: saving ? "#BBBBC8" : "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: saving ? "not-allowed" : "pointer", boxShadow: saving ? "none" : "0 2px 10px rgba(91,91,214,0.28)" }}
        >
          <Save size={13} /> {saving ? "Saving…" : "Save Configuration"}
        </motion.button>
      </div>
    </div>
  );
}
