// pages/Contact.tsx
// @ts-nocheck

import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { AddContactModal } from "../components/AddContactModal";
import api from "../api";
import {
  Info, Mail, MessageCircle, Phone, Search,
  UserPlus, X, Users,
} from "lucide-react";
import ContactDetailPanel from "../components/ContactDetailPanel";
import { useCall } from "../context/CallContext";
import { useFloatingChat } from "../context/FloatingChatContext";
import BlockNumberConfirmModal from "../components/BlockNumberConfirmModal";
import { Toaster } from "react-hot-toast";
import { BlockNumberModal } from "../components/BlockNumberModal";
import { useSendEmailModal } from "../components/useSendEmailModal";

/* ─── Helpers ──────────────────────────────────────────── */
const getInitials = (first: string, last: string) =>
  `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase() || "?";

const AVATAR_COLORS = [
  "#5B5BD6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#F97316",
];
const getAvatarColor = (str: string) => {
  let h = 0;
  for (let i = 0; i < (str || "").length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
};

/* ─── Avatar ───────────────────────────────────────────── */
function Avatar({ firstName, lastName, size = 44 }: any) {
  const name  = `${firstName || ""}${lastName || ""}`;
  const color = getAvatarColor(name || "?");
  return (
    <div style={{
      width: size, height: size, borderRadius: size * 0.28,
      background: `${color}18`, border: `1.5px solid ${color}28`,
      color, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.33, fontWeight: 800, flexShrink: 0,
      letterSpacing: "0.01em",
    }}>
      {getInitials(firstName, lastName)}
    </div>
  );
}

/* ─── Action Button ────────────────────────────────────── */
function ActionBtn({ onClick, title, icon: Icon, bg, color, disabled = false }: any) {
  return (
    <motion.button
      whileHover={!disabled ? { scale: 1.1 } : {}}
      whileTap={!disabled ? { scale: 0.92 } : {}}
      onClick={onClick}
      title={title}
      disabled={disabled}
      style={{
        width: 32, height: 32, borderRadius: 9, border: "none",
        background: disabled ? "rgba(0,0,0,0.04)" : bg,
        color: disabled ? "#C8C8D4" : color,
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: disabled ? "not-allowed" : "pointer",
        flexShrink: 0, opacity: disabled ? 0.5 : 1,
      }}
    >
      <Icon size={14} />
    </motion.button>
  );
}

/* ─── Main ─────────────────────────────────────────────── */
export default function Contact() {
  
  const { startCall, blockModal, closeBlockModal, unblockNumber, setBlockModal } = useCall();
  const { openChat } = useFloatingChat();
  const { openSendEmailModal, SendEmailModal } = useSendEmailModal();
  const { token ,user} = useAuth();
  const canComposeEmail = user?.role === "ADMIN" || user?.additionalRole?.composeEmail === true;
  const [contacts, setContacts]         = useState<any[]>([]);
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  const [panelOpen, setPanelOpen]       = useState(false);
  const [search, setSearch]             = useState("");
  const [openModal, setOpenModal]       = useState(false);
  const [loading, setLoading]           = useState(true);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [customerNumber, setCustomerNumber]     = useState("");

  const fetchContacts = async () => {
    try {
      const res = await api.get("/contacts", { headers: { Authorization: `Bearer ${token}` } });
      setContacts(res.data.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (token) fetchContacts(); }, [token]);

  const grouped = useMemo(() => {
    const s = search.toLowerCase();
    const filtered = contacts.filter(c =>
      `${c.firstName} ${c.lastName || ""} ${c.company || ""}`.toLowerCase().includes(s)
    );
    const result: Record<string, any[]> = {};
    filtered.forEach(c => {
      const letter = c.firstName?.[0]?.toUpperCase() || "#";
      if (!result[letter]) result[letter] = [];
      result[letter].push(c);
    });
    return result;
  }, [contacts, search]);

  const totalFiltered = useMemo(() =>
    Object.values(grouped).reduce((acc, arr) => acc + arr.length, 0), [grouped]);

  const handleAddContact = async (data: any) => {
    try {
      const payload = {
        firstName: data.firstName, lastName: data.lastName, nickName: data.nickName,
        company: data.company, title: data.title, email: data.email || null,
        source: data.source, birthdate: data.birthdate || null,
        website: data.website || null, notes: data.notes || null,
        addresses: data.addresses?.map((a: any) => ({
          address: a.address, city: a.city, state: a.state, zip: a.zip, label: a.label,
        })),
        phones: data.phones.map((p: any) => ({
          numberE164: p.number, label: p.type, isPrimary: false,
        })),
      };
      await api.post("/contacts", payload, { headers: { Authorization: `Bearer ${token}` } });
      fetchContacts();
      setOpenModal(false);
    } catch (err) { console.error("Failed to add contact:", err); }
  };

  const handleConfirmBlock = async (reason: string) => {
    setShowBlockConfirm(false);
    try {
      await api.post("/voice/block-number", { number: customerNumber, reason: reason || null });
    } catch (err) { console.error("Block failed:", err); }
  };

  /* ── render ── */
  return (
    <>
      <Toaster position="top-right" />

      <div style={{ minHeight: "100vh", background: "#F6F7F9", fontFamily: "'Inter', -apple-system, sans-serif" }}>

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
          style={{ background: "#fff", borderBottom: "1px solid rgba(0,0,0,0.07)", padding: "18px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: "rgba(91,91,214,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Users size={18} color="#5B5BD6" />
            </div>
            <div>
              <h1 style={{ fontSize: 18, fontWeight: 800, color: "#0D0D12", margin: 0, letterSpacing: "-0.02em" }}>Contacts</h1>
              <p style={{ color: "#9E9EAD", fontSize: 12, margin: 0, fontWeight: 500 }}>
                {loading ? "Loading…" : `${contacts.length} total`}
                {search && ` · ${totalFiltered} match`}
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => setOpenModal(true)}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", background: "#5B5BD6", color: "#fff", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 1px 6px rgba(91,91,214,0.35)", fontFamily: "inherit" }}
          >
            <UserPlus size={15} /> Add Contact
          </motion.button>
        </motion.div>

        {/* ── Search ── */}
        <div style={{ padding: "16px 28px 0" }}>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9E9EAD", pointerEvents: "none" }} />
            <input
              type="text"
              placeholder="Search by name or company…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: "100%", boxSizing: "border-box", paddingLeft: 36, paddingRight: search ? 36 : 14, paddingTop: 10, paddingBottom: 10, border: "1px solid rgba(0,0,0,0.10)", borderRadius: 10, fontSize: 13.5, color: "#0D0D12", background: "#fff", outline: "none", fontFamily: "inherit", transition: "border 0.15s" }}
              onFocus={e => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
              onBlur={e  => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,0.06)", border: "none", borderRadius: "50%", cursor: "pointer", width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", color: "#6B6B7B" }}
              >
                <X size={11} />
              </button>
            )}
          </div>
        </div>

        {/* ── Content ── */}
        <div style={{ padding: "16px 28px 40px" }}>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 0", gap: 12 }}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <span style={{ color: "#9E9EAD", fontSize: 13 }}>Loading contacts…</span>
            </div>

          ) : Object.keys(grouped).length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: "center", padding: "80px 0" }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <Users size={24} color="#5B5BD6" />
              </div>
              <p style={{ color: "#0D0D12", fontWeight: 700, fontSize: 15, margin: "0 0 6px" }}>
                {search ? "No contacts found" : "No contacts yet"}
              </p>
              <p style={{ color: "#9E9EAD", fontSize: 13, margin: "0 0 20px" }}>
                {search ? "Try a different search term" : "Add your first contact to get started"}
              </p>
              {!search && (
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setOpenModal(true)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 20px", background: "#5B5BD6", color: "#fff", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "inherit" }}>
                  <UserPlus size={14} /> Add First Contact
                </motion.button>
              )}
            </motion.div>

          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              {Object.keys(grouped).sort().map(letter => (
                <div key={letter} style={{ marginBottom: 6 }}>

                  {/* Letter divider */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0 6px" }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: "#9E9EAD", letterSpacing: "0.08em", minWidth: 16 }}>{letter}</span>
                    <div style={{ flex: 1, height: 1, background: "rgba(0,0,0,0.06)" }} />
                  </div>

                  {/* Cards */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {grouped[letter].map((contact: any) => {
                      const fullName    = `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "Unknown";
                      const primaryPhone = contact.phones?.[0]?.numberE164 || contact.phone;

                      return (
                        <motion.div
                          key={contact.id}
                          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                          layout
                          style={{ background: "#fff", borderRadius: 14, border: "1px solid rgba(0,0,0,0.07)", padding: "13px 16px", transition: "box-shadow 0.15s" }}
                          onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 3px 14px rgba(0,0,0,0.07)")}
                          onMouseLeave={e => (e.currentTarget.style.boxShadow = "none")}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>

                            {/* Avatar */}
                            <Avatar firstName={contact.firstName} lastName={contact.lastName} size={44} />

                            {/* Info */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              {/* Name + company */}
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                <span style={{ fontSize: 14, fontWeight: 700, color: "#0D0D12", letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {fullName}
                                </span>
                                {contact.company && (
                                  <span style={{ fontSize: 11, color: "#9E9EAD", background: "rgba(0,0,0,0.05)", padding: "2px 8px", borderRadius: 20, border: "1px solid rgba(0,0,0,0.06)", flexShrink: 0, whiteSpace: "nowrap" }}>
                                    {contact.company}
                                  </span>
                                )}
                              </div>

                              {/* Phones */}
                              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                {contact.phones?.map((phone: any) => (
                                  <div key={phone.id} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                    <span style={{ fontSize: 10.5, color: "#9E9EAD", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", minWidth: 36 }}>
                                      {phone.label}
                                    </span>
                                    <span style={{ fontSize: 12.5, color: "#6B6B7B", fontFamily: "monospace, monospace" }}>
                                      {phone.numberE164}
                                    </span>
                                    {phone.isBlocked && (
                                      <>
                                        <span style={{ fontSize: 10.5, background: "#FEE2E2", color: "#DC2626", padding: "1px 7px", borderRadius: 20, fontWeight: 700 }}>
                                          Blocked{phone.blockedByCurrentUser ? " (you)" : ""}
                                        </span>
                                        <button
                                          onClick={() => setBlockModal({ open: true, number: phone.numberE164, reason: null, blockedByThisAgent: phone.blockedByCurrentUser })}
                                          style={{ fontSize: 11, background: "transparent", border: "1px solid rgba(0,0,0,0.10)", color: "#6B6B7B", padding: "1px 8px", borderRadius: 6, cursor: "pointer", fontWeight: 500, fontFamily: "inherit" }}
                                        >
                                          Unblock
                                        </button>
                                      </>
                                    )}
                                  </div>
                                ))}
                                {contact.email && (
                                  <span style={{ fontSize: 12, color: "#9E9EAD", marginTop: 1 }}>{contact.email}</span>
                                )}
                              </div>
                            </div>

                            {/* Action buttons */}
                            <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                              <ActionBtn
                                onClick={() => startCall(primaryPhone)}
                                title="Call" icon={Phone}
                                bg="rgba(91,91,214,0.10)" color="#5B5BD6"
                                disabled={!primaryPhone}
                              />
                              <ActionBtn
                                onClick={() => openChat(primaryPhone, fullName)}
                                title="Send SMS" icon={MessageCircle}
                                bg="rgba(16,185,129,0.10)" color="#10B981"
                                disabled={!primaryPhone}
                              />
                                {
                                  canComposeEmail &&
                              <ActionBtn
                                onClick={() => openSendEmailModal([`${contact.email}`])}
                                title={!contact.email ? "No email" : "Send email"} icon={Mail}
                                bg="rgba(245,158,11,0.10)" color="#F59E0B"
                                disabled={!contact.email}
                              />
                                }
                              <ActionBtn
                                onClick={() => { setSelectedContact(contact); setPanelOpen(true); }}
                                title="View details" icon={Info}
                                bg="rgba(139,92,246,0.10)" color="#8B5CF6"
                              />
                            </div>

                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Panels & Modals ── */}
      <ContactDetailPanel
        contact={selectedContact}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        onCall={number => { setPanelOpen(false); startCall(number); }}
      />
      <AddContactModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSubmit={data => { handleAddContact(data); setOpenModal(false); }}
      />
      <BlockNumberConfirmModal
        isOpen={showBlockConfirm}
        onClose={() => setShowBlockConfirm(false)}
        onConfirm={handleConfirmBlock}
        customerNumber={customerNumber}
      />
      <BlockNumberModal
        modal={blockModal}
        onClose={closeBlockModal}
        onUnblock={async num => { await unblockNumber(num); closeBlockModal(); startCall(num); }}
      />
      {SendEmailModal}
    </>
  );
}
