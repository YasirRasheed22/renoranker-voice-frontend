//@ts-nocheck
// src/components/agent/PermissionsTab.tsx
import React, { useState } from "react";
import toast from "react-hot-toast";
import { Edit2, Save, X, Globe, Mail, Lock, User } from "lucide-react";
import api from "../../api";
import SectionCard from "../shared/SectionCard";

interface Privileges {
  transcription: boolean;
  transfer: boolean;
  recording: boolean;
  loginIp: boolean;
  loginIpAddress?: string;
  mms: boolean;
  twoFA: boolean;
  endCallPop: boolean;
  emailPrivilege: boolean;
  additionalEmail?: string;
}

interface SmtpConfig {
  host: string;
  port: string | number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

interface PermissionsTabProps {
  agentId: string;
  initialPrivileges: Privileges | null | undefined;
  initialSmtp?: SmtpConfig | null;   // ← NEW: initial SMTP data from backend
  onUpdate?: () => void;
}

export default function PermissionsTab({
  agentId,
  initialPrivileges,
  initialSmtp,   // ← NEW prop
  onUpdate,
}: PermissionsTabProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const defaultPrivileges: Privileges = {
    transcription: false,
    transfer: false,
    recording: false,
    loginIp: false,
    loginIpAddress: "",
    mms: false,
    twoFA: false,
    endCallPop: false,
    emailPrivilege: false,
    additionalEmail: "",
  };

  const defaultSmtp: SmtpConfig = {
    host: "",
    port: "",
    secure: true, // default SSL
    username: "",
    password: "",
    fromName: "",
    fromEmail: "",
  };

  const [privileges, setPrivileges] = useState<Privileges>(
    initialPrivileges || defaultPrivileges
  );

  const [smtp, setSmtp] = useState<SmtpConfig>(
    initialSmtp || defaultSmtp
  );

  const handlePrivilegeChange = (key: keyof Privileges, value: boolean | string) => {
    setPrivileges(prev => ({ ...prev, [key]: value }));
  };

  const handleSmtpChange = (key: keyof SmtpConfig, value: string | boolean) => {
    setSmtp(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    // Validation for privileges
    if (privileges.loginIp && !privileges.loginIpAddress?.trim()) {
      toast.error("Please enter Login IP Address");
      return;
    }
 
  

    // SMTP validation (only if emailPrivilege is enabled)
    if (privileges.emailPrivilege) {
      const requiredSmtpFields = ["host", "port", "username", "password", "fromName", "fromEmail"];
      for (const field of requiredSmtpFields) {
        const value = smtp[field as keyof SmtpConfig];
        if (!value || (typeof value === "string" && value.trim() === "")) {
          toast.error(`SMTP ${field} is required when Email is enabled`);
          return;
        }
      }
      const portNum = Number(smtp.port);
      if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
        toast.error("SMTP Port must be between 1 and 65535");
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        privileges: {
          ...privileges,
          loginIpAddress: privileges.loginIp ? privileges.loginIpAddress : null,
          additionalEmail: privileges.emailPrivilege ? privileges.additionalEmail : null,
        },
        smtp: privileges.emailPrivilege ? smtp : undefined,  // ← SMTP sirf tab bhejo jab emailPrivilege true ho
      };

      await api.put(`/auth/privilages/update/${agentId}`, payload);

      toast.success("Privileges updated successfully");
      setIsEditing(false);
      onUpdate?.();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update privileges");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SectionCard>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-black">Agent Privileges</h2>
          <button
            onClick={isEditing ? handleSave : () => setIsEditing(true)}
            disabled={loading}
            className={`ringnex-btn-primary px-6 py-3 flex items-center gap-3 rounded-2xl shadow-lg hover:shadow-xl transition-all ${
              loading ? "opacity-70 cursor-not-allowed" : "hover:scale-105"
            }`}
          >
            {loading ? (
              <>Saving...</>
            ) : isEditing ? (
              <>
                <Save className="w-5 h-5" />
                Save Changes
              </>
            ) : (
              <>
                <Edit2 className="w-5 h-5" />
                Edit Privileges
              </>
            )}
          </button>
        </div>

        {/* Privileges Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* ... sab purane checkboxes same raheinge ... */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
          <span className="text-lg font-medium text-gray-700">Transcription</span>
          <input
            type="checkbox"
            checked={privileges.transcription}
            onChange={(e) => handlePrivilegeChange("transcription", e.target.checked)}
            disabled={!isEditing}
            className="ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
          />
        </div>

        {/* Transfer */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
          <span className="text-lg font-medium text-gray-700">Call Transfer</span>
          <input
            type="checkbox"
            checked={privileges.transfer}
            onChange={(e) => handlePrivilegeChange("transfer", e.target.checked)}
            disabled={!isEditing}
            className="ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
          />
        </div>

        {/* Recording */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
          <span className="text-lg font-medium text-gray-700">Call Recording</span>
          <input
            type="checkbox"
            checked={privileges.recording}
            onChange={(e) => handlePrivilegeChange("recording", e.target.checked)}
            disabled={!isEditing}
            className=" ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
          />
        </div>

        {/* Login IP */}
        <div className="p-3 bg-gray-50 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-lg font-medium text-gray-700">Restrict Login by IP</span>
            <input
              type="checkbox"
              checked={privileges.loginIp}
              onChange={(e) => handlePrivilegeChange("loginIp", e.target.checked)}
              disabled={!isEditing}
              className="ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
            />
          </div>
          {privileges.loginIp && (
            <input
              type="text"
              value={privileges.loginIpAddress || ""}
              onChange={(e) => handleChange("loginIpAddress", e.target.value)}
              disabled={!isEditing}
              placeholder="e.g., 192.168.1.100"
              className="ringnex-input mt-2 w-full px-4 py-3 rounded-xl"
            />
          )}
        </div>

        {/* MMS */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
          <span className="text-lg font-medium text-gray-700">MMS Support</span>
          <input
            type="checkbox"
            checked={privileges.mms}
            onChange={(e) => handlePrivilegeChange("mms", e.target.checked)}
            disabled={!isEditing}
            className="ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
          />
        </div>

        {/* 2FA */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
          <span className="text-lg font-medium text-gray-700">Two-Factor Authentication</span>
          <input
            type="checkbox"
            checked={privileges.twoFA}
            onChange={(e) => handlePrivilegeChange("twoFA", e.target.checked)}
            disabled={!isEditing}
            className="ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
          />
        </div>

        {/* End Call Pop */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
          <span className="text-lg font-medium text-gray-700">End Call Popup</span>
          <input
            type="checkbox"
            checked={privileges.endCallPop}
            onChange={(e) => handlePrivilegeChange("endCallPop", e.target.checked)}
            disabled={!isEditing}
            className="ringnex-checkbox   w-6 h-6 accent-blue-600 rounded cursor-pointer"
          />
        </div>

        {/* Email Privilege */}
        <div className="p-3 bg-gray-50 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-lg font-medium text-gray-700">Email</span>
            <input
              type="checkbox"
              checked={privileges.emailPrivilege}
              onChange={(e) => handlePrivilegeChange("emailPrivilege", e.target.checked)}
              disabled={!isEditing}
              className="ringnex-checkbox w-6 h-6 accent-blue-600 rounded cursor-pointer"
            />
          </div>
         
        </div>
          {/* Email Privilege */}
          <div className="p-3 bg-gray-50 rounded-2xl space-y-3">
           

            {/* SMTP Fields – Show only if emailPrivilege is true */}
            {privileges.emailPrivilege && (
              <div className="mt-4 pt-4 border-t border-gray-200 space-y-4">
                <h4 className="text-md font-semibold text-black">SMTP Configuration</h4>

                <div className="grid grid-cols-1 gap-4">
                  {/* Host */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">SMTP Host</label>
                    <input
                      type="text"
                      value={smtp.host}
                      onChange={(e) => handleSmtpChange("host", e.target.value)}
                      disabled={!isEditing}
                      placeholder="smtp.gmail.com"
                      className="ringnex-input w-full px-4 py-2 rounded-xl"
                    />
                  </div>

                  {/* Port & Secure */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Port</label>
                      <input
                        type="number"
                        value={smtp.port}
                        onChange={(e) => handleSmtpChange("port", e.target.value)}
                        disabled={!isEditing}
                        placeholder="587 or 465"
                        className="ringnex-input w-full px-4 py-2 rounded-xl"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={smtp.secure}
                          onChange={(e) => handleSmtpChange("secure", e.target.checked)}
                          disabled={!isEditing}
                          className="ringnex-checkbox accent-blue-600"
                        />
                        <span className="text-sm text-gray-700">Secure (SSL/TLS)</span>
                      </label>
                    </div>
                  </div>

                  {/* Username */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Username</label>
                    <input
                      type="text"
                      value={smtp.username}
                      onChange={(e) => handleSmtpChange("username", e.target.value)}
                      disabled={!isEditing}
                      placeholder="your@email.com"
                      className="ringnex-input w-full px-4 py-2 rounded-xl"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Password</label>
                    <input
                      type="password"
                      value={smtp.password}
                      onChange={(e) => handleSmtpChange("password", e.target.value)}
                      disabled={!isEditing}
                      placeholder="••••••••"
                      className="ringnex-input w-full px-4 py-2 rounded-xl"
                    />
                  </div>

                  {/* From Name */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">From Name</label>
                    <input
                      type="text"
                      value={smtp.fromName}
                      onChange={(e) => handleSmtpChange("fromName", e.target.value)}
                      disabled={!isEditing}
                      placeholder="Ringnex Support"
                      className="ringnex-input w-full px-4 py-2 rounded-xl"
                    />
                  </div>

                  {/* From Email */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">From Email</label>
                    <input
                      type="email"
                      value={smtp.fromEmail}
                      onChange={(e) => handleSmtpChange("fromEmail", e.target.value)}
                      disabled={!isEditing}
                      placeholder="support@yourdomain.com"
                      className="ringnex-input w-full px-4 py-2 rounded-xl"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cancel Button */}
        {isEditing && (
          <div className="flex justify-end mt-3">
            <button
              onClick={() => {
                setIsEditing(false);
                // Reset to initial values
                setPrivileges(initialPrivileges || defaultPrivileges);
                setSmtp(initialSmtp || defaultSmtp);
              }}
              className="ringnex-btn-secondary px-6 py-3 flex items-center gap-3 rounded-2xl"
            >
              <X className="w-5 h-5" />
              Cancel
            </button>
          </div>
        )}
      </div>
    </SectionCard>
  );
}