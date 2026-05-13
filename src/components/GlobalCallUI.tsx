// src/components/GlobalCallUI.tsx
// @ts-nocheck

import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCall } from "../context/CallContext";
import { ActiveCallBar } from "./ActiveCallBar";
import IncomingModalAllOver from "./IncomingModalAllOver";
import NotesSidebar from "./NotesSidebar";
import TransferModal from "./TransferModalv1";
import LeadSaleModal from "./LeadSaleModalv1";

export default function GlobalCallUI() {
  const call = useCall();
  const { user } = useAuth();

  // UI-only state — these never belonged in the call engine hook
  const [isNotesOpen, setIsNotesOpen]     = useState(false);
  const [transferOpen, setTransferOpen]   = useState(false);
  const [transferType, setTransferType]   = useState("supervisor");
  const [transferAgent, setTransferAgent] = useState(null);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);

  // In the Electron call window the native API is present; this component is
  // not needed there (GlobalCallUI is already excluded via App.tsx) but guard
  // defensively so a hot-reload doesn't break the standalone window.
  if (window?.electronAPI?.notify) return null;

  return (
    <>
      {/* Incoming call overlay */}
      <IncomingModalAllOver
        show={!!call?.incoming}
        from={call?.incoming?.from}
        customerName={call?.incoming?.customerName}
        isTransfer={call?.incoming?.isTransfer}
        transferFrom={call?.incoming?.transferFrom}
        onAccept={call?.acceptIncoming}
        onReject={call?.rejectIncoming}
      />

      {/* Active call bar — only while on a call */}
      {call?.status === "ON_CALL" && (
        <ActiveCallBar
          isMuted={call.isMuted}
          isOnHold={call.isOnHold}
          duration={call.duration}
          customerName={call.customerName}
          customerNumber={call.customerNumber}
          onMute={call.toggleMute}
          onHold={call.toggleHold}
          onAdd={() => {
            setTransferType("supervisor");
            setTransferOpen(true);
          }}
          onNotes={() => setIsNotesOpen((v) => !v)}
          onMakeLead={() => setIsLeadModalOpen(true)}
          onHangup={call.hangup}
          privileges={user?.agentPrivilege}
        />
      )}

      <NotesSidebar
        isOpen={isNotesOpen}
        onClose={() => setIsNotesOpen(false)}
      />

      <TransferModal
        show={transferOpen}
        type={transferType}
        agentList={call?.agentList || []}
        agent={transferAgent}
        setAgent={setTransferAgent}
        onTransfer={call?.executeTransfer}
        contacts={call?.contacts || []}
        onCancel={() => {
          setTransferOpen(false);
          setTransferAgent(null);
        }}
      />

      <LeadSaleModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        customerName={call?.customerName}
        customerNumber={call?.customerNumber}
        contactInfo={call?.contactInfo}
        fetchContactInfo={call?.fetchContactInfo}
      />
    </>
  );
}
