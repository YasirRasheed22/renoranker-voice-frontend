// src/pages/DNC.tsx
//@ts-nocheck
import React, { useState, useEffect } from "react";
import DataTable from "../../components/shared/DataTable";
import type { ColumnDef } from "@tanstack/react-table";
import api from "../../api";
import { PhoneOff, Trash2 } from "lucide-react";

interface DNCEntry {
  number: string;
  addedDate: string;
}

export default function DNC() {
  const [dncList, setDncList] = useState<DNCEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNumber, setNewNumber] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchDncList = async () => {
    setLoading(true);
    try {
      const res = await api.get("/voice/dnc");
      setDncList(res.data.dnc || []); // Assuming response has { list: [...] }
    } catch (err) {
      console.error("Failed to load DNC list", err);
      setError("Failed to load DNC list. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDncList();
  }, []);

  const handleAddNumber = async () => {
    if (!newNumber.trim()) {
      setError("Please enter a valid phone number.");
      return;
    }
    try {
      await api.post("/voice/dnc", { number: newNumber });
      setNewNumber("");
      setError(null);
      fetchDncList(); // Refresh the list
    } catch (err) {
      console.error("Failed to add number", err);
      setError("Failed to add number. Please try again.");
    }
  };

  const handleRemoveNumber = async (id: number) => {
    try {
      await api.delete(`/voice/dnc/${id}`);
      fetchDncList(); // Refresh the list
    } catch (err) {
      console.error("Failed to remove number", err);
      setError("Failed to remove number. Please try again.");
    }
  };

  const columns: ColumnDef<DNCEntry>[] = [
    {
      accessorKey: "number",
      header: "Phone Number",
    },
    {
      accessorKey: "markedAt",
      header: "Added Date",
      cell: ({ row }) => (
        <div className="text-gray-500 text-sm">
          {new Date(row.original.markedAt).toLocaleString()}
        </div>
      ),
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <button
          className="ringnex-btn-secondary px-3 py-1 text-sm flex items-center gap-2"
          onClick={() => handleRemoveNumber(row.original.id)}
        >
          <Trash2 className="w-4 h-4 text-red-500" />
          Remove
        </button>
      ),
    },
  ];

  return (
    <div className="ringnex-page">
      <h4 className="ringnex-title mb-6">Do Not Call (DNC) List</h4>
      <p className="mb-6 text-black"  >All numbers in this list are restricted from outbound calling by any agent.</p>

      {/* Add New Number Section */}
      <div className="ringnex-card p-4 mb-6 rounded-3xl border-2 shadow-xl bg-white mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1 space-y-2 w-full sm:w-auto">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Add New Number
            </label>
            <input
              type="text"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="+1234567890"
              className="ringnex-input text-sm py-2 px-4 border rounded-xl w-full focus:border-blue-400 focus:outline-none"
            />
          </div>
          <button
            onClick={handleAddNumber}
            className="ringnex-btn-primary bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-3 rounded-xl shadow-lg transition flex items-center gap-2 text-lg mt-4 sm:mt-0"
          >
            <PhoneOff className="w-5 h-5" />
            Add to DNC
          </button>
        </div>
        {error && <p className="text-red-600 mt-2 text-sm">{error}</p>}
      </div>

      {/* DNC List Table */}
      <DataTable
        columns={columns}
        data={dncList}
        loading={loading}
        searchPlaceholder="Search numbers..."
      />

  
    </div>
  );
}