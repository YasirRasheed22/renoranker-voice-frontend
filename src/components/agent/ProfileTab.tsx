// components/agent/ProfileTab.tsx
// @ts-nocheck
import React, { useState } from "react";
import SectionCard from "../shared/SectionCard";
import { User, Mail, Phone, Shield } from "lucide-react";
import api from "../../api";
import { toast } from "react-hot-toast";

export default function ProfileTab({ agent }) {
  const [formData, setFormData] = useState({
    name: agent?.name,
    email: agent?.email,
    phoneNumber: agent?.phoneNumber,
    role: agent?.role,
  });

  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = () => {
    setSaving(true);
    api.patch(`/voice/single/agents/${agent.id}`, {
      name: formData.name,
      email: formData.email,
      phoneNumber: formData.phoneNumber,
      role: formData.role
    })
      .then(res => {
        if (res.data.success) {
          console.log(res.data.agent)
          toast.success("Information saved successfully")
          // Optional: refresh page or update
        } else {
          alert(res.data.message);
        }
        setSaving(false);
      })
      .catch(() => {
        toast.error("Error while updating saved successfully")
        setSaving(false);
      });
  };

  return (
    <SectionCard>
      <h2 className="text-xl font-bold mb-6 text-black">Profile Information</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="input-group">
          <User className="input-icon" />
          <input className="text-black" name="name" value={formData?.name} onChange={handleChange} placeholder=" " />
          <label>Full Name</label>
        </div>
        <div className="input-group">
          <Mail className="input-icon" />
          <input className="text-black" name="email" value={formData.email} onChange={handleChange} placeholder=" " />
          <label>Email</label>
        </div>
        <div className="input-group">
          <Phone className="input-icon" />
          <input className="text-black" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} placeholder=" " />
          <label>Phone Number</label>
        </div>
        {/* <div className="input-group">
          <Shield className="input-icon" />
          <select className="text-black" name="role" value={formData.role} onChange={handleChange}>
            <option value="AGENT">Agent</option>
            <option value="SUPERVISOR">Supervisor</option>
            <option value="ADMIN">Admin</option>
          </select>
          <label>Role</label>
        </div> */}
      </div>
     <div>
     <button className="ringnex-btn-primary mt-5" onClick={handleSave} disabled={saving}>
        {saving ? "Saving..." : "Save Changes"}
      </button>
     </div>
    </SectionCard>
  );
}