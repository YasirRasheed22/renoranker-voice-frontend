//@ts-nocheck
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";

export default function SidebarItem({
  item,
  collapsed,
  missedCount,
  messageCount,
}: any) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const Icon = item.icon;

  // ────────────────────────────────────────────────
  // 1. Check if THIS item or any child is active
  // ────────────────────────────────────────────────
  const isExactActive = item.to && location.pathname === item.to;

  const isChildActive = item.children?.some((child: any) =>
    location.pathname.startsWith(child.to)
  ) ?? false;

  const isActive = isExactActive || isChildActive;

  // ────────────────────────────────────────────────
  // 2. Auto-open when any child is active (both modes)
  // ────────────────────────────────────────────────
  useEffect(() => {
    if (isChildActive) {
      setOpen(true);
    }
    // Optional: agar chahte ho ki child active na ho to auto band ho jaye
    // else setOpen(false);   ← comment in kar sakte ho agar strict chahiye
  }, [isChildActive]);

  // ────────────────────────────────────────────────
  // SIMPLE ITEM (no children)
  // ────────────────────────────────────────────────
  if (!item.children) {
    return (
      <NavLink
        to={item.to}
        className={({ isActive }) =>
          `sidebar-link ${isActive ? "active" : ""}`
        }
        end   // ← important if you have nested routes
      >
        <Icon className="icon" />
        {!collapsed && <span>{item.label}</span>}

        {!collapsed && item.label === "Call Logs" && missedCount > 0 && (
          <span className="badge">{missedCount}</span>
        )}
        {!collapsed && item.label === "Messages" && messageCount > 0 && (
          <span className="badge">{messageCount}</span>
        )}
      </NavLink>
    );
  }

  // ────────────────────────────────────────────────
  // DROPDOWN / GROUP ITEM
  // ────────────────────────────────────────────────
  return (
    <div
      className="sidebar-item"
      onMouseEnter={() => collapsed && setOpen(true)}
      onMouseLeave={() => collapsed && setOpen(false)}
    >
      {/* Parent row */}
      <div
        className={`sidebar-link ${isActive ? "active" : ""}`}
        onClick={() => !collapsed && setOpen((v) => !v)}
        style={{ cursor: "pointer" }}
      >
        <Icon className="icon" />
        {!collapsed && <span style={{ fontSize: 14 }}>{item.label}</span>}
        {!collapsed && (
          <ChevronDown
            size={12}
            className={`chev ${open ? "rot" : ""}`}
          />
        )}
      </div>

      {/* Submenu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className={collapsed ? "submenu-float" : "submenu"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
          >
            {item.children.map((c: any) => (
              <NavLink
                key={c.to}
                to={c.to}
                className={({ isActive }) =>
                  `submenu-item ${isActive ? "active" : " custom-text"}`
                }
                end   // ← helps when routes are exact
              >
                {c.label}
              </NavLink>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}