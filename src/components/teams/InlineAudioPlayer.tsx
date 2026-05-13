//@ts-nocheck
import React, { useState } from "react";
import AudioPlayer, { RHAP_UI } from "react-h5-audio-player";
import "react-h5-audio-player/lib/styles.css"; // default beautiful styling
import { motion } from "framer-motion";
import { Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  src: string;
  onClose?: () => void;
}

export default function InlineAudioPlayer({ src , user  }: Props) {
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleCanPlay = () => {
    setIsReady(true);
    setHasError(false);
    setErrorMsg("");
  };

  const handleError = (e: any) => {
    console.error("Audio playback error:", e);
    setHasError(true);
    setErrorMsg("Failed to load audio. This is likely due to CORS restrictions or an invalid/corrupted file.");
    setIsReady(false);

    // Show toast notification
    toast.error(
      "Unable to play audio — please check your network or contact support if the issue persists.",
      {
        duration: 5000,
        position: "top-right",
      }
    );
  };

  if (!src) {
    return (
      <div className="mt-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-center font-medium">
        No audio source provided
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="mt-4 rounded-2xl border bg-white/80 backdrop-blur-sm shadow-md overflow-hidden"
    >
      {/* Loading / Error overlay */}
      {!isReady && !hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50/80 z-10">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
          <p className="text-gray-700 font-medium">Loading audio...</p>
        </div>
      )}

      {hasError && (
        <div className="p-4 bg-red-50 border-b border-red-200 text-red-700 text-center font-medium">
          {errorMsg}
        </div>
      )}

      <AudioPlayer
        src={src}
        autoPlay={false}
        preload="auto"                    // Ensures faster loading
        crossOrigin="anonymous"           // Helps with CORS in some cases
        showJumpControls={true}           // ±10 seconds buttons
        showSkipControls={false}          // No previous/next track
        showFilledVolume={true}           // Modern volume bar style
        volume={0.7}                      // Default volume 70%
        layout="horizontal"
        customControlsSection={[
          RHAP_UI.MAIN_CONTROLS,          // Play/Pause + progress bar area
          RHAP_UI.VOLUME,                 // Volume slider
          RHAP_UI.LOOP,                   // Loop toggle
        ]}
        customAdditionalControls={[]}
        customProgressBarSection={[
          RHAP_UI.CURRENT_TIME,
          RHAP_UI.PROGRESS_BAR,
          RHAP_UI.DURATION,
        ]}
        onCanPlay={handleCanPlay}
        onError={handleError}
        style={{
          boxShadow: "none",
          background: "transparent",
          padding: "8px 16px",
        }}
      />

      {/* Download button */}
      {
        user && user?.role === 'ADMIN'  ? 
      <div className="flex justify-end px-4 pb-3">
        <a
          href={src}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
        >
          <Download size={18} />
          Download Audio
        </a>
      </div>:null
      }
    </motion.div>
  );
}