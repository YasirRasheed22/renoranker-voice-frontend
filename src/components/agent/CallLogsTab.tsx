// components/agent/CallLogsTab.tsx
import SectionCard from "../shared/SectionCard";
import DataTable from "../shared/DataTable";
import {
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Phone,
  Users,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";

interface CallLog {
  type: "inbound" | "outbound" | "missed";
  number: string;
  date: string; // ISO string
  duration: string;
  status: string;
}

export default function CallLogsTab({ callStats, callLogs }: { callStats: any; callLogs: CallLog[] }) {
  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatTime = (isoString: string) =>
    new Date(isoString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

  // PROPER TanStack Table Column Definitions
  const columns: ColumnDef<CallLog>[] = [
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const type = row.getValue("type") as string;
        if (type === "inbound")
          return <PhoneIncoming className="w-5 h-5 text-green-500" />;
        if (type === "outbound")
          return <PhoneOutgoing className="w-5 h-5 text-blue-500" />;
        if (type === "missed")
          return <PhoneMissed className="w-5 h-5 text-red-500" />;
        return <Phone className="w-5 h-5 text-gray-500" />;
      },
    },
    {
      accessorKey: "number",
      header: "Phone Number",
    },
    {
      accessorKey: "date",
      header: "Timestamp",
      cell: ({ row }) => {
        const date = row.getValue("date") as string;
        return (
          <div className="text-sm">
            <div className="font-medium">{formatDate(date)}</div>
            <div className="text-gray-500">at {formatTime(date)}</div>
          </div>
        );
      },
    },
    {
      accessorKey: "duration",
      header: "Duration",
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue("duration") || "—"}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span className="px-3 py-1 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold">
          {row.getValue("status")}
        </span>
      ),
    },
  ];

  return (
    <SectionCard>
      <h2 className="text-xl text-black font-bold mb-6">Call Logs</h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-3">
        {[
          { label: "Total", value: callStats.total, icon: Phone, color: "blue" },
          { label: "Dialed", value: callStats.dialed, icon: PhoneOutgoing, color: "blue" },
          { label: "Received", value: callStats.received, icon: PhoneIncoming, color: "green" },
          { label: "Answered", value: callStats.answered, icon: Phone, color: "emerald" },
          { label: "Missed", value: callStats.missed, icon: PhoneMissed, color: "red" },
          { label: "Connected", value: callStats.connected, icon: Users, color: "purple" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="ringnex-card p-2 hover:shadow-xl transition-all duration-300 border-1  border-solid border-gray-200 rounded-3xl bg-white"
            style={{
              borderStyle:'solid'
            }}
          >
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl bg-${stat.color}-100`}>
                <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
              </div>
              <div>
                <p className="text-gray-600 text-xs font-semibold">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* DataTable with correct columns */}
      <DataTable columns={columns} data={callLogs} loading={false} searchPlaceholder="Search calls..." />
    </SectionCard>
  );
}