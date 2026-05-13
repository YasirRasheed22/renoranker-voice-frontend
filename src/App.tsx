// src/App.tsx
//@ts-nocheck

import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  HashRouter,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./ProtectedRoute";

// Import all pages...

const CallDashboard = lazy(() => import("./pages/CallDashboard"));
const RegisterForm = lazy(() => import("./components/RegisterForm"));
const DashboardLayout = lazy(() => import("./pages/DashboardLayout"));
const CallLogsPage = lazy(() => import("./pages/CallLogsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const Contact = lazy(() => import("./pages/Contact"));
const Messages = lazy(() => import("./pages/Messages"));
const AgentsPage = lazy(() => import("./pages/AgentsPage"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
// LoginForm is imported directly below (non-lazy) so this lazy alias is unused
const TeamMessage = lazy(() => import("./pages/TeamMessage"));
const Users = lazy(() => import("./pages/admin/Users"));
const Teams = lazy(() => import("./pages/admin/Teams"));
const Numbers = lazy(() => import("./pages/admin/Numbers"));
const Extensions = lazy(() => import("./pages/admin/Extensions"));
const CallRouting = lazy(() => import("./pages/admin/CallRouting"));
const IVR = lazy(() => import("./pages/admin/IVR"));
const Queues = lazy(() => import("./pages/admin/Queues"));
const Monitoring = lazy(() => import("./pages/admin/Monitoring"));
const Analytics = lazy(() => import("./pages/admin/Analytics"));
const CallLogs = lazy(() => import("./pages/admin/CallLogs"));
const MessageLogs = lazy(() => import("./pages/admin/MessageLogs"));
const AuditLogs = lazy(() => import("./pages/admin/AuditLogs"));
const Contacts = lazy(() => import("./pages/admin/Contacts"));
const Integrations = lazy(() => import("./pages/admin/Integrations"));
const Api = lazy(() => import("./pages/admin/Api"));
const SettingsCompany = lazy(() => import("./pages/admin/SettingsCompany"));
const SettingsSecurity = lazy(() => import("./pages/admin/SettingsSecurity"));
const SettingsBilling = lazy(() => import("./pages/admin/SettingsBilling"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const AgentDetailPage = lazy(() => import("./pages/admin/AgentDetailPage"));
const TeamDetailPage = lazy(() => import("./pages/admin/TeamDetailPage"));
const NumberDetailPage = lazy(() => import("./pages/admin/NumberDetailPage"));
const ExtensionDetailPage = lazy(
  () => import("./pages/admin/ExtensionDetailPage")
);
const CallRoutingDetailPage = lazy(
  () => import("./pages/admin/CallRoutingDetailPage")
);
const IVRDetailPage = lazy(() => import("./pages/admin/IVRDetailPage"));
const QueueDetailPage = lazy(() => import("./pages/admin/QueueDetailPage"));
const BuyPhoneNumberPage = lazy(
  () => import("./pages/admin/BuyPhoneNumberPage")
);
const DNC = lazy(() => import("./pages/admin/DNC"));
const SkuGroupReport = lazy(() => import("./pages/admin/SkuGroupReport"));
const SmsSpendReport = lazy(() => import("./pages/admin/SmsSpendReport"));
const VoiceSpendReport = lazy(() => import("./pages/admin/VoiceSpendReport"));
const LeadsSalesPage = lazy(() => import("./pages/LeadsSalesPage"));
const NewLead = lazy(() => import("./pages/NewLead"));
const Dispositions = lazy(() => import("./pages/admin/Dispositions"));
const LeadsStatusPage = lazy(() => import("./pages/LeadsStatusPage"));
const AgentKPIs = lazy(() => import("./pages/AgentKPIs"));
const AgentKPIDetail = lazy(() => import("./pages/AgentKPIDetail"));
const AdminLeadsDashboard = lazy(() => import("./pages/AdminLeadsDashboard"));
const SalesPage = lazy(() => import("./pages/SalesPage"));
const OutboundReportPage = lazy(
  () => import("./pages/admin/OutboundReportPage")
);
const InboundReportPage = lazy(() => import("./pages/admin/InboundReportPage"));
const MessagesReportPage = lazy(
  () => import("./pages/admin/MessagesReportPage")
);
const PerformanceReportPage = lazy(
  () => import("./pages/admin/PerformanceReportPage")
);
const AgentBillingReportPage = lazy(
  () => import("./pages/admin/AgentBillingReportPage")
);
const LeadDashboard = lazy(() => import("./pages/admin/LeadDashboard"));
const SingleLeadPage = lazy(() => import("./pages/SingleLeadPage"));
const EmailDashboard = lazy(() => import("./pages/EmailDashboard"));
const RolesPage = lazy(() => import("./pages/admin/RolesPage"));
const AdminLeadsSalesDetail = lazy(
  () => import("./pages/admin/AdminLeadsSalesDetail")
);
const TeamDashboard = lazy(() => import("./pages/TeamDashboard"));
import { ThemeProvider } from "./context/ThemeContext";
import GlobalCallUI from "./components/GlobalCallUI";
import { FloatingChatProvider } from "./context/FloatingChatContext";
import FloatingChatWidget from "./components/FloatingChatWidget";
import { CallProvider } from "./context/CallContext";
import ForgotPassword from "./components/ForgotPassword";
import { SidebarProvider } from "./components/sidebar/SidebarContext";
import CallWindow from "./pages/CallWindow";
import AdminCallStatus from "./pages/AdminCallStatus";
import LoginForm from "./components/LoginForm";
import SupervisorCallsReportPage from "./pages/SupervisorCallsReportPage";
import SupervisorAgentReportPage from "./pages/SupervisorAgentReportPage";
import RecordingPage from "./pages/admin/RecordingPage";
import { Toaster } from "react-hot-toast";
import DispositionsPage from "./pages/admin/DispositionsPage";
import LeadsCalendarPage from "./pages/LeadsCalendarPage";
import GlobalEndPop from "./components/GlobalEndPop";
import ResetPassword from "./components/ResetPassword";

// New: Smart redirect component

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginForm />} />
      <Route path="/register" element={<RegisterForm />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/call" element={<CallWindow />} />
      {/* Protected Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Agent-only routes */}
          <Route element={<ProtectedRoute allowedRoles={["AGENT", "ADMIN"]} />}>
            <Route path="/dashboard" element={<CallDashboard />} />
            <Route path="/team-dashboard" element={<TeamDashboard />} />
            <Route path="/team/edit/:id" element={<TeamDetailPage />} />
            <Route
              path="/team/:teamId/calls"
              element={<SupervisorCallsReportPage />}
            />
            <Route
              path="/team/:teamId/agents"
              element={<SupervisorAgentReportPage />}
            />
            <Route path="/logs" element={<CallLogsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/team-messages" element={<TeamMessage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/leads" element={<LeadsSalesPage />} />
            <Route path="/leads/calendar" element={<LeadsCalendarPage />} />
            <Route path="/lead/single/:id" element={<SingleLeadPage />} />
            <Route path="/leads/add-lead" element={<NewLead />} />
            <Route path="/lead/:dispositions" element={<LeadsStatusPage />} />
            <Route path="/kpis" element={<AgentKPIs />} />
            <Route path="/sale" element={<SalesPage />} />
            <Route path="/kpi-detail/:kpiType" element={<AgentKPIDetail />} />
            <Route path="/emails" element={<EmailDashboard />} />
          </Route>

          {/* Admin-only routes */}
          <Route element={<ProtectedRoute allowedRoles={["ADMIN", "AGENT"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/agents" element={<AgentsPage />} />
            <Route
              path="/admin/agents/view/:id"
              element={<AgentDetailPage />}
            />
            <Route
              path="/admin/agents/status/:id"
              element={<AdminCallStatus />}
            />

            <Route path="/admin/users" element={<Users />} />
            <Route path="/admin/teams" element={<Teams />} />
            <Route path="/admin/teams/view/:id" element={<TeamDetailPage />} />
            <Route path="/admin/numbers" element={<Numbers />} />
            <Route path="/admin/dnc" element={<DNC />} />
            <Route path="/admin/buy-number" element={<BuyPhoneNumberPage />} />
            <Route
              path="/admin/numbers/view/:id"
              element={<NumberDetailPage />}
            />
            {/* <Route path="/admin/leads" element={<LeadDashboard />} /> */}
            <Route path="/admin/lead/single/:id" element={<SingleLeadPage />} />
            <Route path="/admin/extensions" element={<Extensions />} />
            <Route
              path="/admin/extensions/view/:id"
              element={<ExtensionDetailPage />}
            />
            <Route path="/admin/call-routing" element={<CallRouting />} />
            <Route
              path="/admin/call-routing/view/:id"
              element={<CallRoutingDetailPage />}
            />
            <Route path="/admin/ivr" element={<IVR />} />
            <Route path="/admin/ivr/view/:id" element={<IVRDetailPage />} />
            <Route path="/admin/queues" element={<Queues />} />
            <Route
              path="/admin/queues/view/:id"
              element={<QueueDetailPage />}
            />
            <Route path="/admin/monitoring" element={<Monitoring />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="/admin/reports" element={<Reports />} />
            <Route
              path="/admin/reports/outbound"
              element={<OutboundReportPage />}
            />
            <Route
              path="/admin/reports/inbound"
              element={<InboundReportPage />}
            />
            <Route
              path="/admin/reports/messages"
              element={<MessagesReportPage />}
            />
            <Route
              path="/admin/reports/performance"
              element={<PerformanceReportPage />}
            />
            <Route
              path="/admin/reports/billing"
              element={<AgentBillingReportPage />}
            />
            <Route path="/admin/call-logs" element={<CallLogs />} />
            <Route path="/admin/recording" element={<RecordingPage />} />
            <Route path="/admin/message-logs" element={<MessageLogs />} />
            <Route path="/admin/audit-logs" element={<AuditLogs />} />
            <Route path="/admin/contacts" element={<Contacts />} />
            <Route path="/admin/integrations" element={<Integrations />} />
            <Route path="/admin/api" element={<Api />} />
            <Route
              path="/admin/settings/company"
              element={<SettingsCompany />}
            />
            <Route
              path="/admin/settings/security"
              element={<SettingsSecurity />}
            />
            <Route
              path="/admin/settings/billing"
              element={<SettingsBilling />}
            />
            <Route path="/admin/settings/roles" element={<RolesPage />} />
            <Route path="/admin/settings/dispositions" element={<DispositionsPage />} />
            <Route
              path="/admin/settings/billing/sku-group-report"
              element={<SkuGroupReport />}
            />
            <Route
              path="/admin/settings/billing/sms-report"
              element={<SmsSpendReport />}
            />
            <Route
              path="/admin/settings/billing/voice-report"
              element={<VoiceSpendReport />}
            />
            <Route path="/admin/dispositions" element={<Dispositions />} />
            <Route path="/admin/kpis" element={<AgentKPIs />} />
            <Route
              path="/admin/kpi-detail/:kpiType"
              element={<AgentKPIDetail />}
            />
            <Route path="/admin/leads" element={<AdminLeadsDashboard />} />
            <Route
              path="/admin/leads/detail"
              element={<AdminLeadsSalesDetail />}
            />

            <Route path="/lead" element={<LeadsSalesPage />} />
            <Route path="/lead/single/:id" element={<SingleLeadPage />} />
            <Route path="/lead/add-lead" element={<NewLead />} />
          </Route>
        </Route>
      </Route>

      {/* Smart root redirect based on role */}
      <Route path="/" element={<RedirectBasedOnRole />} />

      {/* Catch-all */}
      <Route path="*" element={<RedirectBasedOnRole />} />
    </Routes>
  );
}
function RedirectBasedOnRole() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ────────────────────────────────────────────────
  // AGENT ke case mein extra check
  // ────────────────────────────────────────────────
  if (user.role === "AGENT") {
    const canMakeCall = user.additionalRole?.makeCall === true;
    const moveToTeamDashboard = user.additionalRole?.viewTeamDashboard === true;

    // agar makeCall false hai → profile pe bhej do
    if (!canMakeCall && moveToTeamDashboard === false) {
      return <Navigate to="/profile" replace />;
    }
    if (moveToTeamDashboard) {
      return <Navigate to="/team-dashboard" replace />;
    }

    // warna normal dashboard
    return <Navigate to="/dashboard" replace />;
  }

  // ADMIN ya koi aur role → admin dashboard
  return <Navigate to="/admin" replace />;
}
export default function App() {
  // Use exact-match so routes like #/admin/call-routing don't falsely trigger
  const hash = window.location.hash;
  const isCallWindow = hash === "#/call" || hash.startsWith("#/call?") || hash.startsWith("#/call/");
  return (
    <ThemeProvider>
      <AuthProvider>
        <SidebarProvider>
          <FloatingChatProvider>
            <CallProvider isElectronCallWindow={isCallWindow}>
              {/* <BrowserRouter> */}
                <Suspense
                  fallback={
                    <div
                      className=""
                      style={{
                        margin: 0,
                        background: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        height: "100vh",
                      }}
                    >
                      <div className="ringnex-spinner"></div>
                    </div>
                  }
                >
                  <AppRoutes />
                </Suspense>
              {/* </BrowserRouter> */}
              {/* This shows incoming calls + call bar everywhere */}
              <GlobalEndPop/>
              {!isCallWindow && <GlobalCallUI />}
            </CallProvider>
            <FloatingChatWidget /> {/* 👈 GLOBAL */}
            
          </FloatingChatProvider>
        </SidebarProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
