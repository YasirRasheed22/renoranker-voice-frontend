// pages/AgentKPIDetail.tsx
//@ts-nocheck
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { formatToCurrency } from "../main";

export default function AgentKPIDetail() {
  const { kpiType } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);

  const filter = searchParams.get("filter") || "week";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const agentId = searchParams.get("agentId") || "";
  const dispositionId = searchParams.get("dispositionId") || "";

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "ADMIN";

  useEffect(() => {
    if (!token || !kpiType) return;

    const fetchDetail = async () => {
      try {
        setLoading(true);

        const params = new URLSearchParams();

        params.append("filter", filter);

        if (filter === "custom" && startDate && endDate) {
          params.append("startDate", startDate);
          params.append("endDate", endDate);
        }

        if (isAdmin && agentId) {
          params.append("agentId", agentId);
        }

        if (kpiType === "disposition" && dispositionId) {
          params.append("dispositionId", dispositionId);
        }

        const res = await api.get(
          `/voice/agent/kpi-detail/${kpiType}?${params}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setData(res.data.data || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load details");
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [token, kpiType, filter, startDate, endDate, agentId, dispositionId]);

  const getDisplayDate = () => {
    if (filter === "custom" && startDate && endDate) {
      return `${format(new Date(startDate), "dd MMM yyyy")} – ${format(new Date(endDate), "dd MMM yyyy")}`;
    }

    return {
      all: "All Time",
      today: "Today",
      week: "This Week",
      month: "This Month",
    }[filter] || filter;
  };

  const getTitle = () => {
    if (kpiType === "disposition" && data[0]?.disposition?.name) {
      return data[0].disposition.name;
    }

    const titles: any = {
      totalLeads: "Total Leads",
      salesClosed: "Sales Closed",
      totalCalls: "Total Calls",
    };

    return titles[kpiType] || "Details";
  };

  return (
    <div className="ringnex-page min-h-screen pb-12">

      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() =>
            user?.role === "ADMIN"
              ? navigate("/admin/kpis")
              : navigate("/kpis")
          }
          className="p-2 rounded-full hover:bg-gray-100 transition"
        >
          <ArrowLeft size={22} className="text-black"/>
        </button>

        <div>
          <h1 className="text-xl font-bold text-black">
            {getTitle()}
          </h1>
          <p className="text-gray-600">{getDisplayDate()}</p>
        </div>
      </div>

      {/* States */}
      {loading ? (
        <div className="text-center py-20">Loading...</div>
      ) : error ? (
        <div className="text-center text-red-600 py-10">{error}</div>
      ) : data.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          No records found.
        </div>
      ) : (
        <div className="ringnex-table-container overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 text-black">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold">
                  Client
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold">
                  Details
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 bg-white">
              {data.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50">

                  {/* Name */}
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {item.clientName ||
                      item.toNumber ||
                      item.clientPhone ||
                      "—"}
                  </td>

                  {/* Date */}
                  <td className="px-4 py-3 text-gray-600">
                    {item.createdAt
                      ? format(new Date(item.createdAt), "dd MMM yyyy")
                      : item.startTime
                      ? format(new Date(item.startTime), "dd MMM yyyy")
                      : "—"}
                  </td>

                  {/* Details */}
                  <td className="px-4 py-3 text-gray-600">

                    {kpiType === "totalCalls" &&
                      item.duration &&
                      `${item.duration} sec`}

                    {kpiType === "salesClosed" &&
                      item.amount &&
                      `Amount: ${formatToCurrency(item.amount)}`}

                    {kpiType === "disposition" &&
                      item.disposition?.name}

                    {!["totalCalls", "salesClosed", "disposition"].includes(
                      kpiType
                    ) && "—"}

                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}