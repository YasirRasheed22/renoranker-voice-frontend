import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { useTwilioDevice } from "../hooks/useTwilioVoice";
import { useCallIPCBridge } from "../hooks/useCallIPC";

type CallContextValue = ReturnType<typeof useTwilioDevice> | null;

const CallContext = createContext<CallContextValue>(null);

const EMPTY_STATE = {
  status: "READY" as const,
  customerName: "",
  customerNumber: "",
  duration: 0,
  isMuted: false,
  isOnHold: false,
  conferenceName: null,
  callSid: null,
  missedCount: 0,
  messageCount: 0,
  contactInfo: null,
  agentList: [],
  contacts: [],
  incoming: null,
};

export function CallProvider({
  children,
  isElectronCallWindow = false,
}: {
  children: React.ReactNode;
  isElectronCallWindow?: boolean;
}) {
  const engine = useTwilioDevice({ disabled: isElectronCallWindow });
  const lastWindowStateRef = useRef<string>("");

  const lightState = useMemo(() => {
    if (!engine) return EMPTY_STATE;

    return {
      status: engine.status,
      customerName: engine.customerName,
      customerNumber: engine.customerNumber,
      duration: engine.duration,
      isMuted: engine.isMuted,
      isOnHold: engine.isOnHold,
      conferenceName: engine.conferenceName,
      callSid: engine.callSid,
      missedCount: engine.missedCount,
      messageCount: engine.messageCount,
      contactInfo: engine.contactInfo,
      agentList: engine.agentList || [],
      contacts: engine.contacts || [],
      incoming: engine.incoming
        ? {
            from: engine.incoming.from,
            customerName: engine.incoming.customerName,
            isTransfer: engine.incoming.isTransfer,
            transferFrom: engine.incoming.transferFrom,
          }
        : null,
    };
  }, [engine]);

  // Stable references so useCallIPCBridge's effect does not re-subscribe on every render.
  // Each callback only changes when the underlying engine function changes.
  const onAccept          = useCallback(() => engine?.acceptIncoming?.(),               [engine?.acceptIncoming]);
  const onReject          = useCallback(() => engine?.rejectIncoming?.(),               [engine?.rejectIncoming]);
  const onMute            = useCallback(() => engine?.toggleMute?.(),                   [engine?.toggleMute]);
  const onHold            = useCallback(() => engine?.toggleHold?.(),                   [engine?.toggleHold]);
  const onHangup          = useCallback(() => engine?.hangup?.(),                       [engine?.hangup]);
  const onTransfer        = useCallback((p: unknown) => engine?.executeTransfer?.(p),  [engine?.executeTransfer]);
  const onFetchContactInfo = useCallback(
    (p?: { number: string }) => engine?.fetchContactInfo?.(p?.number),
    [engine?.fetchContactInfo],
  );

  const { openCallWindow, closeCallWindow } = useCallIPCBridge(lightState, {
    onAccept,
    onReject,
    onMute,
    onHold,
    onHangup,
    onTransfer,
    onFetchContactInfo,
  });

  useEffect(() => {
    if (isElectronCallWindow || !engine) return;

    const shouldOpen =
      engine.status === "INCOMING" ||
      engine.status === "DIALING" ||
      engine.status === "ON_CALL";

    const nextState = shouldOpen ? "open" : "close";
    if (lastWindowStateRef.current === nextState) return;
    lastWindowStateRef.current = nextState;

    if (shouldOpen) {
      openCallWindow();
    } else {
      closeCallWindow();
    }
  }, [isElectronCallWindow, engine, openCallWindow, closeCallWindow]);

  return <CallContext.Provider value={engine}>{children}</CallContext.Provider>;
}

export function useCall() {
  return useContext(CallContext);
}