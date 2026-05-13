// src/components/teams/TeamTable.tsx
// @ts-nocheck

import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from "@tanstack/react-table";
import {
  Search, ChevronLeft, ChevronRight, Users,
  ChevronRight as ArrowRight, ArrowUpDown,
} from "lucide-react";

/* ─── types ─────────────────────────────────────────── */
interface Team {
  id: number | string;
  name: string;
  description: string;
  agents: number;
  queues: number;
  supervisor: string;
  supervisorId?: number | string;
  status?: "active" | "inactive" | "archived";
  createdAt?: string;
}

interface TeamTableProps {
  teams: Team[];
  onEdit?:    (team: Team) => void;
  onDelete?:  (team: Team) => void;
  onRefresh?: () => void;
}

/* ─── shared styles ─────────────────────────────────── */
const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.60)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
  overflow: "hidden",
};

const thStyle: React.CSSProperties = {
  padding: "11px 16px",
  fontSize: 11,
  fontWeight: 800,
  color: "#9E9EAD",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  textAlign: "left",
  background: "#FAFAFC",
  borderBottom: "1px solid rgba(0,0,0,0.06)",
  cursor: "pointer",
  userSelect: "none",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderBottom: "1px solid rgba(0,0,0,0.045)",
  fontSize: 13,
  color: "#0D0D12",
};

/* ─── column helper ─────────────────────────────────── */
const columnHelper = createColumnHelper<Team>();

/* ─── avatar colour from name ───────────────────────── */
const palette = ["#5B5BD6","#7C3AED","#0EA5E9","#10B981","#F59E0B","#EF4444"];
const avatarColor = (name: string) =>
  palette[(name?.charCodeAt(0) ?? 0) % palette.length];

export default function TeamTable({ teams, onEdit, onDelete, onRefresh }: TeamTableProps) {
  const navigate = useNavigate();
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const columns = useMemo(() => [
    /* ── Team name + description ── */
    columnHelper.accessor("name", {
      header: "Team",
      cell: (info) => {
        const name = info.getValue() as string;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 11,
              background: `${avatarColor(name)}18`,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Users size={17} color={avatarColor(name)} />
            </div>
            <div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 13.5, color: "#0D0D12" }}>{name}</p>
              <p style={{ margin: 0, fontSize: 11.5, color: "#9E9EAD", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {info.row.original.description || "No description"}
              </p>
            </div>
          </div>
        );
      },
    }),

    /* ── Agents ── */
    columnHelper.accessor("agents", {
      header: "Agents",
      cell: (info) => (
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            minWidth: 26, height: 22, borderRadius: 6,
            background: "rgba(91,91,214,0.10)", color: "#5B5BD6",
            fontWeight: 700, fontSize: 12.5, padding: "0 8px",
          }}>
            {info.getValue()}
          </span>
          <span style={{ fontSize: 12, color: "#9E9EAD" }}>agents</span>
        </div>
      ),
    }),

    /* ── Supervisor ── */
    columnHelper.accessor("supervisor", {
      header: "Supervisor",
      cell: (info) => {
        const sup = info.getValue() || "—";
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {sup !== "—" && (
              <div style={{
                width: 26, height: 26, borderRadius: "50%",
                background: "rgba(91,91,214,0.12)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 800, color: "#5B5BD6",
              }}>
                {sup.charAt(0).toUpperCase()}
              </div>
            )}
            <span style={{ fontSize: 13, color: sup === "—" ? "#C4C4CF" : "#0D0D12", fontWeight: sup === "—" ? 400 : 500 }}>
              {sup}
            </span>
          </div>
        );
      },
    }),

    /* ── Arrow ── */
    columnHelper.display({
      id: "actions",
      header: "",
      cell: () => (
        <div style={{ display: "flex", justifyContent: "flex-end", paddingRight: 4 }}>
          <ArrowRight size={16} color="#C4C4CF" />
        </div>
      ),
    }),
  ], [navigate, onEdit, onDelete]);

  const table = useReactTable({
    data: teams,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    initialState: { pagination: { pageSize: 10 } },
  });

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize  = table.getState().pagination.pageSize;
  const totalRows = table.getFilteredRowModel().rows.length;
  const from = pageIndex * pageSize + 1;
  const to   = Math.min((pageIndex + 1) * pageSize, totalRows);

  return (
    <div style={card}>

      {/* ── Toolbar ── */}
      <div style={{
        padding: "14px 18px",
        borderBottom: "1px solid rgba(0,0,0,0.06)",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        background: "#FAFAFC",
      }}>
        {/* Search */}
        <div style={{ position: "relative", flex: "0 0 280px" }}>
          <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#BBBBC8", pointerEvents: "none" }} />
          <input
            type="text"
            value={globalFilter ?? ""}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search teams…"
            style={{
              width: "100%", boxSizing: "border-box",
              padding: "8px 12px 8px 32px", borderRadius: 9,
              border: "1px solid rgba(0,0,0,0.09)",
              background: "#fff", fontSize: 13, color: "#0D0D12",
              outline: "none", fontFamily: "inherit",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(91,91,214,0.40)")}
            onBlur={(e)  => (e.target.style.borderColor = "rgba(0,0,0,0.09)")}
          />
        </div>

        <span style={{ fontSize: 12.5, color: "#9E9EAD", fontWeight: 600 }}>
          {totalRows} team{totalRows !== 1 ? "s" : ""}
        </span>
      </div>

      {/* ── Table ── */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    style={thStyle}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        <ArrowUpDown size={11} color="#C4C4CF" />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ ...tdStyle, textAlign: "center", padding: "48px 16px", color: "#9E9EAD", fontSize: 13 }}>
                  No teams match your search
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  style={{
                    cursor: "pointer",
                    background: hoveredRow === row.id ? "rgba(91,91,214,0.03)" : "transparent",
                    transition: "background 0.12s",
                  }}
                  onMouseEnter={() => setHoveredRow(row.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  onClick={() => navigate(`/admin/teams/view/${row.original.id}`)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} style={tdStyle}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      {totalRows > pageSize && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "12px 18px",
          borderTop: "1px solid rgba(0,0,0,0.06)",
          background: "#FAFAFC",
        }}>
          <span style={{ fontSize: 12.5, color: "#9E9EAD" }}>
            Showing {from}–{to} of {totalRows}
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.94 }}
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              style={{
                width: 30, height: 30, borderRadius: 8, border: "1px solid rgba(0,0,0,0.09)",
                background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                cursor: table.getCanPreviousPage() ? "pointer" : "not-allowed",
                opacity: table.getCanPreviousPage() ? 1 : 0.38,
              }}
            >
              <ChevronLeft size={14} color="#6B6B7B" />
            </motion.button>

            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#0D0D12", minWidth: 28, textAlign: "center" }}>
              {pageIndex + 1}
            </span>

            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.94 }}
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              style={{
                width: 30, height: 30, borderRadius: 8, border: "1px solid rgba(0,0,0,0.09)",
                background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                cursor: table.getCanNextPage() ? "pointer" : "not-allowed",
                opacity: table.getCanNextPage() ? 1 : 0.38,
              }}
            >
              <ChevronRight size={14} color="#6B6B7B" />
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}
