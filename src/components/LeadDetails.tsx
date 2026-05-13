//@ts-nocheck
import React, { useState, useEffect } from "react";
import { Button, Modal, Form, Alert } from "react-bootstrap";
import { DateTimeInput } from "./ui/AppDatePicker";
import Select from "react-select";
import {
  User,
  Phone,
  MapPin,
  Calendar,
  MessageSquare,
  FileText,
  Shield,
  Plus,
  ChevronDown,
} from "lucide-react";
import api from "../api";

interface DispositionOption {
  value: number;
  label: string;
  color?: string;
}

interface Lead {
  id: number;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  disposition?: { id: number; name: string; color: string };
  nextFollowupDate: string;
  alternatePhone: string;
  comments: string;
  tags: string[];
  addedBy?: { id: number; name: string };
  createdAt: string;
  remarks: Remark[];
  logs: Log[];
}

interface Remark {
  id: number;
  note: string;
  createdAt: string;
  user: { id: number; name: string };
}

interface Log {
  id: number;
  action: string;
  message: string;
  createdAt: string;
  user: { id: number; name: string };
}

interface LeadDetailsProps {
  lead: Lead | null;
  leadId: number | null;
  dispositions: DispositionOption[];
  onRemarkAdded?: () => void;
  selectStyles?: any;
}

type TabType = "lead" | "remarks" | "logs";

const AVATAR_COLORS = [
  { bg: "#EEF2FF", text: "#4F46E5" },
  { bg: "#F0FDF4", text: "#16A34A" },
  { bg: "#FFF7ED", text: "#EA580C" },
  { bg: "#EFF6FF", text: "#5B5BD6" },
  { bg: "#FFF1F2", text: "#E11D48" },
  { bg: "#F0FDFA", text: "#0D9488" },
  { bg: "#FFFBEB", text: "#D97706" },
  { bg: "#FDF4FF", text: "#A21CAF" },
];

const getAvatarColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < (str || "").length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getInitials = (name: string) =>
  (name || "?")
    .trim()
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  fontSize: 14,
  color: "#101828",
  border: "1px solid #D0D5DD",
  borderRadius: 8,
  outline: "none",
  background: "#fff",
  transition: "all 0.15s",
  boxSizing: "border-box" as const,
};

function formatDate(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Label({ children }) {
  return (
    <label
      style={{
        fontSize: 12,
        fontWeight: 500,
        color: "#667085",
        textTransform: "uppercase",
        letterSpacing: "0.04em",
        marginBottom: 6,
        display: "block",
      }}
    >
      {children}
    </label>
  );
}

function InfoCard({ label, icon: Icon, value, children }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #EAECF0",
        borderRadius: 12,
        padding: 18,
      }}
    >
      <Label>{label}</Label>
      {children ? (
        children
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
          {Icon && <Icon size={16} style={{ color: "#98A2B3", flexShrink: 0 }} />}
          <span
            style={{
              fontSize: 14,
              fontWeight: 500,
              color: "#101828",
              wordBreak: "break-word",
            }}
          >
            {value || "—"}
          </span>
        </div>
      )}
    </div>
  );
}

const LeadDetails: React.FC<LeadDetailsProps> = ({
  lead,
  leadId,
  dispositions,
  onRemarkAdded,
  selectStyles,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>("lead");
  const [showAddRemarkModal, setShowAddRemarkModal] = useState(false);
  const [remarkText, setRemarkText] = useState("");
  const [selectedDisposition, setSelectedDisposition] =
    useState<DispositionOption | null>(null);
  const [nextFollowup, setNextFollowup] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lead && showAddRemarkModal) {
      const currentDisp = dispositions.find(
        (d) => d.value === lead.disposition?.id
      );
      setSelectedDisposition(currentDisp || null);

      if (lead.nextFollowupDate) {
        const date = new Date(lead.nextFollowupDate);
        const localDate = new Date(
          date.getTime() - date.getTimezoneOffset() * 60000
        )
          .toISOString()
          .slice(0, 16);
        setNextFollowup(localDate);
      } else {
        setNextFollowup("");
      }
    }
  }, [lead, dispositions, showAddRemarkModal]);

  if (!lead || !leadId) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F8F9FC",
          borderRadius: 16,
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "#F3F4F6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 14px",
            }}
          >
            <User size={24} style={{ color: "#9CA3AF" }} />
          </div>
          <p
            style={{
              color: "#344054",
              fontWeight: 600,
              fontSize: 15,
              margin: "0 0 6px",
            }}
          >
            No lead data available
          </p>
        </div>
      </div>
    );
  }

  const handleAddRemark = async () => {
    if (!remarkText.trim()) {
      setError("Please enter a remark/note");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: any = {
        note: remarkText.trim(),
      };

      if (selectedDisposition?.value) {
        payload.dispositionId = selectedDisposition.value;
      }

      if (nextFollowup) {
        payload.nextFollowupDate = new Date(nextFollowup).toISOString();
      }

      await api.post(`/leads/${leadId}/remarks`, payload);

      setRemarkText("");
      setSelectedDisposition(null);
      setNextFollowup("");
      setShowAddRemarkModal(false);

      onRemarkAdded?.();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to save remark/update");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const avatar = getAvatarColor(lead.clientName || "Lead");

  const tabs = [
    { key: "lead", label: "Lead Info", icon: User },
    { key: "remarks", label: `Remarks (${lead.remarks.length})`, icon: MessageSquare },
    { key: "logs", label: `Logs (${lead.logs.length})`, icon: FileText },
  ];

  return (
    <div
      style={{
        minHeight: "100%",
        background: "#F8F9FC",
        fontFamily: "'Inter', -apple-system, sans-serif",
        borderRadius: 18,
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #EAECF0",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          borderTopLeftRadius: 18,
          borderTopRightRadius: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: avatar.bg,
              color: avatar.text,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {getInitials(lead.clientName)}
          </div>

          <div style={{ minWidth: 0 }}>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#101828",
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              {lead.clientName}
            </h2>
            <p
              style={{
                color: "#667085",
                fontSize: 13,
                margin: "3px 0 0",
              }}
            >
              Lead details, remarks and activity logs
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddRemarkModal(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            background: "#5B5BD6",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
            fontSize: 13,
            color: "#fff",
            fontWeight: 600,
          }}
        >
          <Plus size={14} />
          Add Remark
        </button>
      </div>

      {/* Tabs - same style as Call Logs */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #EAECF0",
          padding: "0 24px",
          display: "flex",
          gap: 0,
        }}
      >
        {tabs.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => setActiveTab(key as TabType)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "13px 16px",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: isActive ? 600 : 400,
                color: isActive ? "#5B5BD6" : "#667085",
                borderBottom: isActive
                  ? "2px solid #5B5BD6"
                  : "2px solid transparent",
                transition: "all 0.15s",
                marginBottom: -1,
                whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.color = "#344054";
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.color = "#667085";
              }}
            >
              <Icon size={14} />
              {label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div style={{ padding: 24 }}>
        <AnimatePresence mode="wait">
          {activeTab === "lead" && (
            
            <motion.div
              key="lead"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 16,
                }}
              >
                <p>jasiaudsioaod</p>
                <InfoCard label="Client Name" icon={User} value={lead.clientName} />
                <InfoCard label="Phone Number" icon={Phone} value={lead.clientPhone} />
                <InfoCard
                  label="Alternate Phone"
                  icon={Phone}
                  value={lead.alternatePhone || "—"}
                />
                <InfoCard
                  label="Address"
                  icon={MapPin}
                  value={lead.clientAddress || "—"}
                />

                <InfoCard label="Disposition">
                  {lead.disposition ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 10px",
                        borderRadius: 999,
                        background: lead.disposition.color || "#5B5BD6",
                        color: "#fff",
                        fontSize: 12,
                        fontWeight: 700,
                        marginTop: 2,
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: "#fff",
                          opacity: 0.9,
                        }}
                      />
                      {lead.disposition.name}
                    </span>
                  ) : (
                    <span style={{ fontSize: 14, color: "#98A2B3" }}>—</span>
                  )}
                </InfoCard>

                <InfoCard
                  label="Next Follow-up"
                  icon={Calendar}
                  value={
                    lead.nextFollowupDate ? formatDate(lead.nextFollowupDate) : "—"
                  }
                />

                <InfoCard
                  label="Added By"
                  icon={Shield}
                  value={lead.addedBy?.name || "—"}
                />

                <InfoCard
                  label="Created At"
                  icon={Calendar}
                  value={formatDate(lead.createdAt)}
                />
              </div>

              <div style={{ marginTop: 16 }}>
                <InfoCard label="Comments">
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: "#344054",
                    }}
                  >
                    {lead.comments || "No comments"}
                  </p>
                </InfoCard>
              </div>

              <div style={{ marginTop: 16 }}>
                <InfoCard label="Tags">
                  {lead.tags?.length > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 8,
                        marginTop: 2,
                      }}
                    >
                      {lead.tags.map((tag, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#475467",
                            background: "#F2F4F7",
                            border: "1px solid #EAECF0",
                            padding: "5px 10px",
                            borderRadius: 999,
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: 14, color: "#98A2B3" }}>None</span>
                  )}
                </InfoCard>
              </div>
            </motion.div>
          )}

          {activeTab === "remarks" && (
            <motion.div
              key="remarks"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #EAECF0",
                  borderRadius: 16,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "14px 18px",
                    borderBottom: "1px solid #EAECF0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#344054",
                    }}
                  >
                    Lead Remarks
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: "#98A2B3",
                      background: "#F9FAFB",
                      border: "1px solid #EAECF0",
                      borderRadius: 20,
                      padding: "2px 10px",
                    }}
                  >
                    {lead.remarks.length} records
                  </span>
                </div>

                {lead.remarks.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "56px 0" }}>
                    <MessageSquare
                      size={28}
                      style={{
                        color: "#D0D5DD",
                        margin: "0 auto 10px",
                        display: "block",
                      }}
                    />
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "#344054",
                        margin: "0 0 4px",
                      }}
                    >
                      No remarks yet
                    </p>
                    <p style={{ fontSize: 13, color: "#98A2B3", margin: 0 }}>
                      Add the first remark for this lead
                    </p>
                  </div>
                ) : (
                  <div>
                    {lead.remarks.map((remark, index) => (
                      <div
                        key={remark.id}
                        style={{
                          padding: "16px 18px",
                          borderTop: index === 0 ? "none" : "1px solid #F2F4F7",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            justifyContent: "space-between",
                            gap: 12,
                            marginBottom: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              color: "#101828",
                            }}
                          >
                            {remark.user.name}
                          </span>
                          <span
                            style={{
                              fontSize: 12,
                              color: "#98A2B3",
                            }}
                          >
                            {formatDate(remark.createdAt)}
                          </span>
                        </div>

                        <p
                          style={{
                            margin: 0,
                            fontSize: 14,
                            color: "#475467",
                            lineHeight: 1.6,
                          }}
                        >
                          {remark.note}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "logs" && (
            <motion.div
              key="logs"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #EAECF0",
                  borderRadius: 16,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "14px 18px",
                    borderBottom: "1px solid #EAECF0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#344054",
                    }}
                  >
                    Activity Logs
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: "#98A2B3",
                      background: "#F9FAFB",
                      border: "1px solid #EAECF0",
                      borderRadius: 20,
                      padding: "2px 10px",
                    }}
                  >
                    {lead.logs.length} records
                  </span>
                </div>

                {lead.logs.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "56px 0" }}>
                    <FileText
                      size={28}
                      style={{
                        color: "#D0D5DD",
                        margin: "0 auto 10px",
                        display: "block",
                      }}
                    />
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "#344054",
                        margin: "0 0 4px",
                      }}
                    >
                      No logs yet
                    </p>
                    <p style={{ fontSize: 13, color: "#98A2B3", margin: 0 }}>
                      Activity logs will appear here
                    </p>
                  </div>
                ) : (
                  <div>
                    {lead.logs.map((log, index) => (
                      <div
                        key={log.id}
                        style={{
                          padding: "16px 18px",
                          borderTop: index === 0 ? "none" : "1px solid #F2F4F7",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            justifyContent: "space-between",
                            gap: 12,
                            marginBottom: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          <div
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              color: "#101828",
                            }}
                          >
                            {log.user.name} — {log.action}
                          </div>
                          <span
                            style={{
                              fontSize: 12,
                              color: "#98A2B3",
                            }}
                          >
                            {formatDate(log.createdAt)}
                          </span>
                        </div>

                        <p
                          style={{
                            margin: 0,
                            fontSize: 13,
                            color: "#667085",
                            lineHeight: 1.6,
                          }}
                        >
                          {log.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modal */}
      <Modal
        show={showAddRemarkModal}
        onHide={() => {
          setShowAddRemarkModal(false);
          setRemarkText("");
          setError(null);
        }}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Remark / Update Lead</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Form.Group>
              <Form.Label>
                Remark / Note <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                value={remarkText}
                onChange={(e) => setRemarkText(e.target.value)}
                placeholder="Enter your remarks here..."
                required
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Disposition</Form.Label>
              <Select
                options={dispositions}
                value={selectedDisposition}
                onChange={(option) => setSelectedDisposition(option)}
                placeholder="Select disposition (optional)"
                isClearable
                styles={selectStyles}
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Next Follow-up Date</Form.Label>
              <DateTimeInput
                value={nextFollowup}
                onChange={(val) => setNextFollowup(val)}
              />
            </Form.Group>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowAddRemarkModal(false)}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleAddRemark}
            disabled={loading || !remarkText.trim()}
          >
            {loading ? "Saving..." : "Save Remark & Updates"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default LeadDetails;