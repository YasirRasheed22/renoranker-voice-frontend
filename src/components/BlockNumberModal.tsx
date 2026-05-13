// BlockNumberModal.tsx
//@ts-nocheck
import React from 'react';

interface BlockModalProps {
  modal: {
    open: boolean;
    number: string;
    reason?: string;
    blockedByThisAgent: boolean;
  } | null;
  onClose: () => void;
  onUnblock: (number: string) => Promise<void>;
}

export const BlockNumberModal: React.FC<BlockModalProps> = ({
  modal,
  onClose,
  onUnblock,
}) => {
  if (!modal?.open) return null;

  const { number, reason, blockedByThisAgent } = modal;

  const handleUnblock = async () => {
    try {
      await onUnblock(number);
      onClose();
      // Call automatically start kar do
      
    } catch (err) {
      console.error("Unblock failed", err);
      alert("Failed to unblock. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white text-white rounded-lg p-4 max-w-md w-full mx-4 shadow-xl">
        <h2 className="text-xl font-bold mb-4 text-black">
          {blockedByThisAgent
            ? "Number Blocked by You"
            : "Number is Blocked"}
        </h2>

        <p className="mb-6 text-black">
          {blockedByThisAgent
            ? "This number was blocked by you. Do you want to unblock it and make the call?"
            : `This number is blocked${reason ? ` (Reason: ${reason})` : ""}. You cannot call it.`}
        </p>

        <div className="flex justify-end gap-4">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-600 hover:bg-gray-700 rounded transition"
          >
            {blockedByThisAgent ? "Cancel" : "Close"}
          </button>

          {blockedByThisAgent && (
            <button
              onClick={handleUnblock}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 rounded transition font-medium"
            >
              Unblock & Call
            </button>
          )}
        </div>
      </div>
    </div>
  );
};