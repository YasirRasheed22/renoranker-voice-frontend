// pages/admin/Contacts.tsx
// @ts-nocheck
import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { AddContactModal } from "../../components/AddContactModal";
import { UserPlus, Search, Users, Building2, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../api";

/* ─── helpers ───────────────────────────────────────── */
const getInitials = (first: string, last: string) =>
  `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase() || "U";

const stringToHue = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return Math.abs(hash % 360);
};

/* ─── styles ─────────────────────────────────────────── */
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
};

/* ─── component ──────────────────────────────────────── */
export default function Contacts() {
  const { token, user } = useAuth();
  const [contacts, setContacts] = useState<any[]>([]);
  const [search, setSearch]     = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [loading, setLoading]   = useState(true);

  const fetchAllContacts = async () => {
    try {
      const res = await api.get("/voice/all/contacts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setContacts(res.data);
    } catch (err: any) {
      console.error("Failed to fetch contacts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
     fetchAllContacts();
  }, [token, user]);

  const grouped = useMemo(() => {
    const s = search.toLowerCase();
    const filtered = contacts.filter((c) =>
      `${c.firstName} ${c.lastName || ""} ${c.company || ""} ${c.addedBy?.name || ""}`.toLowerCase().includes(s)
    );
    const map: Record<string, any[]> = {};
    filtered.forEach((c) => {
      const letter = c.firstName?.[0]?.toUpperCase() || "#";
      if (!map[letter]) map[letter] = [];
      map[letter].push(c);
    });
    return Object.keys(map).sort().map((letter) => ({ letter, contacts: map[letter] }));
  }, [contacts, search]);

  const handleAddContact = async (data: any) => {
    try {
      await api.post("/contacts", {
        firstName: data.firstName, lastName: data.lastName,
        nickName: data.nickName, company: data.company, title: data.title,
        email: data.email || null, source: data.source,
        birthdate: data.birthdate || null, website: data.website || null,
        notes: data.notes || null,
        addresses: data.addresses?.map((a: any) => ({
          address: a.address, city: a.city, state: a.state, zip: a.zip, label: a.label,
        })),
        phones: data.phones.map((p: any) => ({
          numberE164: p.number, label: p.type, isPrimary: false,
        })),
      }, { headers: { Authorization: `Bearer ${token}` } });
      fetchAllContacts();
      setOpenModal(false);
    } catch (err) {
      console.error("Failed to add contact:", err);
    }
  };

 

  return (
    <>
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", minHeight: "100vh" }}>

        {/* Page header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "rgba(91,91,214,0.12)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Users size={20} color="#5B5BD6" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>
                All Contacts
              </h1>
              <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>
                {contacts.length} contact{contacts.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => setOpenModal(true)}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "9px 18px", borderRadius: 10, border: "none",
              background: "#5B5BD6", color: "#fff",
              fontWeight: 700, fontSize: 13, cursor: "pointer",
            }}
          >
            <UserPlus size={15} /> Add Contact
          </motion.button>
        </div>

        {/* Search */}
        <div style={{ position: "relative", marginBottom: 24, maxWidth: 420 }}>
          <Search size={14} style={{
            position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
            color: "#9E9EAD", pointerEvents: "none",
          }} />
          <input
            type="text"
            placeholder="Search contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%", boxSizing: "border-box",
              padding: "9px 13px 9px 34px", borderRadius: 10,
              border: "1px solid rgba(0,0,0,0.09)", background: "rgba(255,255,255,0.90)",
              fontSize: 13, color: "#0D0D12", outline: "none",
              fontFamily: "inherit",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.09)")}
          />
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 0", gap: 14 }}>
            <div style={{
              width: 36, height: 36, borderRadius: "50%",
              border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6",
              animation: "spin 0.7s linear infinite",
            }} />
            <p style={{ fontSize: 13, color: "#9E9EAD", margin: 0 }}>Loading contacts...</p>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : grouped.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16, background: "rgba(91,91,214,0.08)",
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px",
            }}>
              <UserPlus size={24} color="#5B5BD6" />
            </div>
            <p style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12", margin: "0 0 6px" }}>No contacts found</p>
            <p style={{ fontSize: 13, color: "#9E9EAD", margin: 0 }}>
              {search ? "Try a different search term" : "Add your first contact to get started"}
            </p>
          </div>
        ) : (
          <div>
            {grouped.map(({ letter, contacts: group }) => (
              <div key={letter} style={{ marginBottom: 28 }}>
                {/* Letter header */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <span style={{
                    fontSize: 11, fontWeight: 800, color: "#5B5BD6",
                    letterSpacing: "0.1em", textTransform: "uppercase",
                    background: "rgba(91,91,214,0.08)", padding: "2px 10px", borderRadius: 99,
                  }}>
                    {letter}
                  </span>
                  <div style={{ flex: 1, height: 1, background: "rgba(0,0,0,0.06)" }} />
                  <span style={{ fontSize: 11, color: "#BBBBC8", fontWeight: 600 }}>{group.length}</span>
                </div>

                {/* Contact cards grid */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                  gap: 12,
                }}>
                  <AnimatePresence>
                    {group.map((contact: any, idx: number) => {
                      const fullName = `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "Unknown";
                      const phone    = contact.phones?.[0]?.numberE164 || "No phone";
                      const initials = getInitials(contact.firstName, contact.lastName);
                      const hue      = stringToHue(fullName + (contact.email || ""));
                      const addedBy  = contact.addedBy?.id === user?.id
                        ? "You"
                        : contact.addedBy?.name || "Unknown";

                      return (
                        <motion.div
                          key={contact.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.02 }}
                          whileHover={{ y: -2, boxShadow: "0 8px 28px rgba(0,0,0,0.10)" }}
                          style={{ ...card, padding: "14px 16px", display: "flex", alignItems: "flex-start", gap: 12 }}
                        >
                          {/* Avatar */}
                          <div style={{
                            width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                            background: `hsl(${hue}, 60%, 92%)`,
                            color: `hsl(${hue}, 60%, 40%)`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 13, fontWeight: 800,
                          }}>
                            {initials}
                          </div>

                          {/* Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0D0D12", marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {fullName}
                            </div>
                            {contact.company && (
                              <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 2 }}>
                                <Building2 size={10} style={{ color: "#9E9EAD" }} />
                                <span style={{ fontSize: 11.5, color: "#6B6B7B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {contact.company}
                                </span>
                              </div>
                            )}
                            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                              <Phone size={10} style={{ color: "#9E9EAD" }} />
                              <span style={{ fontSize: 11.5, color: "#6B6B7B", fontFamily: "monospace" }}>{phone}</span>
                            </div>
                            <div style={{ marginTop: 6, fontSize: 10.5, color: "#BBBBC8" }}>
                              Added by <span style={{ color: "#9E9EAD", fontWeight: 600 }}>{addedBy}</span>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddContactModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSubmit={handleAddContact}
      />
    </>
  );
}
