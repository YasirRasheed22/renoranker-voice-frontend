// src/pages/SupervisorCallsReportPage.tsx
// @ts-nocheck
import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Phone,
  Plus,
  Play,
  X
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import InlineAudioPlayer from "../components/teams/InlineAudioPlayer";
import { API_URL } from "../main";
import LeadSaleModal from "../components/LeadSaleModalv1";
import CallLeadSaleModal from "../components/LeadSaleModal";

/* ─── shared styles ──────────────────────────────────── */
const card: React.CSSProperties = {
  background: "#fff",
  borderRadius: 16,
  border: "1px solid rgba(0,0,0,0.07)",
  boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  overflow: "hidden",
};

const thStyle: React.CSSProperties = {
  padding: "11px 14px",
  fontSize: 11,
  fontWeight: 700,
  color: "#9E9EAD",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  textAlign: "left",
  background: "#FAFAFA",
  borderBottom: "1px solid rgba(0,0,0,0.07)",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "13px 14px",
  fontSize: 13,
  color: "#0D0D12",
  borderBottom: "1px solid rgba(0,0,0,0.05)",
  whiteSpace: "nowrap",
};

/* ─── helpers ────────────────────────────────────────── */
function formatDateNice(str: string) {
  if (!str) return "—";
  const d = new Date(str);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }).format(d).replace(/,/, "").replace(/(\d{2}) (\w+) (\d{4}) at /, "$1 $2 $3 ");
}

/* ─── StatusBadge ────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  const isGreen = s === "connected" || s === "answered" || s === "completed";
  const isRed   = s === "missed"    || s === "no-answer" || s === "failed" || s === "busy";
  const bg    = isGreen ? "#DCFCE7" : isRed ? "#FEE2E2" : "#FEF3C7";
  const color = isGreen ? "#16A34A" : isRed ? "#DC2626" : "#D97706";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20, fontSize: 11.5, fontWeight: 700, background: bg, color, textTransform: "capitalize" }}>
      {status || "unknown"}
    </span>
  );
}

/* ─── TypeBadge ──────────────────────────────────────── */
function TypeBadge({ type }: { type: string }) {
  const t = (type || "").toLowerCase();
  const bg    = t === "voicemail" ? "rgba(91,91,214,0.10)" : t === "missed" ? "#FEE2E2" : "rgba(16,185,129,0.10)";
  const color = t === "voicemail" ? "#5B5BD6"               : t === "missed" ? "#DC2626" : "#059669";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: 20, fontSize: 11.5, fontWeight: 700, background: bg, color, textTransform: "capitalize" }}>
      <Phone size={10} />
      {type || "—"}
    </span>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function SupervisorCallsReportPage() {
  const { token ,user} = useAuth();
  const navigate  = useNavigate();
  const { teamId } = useParams();
  const [urlParams] = useSearchParams();
 

  const type       = urlParams.get("type");
  const dateFilter = urlParams.get("dateRange");
  const agentId    = urlParams.get("agentId");
  // const teamId    = urlParams.get("teamId");
  const [isLeadModalOpen, setIsLeadModalOpen]   = useState(false);
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
const [selectedRecording, setSelectedRecording] = useState("");
  const [contactName, setContactName]           = useState("");
  const [contactPhone, setContactPhone]         = useState("");
  const [contactInfo, setContactInfo]           = useState<any>(null);

  const [page, setPage]           = useState(1);
  const [limit, setLimit]         = useState(10);
  const [callsData, setCallsData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError]         = useState<string | null>(null);
  const matchedTeam = user?.supervisedTeams?.find(
    (team: any) => String(team.id) === String(teamId)
  );
  
  const teamPrivileges = matchedTeam?.privileges?.[0];
  
  const canListenRecording =
    teamPrivileges?.canListenRecording ?? false;
  
  const canAddLead =
    teamPrivileges?.canAddLead ?? false;
  
  const openRecordingModal = (recordingUrl: string) => {
    setSelectedRecording(
      `${API_URL}/voice/play-recording?recordingUrl=${encodeURIComponent(recordingUrl)}`
    );
    setIsRecordingModalOpen(true);
  };
  const fetchContactInfo = useCallback(async (number: string) => {
    if (!number) return;
    try {
      const { data } = await api.get(`/contacts/lookup?number=${number}`, { headers:{ Authorization:`Bearer ${token}` } });
      setContactInfo({ name: data.callerName, address: data.address || "" });
    } catch { setContactInfo(null); }
  }, [token]);
  const fetchData = async () => {
    setIsFetching(true);
    setError(null);
    try {
      const res = await api.get(`/voice/team/${teamId}/reports/calls`, {
        params: { type, dateFilter, agentId, page, limit },
      });
      setCallsData(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch {
      setError("Failed to load calls. Please try again.");
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  useEffect(() => { if (token) fetchData(); }, [token, page, limit]);

  const fetchAll = async () => {
    const res = await api.get(`/voice/team/${teamId}/reports/calls`, {
      params: { type, dateFilter, agentId, page: 1, limit: 100000 },
    });
    return res.data.data || [];
  };

  const downloadExcel = async () => {
    const all = await fetchAll();
    if (!all.length) return;
    const ws = XLSX.utils.json_to_sheet(all.map((item: any) => ({
      ID: item.id, From: item.agentName || item.from || item.fromNumber,
      To: item.contactName || item.to || item.toNumber,
      Duration: item.duration || "—", Status: item.status,
      Date: formatDateNice(item.startTime || item.createdAt),
      Agent: item.agentName || item.user?.name || "Unknown",
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Calls");
    XLSX.writeFile(wb, `${type}_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };
  const toggleLeadModal = async (name: string, phone: string) => {
    setContactName(name); setContactPhone(phone);
    try {
      const res = await api.post("/voice/leads/phone", { phone });
      if (res.data.leads?.[0]?.id) { navigate("/lead/single/" + res.data.leads[0].id); return; }
      setIsLeadModalOpen(true);
    } catch(e) { console.error(e); }
  };
  const downloadPDF = async () => {
    const all = await fetchAll();
    if (!all.length) return;
    const doc = new jsPDF();
    doc.setFontSize(15);
    doc.text(`${type} Calls Report`, 105, 18, { align: "center" });
    autoTable(doc, {
      head: [["ID", "From", "To", "Duration", "Status", "Date", "Agent"]],
      body: all.map((item: any) => [
        item.id, item.agentName || item.from || item.fromNumber,
        item.contactName || item.to || item.toNumber,
        item.duration || "—", item.status,
        formatDateNice(item.startTime || item.createdAt),
        item.agentName || item.user?.name || "Unknown",
      ]),
      startY: 26, theme: "grid",
      styles: { fontSize: 8 },
      headStyles: { fillColor: [91, 91, 214] },
    });
    doc.save(`${type}_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const isVoicemail = type === "voicemail";

  /* dynamic columns */
  const headers = ["ID", "From", "To"];
  if (!isVoicemail) headers.push("Duration", "Status");
  headers.push("Date", "Agent", "Actions");

  return (
    <div style={{ minHeight: "100vh", background: "#F6F7F9", paddingBottom: 48, fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/team-dashboard")}
          style={{ width: 38, height: 38, borderRadius: 10, border: "1px solid rgba(0,0,0,0.08)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <ArrowLeft size={17} color="#6B6B7B" />
        </motion.button>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.3px", textTransform: "capitalize" }}>
            {type} Calls
          </h1>
          <TypeBadge type={type || ""} />
        </div>
      </div>

      {/* ── Table card ── */}
      <div style={card}>
        {/* Toolbar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12", textTransform: "capitalize" }}>{type} Calls</span>
          <div style={{ display: "flex", gap: 8 }}>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={downloadExcel} disabled={!callsData.length || isFetching}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.08)", color: "#059669", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!callsData.length || isFetching) ? 0.5 : 1 }}>
              <FileSpreadsheet size={13} /> Excel
            </motion.button>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={downloadPDF} disabled={!callsData.length || isFetching}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.08)", color: "#DC2626", fontWeight: 700, fontSize: 12.5, cursor: "pointer", opacity: (!callsData.length || isFetching) ? 0.5 : 1 }}>
              <FileText size={13} /> PDF
            </motion.button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {headers.map(h => <th key={h} style={thStyle}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading || isFetching ? (
                <tr>
                  <td colSpan={headers.length} style={{ ...tdStyle, textAlign: "center", padding: "56px 0" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite", margin: "0 auto 10px" }} />
                    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                    <p style={{ margin: 0, fontSize: 13, color: "#9E9EAD" }}>Loading {type} calls…</p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={headers.length} style={{ ...tdStyle, textAlign: "center", padding: "48px 0" }}>
                    <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#EF4444" }}>{error}</p>
                    <motion.button whileHover={{ scale: 1.03 }} onClick={fetchData}
                      style={{ padding: "8px 20px", borderRadius: 9, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                      Retry
                    </motion.button>
                  </td>
                </tr>
              ) : callsData.length === 0 ? (
                <tr>
                  <td colSpan={headers.length} style={{ ...tdStyle, textAlign: "center", padding: "56px 0", color: "#9E9EAD" }}>
                    No {type} calls found for selected period
                  </td>
                </tr>
              ) : (
                callsData.map(item => (
                  <tr key={item.id} style={{ transition: "background 0.12s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#FAFAFA")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ ...tdStyle, color: "#9E9EAD", fontSize: 12 }}>{item.id}</td>
                    <td style={tdStyle} >
                      {isVoicemail ? item.fromNumber : (item.agentName || item.from || "—")}
                    </td>
                    <td style={{textDecoration:'underline'}} >
                      {isVoicemail ? item.toNumber : (item.contactName || item.to || "—")}
                    </td>
                    {!isVoicemail && (
                      <td style={{ ...tdStyle, color: "#6B6B7B" }}>{item.duration || "—"}</td>
                    )}
                    {!isVoicemail && (
                      <td style={tdStyle}><StatusBadge status={item.status} /></td>
                    )}
                    <td style={{ ...tdStyle, color: "#6B6B7B" }}>
                      {formatDateNice(item.startTime || item.date || item.createdAt)}
                    </td>
                    <td style={tdStyle}>
                      {isVoicemail ? (item.user?.name || "—") : (item.agentName || "Unknown")}
                    </td>
                    <td style={tdStyle}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>

        {/* ADD LEAD BUTTON */}
        <motion.button
  whileHover={canAddLead ? { scale: 1.05 } : {}}
  whileTap={canAddLead ? { scale: 0.95 } : {}}
  disabled={!canAddLead}
  onClick={() => {
    if (!canAddLead) return;

    toggleLeadModal(
      item?.contactName || "",
      item?.to || item?.toNumber || ""
    );
  }}
  style={{
    display: "flex",
    alignItems: "center",
    gap: 5,
    padding: "7px 10px",
    borderRadius: 8,
    border: "1px solid rgba(91,91,214,0.2)",
    background: canAddLead
      ? "rgba(91,91,214,0.08)"
      : "#E5E7EB",
    color: canAddLead ? "#5B5BD6" : "#9CA3AF",
    fontSize: 12,
    fontWeight: 700,
    cursor: canAddLead ? "pointer" : "not-allowed",
    opacity: canAddLead ? 1 : 0.7,
  }}
>
  <Plus size={13} />
  Add Lead
</motion.button>

        {/* PLAY RECORDING BUTTON */}
        {item.recordingUrl && (
  <motion.button
    whileHover={canListenRecording ? { scale: 1.05 } : {}}
    whileTap={canListenRecording ? { scale: 0.95 } : {}}
    disabled={!canListenRecording}
    onClick={() => {
      if (!canListenRecording) return;

      openRecordingModal(item.recordingUrl);
    }}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 5,
      padding: "7px 10px",
      borderRadius: 8,
      border: "1px solid rgba(16,185,129,0.25)",
      background: canListenRecording
        ? "rgba(16,185,129,0.08)"
        : "#E5E7EB",
      color: canListenRecording ? "#059669" : "#9CA3AF",
      fontSize: 12,
      fontWeight: 700,
      cursor: canListenRecording ? "pointer" : "not-allowed",
      opacity: canListenRecording ? 1 : 0.7,
    }}
  >
    <Play size={13} />
    Play
  </motion.button>
)}
      </div>
    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages >= 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderTop: "1px solid rgba(0,0,0,0.07)", background: "#FAFAFA", flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12.5, color: "#9E9EAD", fontWeight: 600 }}>Rows per page:</span>
              <select value={limit} onChange={e => setLimit(Number(e.target.value))}
                style={{ padding: "5px 10px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", fontSize: 13, color: "#0D0D12", cursor: "pointer", outline: "none" }}>
                {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                disabled={page === 1 || isFetching}
                onClick={() => setPage(p => p - 1)}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1 }}>
                <ChevronLeft size={15} />
              </motion.button>
              <span style={{ padding: "4px 14px", borderRadius: 8, background: "#5B5BD6", color: "#fff", fontSize: 13, fontWeight: 700 }}>{page}</span>
              <span style={{ fontSize: 13, color: "#9E9EAD" }}>of {totalPages}</span>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                disabled={page === totalPages || isFetching}
                onClick={() => setPage(p => p + 1)}
                style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1 }}>
                <ChevronRight size={15} />
              </motion.button>
            </div>
          </div>
        )}
         <CallLeadSaleModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        customerName={contactName}
        customerNumber={contactPhone}
        contactInfo={contactInfo}
        fetchContactInfo={fetchContactInfo}
      />
      {/* RECORDING MODAL */}
{isRecordingModalOpen && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.45)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      style={{
        width: "100%",
        maxWidth: 500,
        background: "#fff",
        borderRadius: 18,
        padding: 24,
        boxShadow: "0 10px 40px rgba(0,0,0,0.18)",
        position: "relative",
      }}
    >
      {/* CLOSE BUTTON */}
      <button
        onClick={() => setIsRecordingModalOpen(false)}
        style={{
          position: "absolute",
          top: 14,
          right: 14,
          width: 34,
          height: 34,
          borderRadius: "50%",
          border: "none",
          background: "#F3F4F6",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <X size={16} />
      </button>

      <h2
        style={{
          margin: 0,
          marginBottom: 20,
          fontSize: 18,
          fontWeight: 800,
          color: "#111827",
        }}
      >
        Call Recording
      </h2>

      <InlineAudioPlayer src={selectedRecording} user={user}/>
    </motion.div>
  </div>
)}
      </div>
    </div>
  );
}
