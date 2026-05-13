// @ts-nocheck
// src/components/LoginForm.tsx
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Mail, Lock, LogIn, Loader2, Shield, ArrowLeft, Eye, EyeOff, Layers } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import api from "../api";
import { motion, AnimatePresence } from "framer-motion";

type AuthStep = "PASSWORD" | "SETUP_2FA" | "VERIFY_2FA";

/* ── tokens ── */
const P  = "#5B5BD6";
const PH = "#4747C2";
const PT = "rgba(91,91,214,0.10)";

export default function LoginForm() {
  const { logout, refetchUser } = useAuth();
  const [authStep, setAuthStep] = useState<AuthStep>("PASSWORD");
  const [qrCode, setQrCode]     = useState<string | null>(null);

  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp]                   = useState("");
  const [loading, setLoading]           = useState(false);
  const [tempToken, setTempToken]       = useState<string | null>(null);
  const [rememberMe, setRememberMe]     = useState(true);
  const navigate = useNavigate();

  /* ── remember me ── */
  useEffect(() => {
    const saved = localStorage.getItem("remember_login");
    if (saved) {
      const { email, password } = JSON.parse(saved);
      setEmail(email || "");
      setPassword(password || "");
      setRememberMe(true);
    }
  }, []);

  const getPublicIP = async (): Promise<string | null> => {
    try {
      const res = await fetch("https://api.ipify.org?format=json");
      return (await res.json()).ip;
    } catch { return null; }
  };

  const handlePostLogin = async (user: any) => {
    const privileges = user.agentPrivilege;
    if (privileges?.loginIp) {
      const currentIP = await getPublicIP();
      if (!currentIP) { toast.error("Unable to detect your IP. Please try again."); logout(navigate); return false; }
      if (currentIP !== privileges.loginIpAddress) { toast.error("Login restricted to a specific IP address."); localStorage.clear(); setLoading(false); logout(navigate); return false; }
    }
    return true;
  };

  const saveRemember = () => {
    if (rememberMe) localStorage.setItem("remember_login", JSON.stringify({ email, password }));
    else localStorage.removeItem("remember_login");
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      const { token, user, requires2FA, requires2FASetup, qrCode } = res.data;
      const ok = await handlePostLogin(user);
      if (!ok) return;

      if (requires2FASetup) { setTempToken(token); setQrCode(qrCode); setAuthStep("SETUP_2FA"); setLoading(false); return; }
      if (requires2FA)      { setTempToken(token); setAuthStep("VERIFY_2FA"); setLoading(false); return; }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      saveRemember();
      await refetchUser();
      navigate("/", { replace: true });
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Invalid credentials");
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) { toast.error("Enter a valid 6-digit code"); return; }
    setLoading(true);
    try {
      const res = await api.post("/auth/verify-google-otp", { code: otp }, { headers: { Authorization: `Bearer ${tempToken}` } });
      const { token, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      saveRemember();
      toast.success("Login successful!");
      await refetchUser();
      navigate("/", { replace: true });
    } catch { toast.error("Invalid or expired code"); }
    finally { setLoading(false); }
  };

  const backToPassword = () => { setAuthStep("PASSWORD"); setOtp(""); setLoading(false); };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(145deg,#f0f0ff 0%,#f8f8ff 40%,#eef2ff 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px 16px",
      fontFamily: "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
      position: "relative", overflow: "hidden",
    }}>
      {/* ── background blobs ── */}
      <BgBlobs />

      <div style={{ position: "relative", zIndex: 2, width: "100%", maxWidth: 460 }}>
        {/* ── logo + title ── */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <AppLogo />
          <h1 style={{ margin: "14px 0 0", fontSize: 30, fontWeight: 800, color: "#0D0D12", letterSpacing: "-0.04em" }}>
            Welcome back
          </h1>
          <p style={{ margin: "8px 0 0", fontSize: 14, color: "#6B7280", lineHeight: 1.6 }}>
            Sign in to your <strong style={{ color: P }}>My AIO</strong> workspace
          </p>
        </div>

        {/* ── card ── */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          style={{
            background: "#fff",
            borderRadius: 24,
            boxShadow: "0 8px 48px rgba(91,91,214,0.13), 0 2px 8px rgba(0,0,0,0.06)",
            border: "1px solid rgba(91,91,214,0.10)",
            overflow: "hidden",
          }}
        >
          {/* top accent */}
          <div style={{ height: 4, background: `linear-gradient(90deg,${P},#818CF8,${P})`, backgroundSize: "200% 100%", animation: "shimmer 3s linear infinite" }} />

          {/* badge row */}
          <div style={{ padding: "18px 24px 14px", borderBottom: "1px solid rgba(0,0,0,0.05)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 7, background: PT, border: `1px solid rgba(91,91,214,0.18)`, borderRadius: 9999, padding: "5px 12px", fontSize: 12, fontWeight: 700, color: P }}>
              <Shield size={13} />
              Secure Sign In
            </div>
            <span style={{ fontSize: 11.5, color: "#9E9EAD", fontWeight: 500 }}>My AIO Platform</span>
          </div>

          <AnimatePresence mode="wait">
            {authStep === "PASSWORD" ? (
              <motion.form
                key="password"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.18 }}
                onSubmit={handlePasswordSubmit}
                style={{ padding: "24px 24px 0" }}
              >
                <Field label="Email Address">
                  <IconInput
                    icon={<Mail size={16} color="#9E9EAD" />}
                    type="email" required autoFocus
                    placeholder="you@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </Field>

                <Field label="Password" style={{ marginTop: 16 }}>
                  <IconInput
                    icon={<Lock size={16} color="#9E9EAD" />}
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    rightEl={
                      <button type="button" onClick={() => setShowPassword(v => !v)}
                        style={{ background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", color: "#9E9EAD" }}>
                        {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                    }
                  />
                </Field>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14, marginBottom: 20 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "#4B4B5A", fontWeight: 500, userSelect: "none" }}>
                    <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)}
                      style={{ accentColor: P, width: 15, height: 15 }} />
                    Remember me
                  </label>
                  <button type="button" onClick={() => navigate("/forgot-password")}
                    style={{ background: "none", border: "none", padding: 0, color: P, fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                    Forgot password?
                  </button>
                </div>

                <PrimaryBtn type="submit" loading={loading} icon={<LogIn size={16} />} label="Sign In" loadingLabel="Signing in…" />

                <div style={{ height: 24 }} />
              </motion.form>
            ) : (
              <motion.div
                key="otp"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                style={{ padding: "24px 24px 0" }}
              >
                {/* 2FA header */}
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  <div style={{ width: 60, height: 60, borderRadius: "50%", background: "rgba(22,163,74,0.08)", border: "1.5px solid rgba(22,163,74,0.20)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                    <Shield size={26} color="#16A34A" />
                  </div>
                  <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#0D0D12", letterSpacing: "-0.02em" }}>Two-Factor Auth</h3>
                  <p style={{ margin: "8px 0 0", fontSize: 13.5, color: "#6B7280", lineHeight: 1.6 }}>
                    {authStep === "SETUP_2FA"
                      ? "Scan the QR with Google Authenticator, then enter the 6-digit code"
                      : "Enter the 6-digit code from your Authenticator app"}
                  </p>
                </div>

                {authStep === "SETUP_2FA" && qrCode && (
                  <div style={{ textAlign: "center", marginBottom: 18, padding: 16, background: "#FAFAFA", border: "1px solid rgba(0,0,0,0.07)", borderRadius: 16 }}>
                    <img src={qrCode} alt="QR Code" style={{ width: 180, height: 180, objectFit: "contain", margin: "0 auto", display: "block" }} />
                  </div>
                )}

                <form onSubmit={handleOtpSubmit}>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "center", marginBottom: 10 }}>
                    Verification Code
                  </label>
                  <OtpInput value={otp} onChange={setOtp} />

                  <div style={{ marginTop: 18 }}>
                    <PrimaryBtn type="submit" loading={loading} disabled={otp.length !== 6} label="Verify & Sign In" loadingLabel="Verifying…" />
                  </div>
                </form>

                <button onClick={backToPassword}
                  style={{ width: "100%", background: "none", border: "none", color: "#9E9EAD", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "14px 0", fontFamily: "inherit" }}>
                  <ArrowLeft size={14} /> Back to password login
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* footer */}
          <div style={{ padding: "14px 24px", background: "#FAFAFA", borderTop: "1px solid rgba(0,0,0,0.05)", textAlign: "center", fontSize: 12.5, color: "#9E9EAD" }}>
            Don't have an account?{" "}
            <span style={{ color: P, fontWeight: 600 }}>Contact your administrator</span>
          </div>
        </motion.div>

        <p style={{ textAlign: "center", marginTop: 20, color: "#C4C4D0", fontSize: 12 }}>
          © {new Date().getFullYear()} My AIO · All rights reserved
        </p>
      </div>

      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "'Inter',sans-serif", borderRadius: 12, fontSize: 13.5 } }} />

      <style>{`
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   Shared sub-components
   ══════════════════════════════════════════════════════ */

function AppLogo() {
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 68, height: 68, borderRadius: 22,
      background: "linear-gradient(135deg,#5B5BD6,#818CF8)",
      boxShadow: "0 8px 28px rgba(91,91,214,0.32)",
    }}>
      <Layers size={30} color="#fff" strokeWidth={2} />
    </div>
  );
}

function BgBlobs() {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 380, height: 380, borderRadius: "50%", background: "rgba(91,91,214,0.10)", top: -100, left: -100, filter: "blur(60px)" }} />
      <div style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", background: "rgba(129,140,248,0.12)", bottom: -60, right: -60, filter: "blur(50px)" }} />
      <div style={{ position: "absolute", width: 180, height: 180, borderRadius: "50%", background: "rgba(167,139,250,0.08)", top: "40%", right: "20%", filter: "blur(40px)" }} />
    </div>
  );
}

function Field({ label, children, style = {} }: any) {
  return (
    <div style={style}>
      <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "#9E9EAD", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function IconInput({ icon, rightEl, ...props }: any) {
  return (
    <div style={{ position: "relative" }}>
      <div style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", display: "flex" }}>{icon}</div>
      <input
        {...props}
        style={{
          width: "100%", boxSizing: "border-box",
          padding: rightEl ? "13px 44px 13px 40px" : "13px 14px 13px 40px",
          borderRadius: 12, border: "1px solid rgba(0,0,0,0.10)",
          background: "#F8F9FB", outline: "none",
          fontSize: 14, color: "#0D0D12",
          fontFamily: "'Inter',sans-serif",
          transition: "border 0.15s, box-shadow 0.15s, background 0.15s",
        }}
        onFocus={e => { e.target.style.borderColor = "rgba(91,91,214,0.50)"; e.target.style.boxShadow = "0 0 0 3px rgba(91,91,214,0.10)"; e.target.style.background = "#fff"; }}
        onBlur={e  => { e.target.style.borderColor = "rgba(0,0,0,0.10)"; e.target.style.boxShadow = "none"; e.target.style.background = "#F8F9FB"; }}
      />
      {rightEl && (
        <div style={{ position: "absolute", right: 13, top: "50%", transform: "translateY(-50%)" }}>{rightEl}</div>
      )}
    </div>
  );
}

function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text" inputMode="numeric" maxLength={6}
      placeholder="● ● ● ● ● ●"
      value={value}
      onChange={e => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      autoFocus
      style={{
        width: "100%", boxSizing: "border-box",
        padding: "16px", textAlign: "center",
        fontSize: 26, fontWeight: 700, letterSpacing: "0.5em",
        borderRadius: 14, border: "1px solid rgba(0,0,0,0.10)",
        outline: "none", color: "#0D0D12", background: "#F8F9FB",
        fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
        transition: "border 0.15s, box-shadow 0.15s",
      }}
      onFocus={e => { e.target.style.borderColor = "rgba(91,91,214,0.50)"; e.target.style.boxShadow = "0 0 0 3px rgba(91,91,214,0.10)"; e.target.style.background = "#fff"; }}
      onBlur={e  => { e.target.style.borderColor = "rgba(0,0,0,0.10)"; e.target.style.boxShadow = "none"; e.target.style.background = "#F8F9FB"; }}
    />
  );
}

function PrimaryBtn({ label, loadingLabel, loading = false, disabled = false, icon = null, type = "button", onClick }: any) {
  const isDisabled = loading || disabled;
  return (
    <button
      type={type} onClick={onClick} disabled={isDisabled}
      style={{
        width: "100%", border: "none", borderRadius: 13,
        padding: "14px 16px",
        background: isDisabled ? "#C7C7E8" : "linear-gradient(135deg,#5B5BD6,#4747C2)",
        color: "#fff", fontSize: 14.5, fontWeight: 700,
        cursor: isDisabled ? "not-allowed" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 9,
        boxShadow: isDisabled ? "none" : "0 6px 20px rgba(91,91,214,0.32)",
        transition: "all 0.15s", fontFamily: "inherit",
      }}
    >
      {loading ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />{loadingLabel}</> : <>{icon}{label}</>}
    </button>
  );
}
