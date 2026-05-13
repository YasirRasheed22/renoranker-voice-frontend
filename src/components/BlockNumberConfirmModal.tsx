//@ts-nocheck
// src/components/BlockNumberConfirmModal.tsx
import { motion } from "framer-motion";
import { useState } from "react";

interface BlockNumberConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  customerNumber: string;
}

export default function BlockNumberConfirmModal({
  isOpen ,
  onClose,
  onConfirm,
  customerNumber,
}: BlockNumberConfirmModalProps) {
  
  const [reason, setReason] = useState("");

  if (!isOpen) return null;

  const handleConfirm = () => {
    console.log(reason)
    onConfirm(reason.trim());   // trim karke bhej rahe hain
    setReason("");              // cleanup
    // onClose() ko yahan nahi call kar rahe — parent mein handle karenge success ke baad
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl p-5 max-w-md w-full mx-4"
      >
        <h2 className="text-xl font-bold text-gray-800 mb-2 text-black">
          Block this number?
        </h2>

        <p className="text-gray-600 mb-8">
          Are you sure you want to block <strong>{customerNumber}</strong>?<br />
          This number will be permanently blocked from calling your system.
        </p>
        <p style={{fontSize: 14}} className="text-black">Need a reason? (Optional)</p>
        <textarea
            className="ringnex-input w-full h-24 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 resize-none mb-4"
            placeholder="e.g. Spam calls, harassment, repeated wrong numbers..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          ></textarea>
        

        <div className="flex gap-4 justify-center">
          <button
            onClick={onClose}
            className="px-4 rounded py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
          >
            Cancel
          </button>

          <button
            onClick={handleConfirm}
            className="px-4 rounded py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
          >
            Yes, Block Number
          </button>
        </div>
      </motion.div>
    </div>
  );
}