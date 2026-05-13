// src/pages/admin/Numbers.tsx
//@ts-nocheck
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Phone, Plus, User, Users, Layers, ChevronRight } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import DataTable from "../../components/shared/DataTable";
import type { ColumnDef } from "@tanstack/react-table";
import api from "../../api";

interface PhoneNumber {
  id: string;
  number: string;
  type: "Local" | "Toll-Free" | "International";
  assignedTo: { type: "User" | "Queue" | "Team"; name: string } | null;
  capabilities: string[];
  status: string;
}

/* ─── capability / type colours ─────────────────────── */
const typeStyle = (t: string) => {
  if (t === "Toll-Free")     return { bg: "rgba(124,58,237,0.10)", text: "#7C3AED" };
  if (t === "International") return { bg: "rgba(14,165,233,0.10)", text: "#0284C7" };
  return                            { bg: "rgba(91,91,214,0.10)",  text: "#5B5BD6" };
};
const capStyle = { bg: "rgba(245,158,11,0.10)", text: "#D97706" };

/* ─── status badge ───────────────────────────────────── */
const statusStyle = (s: string) =>
  s === "in-use"
    ? { bg: "rgba(16,185,129,0.10)", text: "#059669" }
    : { bg: "rgba(107,107,123,0.10)", text: "#6B6B7B" };

export default function PhoneNumbersPage() {
  const navigate = useNavigate();
  const [numbers, setNumbers]   = useState<PhoneNumber[]>([]);
  const [loading, setLoading]   = useState(true);

  const fetchNumbers = async () => {
    try {
      setLoading(true);
      const res = await api.get("/voice/numbers-list");
      setNumbers(res.data.data || []);
    } catch (err) {
      console.error("Failed to fetch numbers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNumbers(); }, []);

  /* ── columns ── */
  const columns: ColumnDef<PhoneNumber>[] = [
    {
      accessorKey: "number",
      header: "Phone Number",
      cell: ({ row }) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(91,91,214,0.10)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Phone size={14} color="#5B5BD6" />
          </div>
          <Link
            to={`/admin/numbers/view/${row.original.id}`}
            style={{ fontWeight: 700, fontSize: 13.5, color: "#5B5BD6", textDecoration: "none" }}
            onMouseEnter={(e) => (e.currentTarget.style.textDecoration = "underline")}
            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = "none")}
          >
            {row.getValue("number")}
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const t = row.getValue("type") as string;
        const sc = typeStyle(t);
        return (
          <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 6, background: sc.bg, color: sc.text, fontWeight: 700, fontSize: 11.5, letterSpacing: "0.03em" }}>
            {t}
          </span>
        );
      },
    },
    {
      accessorKey: "assignedTo",
      header: "Assigned To",
      cell: ({ row }) => {
        const assigned = row.getValue("assignedTo") as PhoneNumber["assignedTo"];
        if (!assigned) {
          return <span style={{ color: "#C4C4CF", fontSize: 13, fontStyle: "italic" }}>Unassigned</span>;
        }
        const Icon = assigned.type === "User" ? User : assigned.type === "Team" ? Users : Layers;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 26, height: 26, borderRadius: 7, background: "rgba(91,91,214,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={13} color="#5B5BD6" />
            </div>
            <span style={{ fontSize: 13, fontWeight: 500, color: "#0D0D12" }}>{assigned.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "capabilities",
      header: "Capabilities",
      cell: ({ row }) => {
        const caps = row.getValue("capabilities") as string[];
        return (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {caps.map((cap) => (
              <span key={cap} style={{ padding: "2px 8px", borderRadius: 5, background: capStyle.bg, color: capStyle.text, fontWeight: 700, fontSize: 11 }}>
                {cap}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const s = row.getValue("status") as string;
        const sc = statusStyle(s);
        return (
          <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 6, background: sc.bg, color: sc.text, fontWeight: 700, fontSize: 11.5, textTransform: "capitalize" }}>
            {s}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={() => navigate(`/admin/numbers/view/${row.original.id}`)}
            style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 14px", borderRadius: 8, border: "none", background: "rgba(91,91,214,0.08)", color: "#5B5BD6", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
          >
            Manage <ChevronRight size={12} />
          </motion.button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Toaster position="top-right" />
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", maxWidth: 1100 }}>

        {/* ── Header ── */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(91,91,214,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Phone size={20} color="#5B5BD6" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.4px" }}>Phone Numbers</h1>
              <p style={{ margin: 0, fontSize: 12.5, color: "#9E9EAD" }}>Manage company numbers, assignments & routing</p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/admin/buy-number")}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 20px", borderRadius: 10, border: "none", background: "#5B5BD6", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: "0 2px 12px rgba(91,91,214,0.28)" }}
          >
            <Plus size={15} /> Buy New Number
          </motion.button>
        </div>

        {/* ── Table ── */}
        <DataTable
          columns={columns}
          data={numbers}
          loading={loading}
          searchPlaceholder="Search phone numbers…"
        />
      </div>
    </>
  );
}
