import type { CallAction, LightCallState } from "./call";

export {};

interface ElectronAPI {
  replaceCallState: (payload: LightCallState) => void;
  updateCallState: (patch: Partial<LightCallState>) => void;
  onCallAction: (callback: (action: CallAction) => void) => () => void;
  openCallWindow: () => void;
  closeCallWindow: () => void;
  onCallState: (callback: (nextState: LightCallState) => void) => () => void;
  requestInitialCallState: () => void;
  sendCallAction: (action: CallAction) => void;
  minimizeCallWindow: () => void;
  closeCallWindowFrame: () => void;
  notify?: (title: string, body: string) => void;
  checkForAppUpdates?: () => Promise<{ ok: boolean; message?: string }>;
  installAppUpdate?: () => Promise<{ ok: boolean; message?: string }>;
  onAppUpdateStatus?: (
    callback: (payload: {
      status: "checking" | "available" | "not-available" | "downloading" | "downloaded" | "error";
      version?: string;
      percent?: number;
      message?: string;
    }) => void
  ) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}