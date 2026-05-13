//@ts-nocheck
import React, { useEffect, useRef, useState } from "react";
import {
  User,
  Phone,
  DollarSign,
  Filter,
  ChevronDown,
  BadgeCheck,
  Calendar,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Plus,
  CreditCard,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import LeadSaleSidebar from "../components/leads/LeadSaleSidebar";
import { Link, useNavigate } from "react-router-dom";
import { DateInput } from "../components/ui/AppDatePicker";

function formatDateNice(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/,/, "")
    .replace(/(\d{2}) (\w+) (\d{4}) at /, "$1 $2 $3 ");
}

const DATE_LABELS = {
  all: "All Time",
  today: "Today",
  week: "This Week",
  month: "This Month",
  custom: "Custom Range",
};

const getInitials = (name) =>
  (name || "?")
    .trim()
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const AVATAR_PALETTE = [
  { bg: "#EEF2FF", text: "#4338CA" },
  { bg: "#F0FDF4", text: "#15803D" },
  { bg: "#FFF7ED", text: "#C2410C" },
  { bg: "#FDF4FF", text: "#9333EA" },
  { bg: "#EFF6FF", text: "#4747C2" },
  { bg: "#FFF1F2", text: "#BE123C" },
  { bg: "#F0FDFA", text: "#0F766E" },
];

function avatarColor(str) {
  let h = 0;
  for (let i = 0; i < (str || "").length; i++) {
    h = str.charCodeAt(i) + ((h << 5) - h);
  }
  return AVATAR_PALETTE[Math.abs(h) % AVATAR_PALETTE.length];
}

export default function SalesPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [dateFilter, setDateFilter] = useState("all");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const [selectedItem, setSelectedItem] = useState(null);
  const [itemType, setItemType] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [sales, setSales] = useState([]);
  const [isFetching, setIsFetching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);

  const [stats, setStats] = useState({
    totalSales: 0,
    revenue: 0,
    totalCalls: 0,
    avgSale: 0,
  });

  const datePickerRef = useRef(null);

  useEffect(() => {
    setPage(1);
  }, [limit, dateFilter]);

  useEffect(() => {
    const handler = (e) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const fetchData = async () => {
    if (!token) return;

    setIsFetching(true);
    try {
      const params = new URLSearchParams();
      params.append("page", String(page));
      params.append("limit", String(limit));
      params.append("dateFilter", dateFilter);

      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }

      const res = await api.get(`/voice/sales?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const rows = res?.data?.data || [];
      setSales(rows);
      setTotalPages(res?.data?.pagination?.totalPages || 1);
    } catch (err) {
      console.error("Fetch error", err);
      setSales([]);
      setTotalPages(1);
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!token) return;

    try {
      const params = new URLSearchParams();
      params.append("dateFilter", dateFilter);

      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }

      const res = await api.get(`/voice/leads/stats?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const apiStats = res?.data?.stats || res?.data || {};
      const totalSales = apiStats.totalSales || 0;
      const revenue = apiStats.revenue || 0;

      setStats({
        totalSales,
        revenue,
        totalCalls: apiStats.totalCalls || 0,
        avgSale: totalSales > 0 ? Math.round(revenue / totalSales) : 0,
      });
    } catch (err) {
      console.error("Stats error", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, page, limit, dateFilter, customStart, customEnd]);

  useEffect(() => {
    fetchStats();
  }, [token, dateFilter, customStart, customEnd]);

  const dateLabel =
    dateFilter === "custom" && customStart && customEnd
      ? `${customStart} → ${customEnd}`
      : DATE_LABELS[dateFilter];

  const statCards = [
    {
      label: "Total Sales",
      value: stats.totalSales,
      icon: BadgeCheck,
      bg: "#F0FDF4",
      tc: "#15803D",
    },
    {
      label: "Revenue",
      value: stats.revenue,
      icon: DollarSign,
      bg: "#F5F3FF",
      tc: "#7C3AED",
    },
    {
      label: "Avg. Sale",
      value: stats.avgSale,
      icon: CreditCard,
      bg: "#EFF6FF",
      tc: "#4747C2",
    },
    {
      label: "Total Calls",
      value: stats.totalCalls,
      icon: Phone,
      bg: "#FFF7ED",
      tc: "#C2410C",
    },
  ];

  const handleRowClick = (item) => {
    setSelectedItem(item);
    setItemType("sale");
    setSidebarOpen(true);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8F9FC",
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #EAECF0",
          padding: "20px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#101828",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Sales
          </h1>
          <p style={{ color: "#667085", fontSize: 13, margin: "2px 0 0" }}>
            {sales.length} records · {dateLabel}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Link to="/leads/add-lead" style={{ textDecoration: "none" }}>
            <button
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                background: "#16A34A",
                border: "none",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
                color: "#fff",
                fontWeight: 600,
              }}
            >
              <Plus size={14} /> Add Sale
            </button>
          </Link>

         

          <div ref={datePickerRef} style={{ position: "relative" }}>
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "8px 14px",
                background: "#fff",
                border: "1px solid #D0D5DD",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
                color: "#344054",
                fontWeight: 500,
              }}
            >
              <Filter size={14} style={{ color: "#667085" }} />
              {dateLabel}
              <ChevronDown
                size={13}
                style={{
                  color: "#667085",
                  transform: showDatePicker ? "rotate(180deg)" : "none",
                  transition: "transform 0.2s",
                }}
              />
            </button>

            <AnimatePresence>
              {showDatePicker && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  style={{
                    position: "absolute",
                    top: "calc(100% + 6px)",
                    right: 0,
                    background: "#fff",
                    border: "1px solid #EAECF0",
                    borderRadius: 12,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
                    zIndex: 100,
                    padding: 8,
                    minWidth: 190,
                  }}
                >
                  {["all", "today", "week", "month"].map((f) => (
                    <button
                      key={f}
                      onClick={() => {
                        setDateFilter(f);
                        setShowDatePicker(false);
                        setCustomStart("");
                        setCustomEnd("");
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "none",
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: dateFilter === f ? 600 : 400,
                        background: dateFilter === f ? "#EFF6FF" : "transparent",
                        color: dateFilter === f ? "#5B5BD6" : "#344054",
                      }}
                    >
                      {DATE_LABELS[f]}
                    </button>
                  ))}

                  <button
                    onClick={() => setDateFilter("custom")}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "none",
                      cursor: "pointer",
                      fontSize: 13,
                      fontWeight: dateFilter === "custom" ? 600 : 400,
                      background:
                        dateFilter === "custom" ? "#EFF6FF" : "transparent",
                      color: dateFilter === "custom" ? "#5B5BD6" : "#344054",
                    }}
                  >
                    Custom Range
                  </button>

                  {dateFilter === "custom" && (
                    <div
                      style={{
                        padding: "10px 8px 4px",
                        borderTop: "1px solid #F2F4F7",
                        marginTop: 4,
                      }}
                    >
                      <label
                        style={{
                          fontSize: 11,
                          color: "#667085",
                          fontWeight: 500,
                          display: "block",
                          marginBottom: 4,
                        }}
                      >
                        Start Date
                      </label>
                      <DateInput
                        value={customStart}
                        onChange={(val) => setCustomStart(val)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          borderRadius: 6,
                          border: "1px solid #D0D5DD",
                          fontSize: 12,
                          marginBottom: 8,
                          outline: "none",
                          boxSizing: "border-box",
                        }}
                      />

                      <label
                        style={{
                          fontSize: 11,
                          color: "#667085",
                          fontWeight: 500,
                          display: "block",
                          marginBottom: 4,
                        }}
                      >
                        End Date
                      </label>
                      <DateInput
                        value={customEnd}
                        onChange={(val) => setCustomEnd(val)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          borderRadius: 6,
                          border: "1px solid #D0D5DD",
                          fontSize: 12,
                          marginBottom: 8,
                          outline: "none",
                          boxSizing: "border-box",
                        }}
                      />

                      <button
                        onClick={() => {
                          if (customStart && customEnd) setShowDatePicker(false);
                        }}
                        disabled={!customStart || !customEnd}
                        style={{
                          width: "100%",
                          padding: "7px",
                          borderRadius: 7,
                          border: "none",
                          background:
                            customStart && customEnd ? "#5B5BD6" : "#E5E7EB",
                          color:
                            customStart && customEnd ? "#fff" : "#9CA3AF",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor:
                            customStart && customEnd
                              ? "pointer"
                              : "not-allowed",
                        }}
                      >
                        Apply Range
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div style={{ padding: "24px 28px" }}>
        {/* Stat Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 16,
            marginBottom: 24,
          }}
        >
          {statCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              style={{
                background: "#fff",
                border: "1px solid #EAECF0",
                borderRadius: 12,
                padding: "18px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <p
                  style={{
                    fontSize: 12,
                    color: "#667085",
                    fontWeight: 500,
                    margin: "0 0 6px",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  {s.label}
                </p>
                <p
                  style={{
                    fontSize: 26,
                    fontWeight: 700,
                    color: "#101828",
                    margin: 0,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {s.value}
                </p>
              </div>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: s.bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <s.icon size={18} style={{ color: s.tc }} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Table */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #EAECF0",
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "14px 20px",
              borderBottom: "1px solid #EAECF0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: "#344054" }}>
              All Sales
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
              {sales.length} records
            </span>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#F9FAFB" }}>
                  {["Client", "Phone", "Services", "Amount", "Payment", "Created", ""].map(
                    (h) => (
                      <th
                        key={h}
                        style={{
                          padding: "10px 20px",
                          textAlign: "left",
                          fontSize: 11,
                          fontWeight: 600,
                          color: "#667085",
                          letterSpacing: "0.05em",
                          textTransform: "uppercase",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                {isFetching || isLoading ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "60px 0", textAlign: "center" }}>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            border: "3px solid #DBEAFE",
                            borderTopColor: "#5B5BD6",
                            animation: "spin 0.7s linear infinite",
                          }}
                        />
                        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                        <span style={{ fontSize: 13, color: "#98A2B3" }}>
                          Loading sales...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : sales.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "60px 0", textAlign: "center" }}>
                      <User
                        size={32}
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
                        No sales found
                      </p>
                      <p style={{ fontSize: 13, color: "#98A2B3", margin: 0 }}>
                        Try adjusting your date filter
                      </p>
                    </td>
                  </tr>
                ) : (
                  sales.map((item, idx) => {
                    const av = avatarColor(item.clientName || "");
                    const serviceText =
                      Array.isArray(item.services) && item.services.length > 0
                        ? item.services.join(", ")
                        : "—";

                    return (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.03 }}
                        onClick={() => handleRowClick(item)}
                        style={{
                          cursor: "pointer",
                          borderTop: "1px solid #F2F4F7",
                          transition: "background 0.12s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "#F9FAFB";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "transparent";
                        }}
                      >
                        <td style={{ padding: "13px 20px", whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: "50%",
                                background: av.bg,
                                color: av.text,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 12,
                                fontWeight: 600,
                                flexShrink: 0,
                              }}
                            >
                              {getInitials(item.clientName)}
                            </div>
                            <div>
                              <p
                                style={{
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: "#101828",
                                  margin: 0,
                                }}
                              >
                                {item.clientName}
                              </p>
                              {item.businessName && (
                                <p
                                  style={{
                                    fontSize: 12,
                                    color: "#98A2B3",
                                    margin: 0,
                                  }}
                                >
                                  {item.businessName}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: "13px 20px", whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 5,
                              fontSize: 13,
                              color: "#667085",
                            }}
                          >
                            <Phone size={12} style={{ color: "#D0D5DD" }} />
                            {item.clientPhone}
                          </span>
                        </td>

                        <td
                          style={{
                            padding: "13px 20px",
                            fontSize: 13,
                            color: "#344054",
                            maxWidth: 260,
                          }}
                        >
                          <div
                            style={{
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            title={serviceText}
                          >
                            {serviceText}
                          </div>
                        </td>

                        <td style={{ padding: "13px 20px", whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "3px 10px",
                              borderRadius: 20,
                              background: "#ECFDF3",
                              color: "#067647",
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            
                            {item.amount || 0} {item.currency || ""}
                          </span>
                        </td>

                        <td
                          style={{
                            padding: "13px 20px",
                            whiteSpace: "nowrap",
                            fontSize: 13,
                            color: "#667085",
                          }}
                        >
                          {item.paymentType ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "3px 10px",
                                borderRadius: 20,
                                background:
                                  item.paymentType === "recurring"
                                    ? "#EFF6FF"
                                    : "#F9FAFB",
                                color:
                                  item.paymentType === "recurring"
                                    ? "#4747C2"
                                    : "#667085",
                                fontSize: 12,
                                fontWeight: 600,
                                textTransform: "capitalize",
                              }}
                            >
                              <CreditCard size={12} />
                              {item.paymentType}
                            </span>
                          ) : (
                            <span style={{ color: "#D0D5DD" }}>—</span>
                          )}
                        </td>

                        <td
                          style={{
                            padding: "13px 20px",
                            whiteSpace: "nowrap",
                            fontSize: 13,
                            color: "#98A2B3",
                          }}
                        >
                          {formatDateNice(item.createdAt)}
                        </td>

                        <td style={{ padding: "13px 20px", textAlign: "right" }}>
                          <ChevronRight size={14} style={{ color: "#D0D5DD" }} />
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 0 && (
            <div
              style={{
                padding: "12px 20px",
                borderTop: "1px solid #EAECF0",
                background: "#F9FAFB",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 13, color: "#667085" }}>Rows per page:</span>
                <select
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  style={{
                    padding: "5px 8px",
                    borderRadius: 8,
                    border: "1px solid #D0D5DD",
                    fontSize: 13,
                    color: "#344054",
                    background: "#fff",
                    outline: "none",
                  }}
                >
                  {[10, 20, 30, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    border: "1px solid #D0D5DD",
                    background: page === 1 ? "#F9FAFB" : "#fff",
                    cursor: page === 1 ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: page === 1 ? "#D0D5DD" : "#344054",
                  }}
                >
                  <ArrowLeft size={14} />
                </button>

                <span
                  style={{
                    fontSize: 13,
                    color: "#344054",
                    minWidth: 80,
                    textAlign: "center",
                  }}
                >
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                </span>

                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    border: "1px solid #D0D5DD",
                    background: page === totalPages ? "#F9FAFB" : "#fff",
                    cursor: page === totalPages ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: page === totalPages ? "#D0D5DD" : "#344054",
                  }}
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <LeadSaleSidebar
      
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        item={selectedItem}
        itemType={'sales'}
        onSaveSuccess={() => {
          fetchData();
          fetchStats();
        }}
      />
    </div>
  );
}