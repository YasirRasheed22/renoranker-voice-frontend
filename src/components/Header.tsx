// @ts-nocheck

import React, { useState } from "react";
import { Circle, Pause, Play, Headphones, HeadphoneOff, Sun, Moon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import toast from "react-hot-toast";
import { useTheme } from "../context/ThemeContext";
import { Menu, PanelLeftClose } from "lucide-react";
import { useSidebar } from "./sidebar/SidebarContext";
import TodoSidebar from "../components/TodoSidebar";
import { ListTodo } from "lucide-react";

export default function Header() {
  
  const [todoOpen, setTodoOpen] = useState(false);
  const { user, refetchUser } = useAuth();
  const { collapsed, toggle, width } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const [isPausing, setIsPausing] = useState(false);

  // Privilege check for makeCall (agent ke liye meaningful)
  const canMakeCall = user?.role === "AGENT"
    ? user?.additionalRole?.makeCall === true 
    : true;  // non-agent (admin/supervisor) ko by default allow

  const isAvailable = user?.status === "AVAILABLE";
  const isPaused = user?.status === "PAUSED";
  const isOffline = !isAvailable && !isPaused;

  const togglePauseResume = async () => {
    if (isPausing || isOffline || !canMakeCall) return;
    setIsPausing(true);

    try {
      const newStatus = isPaused ? "AVAILABLE" : "PAUSED";
      await api.put(`/auth/status/${user?.id}`, { status: newStatus });
      toast.success(
        isPaused
          ? "Back online — ready for calls!"
          : "Paused — no incoming calls"
      );
      refetchUser?.();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Status update failed");
    } finally {
      setIsPausing(false);
    }
  };

  // ────────────────────────────────────────────────
  // Common header structure (margin + top bar)
  // ────────────────────────────────────────────────
  const isDark = theme === "dark";

  const headerStyle: React.CSSProperties = {
    marginLeft: collapsed ? width - 80 : width - 270,
    position: "relative",
    height: 64,
    borderBottom: isDark ? "1px solid rgba(255,255,255,0.07)" : "1px solid rgba(0,0,0,0.06)",
    background: isDark ? "rgba(23,23,31,0.92)" : "rgba(255,255,255,0.88)",
    backdropFilter: "blur(24px) saturate(180%)",
    WebkitBackdropFilter: "blur(24px) saturate(180%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 16px",
    fontFamily: "’Inter’, -apple-system, sans-serif",
  };

  const toggleBtn = (
    <button
      onClick={toggle}
      aria-label="Toggle Sidebar"
      style={{
        width: 36, height: 36, borderRadius: 10,
        border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.07)",
        background: isDark ? "#1E1E28" : "#F6F7F9",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", flexShrink: 0,
        color: isDark ? "#A0A0B0" : "#6B6B7B",
        transition: "background 140ms ease",
      }}
    >
      {collapsed
        ? <Menu style={{ width: 17, height: 17 }} />
        : <PanelLeftClose style={{ width: 17, height: 17 }} />}
    </button>
  );

  const themeToggleBtn = (
    <button
      onClick={toggleTheme}
      aria-label="Toggle Theme"
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      style={{
        width: 36, height: 36, borderRadius: 10,
        border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.07)",
        background: isDark ? "#1E1E28" : "#F6F7F9",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", flexShrink: 0,
        color: isDark ? "#FBBF24" : "#6B6B7B",
        transition: "all 140ms ease",
      }}
    >
      {isDark
        ? <Sun style={{ width: 17, height: 17 }} />
        : <Moon style={{ width: 17, height: 17 }} />}
    </button>
  );

  if (!canMakeCall || user?.role === "ADMIN") {
    return (
      <header style={headerStyle}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {toggleBtn}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {themeToggleBtn}
        </div>
      </header>
    );
  }

  // Agent + makeCall → full status + pause/resume button
  const statusColor = isAvailable ? "#17A363" : isPaused ? "#D38A00" : "#9E9EAD";
  const statusBg    = isAvailable ? "rgba(23,163,99,0.20)" : isPaused ? "rgba(211,138,0,0.20)" : "rgba(0,0,0,0.08)";

  return (
    <header style={headerStyle}>
      {/* LEFT */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {toggleBtn}

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 9, height: 9, borderRadius: "50%",
              background: statusColor,
              boxShadow: `0 0 0 3px ${statusBg}`,
              display: "inline-block",
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: isDark ? "#F0F0F5" : "#0D0D12", lineHeight: 1.2 }}>
              {isAvailable ? "Ready for Calls" : isPaused ? "Paused" : "Offline"}
            </div>
            <div style={{ fontSize: 11, color: isDark ? "#68687A" : "#9E9EAD" }}>
              {isAvailable
                ? "You’re live — customers can reach you"
                : isPaused
                ? "No incoming calls while paused"
                : "Log in to receive calls"}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {(isAvailable || isPaused) && (
          <button
            onClick={togglePauseResume}
            disabled={isPausing}
            style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "8px 16px", borderRadius: 10, border: "none",
              background: isPaused ? "#5B5BD6" : "rgba(211,138,0,0.12)",
              color: isPaused ? "#fff" : "#92400E",
              fontSize: 12, fontWeight: 600, cursor: isPausing ? "wait" : "pointer",
              fontFamily: "inherit",
              boxShadow: isPaused ? "0 4px 14px rgba(91,91,214,0.28)" : "none",
              opacity: isPausing ? 0.7 : 1,
              transition: "all 0.15s",
            }}
          >
            {isPausing ? (
              <>
                <span style={{
                  width: 14, height: 14,
                  border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff",
                  borderRadius: "50%", display: "inline-block",
                  animation: "spin 0.8s linear infinite",
                }} />
                Updating...
              </>
            ) : isPaused ? (
              <><Headphones style={{ width: 15, height: 15 }} /> Resume Calls</>
            ) : (
              <><HeadphoneOff style={{ width: 15, height: 15 }} /> Pause Calls</>
            )}
          </button>
        )}
        {themeToggleBtn}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </header>
  );
}