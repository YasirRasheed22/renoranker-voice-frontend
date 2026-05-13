//@ts-nocheck

import { motion, AnimatePresence } from "framer-motion";
import { useSidebar } from "./SidebarContext";
import SidebarItem from "./SidebarItem";
import logo from "@/assets/logo.png";
import { navItems } from "./navItems";
import { useAuth } from "../../context/AuthContext";

import { LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./sidebar.css";
// import { useCallEngine } from "../../hooks/useTwilioVoice";
import { useCall } from "../../context/CallContext";
import api from "../../api";

export default function Sidebar() {
  const { collapsed, setCollapsed, isMobile, hoverEnabled } = useSidebar();
  const [dispositions, setDispositions] = useState([]);
  const { user, logout } = useAuth();
  const { missedCount, messageCount } = useCall();
  const navigate = useNavigate();

  const [showLogout, setShowLogout] = useState(false);

  const width = collapsed ? 72 : 260;
  const canShow = (item) => {
    if (user.role === "ADMIN") return item.roles?.includes("ADMIN");
  
    if (user.role === "AGENT") {
      // ADMIN only items ko block karo unless privilege match
      if (item.roles?.includes("ADMIN") && !item.roles?.includes("AGENT")) {
        if (!item.privilege) return false;
      }
  
      if (item.privilege) {
        return !!user.additionalRole?.[item.privilege];
      }
  
      if (item.children) {
        return item.children.some(canShow);
      }
  
      return true;
    }
  
    return false;
  };
  useEffect(() => {
    const fetchDispositions = async () => {
      try {
        const res = await api.get("/voice/dispositions/all");
        
        setDispositions(res.data || []);
      } catch (err) {
        console.error("Failed to load dispositions");
      }
    };
  
    fetchDispositions();
  }, []);
  const createSlug = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")   // remove special chars
      .replace(/\s+/g, "-")           // spaces to dash
      .replace(/-+/g, "-");           // remove duplicate dash
  };
  const sortedDispositions = [...dispositions].sort(
    (a, b) => a.sequence - b.sequence
  );
  const sidebar = (
   
    <motion.aside
  className="myaio-sidebar"
  animate={{ width }}
  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
  onMouseEnter={() => hoverEnabled && !isMobile && setCollapsed(false)}
  onMouseLeave={() => hoverEnabled && !isMobile && setCollapsed(true)}
>
  {/* LOGO */}
  <div className="sidebar-logo">
    <img src={logo} width={36} />
    {!collapsed && <span className="logo-text">MY AIO</span>}
  </div>

  {/* 🔥 NAV (scrollable) */}
  <nav className="sidebar-nav scrollable">
  {navItems
    .map(item => {
      if (item.label === "Leads Management" && user.role === "AGENT") {
        const sortedDispositions = [...dispositions].sort(
          (a, b) => a.sequence - b.sequence
        );

        return {
          ...item,
          children: [
            { to: "/leads", label: "All Leads" },
            
            

            // 🔥 Inject dynamic dispositions with slug
            ...sortedDispositions.map(d => ({
              to: `/lead/${createSlug(d.name)}`,
              label: d.name,
              color: d.color,
              slug: createSlug(d.name),
            })),
          ],
        };
      }
      return item;
    })
    .filter(canShow)
    .map(item => (
      <SidebarItem
        key={item.label}
        item={item}
        collapsed={collapsed}
        missedCount={missedCount}
        messageCount={messageCount}
      />
    ))}
</nav>

  {/* LOGOUT */}
  <div className="sidebar-footer">
    <button
      className="sidebar-link logout"
      onClick={() => setShowLogout(true)}
    >
      <LogOut className="icon" />
      {!collapsed && <span>Logout</span>}
    </button>
  </div>
</motion.aside>

  );

  // 📱 Mobile drawer
  if (isMobile) {
    return (
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            className="sidebar-backdrop"
            onClick={() => setCollapsed(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {sidebar}
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <>
      {sidebar}
      <LogoutModal
        open={showLogout}
        user={user}
        onCancel={() => setShowLogout(false)}
        onConfirm={() => { setShowLogout(false); logout(navigate); }}
      />
    </>
  );
}

/* ══════════════════════════════════════════════════════
   LogoutModal
   ══════════════════════════════════════════════════════ */
function LogoutModal({ open, user, onCancel, onConfirm }: {
  open: boolean;
  user: any;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [hovCancel, setHovCancel] = useState(false);
  const [hovConfirm, setHovConfirm] = useState(false);

  // close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="logout-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onCancel}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.40)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 99999,
            padding: 16,
          }}
        >
          <motion.div
            key="logout-card"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={e => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 22,
              width: "100%",
              maxWidth: 380,
              boxShadow: "0 24px 64px rgba(0,0,0,0.16), 0 0 0 1px rgba(0,0,0,0.05)",
              overflow: "hidden",
              fontFamily: "'Inter', -apple-system, sans-serif",
            }}
          >
            {/* ── top accent bar ── */}
            <div style={{ height: 4, background: "linear-gradient(90deg,#5B5BD6,#EF4444)" }} />

            {/* ── body ── */}
            <div style={{ padding: "28px 28px 24px", textAlign: "center" }}>
              {/* icon circle */}
              <div
                style={{
                  width: 60, height: 60,
                  borderRadius: "50%",
                  background: "rgba(239,68,68,0.08)",
                  border: "1.5px solid rgba(239,68,68,0.18)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                }}
              >
                <LogOut size={24} color="#EF4444" />
              </div>

              <div style={{ fontSize: 17, fontWeight: 700, color: "#0D0D12", marginBottom: 8 }}>
                Log out?
              </div>

              {/* user pill */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#F6F7F9",
                  border: "1px solid rgba(0,0,0,0.07)",
                  borderRadius: 9999,
                  padding: "5px 14px 5px 8px",
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    width: 26, height: 26,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#EDEDFB,#D8D8F7)",
                    border: "1.5px solid rgba(91,91,214,0.20)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 700, color: "#5B5BD6",
                  }}
                >
                  {(user?.name?.[0] || user?.email?.[0] || "?").toUpperCase()}
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "#4B4B5A" }}>
                  {user?.name || user?.email || "Your account"}
                </span>
              </div>

              <p style={{ fontSize: 13, color: "#9E9EAD", lineHeight: 1.55, margin: 0 }}>
                You'll be signed out of your current session.<br />
                You can log back in anytime.
              </p>
            </div>

            {/* ── footer buttons ── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                padding: "0 24px 24px",
              }}
            >
              {/* Cancel */}
              <button
                onClick={onCancel}
                onMouseEnter={() => setHovCancel(true)}
                onMouseLeave={() => setHovCancel(false)}
                style={{
                  padding: "11px 0",
                  borderRadius: 12,
                  border: "1px solid rgba(0,0,0,0.10)",
                  background: hovCancel ? "#F0F1F3" : "#F6F7F9",
                  color: "#4B4B5A",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "all 0.12s",
                }}
              >
                Cancel
              </button>

              {/* Logout */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onConfirm}
                onMouseEnter={() => setHovConfirm(true)}
                onMouseLeave={() => setHovConfirm(false)}
                style={{
                  padding: "11px 0",
                  borderRadius: 12,
                  border: "none",
                  background: hovConfirm ? "#C8201A" : "#EF4444",
                  color: "#fff",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  boxShadow: hovConfirm
                    ? "0 6px 18px rgba(239,68,68,0.40)"
                    : "0 4px 14px rgba(239,68,68,0.28)",
                  transition: "all 0.12s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                }}
              >
                <LogOut size={14} />
                Log out
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
