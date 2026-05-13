// src/pages/AgentDetailPage.tsx
// @ts-nocheck

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";



import {
  User,
  ListTree,
  Headphones,
  Users,
  Settings,
  KeyRound,
  Activity,
  Key,
  ArrowLeft,
} from "lucide-react";

import ProfileTab from "../../components/agent/ProfileTab";
import CallLogsTab from "../../components/agent/CallLogsTab";
import QueueAssignmentTab from "../../components/agent/QueueAssignmentTab";
import TeamAssignmentTab from "../../components/agent/TeamAssignmentTab";
import PermissionsTab from "../../components/agent/PermissionsTab";
import SipDevicesTab from "../../components/agent/SipDevicesTab";
import LiveActivityTab from "../../components/agent/LiveActivityTab";
import api from "../../api";
import { Toaster } from "react-hot-toast";

export default function AgentDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [agent] = useState();

  const tabs = [
    { key: "profile", label: "Profile", icon: User },
    { key: "callLogs", label: "Call Logs", icon: ListTree },
    { key: "permissions", label: "Permissions", icon: Key }, // ← New Tab
  ];

  const [activeTab, setActiveTab] = useState("profile");
  useEffect(() => {
    api.get(`/voice/single/agents/${id}`)
      .then(res => {
        if (res.data.success) {
          setData(res.data);
        } else {
          setError(res.message);
        }
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);
  const renderTab = () => {
    switch (activeTab) {
      case "profile": return <ProfileTab agent={data?.agent} />;
      case "callLogs": return <CallLogsTab callStats={data?.callStats} callLogs={data?.callLogs} agentId={id} data={data}/>;
      case "permissions":
      return (
        <PermissionsTab 
          agentId={id!} 
          initialPrivileges={data?.agent?.agentPrivilege || null}
          initialSmtp={data?.agent?.agentSmtp || null}   // ← NEW
          onUpdate={() => {
            // Optional: refetch data if needed
            // Or just show toast that it's updated
          }}
        />
      );
      
    }
  };

  return (
    <div className="ringnex-page">

      {/* Header */}
      <div className="ringnex-page-header">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/admin/agents")}
            className="p-3 bg-gray-100 rounded-xl hover:bg-gray-200"
          >
            <ArrowLeft className="w-6 h-6 text-gray-600" />
          </button>

          <h1 className="ringnex-title">{data?.agent?.name || 'Loading....'}</h1>
        </div>
        <p className="text-gray-600 mt-1">Manage settings for this agent</p>
      </div>
      {/* Tabs */}
      <div className="ringnex-card p-2 rounded-3xl shadow bg-white mb-6">
        <div className="ringnex-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`ringnex-tab ${
                activeTab === tab.key ? "ringnex-tab-active" : ""
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Render Selected Tab */}
      {
        data &&
      renderTab()
      }
      <Toaster/>
    </div>
  );
}
