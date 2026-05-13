//@ts-nocheck
import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import Select from "react-select";
import { X, Paperclip, Calendar, MessageSquare, Tag } from "lucide-react";
import { DateTimeInput } from "./ui/AppDatePicker";

const selectStyles = {
  control: (provided: any, state: any) => ({
    ...provided,
    border: `1px solid ${state.isFocused ? "#5B5BD6" : "#D0D5DD"}`,
    borderRadius: 10,
    padding: "2px 4px",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(37,99,235,0.10)" : "none",
    "&:hover": { borderColor: "#5B5BD6" },
    minHeight: 42,
    backgroundColor: "#fff",
  }),
  menu: (provided: any) => ({
    ...provided,
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 12px 28px rgba(0,0,0,0.12)",
    zIndex: 99999,
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? "#5B5BD6"
      : state.isFocused
      ? "#EFF6FF"
      : "#fff",
    color: state.isSelected ? "#fff" : "#1a202c",
    padding: "10px 14px",
    fontSize: "13px",
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: "#98A2B3",
    fontSize: "13px",
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: "#101828",
    fontSize: "13px",
  }),
  multiValue: (provided: any) => ({
    ...provided,
    backgroundColor: "#EFF6FF",
    borderRadius: "8px",
  }),
  multiValueLabel: (provided: any) => ({
    ...provided,
    color: "#4747C2",
    fontWeight: 600,
  }),
};

type DispositionOption = {
  value: number | string;
  label: string;
  color?: string;
};

type Remark = {
  id: number;
  remark: string;
  note: string;
  attachment?: string | null;
  userId: number;
  dispositionId?: number | null;
  nextFollowupDate?: string | null;
  callStatus?: "connected" | "not_connected" | null;
};

type Props = {
  leadId: number;
  remark: Remark | null;
  onClose: () => void;
  onSaved: (remark: Remark) => void;
  dispositions?: DispositionOption[];
};

const fieldLabelStyle = {
  fontSize: 12,
  fontWeight: 500,
  color: "#667085",
  textTransform: "uppercase" as const,
  letterSpacing: "0.04em",
  marginBottom: 6,
  display: "block",
};

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  fontSize: 14,
  color: "#101828",
  border: "1px solid #D0D5DD",
  borderRadius: 10,
  outline: "none",
  background: "#fff",
  transition: "all 0.15s",
  boxSizing: "border-box" as const,
};

export default function RemarkModal({
  leadId,
  remark,
  onClose,
  onSaved,
  dispositions: propDispositions = [],
}: Props) {
  const { user } = useAuth();

  const [note, setNote] = useState("");
  const [dispositionId, setDispositionId] = useState<number | string | null>(null);
  const [nextFollowup, setNextFollowup] = useState("");
  const [callStatus, setCallStatus] = useState<"connected" | "not_connected" | null>(null);

  const [hasAttachment, setHasAttachment] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [dispositions, setDispositions] = useState<DispositionOption[]>(propDispositions);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (propDispositions.length > 0) {
      setDispositions(propDispositions);
      return;
    }

    const fetchDispositions = async () => {
      try {
        const res = await api.get("/voice/dispositions/all");
        const active = (res.data || [])
          .filter((d: any) => d.status !== false)
          .sort((a: any, b: any) => a.sequence - b.sequence)
          .map((d: any) => ({
            value: d.id,
            label: d.name,
            color: d.color,
          }));

        setDispositions(active);
      } catch (err) {
        console.error("Failed to load dispositions in modal");
      }
    };

    fetchDispositions();
  }, [propDispositions]);

  useEffect(() => {
    if (remark) {
      setNote(remark.note || "");
      setDispositionId(remark.dispositionId || null);
      setCallStatus(remark.callStatus || null);
      setNextFollowup(
        remark.nextFollowupDate
          ? new Date(remark.nextFollowupDate).toISOString().slice(0, 16)
          : ""
      );
      setHasAttachment(Boolean(remark.attachment));
    } else {
      setNote("");
      setDispositionId(null);
      setCallStatus(null);
      setNextFollowup("");
      setHasAttachment(false);
      setFile(null);
    }
  }, [remark]);

  const minDateTime = new Date().toISOString().slice(0, 16);

  const handleSubmit = async () => {
    setError(null);

    if (!note.trim()) {
      setError("Remark / Note is required");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("remark", note.trim());
      formData.append("leadId", String(leadId));

      if (dispositionId) {
        formData.append("dispositionId", String(dispositionId));
      }
      if (nextFollowup) {
        formData.append("nextFollowupDate", nextFollowup);
      }
      if (callStatus) {
        formData.append("callStatus", callStatus);
      }
      if (hasAttachment && file) {
        formData.append("file", file);
      }

      const endpoint = remark
        ? `/voice/leads/remark/${remark.id}`
        : `/voice/leads/remark`;

      const res = remark
        ? await api.put(endpoint, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          })
        : await api.post(endpoint, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });

      onSaved(res.data.remark || res.data);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || err.message || "Failed to save remark"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="ringnex-modal-backdrop"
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
        className="ringnex-modal"
        style={{
          width: "100%",
          maxWidth: 560,
          background: "#fff",
          borderRadius: 18,
          boxShadow: "0 24px 60px rgba(16,24,40,0.18)",
          border: "1px solid #EAECF0",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          className="ringnex-modal-header"
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid #EAECF0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <h3
              className="ringnex-modal-title"
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 700,
                color: "#101828",
                letterSpacing: "-0.02em",
              }}
            >
              {remark ? "Edit Remark" : "Add Remark"}
            </h3>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: 13,
                color: "#667085",
              }}
            >
              Add note, update disposition, and attach file if needed
            </p>
          </div>

          <button
            className="ringnex-close-btn"
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: "1px solid #EAECF0",
              background: "#fff",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#667085",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div
          className="ringnex-modal-body"
          style={{
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            background: "#FCFCFD",
          }}
        >
          {error && (
            <div
              style={{
                color: "#B42318",
                background: "#FEF3F2",
                border: "1px solid #FECDCA",
                borderRadius: 10,
                padding: "10px 12px",
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}

          {!remark && (
            <>
              {/* Disposition */}
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #EAECF0",
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <label style={fieldLabelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Tag size={13} />
                    Disposition
                  </span>
                </label>
                <Select
                  options={dispositions}
                  value={dispositions.find((opt) => opt.value === dispositionId) || null}
                  onChange={(opt) => setDispositionId(opt ? opt.value : null)}
                  placeholder="Select disposition..."
                  isClearable
                  styles={selectStyles}
                />
              </div>

              {/* Next followup */}
              {/* <DateInput /> */}
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #EAECF0",
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <label style={fieldLabelStyle}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Calendar size={13} />
                    Next Follow-up
                  </span>
                </label>
                <DateTimeInput
                  value={nextFollowup}
                  min={minDateTime}
                  onChange={(val) => setNextFollowup(val)}
                  style={inputStyle}
                />
              </div>
            </>
          )}

          {/* Remark / Note */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #EAECF0",
              borderRadius: 12,
              padding: 14,
            }}
          >
            <label style={fieldLabelStyle}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MessageSquare size={13} />
                Remark / Note *
              </span>
            </label>
            <textarea
              rows={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Enter your remark here..."
              required
              style={{
                ...inputStyle,
                resize: "vertical",
                minHeight: 120,
              }}
            />
          </div>

          {/* Attachment */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #EAECF0",
              borderRadius: 12,
              padding: 14,
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 14,
                fontWeight: 500,
                color: "#344054",
                cursor: "pointer",
                marginBottom: hasAttachment ? 12 : 0,
              }}
            >
              <input
                type="checkbox"
                checked={hasAttachment}
                onChange={(e) => setHasAttachment(e.target.checked)}
              />
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Paperclip size={14} />
                Add Attachment
              </span>
            </label>

            {hasAttachment && (
              <div>
                <input
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  style={{
                    ...inputStyle,
                    padding: "8px 10px",
                  }}
                />

                {remark?.attachment && !file && (
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12,
                      color: "#667085",
                    }}
                  >
                    Current file:{" "}
                    <a
                      href={remark.attachment}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#5B5BD6", fontWeight: 600 }}
                    >
                      View attachment
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className="ringnex-modal-footer"
          style={{
            padding: "16px 20px",
            borderTop: "1px solid #EAECF0",
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            background: "#fff",
          }}
        >
          <button
            className="ringnex-btn-secondary"
            onClick={onClose}
            disabled={loading}
            style={{
              padding: "9px 16px",
              borderRadius: 10,
              border: "1px solid #D0D5DD",
              background: "#fff",
              color: "#344054",
              fontSize: 14,
              fontWeight: 500,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>

          <button
            className="ringnex-btn-primary"
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: "9px 16px",
              borderRadius: 10,
              border: "none",
              background: loading ? "#94A3B8" : "#5B5BD6",
              color: "#fff",
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Saving..." : "Save Remark"}
          </button>
        </div>
      </div>
    </div>
  );
}