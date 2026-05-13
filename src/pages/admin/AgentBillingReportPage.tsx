// src/pages/AgentBillingReportPage.tsx
//@ts-nocheck
import React, { useEffect, useState } from "react";
import {
  Filter,
  ChevronDown,
  Download,
  DollarSign,
  PhoneOutgoing,
  PhoneIncoming,
  MessageSquare,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import api from "../../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import { useNavigate } from "react-router-dom";
import { DateInput } from "../../components/ui/AppDatePicker";

type DateFilter = "all" | "today" | "week" | "month" | "custom";

export default function AgentBillingReportPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [dateFilter, setDateFilter] = useState<DateFilter>("week");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const [agentFilter, setAgentFilter] = useState<any>(null); // null = all, object = specific agent
  const [agentsList, setAgentsList] = useState<any[]>([]);

  const [billingData, setBillingData] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalMessagesCost: 0,
    totalOutboundCallsCost: 0,
    totalInboundCallsCost: 0,
    grandTotal: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch agents list
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await api.get("/auth/all", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const options = res.data.map((agent: any) => ({
          value: agent.id,
          label: agent.name || agent.email,
        }));
        setAgentsList(options);
      } catch (err) {
        console.error("Failed to load agents:", err);
      }
    };
    if (token) fetchAgents();
  }, [token]);

  // Reset when filters change
  useEffect(() => {
    setIsLoading(true);
  }, [dateFilter, customStart, customEnd, agentFilter]);

  const fetchBillingReport = async () => {
    setIsFetching(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append("dateFilter", dateFilter);
      if (agentFilter?.value) params.append("agentId", agentFilter.value);
      if (dateFilter === "custom" && customStart && customEnd) {
        params.append("startDate", customStart);
        params.append("endDate", customEnd);
      }

      const res = await api.get(`/voice/reports/billing?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setBillingData(res.data.data || []);
      setStats(res.data.stats || {
        totalMessagesCost: 0,
        totalOutboundCallsCost: 0,
        totalInboundCallsCost: 0,
        grandTotal: 0,
      });
    } catch (err: any) {
      console.error("Billing fetch error:", err);
      setError("Failed to load billing data. Please check connection or try again.");
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchBillingReport();
  }, [token, dateFilter, customStart, customEnd, agentFilter]);

  // PDF Download
  const downloadPDF = () => {
    if (billingData.length === 0) return;

    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Billing Report", 105, 20, { align: "center" });

    doc.setFontSize(12);
    let yPos = 35;
    doc.text(`Date Range: ${dateFilter === "custom" ? `${customStart} → ${customEnd}` : dateFilter}`, 14, yPos);
    yPos += 10;
    doc.text(`Agent: ${agentFilter ? agentFilter.label : "All Agents"}`, 14, yPos);
    yPos += 15;

    doc.text(`Messages Cost: $${stats.totalMessagesCost.toFixed(2)}`, 14, yPos); yPos += 10;
    doc.text(`Outbound Calls Cost: $${stats.totalOutboundCallsCost.toFixed(2)}`, 14, yPos); yPos += 10;
    doc.text(`Inbound Calls Cost: $${stats.totalInboundCallsCost.toFixed(2)}`, 14, yPos); yPos += 10;
    doc.setFontSize(14);
    doc.text(`Grand Total: $${stats.grandTotal.toFixed(2)}`, 14, yPos);

    autoTable(doc, {
      startY: yPos + 15,
      head: [["Agent ID", "Agent Name", "Messages Cost", "Outbound Calls Cost", "Inbound Calls Cost", "Total Cost"]],
      body: billingData.map((item) => [
        item.agentId || "Overall",
        item.agentName || "All Agents",
        `$${item.messagesCost?.toFixed(2) || "0.00"}`,
        `$${item.outboundCallsCost?.toFixed(2) || "0.00"}`,
        `$${item.inboundCallsCost?.toFixed(2) || "0.00"}`,
        `$${item.totalCost?.toFixed(2) || "0.00"}`,
      ]),
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [34, 197, 94] },
      alternateRow: { fillColor: [240, 253, 244] },
    });

    doc.save(`Billing_Report_${new Date().toISOString().slice(0,10)}.pdf`);
  };
  const selectStyles = {
    control: (provided: any, state: any) => ({
      ...provided,
      border: "1px solid #e2e8f0",
      borderRadius: "5px",
      padding: "2px 6px",
      boxShadow: state.isFocused ? "0 0 0 4px rgba(234, 15, 150, 0.15)" : "none",
      "&:hover": { borderColor: "#e2e8f0" },
      minHeight: "25px",
      backgroundColor: "white",
      
    }),
    menu: (provided: any) => ({
      ...provided,
      borderRadius: "5px",
      overflow: "hidden",
      boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
      zIndex: 99999,
    }),
    option: (provided: any, state: any) => ({
      ...provided,
      backgroundColor: state.isSelected ? "var(--logo-magenta)" : state.isFocused ? "#f8f9fa" : "white",
      color: state.isSelected ? "white" : "#1a202c",
      padding: "8px 15px",
      fontSize: "14px",
      
    }),
    placeholder: (provided: any) => ({
      ...provided,
      color: "#94a3b8",
      fontSize: "16px",
    }),
    singleValue: (provided: any) => ({
      ...provided,
      color: "#1a202c",
      fontSize: "16px",
    }),
    multiValue: (provided: any) => ({
      ...provided,
      backgroundColor: "var(--logo-magenta)",
      color: "white",
      borderRadius: "12px",
    }),
    multiValueLabel: (provided: any) => ({
      ...provided,
      color: "white",
    }),
  };
  return (
    <div className="min-h-screen bg-gray-50/50 pb-12 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
      <div className="flex">
     <button
            onClick={() => navigate('/admin/reports')}
            className="p-3 bg-transparent rounded-xl hover:bg-gray-200"
          >
            <ArrowLeft className="w-6 h-6 text-gray-600" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-3 text-black">
        
          Billing Report
        </h1>
     </div>
      

        <div className="flex flex-col sm:flex-row gap-4 items-end">
          {/* Agent Dropdown */}
          <div className="w-64">
            
            <Select
              options={[{ value: null, label: "All Agents" }, ...agentsList]}
              value={agentFilter || { value: null, label: "All Agents" }}
              onChange={(selected) => setAgentFilter(selected)}
              classNamePrefix="react-select"
              isSearchable
            

              placeholder="Select agent..."
              styles={selectStyles}
            />
          </div>

          {/* Date Range Filter */}
          <div className="w-50 relative">
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="w-full flex items-center  justify-between px-3 py-2 bg-white border text-black border-gray-200 rounded shadow-sm hover:shadow transition-all font-medium text-gray-700"
            >
              <span className="truncate text-black">
                {dateFilter === "all" ? "All Time" :
                 dateFilter === "today" ? "Today" :
                 dateFilter === "week" ? "This Week" :
                 dateFilter === "month" ? "This Month" :
                 customStart && customEnd ? `${customStart} → ${customEnd}` : "Custom Range"}
              </span>
              <ChevronDown className="w-4 h-4 flex-shrink-0" />
            </motion.button>

            <AnimatePresence>
              {showDatePicker && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="text-black absolute top-full mt-2 left-0 w-full bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50"
                >
                  <div className="p-3">
                    {(["all", "today", "week", "month"] as DateFilter[]).map((f) => (
                      <motion.button
                        key={f}
                        whileHover={{ x: 4 }}
                        onClick={() => {
                          setDateFilter(f);
                          setShowDatePicker(false);
                          setCustomStart("");
                          setCustomEnd("");
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                          dateFilter === f ? "bg-orange-50 text-orange-700 font-semibold" : "hover:bg-gray-50"
                        }`}
                      >
                        {f === "all" ? "All Time" : f.charAt(0).toUpperCase() + f.slice(1)}
                      </motion.button>
                    ))}

                    <motion.button
                      whileHover={{ x: 4 }}
                      onClick={() => setDateFilter("custom")}
                      className={`w-full text-left px-3 py-2 rounded-lg mt-1 transition-colors ${
                        dateFilter === "custom" ? "bg-orange-50 text-orange-700 font-semibold" : "hover:bg-gray-50"
                      }`}
                    >
                      Custom Range
                    </motion.button>

                    <AnimatePresence>
                      {dateFilter === "custom" && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden px-2 py-4"
                        >
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                              <DateInput
                                value={customStart}
                                onChange={(val) => setCustomStart(val)}
                                style={{ width: "100%" }}
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                              <DateInput
                                value={customEnd}
                                onChange={(val) => setCustomEnd(val)}
                                style={{ width: "100%" }}
                              />
                            </div>
                            <button
                              onClick={() => {
                                if (customStart && customEnd) setShowDatePicker(false);
                              }}
                              disabled={!customStart || !customEnd}
                              className="w-full bg-orange-600 text-white py-2 mt-3 rounded font-medium hover:bg-orange-700 disabled:opacity-50 transition"
                            >
                              Apply Range
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-4 mt-3">
        {[
          { icon: MessageSquare, label: "Messages Cost", value: stats.totalMessagesCost, color: "blue" },
          { icon: PhoneOutgoing, label: "Outbound Calls Cost", value: stats.totalOutboundCallsCost, color: "orange" },
          { icon: PhoneIncoming, label: "Inbound Calls Cost", value: stats.totalInboundCallsCost, color: "purple" },
          { icon: DollarSign, label: "Grand Total", value: stats.grandTotal, color: "green", bold: true },
        ].map((item, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white p-3 rounded-xl shadow border border-gray-200"
          >
            <div className="flex items-center gap-3 mb-3">
              <item.icon className={`w-6 h-6 text-${item.color}-600`} />
              <p className="text-sm font-medium text-gray-600 mb-0">{item.label}</p>
            </div>
            <p className={`mb-0 text-2xl font-bold ${item.bold ? "text-green-700" : "text-gray-900"}`}>
              ${item.value.toFixed(2)}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden mt-3">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-3 py-4 bg-gray-50 border-b border-gray-200">
          <h5 className="text-lg font-semibold text-black">Billing Breakdown</h5>
          <button
            onClick={downloadPDF}
            disabled={billingData.length === 0 || isFetching}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ">Agent ID</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ">Agent Name</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ">Messages Cost</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ">Outbound Calls Cost</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ">Inbound Calls Cost</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading || isFetching ? (
                <tr>
                  <td colSpan={6} className="px-3 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600" />
                      <p className="text-gray-500">Loading billing data...</p>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-3 py-16 text-center text-red-600">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2" />
                    {error}
                  </td>
                </tr>
              ) : billingData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-16 text-center text-gray-500">
                    No billing records found for selected filters
                  </td>
                </tr>
              ) : (
                billingData.map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-4 text-sm font-medium text-gray-900">{item.agentId || "Overall"}</td>
                    <td className="px-3 py-4 text-sm text-gray-600">{item.agentName || "All Agents"}</td>
                    <td className="px-3 py-4 text-sm text-gray-600">${(item.messagesCost || 0).toFixed(2)}</td>
                    <td className="px-3 py-4 text-sm text-gray-600">${(item.outboundCallsCost || 0).toFixed(2)}</td>
                    <td className="px-3 py-4 text-sm text-gray-600">${(item.inboundCallsCost || 0).toFixed(2)}</td>
                    <td className="px-3 py-4 text-sm font-bold text-green-700">${(item.totalCost || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}