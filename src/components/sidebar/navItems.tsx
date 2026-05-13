
import {
  Phone,
  History,
  Contact,
  MessageCircle,
  MessageCircleCode,
  LayoutDashboard,
  Users,
  UserSquare,
  PhoneCall,
  BarChart3,
  FileChartColumn,
  MessageSquare,
  Cog,
  ChartBar,
  DollarSign,

  DollarSignIcon,
  PhoneOff
} from "lucide-react";

export const navItems = [
  // AGENT SIDE
  { to: "/dashboard", icon: Phone, label: "Dialer", roles: ["AGENT"], privilege: "viewDashboard" },
  { to: "/team-dashboard", icon: Users, label: "Team Dashboard", roles: ["AGENT"], privilege: "viewTeamDashboard" },
  { to: "/logs", icon: History, label: "Call Logs", roles: ["AGENT"], privilege: "viewCallLogs" },
  { to: "/contact", icon: Contact, label: "Contacts", roles: ["AGENT"], privilege: "viewContacts" },
  { to: "/messages", icon: MessageCircle, label: "Messages", roles: ["AGENT"], privilege: "viewMessages" },
  // { to: "/emails", icon: Mail, label: "Email", roles: ["AGENT"], privilege: "viewEmails" },

  {
    label: "Leads Management",
    icon: BarChart3,
    roles: ["AGENT"],
    privilege: "viewLeads",
    children: [
      { to: "/leads", label: "All Leads" },           // inherits from parent
      { to: "/lead/followup", label: "Follow-ups" },
      { to: "/lead/hot-clients", label: "Hot Clients" },
    ],
  },

  { to: "/sale", icon: DollarSign, label: "Sales", roles: ["AGENT"], privilege: "viewSales" },
  { to: "/team-messages", icon: MessageCircleCode, label: "Team Messages", roles: ["AGENT"], privilege: "viewMessages" },
  { to: "/kpis", icon: ChartBar, label: "KPIs Board", roles: ["AGENT"], privilege: "viewKpis" },

  

  // ────────────────────────────────────────────────
  // ADMIN SIDE
  // ────────────────────────────────────────────────
  { to: "/admin", icon: LayoutDashboard, label: "Dashboard", roles: ["ADMIN"], privilege: "viewAdminDashboard" },

  { to: "/admin/agents", icon: Users, label: "Agents", roles: ["ADMIN"], privilege: "manageAgents" },
  { to: "/admin/teams", icon: UserSquare, label: "Teams", roles: ["ADMIN"], privilege: "manageTeams" },
  { to: "/admin/numbers", icon: PhoneCall, label: "Phone Numbers", roles: ["ADMIN"], privilege: "manageNumbers" },
  { to: "/admin/dnc", icon: PhoneOff, label: "DNC Phone Numbers", roles: ["ADMIN"], privilege: "showCallDNC" },

  {
    label: "Leads Management",
    icon: BarChart3,
    roles: ["ADMIN"],
    to: "/admin/leads",
    privilege: "manageLeadsAdmin",
  },

  { to: "/admin/call-logs", icon: History, label: "Call Logs", roles: ["ADMIN"], privilege: "viewCallLogsAdmin" },
  { to: "/admin/recording", icon: History, label: "Recording", roles: ["ADMIN"], privilege: "recording" },
  { to: "/admin/message-logs", icon: MessageSquare, label: "Message Logs", roles: ["ADMIN"], privilege: "viewCallLogsAdmin" },
  { to: "/admin/contacts", icon: Contact, label: "Company Contacts", roles: ["ADMIN"], privilege: "viewCompanyContacts" },
  { to: "/admin/kpis", icon: BarChart3, label: "Agent KPIs", roles: ["ADMIN"], privilege: "viewKpisAdmin" }, 
  {
    icon: DollarSignIcon,
    to: "/admin/settings/billing",
    label: "Billing",
    roles: ["ADMIN"],
    privilege: 'manageBilling',
    
  },
  { to: "/admin/reports", icon: FileChartColumn, label: "Reports", roles: ["ADMIN"], privilege: "viewReports" },
  {
    icon: Cog,
    label: "Settings",
    roles: ["AGENT"],
    // privilege: null  ← usually always visible for agents → no need
    children: [
      { to: "/profile", label: "Profile" },           // usually always visible
    ],
  },
  {
    icon: Cog,
    label: "Settings",
    roles: ["ADMIN"],
    privilege: null,
    children: [
      { to: "/admin/settings/roles", label: "Roles", privilege: "manageRoles" },
      { to: "/admin/settings/dispositions", label: "Dispositions", privilege: "manageRoles" },
    ],
  },
];