export type IncomingState = null | {
    from: string;
    customerName: string;
    isTransfer?: boolean;
    transferFrom?: string;
  };
  
  export type CallAction =
  | { type: "ACCEPT" }
  | { type: "REJECT" }
  | { type: "MUTE" }
  | { type: "HOLD" }
  | { type: "HANGUP" }
  | { type: "TRANSFER"; payload?: unknown }
  | { type: "FETCH_CONTACT_INFO"; payload?: { number: string } };

export type LightCallState = {
  status: "READY" | "INCOMING" | "DIALING" | "ON_CALL" | "OFFLINE";
  customerName: string;
  customerNumber: string;
  duration: number;
  isMuted: boolean;
  isOnHold: boolean;
  conferenceName: string | null;
  callSid: string | null;
  missedCount?: number;
  messageCount?: number;
  contactInfo?: { name?: string; address?: string } | null;
  incoming?: null | {
    from: string;
    customerName: string;
    isTransfer?: boolean;
    transferFrom?: string;
  };
  agentList?: Array<{ id?: string; name?: string; phoneNumber?: string | null }>;
  contacts?: Array<{ id?: string; name?: string; phoneNumber?: string | null }>;
};
export type CallSyncState = {
    status: "READY" | "INCOMING" | "DIALING" | "ON_CALL" | "OFFLINE";
    customerName: string;
    customerNumber: string;
    duration: number;
    isMuted: boolean;
    isOnHold: boolean;
    conferenceName: string | null;
    callSid: string | null;
    missedCount?: number;
    messageCount?: number;
    contactInfo?: { name?: string; address?: string } | null;
    incoming: IncomingState;
    agentList?: Array<{ id?: string; name?: string; phoneNumber?: string | null }>;
    contacts?: Array<{ id?: string; name?: string; phoneNumber?: string | null }>;
  };