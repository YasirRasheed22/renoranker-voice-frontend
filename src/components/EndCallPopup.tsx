//@ts-nocheck
import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import CreatableSelect from "react-select/creatable";
import Select from "react-select";
import api from "../api";
import {
  X,
  User,
  Phone,
  MapPin,
  Calendar,
  MessageSquare,
  Tag,
  Save,
  Clock3,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { DateTimeInput } from "./ui/AppDatePicker";

// ────────────────────────────────────────────────
const selectStyles = {
  control: (provided: any, state: any) => ({
    ...provided,
    border: `1px solid ${state.isFocused ? "rgba(91,91,214,0.45)" : "rgba(0,0,0,0.10)"}`,
    borderRadius: 10,
    padding: "2px 4px",
    minHeight: 44,
    backgroundColor: "#F6F7F9",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(91,91,214,0.10)" : "none",
    "&:hover": { borderColor: "rgba(91,91,214,0.35)" },
  }),
  menu: (provided: any) => ({
    ...provided,
    borderRadius: 12,
    boxShadow: "0 12px 28px rgba(0,0,0,0.12)",
    zIndex: 9999,
    marginTop: 4,
    overflow: "hidden",
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? "#5B5BD6"
      : state.isFocused
      ? "rgba(91,91,214,0.07)"
      : "white",
    color: state.isSelected ? "white" : "#0D0D12",
    padding: "10px 14px",
    fontSize: 13,
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: "#9E9EAD",
    fontSize: 13,
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: "#0D0D12",
    fontSize: 13,
  }),
  multiValue: (provided: any) => ({
    ...provided,
    backgroundColor: "rgba(91,91,214,0.10)",
    borderRadius: 8,
  }),
  multiValueLabel: (provided: any) => ({
    ...provided,
    color: "#5B5BD6",
    fontWeight: 600,
  }),
};

type DispositionOption = {
  value: number | string;
  label: string;
  color?: string;
};

type EndCallData = {
  contactName: string;
  contactNumber: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
};

type Props = {
  leadId: number;
  callData: EndCallData;
  onClose: () => void;
  onCallEnded?: (data: any) => void;
};

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  fontSize: 14,
  color: "#0D0D12",
  border: "1px solid rgba(0,0,0,0.10)",
  borderRadius: 10,
  outline: "none",
  background: "#F6F7F9",
  transition: "border-color 140ms ease",
  boxSizing: "border-box" as const,
  fontFamily: "inherit",
};

const labelStyle = {
  fontSize: 11,
  fontWeight: 600,
  color: "#9E9EAD",
  textTransform: "uppercase" as const,
  letterSpacing: "0.06em",
  marginBottom: 6,
  display: "block",
};

function formatDuration(seconds: number) {
  const m = Math.floor((seconds || 0) / 60);
  const s = (seconds || 0) % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// ────────────────────────────────────────────────
export default function EndCallPopup({
  leadId,
  callData,
  onClose,
  onCallEnded,
}: Props) {
  const { user } = useAuth();

  const [dispositionId, setDispositionId] = useState<number | string | null>(null);
  const [nextFollowup, setNextFollowup] = useState<string>("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dispositions, setDispositions] = useState<DispositionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addToContacts, setAddToContacts] = useState<boolean>(false);
  const [clientName, setClientName] = useState(
    callData.contactName || "Unknown Caller"
  );
  const [clientPhone, setClientPhone] = useState(callData.contactNumber || "");
  const [clientAddress, setClientAddress] = useState("");
  const [tags, setTags] = useState<{ value: string; label: string }[]>([]);
  const [showTags, setShowTags] = useState(false);

  const minDateTime = new Date().toISOString().slice(0, 16);

  // ─── Fetch existing contact / lead info ────────────────────────────────
  useEffect(() => {
    const fetchInfo = async () => {
      if (!callData.contactNumber) return;
      try {
        const res = await api.post("/voice/leads/phone", {
          phone: callData.contactNumber,
        });
        const isExisting = res.data.isContact || false;
        setAddToContacts(isExisting);

        if (isExisting && res.data?.contact) {
          setClientName(
            res.data.contact.name || callData.contactName || "Unknown Caller"
          );
          setClientAddress(res.data.contact.addresses?.[0]?.address || "");
        }
      } catch (err) {
        console.error("Failed to fetch phone info", err);
      }
    };

    fetchInfo();
  }, [callData.contactNumber, callData.contactName]);

  // ─── Load dispositions ─────────────────────────────────────────────────
  useEffect(() => {
    api
      .get("/voice/dispositions/all")
      .then((res) => {
        const active = (res.data || [])
          .filter((d: any) => d.status !== false)
          .sort((a: any, b: any) => a.sequence - b.sequence)
          .map((d: any) => ({
            value: d.id,
            label: d.name,
            color: d.color,
          }));
        setDispositions(active);
      })
      .catch((err) => console.error("Dispositions fetch failed", err));
  }, []);

  // ─── Submit handler ────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!note.trim()) {
      setError("Please write a remark before ending the call");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        type: "lead",
        client: {
          name: clientName.trim() || "Unknown",
          phone: clientPhone.trim(),
          address: clientAddress.trim(),
        },
        dispositionId: dispositionId || null,
        nextFollowupDate: nextFollowup || null,
        alternatePhone: null,
        comments: note.trim() || null,
        tags: tags.map((t) => t.value),
        addToContacts,
      };

      const res = await api.post("/voice/leads/create", payload);
      toast.success("Lead created successfully! ✅");

      onCallEnded?.(res.data);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not save remark");
    } finally {
      setLoading(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(16,24,40,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 20,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 720,
          background: "rgba(255,255,255,0.94)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          borderRadius: 22,
          boxShadow: "0 24px 80px rgba(0,0,0,0.16), 0 0 0 1px rgba(255,255,255,0.60)",
          border: "1px solid rgba(255,255,255,0.60)",
          overflow: "hidden",
          fontFamily: "'Inter', -apple-system, sans-serif",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid rgba(0,0,0,0.06)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 700,
                color: "#0D0D12",
                letterSpacing: "-0.02em",
              }}
            >
              End Call
            </h3>
            <p
              style={{
                margin: "3px 0 0",
                fontSize: 12,
                color: "#9E9EAD",
              }}
            >
              Save lead details, follow-up and remarks from this call
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: "1px solid rgba(0,0,0,0.08)",
              background: "#F6F7F9",
              color: "#6B6B7B",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Top summary */}
        <div
          style={{
            padding: "14px 20px",
            borderBottom: "1px solid rgba(0,0,0,0.06)",
            background: "rgba(246,247,249,0.60)",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 10,
          }}
        >
          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 12,
              padding: "10px 12px",
            }}
          >
            <div style={labelStyle}>Contact</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#0D0D12" }}>
              {callData.contactName || "Unknown Caller"}
            </div>
          </div>

          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 12,
              padding: "10px 12px",
            }}
          >
            <div style={labelStyle}>Number</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#0D0D12", fontFamily: "monospace" }}>
              {callData.contactNumber || "—"}
            </div>
          </div>

          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 12,
              padding: "10px 12px",
            }}
          >
            <div style={labelStyle}>Duration</div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#0D0D12",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: "monospace",
              }}
            >
              <Clock3 size={13} style={{ color: "#9E9EAD" }} />
              {formatDuration(callData.durationSeconds || 0)}
            </div>
          </div>
        </div>

        {/* Body */}
        <div
          style={{
            padding: 20,
            background: "rgba(246,247,249,0.40)",
            maxHeight: "65vh",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {error && (
            <div
              style={{
                color: "#D0281A",
                background: "rgba(208,40,26,0.07)",
                border: "1px solid rgba(208,40,26,0.18)",
                borderRadius: 10,
                padding: "10px 12px",
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}

          {/* Client details */}
          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#0D0D12",
                letterSpacing: "0.02em",
                marginBottom: 14,
              }}
            >
              Client Details
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
              }}
            >
              <div>
                <label style={labelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <User size={13} />
                    Client Name
                  </span>
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Client name..."
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Phone size={13} />
                    Phone Number
                  </span>
                </label>
                <input
                  type="text"
                  value={clientPhone || callData.contactNumber}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="Phone number..."
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <MapPin size={13} />
                    Address
                  </span>
                </label>
                <input
                  type="text"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Enter full address..."
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Save contact toggle */}
            <div
              style={{
                marginTop: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                background: "rgba(91,91,214,0.04)",
                border: "1px solid rgba(91,91,214,0.12)",
                borderRadius: 12,
                padding: "12px 14px",
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#0D0D12" }}>
                  Save number to contacts
                </div>
                <div style={{ fontSize: 12, color: "#9E9EAD", marginTop: 2 }}>
                  Keep this contact available for future calls
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAddToContacts((prev) => !prev)}
                style={{
                  position: "relative",
                  width: 52,
                  height: 28,
                  borderRadius: 999,
                  border: "none",
                  background: addToContacts ? "#5B5BD6" : "rgba(0,0,0,0.14)",
                  cursor: "pointer",
                  transition: "background 0.2s ease",
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    left: addToContacts ? 25 : 3,
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "#fff",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.14)",
                    transition: "left 0.2s ease",
                  }}
                />
              </button>
            </div>
          </div>

          {/* Call outcome */}
          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#0D0D12",
                letterSpacing: "0.02em",
                marginBottom: 14,
              }}
            >
              Call Outcome
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
              }}
            >
              <div>
                <label style={labelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <CheckCircle2 size={13} />
                    Disposition
                  </span>
                </label>
                <Select
                  options={dispositions}
                  value={dispositions.find((o) => o.value === dispositionId) ?? null}
                  onChange={(opt) => setDispositionId(opt?.value ?? null)}
                  placeholder="Select disposition..."
                  isClearable
                  styles={selectStyles}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Calendar size={13} />
                    Next Follow-up
                  </span>
                </label>
                <DateTimeInput
                  min={minDateTime}
                  value={nextFollowup}
                  onChange={(val) => setNextFollowup(val)}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <label style={labelStyle}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MessageSquare size={12} />
                Remark / Notes *
              </span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What was discussed? Any commitments? Next steps?..."
              rows={5}
              style={{
                ...inputStyle,
                resize: "vertical",
                minHeight: 110,
              }}
            />
          </div>

          {/* Tags */}
          <div
            style={{
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                cursor: "pointer",
                userSelect: "none",
                fontSize: 13,
                fontWeight: 500,
                color: "#0D0D12",
              }}
            >
              <input
                type="checkbox"
                checked={showTags}
                onChange={(e) => setShowTags(e.target.checked)}
                style={{ accentColor: "#5B5BD6" }}
              />
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Tag size={13} />
                Add Tags
              </span>
            </label>

            {showTags && (
              <div style={{ marginTop: 12 }}>
                <CreatableSelect
                  isMulti
                  value={tags}
                  onChange={setTags}
                  styles={selectStyles}
                  placeholder="Type tag and press Enter..."
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid rgba(0,0,0,0.06)",
            background: "rgba(255,255,255,0.80)",
            display: "flex",
            gap: 10,
          }}
        >
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              flex: 1,
              padding: "11px 16px",
              fontSize: 13,
              fontWeight: 500,
              color: "#6B6B7B",
              background: "#F6F7F9",
              border: "1px solid rgba(0,0,0,0.08)",
              borderRadius: 10,
              cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "inherit",
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              flex: 1,
              padding: "11px 16px",
              fontSize: 13,
              fontWeight: 700,
              color: "#fff",
              background: loading ? "rgba(91,91,214,0.50)" : "#5B5BD6",
              border: "none",
              borderRadius: 10,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              fontFamily: "inherit",
              boxShadow: loading ? "none" : "0 6px 20px rgba(91,91,214,0.32)",
              transition: "all 0.15s",
            }}
          >
            {loading ? (
              <>
                <span
                  style={{
                    width: 16,
                    height: 16,
                    border: "2px solid rgba(255,255,255,0.5)",
                    borderTopColor: "#fff",
                    borderRadius: "50%",
                    display: "inline-block",
                    animation: "spin 0.8s linear infinite",
                  }}
                />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                End & Save
              </>
            )}
          </button>
        </div>

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}