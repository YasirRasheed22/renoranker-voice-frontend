//@ts-nocheck
import React, { useEffect, useMemo, useRef, useState } from "react";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import { motion, AnimatePresence } from "framer-motion";
import api from "../api";
import {
  X,
  User,
  Phone,
  MapPin,
  DollarSign,
  Building,
  Calendar,
  Briefcase,
  CheckSquare,
  Plus,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { DateInput, DateTimeInput } from "./ui/AppDatePicker";

interface CallLeadSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName: string;
  customerNumber: string;
  contactInfo: { name?: string; address?: string } | null;
  fetchContactInfo: (number: string) => Promise<void>;
}

const minDateTime = new Date().toISOString().slice(0, 16);

const servicesList = [
  "Website Design & Development",
  "Mobile Application Development",
  "Full Stack Development Services",
  "Search Engine Optimization",
  "UI/UX Design And Animation",
  "Website Revamping",
  "Website Support & Maintenance",
  "Social Media Marketing (Paid)",
  "Local SEO/ Google My Business",
  "Pay Per Click (SEM)",
  "Social Media Management",
  "Email Marketing",
  "SMS Marketing",
  "Video Marketing",
  "App Store Optimization (ASO)",
  "CRM Software",
  "Calligraphy Course",
  "Calligraphy Workshop",
];

const currencies = [
  { value: "USD", label: "USD - US Dollar" },
  { value: "PKR", label: "PKR - Pakistani Rupee" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "AED", label: "AED - UAE Dirham" },
  { value: "SAR", label: "SAR - Saudi Riyal" },
];

const niches = [
  { value: "tech", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "ecommerce", label: "E-commerce" },
  { value: "education", label: "Education" },
  { value: "real_estate", label: "Real Estate" },
  { value: "other", label: "Other" },
];

const selectStyles = {
  control: (provided: any, state: any) => ({
    ...provided,
    border: "2px solid #e5e7eb",
    borderRadius: "16px",
    minHeight: "50px",
    boxShadow: state.isFocused ? "0 0 0 4px rgba(59,130,246,0.12)" : "none",
    padding: "4px 6px",
    "&:hover": {
      borderColor: "#d1d5db",
    },
  }),
  menu: (provided: any) => ({
    ...provided,
    borderRadius: "16px",
    overflow: "hidden",
    boxShadow: "0 20px 40px rgba(0,0,0,0.16)",
    zIndex: 999999,
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? "#2563eb"
      : state.isFocused
      ? "#eff6ff"
      : "#fff",
    color: state.isSelected ? "#fff" : "#111827",
    padding: "12px 16px",
    fontSize: "14px",
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: "#94a3b8",
    fontSize: "14px",
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: "#111827",
    fontSize: "14px",
  }),
  multiValue: (provided: any) => ({
    ...provided,
    backgroundColor: "#2563eb",
    borderRadius: "10px",
    color: "#fff",
  }),
  multiValueLabel: (provided: any) => ({
    ...provided,
    color: "#fff",
  }),
};

export default function CallLeadSaleModal({
  isOpen,
  onClose,
  customerName,
  customerNumber,
  contactInfo,
  fetchContactInfo,
}: CallLeadSaleModalProps) {
  const [type, setType] = useState<"sale" | "lead">("lead");

  const [clientName, setClientName] = useState(customerName || "");
  const [clientAddress, setClientAddress] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<any>(currencies[1]);
  const [paymentType, setPaymentType] = useState<"one-time" | "recurring">("one-time");
  const [billingDate, setBillingDate] = useState("");

  const [showBusinessDetails, setShowBusinessDetails] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [businessNiche, setBusinessNiche] = useState<any>(null);

  const [showTags, setShowTags] = useState(false);
  const [tags, setTags] = useState<any[]>([]);

  const [disposition, setDisposition] = useState<any>(null);
  const [nextFollowupDate, setNextFollowupDate] = useState("");
  const [alternatePhone, setAlternatePhone] = useState("");
  const [comments, setComments] = useState("");
  const [dispositions, setDispositions] = useState<any[]>([]);
  const [addToContacts, setAddToContacts] = useState(false);
  const fetchedContactForRef = useRef<string | null>(null);

  useEffect(() => {
    const fetchInfo = async () => {
      try {
        const res = await api.post("/voice/leads/phone", { phone: customerNumber });
        setAddToContacts(res.data?.isContact || false);

        if (res.data?.isContact) {
          setClientAddress(res.data?.contact?.addresses?.[0]?.address || "");
        }
      } catch (err) {
        console.error("Failed to fetch phone info", err);
      }
    };

    if (isOpen && customerNumber) {
      fetchInfo();
    }
  }, [customerNumber, isOpen]);

  useEffect(() => {
    const fetchDispositions = async () => {
      try {
        const res = await api.get("/voice/dispositions/all");
        setDispositions(
          (res.data || [])
            .filter((d: any) => d.status !== false)
            .sort((a: any, b: any) => a.sequence - b.sequence)
            .map((d: any) => ({
              value: d.id,
              label: d.name,
              color: d.color,
            }))
        );
      } catch (err) {
        console.error("Failed to load dispositions", err);
      }
    };

    fetchDispositions();
  }, []);

  useEffect(() => {
    if (!isOpen || !customerNumber) return;
  
    if (fetchedContactForRef.current === customerNumber) return;
  
    fetchedContactForRef.current = customerNumber;
    fetchContactInfo(customerNumber);
  }, [isOpen, customerNumber, fetchContactInfo]);

  useEffect(() => {
    if (contactInfo) {
      setClientName(contactInfo.name || customerName || "");
      if (contactInfo.address) {
        setClientAddress(contactInfo.address);
      }
    }
  }, [contactInfo, customerName]);


  useEffect(() => {
    if (!isOpen) {
      setType("lead");
      setClientName(customerName || "");
      setClientAddress("");
      setSelectedServices([]);
      setAmount("");
      setCurrency(currencies[1]);
      setPaymentType("one-time");
      setBillingDate("");
      setShowBusinessDetails(false);
      setBusinessName("");
      setBusinessAddress("");
      setBusinessDescription("");
      setBusinessNiche(null);
      setShowTags(false);
      setTags([]);
      setDisposition(null);
      setNextFollowupDate("");
      setAlternatePhone("");
      setComments("");
      setAddToContacts(false);
      fetchedContactForRef.current = null;
    }
  }, [isOpen, customerName]);

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleSubmit = async () => {
    try {
      if (type === "sale") {
        const payload = {
          type: "sale",
          client: {
            name: clientName,
            phone: customerNumber,
            address: clientAddress,
          },
          services: selectedServices,
          amount: Number(amount || 0),
          currency: currency?.value,
          paymentType,
          billingDate: paymentType === "recurring" ? billingDate : undefined,
          business: showBusinessDetails
            ? {
                name: businessName,
                address: businessAddress,
                description: businessDescription,
                niche: businessNiche?.value,
              }
            : undefined,
          tags: tags.map((t) => t.value),
        };

        await api.post("/voice/leads/sale", payload);
        toast.success("Sale created successfully");
      } else {
        const payload = {
          type: "lead",
          client: {
            name: clientName,
            phone: customerNumber,
            address: clientAddress,
          },
          dispositionId: disposition?.value || null,
          nextFollowupDate: nextFollowupDate || null,
          alternatePhone: alternatePhone || null,
          comments: comments || null,
          tags: tags.map((t) => t.value),
          addToContacts,
        };

        await api.post("/voice/leads/create", payload);
        toast.success("Lead created successfully");
      }

      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save. Please try again.");
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div style={styles.backdrop} onClick={onClose}>
        <motion.div
          style={styles.modal}
          initial={{ x: -60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -60, opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 180 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={styles.header}>
            <div style={styles.headerTitle}>
              {type === "sale" ? "Create Sale" : "Create Lead"}
            </div>
            <button onClick={onClose} style={styles.iconButton}>
              <X size={22} color="#374151" />
            </button>
          </div>

          <div style={styles.body}>
            <div style={styles.sectionGap}>
              <div style={styles.typeGrid}>
                <label
                  style={{
                    ...styles.typeCard,
                    ...(type === "lead" ? styles.typeCardLeadActive : {}),
                  }}
                >
                  <input
                    type="radio"
                    name="type"
                    checked={type === "lead"}
                    onChange={() => setType("lead")}
                    style={{ display: "none" }}
                  />
                  <div style={{ ...styles.typeIcon, background: "#22c55e" }}>
                    <Plus size={20} color="#fff" />
                  </div>
                  <div style={styles.typeText}>Create Lead</div>
                </label>

                <label
                  style={{
                    ...styles.typeCard,
                    ...(type === "sale" ? styles.typeCardSaleActive : {}),
                  }}
                >
                  <input
                    type="radio"
                    name="type"
                    checked={type === "sale"}
                    onChange={() => setType("sale")}
                    style={{ display: "none" }}
                  />
                  <div style={{ ...styles.typeIcon, background: "#2563eb" }}>
                    <DollarSign size={20} color="#fff" />
                  </div>
                  <div style={styles.typeText}>Create Sale</div>
                </label>
              </div>

              <div style={styles.card}>
                <div style={styles.sectionTitle}>
                  <User size={20} color="#111827" />
                  <span>Contact Information</span>
                </div>

                <div style={styles.formGrid}>
                  <Field
                    icon={<User size={18} color="#6b7280" />}
                    label="Full Name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                  />

                  <Field
                    icon={<Phone size={18} color="#6b7280" />}
                    label="Phone Number"
                    value={customerNumber}
                    disabled
                  />

                  <Field
                    icon={<MapPin size={18} color="#6b7280" />}
                    label="Address (Optional)"
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    full
                  />
                </div>

                <div style={styles.toggleRow}>
                  <span style={styles.toggleLabel}>Save to Contacts</span>
                  <button
                    type="button"
                    onClick={() => setAddToContacts(!addToContacts)}
                    style={{
                      ...styles.switchWrap,
                      background: addToContacts ? "#2563eb" : "#d1d5db",
                    }}
                  >
                    <span
                      style={{
                        ...styles.switchKnob,
                        transform: addToContacts
                          ? "translateX(24px)"
                          : "translateX(0px)",
                      }}
                    />
                  </button>
                </div>
              </div>

              {type === "sale" ? (
                <>
                  <div style={styles.card}>
                    <div style={styles.sectionTitle}>
                      <CheckSquare size={20} color="#7c3aed" />
                      <span>Services Sold</span>
                    </div>

                    <div style={styles.servicesGrid}>
                      {servicesList.map((service) => (
                        <label key={service} style={styles.serviceItem}>
                          <input
                            type="checkbox"
                            checked={selectedServices.includes(service)}
                            onChange={() => toggleService(service)}
                          />
                          <span style={styles.serviceText}>{service}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div style={styles.card}>
                    <label style={styles.inlineCheckLabel}>
                      <input
                        type="checkbox"
                        checked={showBusinessDetails}
                        onChange={(e) => setShowBusinessDetails(e.target.checked)}
                      />
                      <span>Add Business Details</span>
                    </label>

                    {showBusinessDetails ? (
                      <div style={{ marginTop: 18 }}>
                        <div style={styles.formGrid}>
                          <Field
                            icon={<Building size={18} color="#6b7280" />}
                            label="Business Name"
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                          />

                          <div style={{ minWidth: 0 }}>
                            <Select
                              options={niches}
                              value={businessNiche}
                              onChange={setBusinessNiche}
                              styles={selectStyles}
                              placeholder="Business Niche"
                              menuPosition="fixed"
                            />
                          </div>

                          <Field
                            icon={<MapPin size={18} color="#6b7280" />}
                            label="Business Address"
                            value={businessAddress}
                            onChange={(e) => setBusinessAddress(e.target.value)}
                            full
                          />

                          <TextAreaField
                            icon={<Briefcase size={18} color="#6b7280" />}
                            label="Business Description"
                            value={businessDescription}
                            onChange={(e) => setBusinessDescription(e.target.value)}
                            full
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div style={styles.card}>
                    <div style={styles.sectionTitle}>
                      <DollarSign size={20} color="#16a34a" />
                      <span>Payment Details</span>
                    </div>

                    <div style={styles.paymentGrid}>
                      <Field
                        icon={<DollarSign size={18} color="#6b7280" />}
                        label="Amount"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        type="number"
                      />

                      <div style={{ gridColumn: "span 2" }}>
                        <Select
                          options={currencies}
                          value={currency}
                          onChange={setCurrency}
                          styles={selectStyles}
                          placeholder="Select Currency"
                          menuPosition="fixed"
                        />
                      </div>
                    </div>

                    <div style={styles.radioRow}>
                      <label style={styles.radioLabel}>
                        <input
                          type="radio"
                          checked={paymentType === "one-time"}
                          onChange={() => setPaymentType("one-time")}
                        />
                        <span>One-Time Payment</span>
                      </label>

                      <label style={styles.radioLabel}>
                        <input
                          type="radio"
                          checked={paymentType === "recurring"}
                          onChange={() => setPaymentType("recurring")}
                        />
                        <span>Recurring</span>
                      </label>
                    </div>

                    {paymentType === "recurring" ? (
                      <div style={{ marginTop: 18, maxWidth: 280 }}>
                        <DateInput
                          value={billingDate}
                          onChange={(val) => setBillingDate(val)}
                          style={{ width: "100%" }}
                        />
                      </div>
                    ) : null}
                  </div>

                  <div style={styles.card}>
                    <label style={styles.inlineCheckLabel}>
                      <input
                        type="checkbox"
                        checked={showTags}
                        onChange={(e) => setShowTags(e.target.checked)}
                      />
                      <span>Add Tags</span>
                    </label>

                    {showTags ? (
                      <div style={{ marginTop: 18 }}>
                        <CreatableSelect
                          isMulti
                          value={tags}
                          onChange={setTags as any}
                          styles={selectStyles}
                          placeholder="Type tag and press Enter..."
                          menuPosition="fixed"
                        />
                      </div>
                    ) : null}
                  </div>
                </>
              ) : (
                <div style={styles.card}>
                  <div style={styles.sectionTitle}>
                    <Plus size={20} color="#16a34a" />
                    <span>Lead Details</span>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.blockLabel}>Lead Disposition</label>
                    <Select
                      options={dispositions}
                      value={disposition}
                      onChange={setDisposition}
                      styles={selectStyles}
                      placeholder="Select disposition"
                      menuPosition="fixed"
                    />
                  </div>

                  <div style={styles.formGrid}>
                    <DateTimeInput
                      value={nextFollowupDate}
                      onChange={(val) => setNextFollowupDate(val)}
                      min={minDateTime}
                    />

                    <Field
                      icon={<Phone size={18} color="#6b7280" />}
                      label="Alternate Phone (Optional)"
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      full
                    />
                  </div>

                  <div style={{ marginTop: 18 }}>
                    <CreatableSelect
                      isMulti
                      value={tags}
                      onChange={setTags as any}
                      styles={selectStyles}
                      placeholder="Add relevant tags..."
                      menuPosition="fixed"
                    />
                  </div>

                  <div style={{ marginTop: 18 }}>
                    <TextAreaField
                      label="Comments / Notes"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={styles.footer}>
            <button onClick={onClose} style={styles.cancelButton}>
              Cancel
            </button>

            <button
              onClick={handleSubmit}
              style={{
                ...styles.submitButton,
                background: type === "sale" ? "#2563eb" : "#16a34a",
              }}
            >
              <Plus size={18} color="#fff" />
              <span>{type === "sale" ? "Create Sale" : "Create Lead"}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

function Field({
  icon,
  label,
  value,
  onChange,
  type = "text",
  disabled = false,
  full = false,
  min,
}: any) {
  return (
    <div style={{ ...(full ? { gridColumn: "1 / -1" } : {}), minWidth: 0 }}>
      <div style={styles.fieldWrap}>
        {icon ? <div style={styles.fieldIcon}>{icon}</div> : null}
        <input
          style={{
            ...styles.input,
            ...(disabled ? styles.inputDisabled : {}),
            paddingLeft: icon ? 44 : 14,
          }}
          type={type}
          value={value}
          onChange={onChange}
          disabled={disabled}
          min={min}
        />
        <label style={{ ...styles.inputLabel, left: icon ? 42 : 14 }}>
          {label}
        </label>
      </div>
    </div>
  );
}

function TextAreaField({
  icon,
  label,
  value,
  onChange,
  full = false,
}: any) {
  return (
    <div style={{ ...(full ? { gridColumn: "1 / -1" } : {}), minWidth: 0 }}>
      <div style={styles.fieldWrap}>
        {icon ? <div style={styles.textareaIcon}>{icon}</div> : null}
        <textarea
          rows={5}
          style={{
            ...styles.textarea,
            paddingLeft: icon ? 44 : 14,
          }}
          value={value}
          onChange={onChange}
        />
        <label style={{ ...styles.inputLabel, left: icon ? 42 : 14 }}>
          {label}
        </label>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 9998,
    background: "rgba(0,0,0,0.55)",
    backdropFilter: "blur(6px)",
    display: "flex",
    justifyContent: "flex-start",
    alignItems: "stretch",
  },
  modal: {
    width: "100%",
    maxWidth: 780,
    height: "100vh",
    background: "#f9fafb",
    boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  header: {
    height: 72,
    background: "#ffffff",
    borderBottom: "1px solid #e5e7eb",
    padding: "0 18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 800,
    color: "#111827",
  },
  iconButton: {
    border: "none",
    background: "transparent",
    width: 40,
    height: 40,
    borderRadius: 999,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    overflowY: "auto",
    padding: 18,
  },
  sectionGap: {
    display: "flex",
    flexDirection: "column",
    gap: 18,
  },
  typeGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 14,
  },
  typeCard: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: 16,
    background: "#ffffff",
    border: "2px solid #e5e7eb",
    borderRadius: 18,
    cursor: "pointer",
  },
  typeCardLeadActive: {
    border: "2px solid #22c55e",
    background: "#f0fdf4",
  },
  typeCardSaleActive: {
    border: "2px solid #2563eb",
    background: "#eff6ff",
  },
  typeIcon: {
    width: 46,
    height: 46,
    borderRadius: 999,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  typeText: {
    fontSize: 18,
    fontWeight: 700,
    color: "#111827",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: 24,
    padding: 20,
    boxShadow: "0 4px 14px rgba(0,0,0,0.05)",
  },
  sectionTitle: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    fontSize: 22,
    fontWeight: 800,
    color: "#111827",
    marginBottom: 18,
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 18,
  },
  paymentGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    gap: 18,
    marginBottom: 18,
  },
  servicesGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
  },
  serviceItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    background: "#f9fafb",
    borderRadius: 14,
    padding: 12,
    cursor: "pointer",
  },
  serviceText: {
    fontSize: 14,
    color: "#111827",
    lineHeight: 1.3,
  },
  fieldWrap: {
    position: "relative",
  },
  fieldIcon: {
    position: "absolute",
    left: 14,
    top: 16,
    zIndex: 2,
  },
  textareaIcon: {
    position: "absolute",
    left: 14,
    top: 16,
    zIndex: 2,
  },
  input: {
    width: "100%",
    height: 54,
    borderRadius: 16,
    border: "2px solid #e5e7eb",
    outline: "none",
    padding: "18px 14px 0 14px",
    fontSize: 14,
    color: "#111827",
    boxSizing: "border-box",
    background: "#fff",
  },
  inputDisabled: {
    background: "#f3f4f6",
    cursor: "not-allowed",
  },
  textarea: {
    width: "100%",
    borderRadius: 16,
    border: "2px solid #e5e7eb",
    outline: "none",
    padding: "18px 14px 14px 14px",
    fontSize: 14,
    color: "#111827",
    boxSizing: "border-box",
    resize: "vertical",
    background: "#fff",
    minHeight: 120,
  },
  inputLabel: {
    position: "absolute",
    top: 8,
    fontSize: 12,
    color: "#6b7280",
    pointerEvents: "none",
    background: "#fff",
    padding: "0 4px",
  },
  toggleRow: {
    marginTop: 18,
    background: "#f9fafb",
    borderRadius: 16,
    padding: "14px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: 600,
    color: "#374151",
  },
  switchWrap: {
    width: 52,
    height: 28,
    borderRadius: 999,
    border: "none",
    padding: 2,
    cursor: "pointer",
    transition: "all 0.2s ease",
    position: "relative",
  },
  switchKnob: {
    width: 24,
    height: 24,
    borderRadius: 999,
    background: "#fff",
    display: "block",
    transition: "all 0.2s ease",
  },
  inlineCheckLabel: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    fontSize: 16,
    fontWeight: 600,
    color: "#111827",
    cursor: "pointer",
  },
  radioRow: {
    display: "flex",
    gap: 24,
    alignItems: "center",
    marginTop: 8,
  },
  radioLabel: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 15,
    color: "#111827",
    cursor: "pointer",
  },
  fieldBlock: {
    marginBottom: 18,
  },
  blockLabel: {
    display: "block",
    marginBottom: 10,
    fontSize: 15,
    fontWeight: 700,
    color: "#111827",
  },
  footer: {
    background: "#ffffff",
    borderTop: "1px solid #e5e7eb",
    padding: 16,
    display: "flex",
    gap: 12,
    flexShrink: 0,
  },
  cancelButton: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    border: "2px solid #d1d5db",
    background: "#fff",
    color: "#111827",
    fontWeight: 700,
    fontSize: 16,
    cursor: "pointer",
  },
  submitButton: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    border: "none",
    color: "#fff",
    fontWeight: 800,
    fontSize: 16,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    boxShadow: "0 10px 20px rgba(0,0,0,0.12)",
  },
};