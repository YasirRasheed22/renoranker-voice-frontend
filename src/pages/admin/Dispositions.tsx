// pages/admin/Dispositions.tsx
// @ts-nocheck
import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { Plus, Search, Tag, X, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../api";
import toast, { Toaster } from "react-hot-toast";

/* ─── styles ─────────────────────────────────────────── */
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
};

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  padding: "9px 13px", borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9", fontSize: 13,
  color: "#0D0D12", outline: "none", fontFamily: "inherit",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 11.5, fontWeight: 700,
  color: "#6B6B7B", marginBottom: 6, letterSpacing: "0.04em",
  textTransform: "uppercase",
};

/* ─── toggle switch ──────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <div
      onClick={onChange}
      style={{
        width: 38, height: 22, borderRadius: 99, cursor: "pointer",
        background: checked ? "#5B5BD6" : "rgba(0,0,0,0.12)",
        position: "relative", transition: "background 0.2s", flexShrink: 0,
      }}
    >
      <div style={{
        position: "absolute", top: 3,
        left: checked ? 19 : 3,
        width: 16, height: 16, borderRadius: "50%",
        background: "#fff", transition: "left 0.2s",
        boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
      }} />
    </div>
  );
}

/* ─── add modal ──────────────────────────────────────── */
function AddModal({ open, onClose, onSubmit }: any) {
  const [name, setName]   = useState("");
  const [color, setColor] = useState("#5B5BD6");

  const reset = () => { setName(""); setColor("#5B5BD6"); };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), color });
    reset();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{
            position: "fixed", inset: 0, zIndex: 99999,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <div
            onClick={() => { onClose(); reset(); }}
            style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.40)", backdropFilter: "blur(4px)" }}
          />
          <motion.div
            initial={{ scale: 0.93, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.93, opacity: 0 }} transition={{ type: "spring", damping: 22, stiffness: 340 }}
            style={{ ...card, position: "relative", zIndex: 1, width: "90%", maxWidth: 400, padding: 24 }}
          >
            {/* header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Tag size={15} color="#5B5BD6" />
                </div>
                <span style={{ fontSize: 15, fontWeight: 800, color: "#0D0D12" }}>Add Disposition</span>
              </div>
              <button onClick={() => { onClose(); reset(); }} style={{ width: 28, height: 28, borderRadius: 8, border: "none", background: "rgba(0,0,0,0.06)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={13} color="#6B6B7B" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Name</label>
                <input
                  type="text" value={name} required
                  placeholder="e.g. Interested, Callback, DNC..."
                  onChange={(e) => setName(e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.10)")}
                />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={labelStyle}>Color</label>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <input
                    type="color" value={color}
                    onChange={(e) => setColor(e.target.value)}
                    style={{ width: 48, height: 40, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", cursor: "pointer", padding: 3, background: "#F6F7F9" }}
                  />
                  <div style={{
                    flex: 1, height: 40, borderRadius: 10,
                    background: color, opacity: 0.85,
                    border: "1px solid rgba(0,0,0,0.08)",
                  }} />
                  <span style={{ fontSize: 12, fontFamily: "monospace", color: "#6B6B7B", minWidth: 72 }}>{color}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => { onClose(); reset(); }}
                  style={{ flex: 1, padding: "9px 0", borderRadius: 10, border: "1px solid rgba(0,0,0,0.10)", background: "#F6F7F9", color: "#6B6B7B", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                  Cancel
                </button>
                <motion.button type="submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  style={{ flex: 1, padding: "9px 0", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <Check size={13} /> Add
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function Dispositions() {
  const { token, user } = useAuth();
  const [dispositions, setDispositions] = useState<any[]>([]);
  const [search, setSearch]   = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchDispositions = async () => {
    try {
      const res = await api.get("/dispositions", { headers: { Authorization: `Bearer ${token}` } });
      setDispositions(res.data);
    } catch (err: any) {
      console.error("Failed to fetch dispositions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && user?.role === "ADMIN") fetchDispositions();
  }, [token, user]);

  const filtered = useMemo(() => {
    const s = search.toLowerCase();
    return dispositions.filter((d) => d.name?.toLowerCase().includes(s));
  }, [dispositions, search]);

  const handleAdd = async (data: any) => {
    try {
      await api.post("/dispositions", data, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Disposition added");
      fetchDispositions();
      setOpenModal(false);
    } catch (err) {
      toast.error("Failed to add disposition");
    }
  };

  const handleToggle = async (id: string, currentActive: boolean) => {
    try {
      await api.patch(`/dispositions/${id}`, { active: !currentActive }, { headers: { Authorization: `Bearer ${token}` } });
      setDispositions((prev) => prev.map((d) => (d.id === id ? { ...d, active: !currentActive } : d)));
    } catch {
      toast.error("Failed to update status");
    }
  };

  if (!user || user.role !== "ADMIN") {
    return (
      <div style={{ padding: 40, textAlign: "center", fontFamily: "Inter, sans-serif" }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: "#D0281A" }}>Access Denied</h2>
      </div>
    );
  }

  return (
    <>
      <Toaster position="top-right" />
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", minHeight: "100vh" }}>

        {/* Page header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Tag size={20} color="#5B5BD6" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>Dispositions</h1>
              <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>
                {dispositions.length} disposition{dispositions.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => setOpenModal(true)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 18px", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
          >
            <Plus size={15} /> Add Disposition
          </motion.button>
        </div>

        {/* Search */}
        <div style={{ position: "relative", marginBottom: 20, maxWidth: 380 }}>
          <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9E9EAD", pointerEvents: "none" }} />
          <input
            type="text" placeholder="Search dispositions..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "100%", boxSizing: "border-box", padding: "9px 13px 9px 34px", borderRadius: 10, border: "1px solid rgba(0,0,0,0.09)", background: "rgba(255,255,255,0.90)", fontSize: 13, color: "#0D0D12", outline: "none", fontFamily: "inherit" }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.09)")}
          />
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 0", gap: 14 }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", border: "3px solid rgba(91,91,214,0.15)", borderTopColor: "#5B5BD6", animation: "spin 0.7s linear infinite" }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <Tag size={24} color="#5B5BD6" />
            </div>
            <p style={{ fontSize: 15, fontWeight: 700, color: "#0D0D12", margin: "0 0 6px" }}>No dispositions found</p>
            <p style={{ fontSize: 13, color: "#9E9EAD", margin: 0 }}>
              {search ? "Try a different search" : "Add your first disposition to get started"}
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
            <AnimatePresence>
              {filtered.map((disp: any, idx: number) => (
                <motion.div
                  key={disp.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  whileHover={{ y: -2, boxShadow: "0 8px 28px rgba(0,0,0,0.10)" }}
                  style={{ ...card, padding: "14px 16px" }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {/* Color swatch */}
                      <div style={{
                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                        background: disp.color || "#5B5BD6",
                        opacity: 0.9,
                        boxShadow: `0 3px 8px ${disp.color || "#5B5BD6"}44`,
                      }} />
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0D0D12" }}>{disp.name}</div>
                        <div style={{ fontSize: 11, fontFamily: "monospace", color: "#9E9EAD", marginTop: 1 }}>{disp.color}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <Toggle checked={!!disp.active} onChange={() => handleToggle(disp.id, disp.active)} />
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: disp.active ? "#17A363" : "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        {disp.active ? "Active" : "Off"}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AddModal open={openModal} onClose={() => setOpenModal(false)} onSubmit={handleAdd} />
    </>
  );
}
