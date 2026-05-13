//@ts-nocheck
import React, { useEffect, useState, useRef, useCallback, Suspense, lazy } from "react";
import {
  MessageCircle,
  Send,
  ArrowLeft,
  Smile,
  Users,
  Hash,
  Search,
  MoreVertical,
  Phone,
  Video,
  X,
} from "lucide-react";
import { type EmojiClickData } from "emoji-picker-react";
const EmojiPicker = lazy(() => import("emoji-picker-react"));
import { motion, AnimatePresence } from "framer-motion";
import api from "../api";
import {
  ref,
  push,
  onValue,
  serverTimestamp,
} from "firebase/database";
import { db, requestFcmToken, onForegroundMessage } from "../hooks/firebase";

const getChatId = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export default function TeamChat() {
  const [showCanvas, setShowCanvas] = useState(false);
  const [agents, setAgents] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"chats" | "groups">("chats");
  const [search, setSearch] = useState("");
  const [canvasSearch, setCanvasSearch] = useState("");
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messagesVisible, setMessagesVisible] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatList, setChatList] = useState<any[]>([]);
  const [groupList, setGroupList] = useState<any[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const unsubMessagesRef = useRef<(() => void) | null>(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const myId = user.id;

  // ── FCM ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    requestFcmToken().then((token) => {
      if (token) api.post("/auth/save-token", { token });
    });
    onForegroundMessage((payload: any) => {});
  }, [agents, teams]);

  // ── Fetch agents + teams ─────────────────────────────────────────────────────
  useEffect(() => {
    api.get("/auth/all").then((res) => {
      setAgents(res.data.filter((a: any) => a.id !== myId));
    });
    api.get("/voice/team").then((res) => {
      const myTeams = res.data.data.filter((team: any) =>
        team.members?.some((u: any) => u.user.id == myId)
      );
      console.log(myTeams)
      setTeams(myTeams);
    });
  }, []);

  // ── Real-time chat lists ─────────────────────────────────────────────────────
  useEffect(() => {
    const unsubChats = onValue(ref(db, "teamChats/"), (snapshot) => {
      const chats: any[] = [];
      snapshot.forEach((child) => {
        const chatId = child.key || "";
        if (!chatId.includes(myId)) return;
        const [a, b] = chatId.split("_").map(Number);
        const partnerId = a === myId ? b : a;
        const partner = agents.find((p) => p.id === partnerId);
        if (!partner) return;
        const lastMsgSnap = child.child("messages").val();
        if (lastMsgSnap) {
          const lastMsg = Object.values(lastMsgSnap).sort(
            (x: any, y: any) => y.timestamp - x.timestamp
          )[0] as any;
          chats.push({
            type: "individual",
            id: partnerId,
            name: partner.name,
            avatar: partner.name.substring(0, 2).toUpperCase(),
            lastMessage: lastMsg.text || "",
            time: lastMsg.time || new Date().toISOString(),
            unread: 0,
          });
        }
      });
      setChatList(chats);
    });

    const unsubGroups = onValue(ref(db, "teamGroupChats/"), (snapshot) => {
      const groups: any[] = [];
      snapshot.forEach((child) => {
        const teamId = child.key;
        const team = teams.find((t) => t.id == teamId);
        if (!team) return;
        const lastMsgSnap = child.child("messages").val();
        if (lastMsgSnap) {
          const lastMsg = Object.values(lastMsgSnap).sort(
            (x: any, y: any) => y.timestamp - x.timestamp
          )[0] as any;
          groups.push({
            type: "group",
            id: teamId,
            name: team.name,
            avatar: team.name.substring(0, 2).toUpperCase(),
            lastMessage: lastMsg.text || "",
            time: lastMsg.time || new Date().toISOString(),
            unread: 0,
          });
        }
      });
      setGroupList(groups);
    });

    return () => {
      unsubChats();
      unsubGroups();
    };
  }, [agents, teams, myId]);

  // ── Open chat with scroll fix ────────────────────────────────────────────────
  const openChatWith = useCallback((chat: any) => {
    // Cleanup previous listener
    if (unsubMessagesRef.current) {
      unsubMessagesRef.current();
      unsubMessagesRef.current = null;
    }

    setSelectedChat(chat);
    setMessages([]);
    setMessagesVisible(false);
    setLoadingMessages(true);
    setShowCanvas(false);

    let msgRef;
    if (chat.type === "group") {
      msgRef = ref(db, `teamGroupChats/${chat.id}/messages`);
    } else {
      const chatId = getChatId(myId, chat.id);
      msgRef = ref(db, `teamChats/${chatId}/messages`);
    }

    let firstLoad = true;

    const unsub = onValue(msgRef, (snapshot) => {
      const data = snapshot.val() || {};
      const msgsArray = Object.values(data).sort(
        (a: any, b: any) => (a.timestamp || 0) - (b.timestamp || 0)
      );

      if (firstLoad) {
        firstLoad = false;
        setMessages(msgsArray);
        setLoadingMessages(false);

        // THE FIX: scroll instantly before revealing
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
            setMessagesVisible(true);
            setTimeout(() => inputRef.current?.focus(), 100);
          });
        });
      } else {
        // Subsequent real-time updates — just append
        setMessages(msgsArray);
      }
    });

    unsubMessagesRef.current = unsub;
  }, [myId]);

  // Auto-scroll on new message (only after initial load)
  const prevMsgLen = useRef(0);
  useEffect(() => {
    if (!messagesVisible) return;
    if (messages.length > prevMsgLen.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevMsgLen.current = messages.length;
  }, [messages.length, messagesVisible]);

  // Cleanup on unmount
  useEffect(() => () => { unsubMessagesRef.current?.(); }, []);

  // ── Send ─────────────────────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!messageInput.trim() || !selectedChat) return;

    let msgPath;
    if (selectedChat.type === "group") {
      msgPath = `teamGroupChats/${selectedChat.id}/messages`;
    } else {
      const chatId = getChatId(myId, selectedChat.id);
      msgPath = `teamChats/${chatId}/messages`;
    }

    const msgRef = ref(db, msgPath);
    await push(msgRef, {
      senderId: myId,
      senderName: user.name,
      text: messageInput.trim(),
      time: new Date().toISOString(),
      timestamp: serverTimestamp(),
    });

    setMessageInput("");
    setShowEmoji(false);
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
    }, 0);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const displayedList = (activeTab === "chats" ? chatList : groupList).filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  // Canvas filtered lists
  const filteredAgents = agents.filter((a) =>
    a.name.toLowerCase().includes(canvasSearch.toLowerCase())
  );
  const filteredTeams = teams.filter((t) =>
    t.name.toLowerCase().includes(canvasSearch.toLowerCase())
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&family=DM+Mono:wght@400;500&display=swap');

        .tc-root * { font-family: 'DM Sans', sans-serif; box-sizing: border-box; }

        /* ── Sidebar ─────────────────── */
        .tc-sidebar {
          width: 300px;
          min-width: 280px;
          background: #fff;
          border-right: 1px solid #f0f0f0;
          display: flex;
          flex-direction: column;
          height: 100%;
          flex-shrink: 0;
        }

        .tc-sidebar-header {
          padding: 20px 18px 14px;
          border-bottom: 1px solid #f5f5f5;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .tc-sidebar-title {
          font-size: 20px;
          font-weight: 600;
          color: #111;
          letter-spacing: -0.4px;
        }

        .tc-new-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: none;
          background: #f0f4ff;
          color: #4f46e5;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s;
        }
        .tc-new-btn:hover { background: #e0e7ff; }

        /* Tabs */
        .tc-tabs {
          display: flex;
          border-bottom: 1px solid #f0f0f0;
          padding: 0 12px;
          gap: 4px;
        }
        .tc-tab {
          flex: 1;
          padding: 11px 0;
          font-size: 13.5px;
          font-weight: 500;
          color: #aaa;
          background: none;
          border: none;
          border-bottom: 2px solid transparent;
          cursor: pointer;
          transition: color 0.15s, border-color 0.15s;
        }
        .tc-tab.active { color: #4f46e5; border-bottom-color: #4f46e5; }

        .tc-search-wrap { padding: 10px 14px; position: relative; }
        .tc-search {
          width: 100%;
          background: #f7f7f8;
          border: 1.5px solid transparent;
          border-radius: 10px;
          padding: 8px 12px 8px 36px;
          font-size: 13px;
          color: #222;
          outline: none;
          transition: border-color 0.15s;
          font-family: 'DM Sans', sans-serif;
        }
        .tc-search:focus { background: #fff; border-color: #d0d0d0; }
        .tc-search-icon {
          position: absolute;
          left: 24px;
          top: 50%;
          transform: translateY(-50%);
          color: #bbb;
          pointer-events: none;
        }

        /* Conv list */
        .tc-conv-list {
          flex: 1;
          overflow-y: auto;
          padding: 6px 8px 12px;
          scrollbar-width: thin;
          scrollbar-color: #eee transparent;
        }

        .tc-conv-item {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 10px 11px;
          border-radius: 12px;
          cursor: pointer;
          transition: background 0.12s;
        }
        .tc-conv-item:hover { background: #f7f7f8; }
        .tc-conv-item.active { background: #f0f4ff; }

        .tc-avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          font-weight: 600;
          font-size: 14px;
          flex-shrink: 0;
        }
        .tc-avatar.group { background: linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%); }
        .tc-avatar.sm { width: 40px; height: 40px; font-size: 13px; }
        .tc-avatar.lg { width: 52px; height: 52px; font-size: 16px; }

        .tc-conv-info { flex: 1; min-width: 0; }
        .tc-conv-name {
          font-size: 13.5px;
          font-weight: 500;
          color: #111;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .tc-conv-last {
          font-size: 12px;
          color: #aaa;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-top: 2px;
        }
        .tc-conv-time {
          font-size: 10.5px;
          color: #ccc;
          font-family: 'DM Mono', monospace;
          flex-shrink: 0;
        }

        .tc-badge {
          background: #4f46e5;
          color: #fff;
          font-size: 10px;
          font-weight: 600;
          min-width: 18px;
          height: 18px;
          border-radius: 9px;
          padding: 0 5px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* ── Main ────────────────────── */
        .tc-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: #fafafa;
          min-width: 0;
        }

        /* Chat header */
        .tc-chat-header {
          background: #fff;
          border-bottom: 1px solid #f0f0f0;
          padding: 13px 20px;
          display: flex;
          align-items: center;
          gap: 13px;
        }
        .tc-header-info { flex: 1; }
        .tc-header-name {
          font-size: 15px;
          font-weight: 600;
          color: #111;
          letter-spacing: -0.2px;
        }
        .tc-header-sub {
          font-size: 12px;
          color: #aaa;
          margin-top: 1px;
        }
        .tc-header-sub.online { color: #22c55e; font-weight: 500; }

        .tc-icon-btn {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: none;
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #999;
          transition: background 0.12s, color 0.12s;
        }
        .tc-icon-btn:hover { background: #f5f5f5; color: #333; }

        /* Messages area */
        .tc-messages-area {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          scrollbar-width: thin;
          scrollbar-color: #e0e0e0 transparent;
          transition: opacity 0.2s ease;
        }
        .tc-messages-area.hidden { opacity: 0; pointer-events: none; }
        .tc-messages-area.visible { opacity: 1; }

        /* Skeleton */
        .tc-loading-wrap {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding: 24px;
          justify-content: flex-end;
        }
        .tc-skel {
          height: 38px;
          border-radius: 16px;
          background: linear-gradient(90deg, #f0f0f0 25%, #e8e8e8 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: tcShimmer 1.4s infinite;
        }
        @keyframes tcShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Date separator */
        .tc-date-sep {
          text-align: center;
          margin: 14px 0 10px;
        }
        .tc-date-sep span {
          font-size: 11px;
          color: #ccc;
          background: #f0f0f0;
          padding: 3px 12px;
          border-radius: 20px;
          font-weight: 500;
        }

        /* Message rows */
        .tc-msg-row { display: flex; margin-bottom: 1px; }
        .tc-msg-row.me { justify-content: flex-end; }
        .tc-msg-row.them { justify-content: flex-start; }

        .tc-bubble {
          max-width: 62%;
          padding: 10px 14px;
          border-radius: 18px;
          font-size: 13.5px;
          line-height: 1.55;
          word-break: break-word;
          white-space: pre-wrap;
        }
        .tc-bubble.me {
          background: #4f46e5;
          color: #fff;
          border-bottom-right-radius: 4px;
        }
        .tc-bubble.them {
          background: #fff;
          color: #222;
          border-bottom-left-radius: 4px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.07);
        }
        .tc-sender-name {
          font-size: 11px;
          font-weight: 600;
          margin-bottom: 4px;
          opacity: 0.7;
        }
        .tc-msg-time {
          font-size: 10px;
          margin-top: 4px;
          text-align: right;
          opacity: 0.5;
          font-family: 'DM Mono', monospace;
        }

        /* Footer */
        .tc-footer {
          background: #fff;
          border-top: 1px solid #f0f0f0;
          padding: 13px 20px;
          position: relative;
        }
        .tc-input-row {
          display: flex;
          align-items: center;
          gap: 9px;
          background: #f7f7f8;
          border: 1.5px solid transparent;
          border-radius: 14px;
          padding: 5px 7px 5px 14px;
          transition: border-color 0.15s, background 0.15s;
        }
        .tc-input-row:focus-within { background: #fff; border-color: #d0d0d0; }
        .tc-text-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          font-size: 13.5px;
          color: #222;
          padding: 7px 0;
          font-family: 'DM Sans', sans-serif;
        }
        .tc-text-input::placeholder { color: #bbb; }
        .tc-send-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: #4f46e5;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          transition: background 0.15s, transform 0.1s;
          flex-shrink: 0;
        }
        .tc-send-btn:hover { background: #4338ca; }
        .tc-send-btn:active { transform: scale(0.95); }
        .tc-send-btn:disabled { background: #e0e0e0; cursor: not-allowed; }

        /* Emoji */
        .tc-emoji-wrap {
          position: absolute;
          bottom: 74px;
          right: 20px;
          z-index: 50;
          box-shadow: 0 8px 32px rgba(0,0,0,0.12);
          border-radius: 16px;
          overflow: hidden;
        }

        /* Empty state */
        .tc-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px;
          text-align: center;
        }
        .tc-empty-icon {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: #f0f4ff;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 18px;
        }
        .tc-empty h3 { font-size: 17px; font-weight: 600; color: #222; margin: 0 0 8px; }
        .tc-empty p { font-size: 13px; color: #aaa; max-width: 240px; line-height: 1.6; margin: 0 0 20px; }
        .tc-start-btn {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 9px 18px;
          background: #4f46e5;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 13.5px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s;
          font-family: 'DM Sans', sans-serif;
        }
        .tc-start-btn:hover { background: #4338ca; }

        /* ── Canvas ──────────────────── */
        .tc-canvas-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.3);
          z-index: 100;
          display: flex;
          justify-content: flex-end;
        }
        .tc-canvas {
          width: 340px;
          height: 100%;
          background: #fff;
          display: flex;
          flex-direction: column;
          box-shadow: -8px 0 32px rgba(0,0,0,0.12);
        }
        .tc-canvas-header {
          padding: 20px 18px 16px;
          border-bottom: 1px solid #f0f0f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .tc-canvas-title {
          font-size: 17px;
          font-weight: 600;
          color: #111;
        }
        .tc-canvas-close {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: none;
          background: #f5f5f5;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #666;
          transition: background 0.12s;
        }
        .tc-canvas-close:hover { background: #eee; }

        .tc-canvas-search-wrap { padding: 12px 16px; position: relative; }
        .tc-canvas-search {
          width: 100%;
          background: #f7f7f8;
          border: 1.5px solid transparent;
          border-radius: 10px;
          padding: 9px 12px 9px 36px;
          font-size: 13px;
          color: #222;
          outline: none;
          transition: border-color 0.15s;
          font-family: 'DM Sans', sans-serif;
        }
        .tc-canvas-search:focus { background: #fff; border-color: #d0d0d0; }

        .tc-canvas-body { flex: 1; overflow-y: auto; }

        .tc-section-label {
          padding: 10px 16px 6px;
          font-size: 11px;
          font-weight: 600;
          color: #bbb;
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }

        .tc-canvas-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          cursor: pointer;
          transition: background 0.12s;
        }
        .tc-canvas-item:hover { background: #f7f7f8; }

        .tc-canvas-item-info h6 {
          font-size: 13.5px;
          font-weight: 500;
          color: #111;
          margin: 0 0 2px;
        }
        .tc-canvas-item-info p {
          font-size: 12px;
          color: #aaa;
          margin: 0;
        }

        .tc-no-list {
          padding: 20px 16px;
          font-size: 13px;
          color: #ccc;
          text-align: center;
        }

        /* Scrollbar */
        .tc-conv-list::-webkit-scrollbar,
        .tc-messages-area::-webkit-scrollbar,
        .tc-canvas-body::-webkit-scrollbar { width: 4px; }
        .tc-conv-list::-webkit-scrollbar-thumb,
        .tc-messages-area::-webkit-scrollbar-thumb,
        .tc-canvas-body::-webkit-scrollbar-thumb { background: #eee; border-radius: 4px; }
      `}</style>

      <div className="tc-root" style={{ height: "100vh", display: "flex", overflow: "hidden" }}>

        {/* ── SIDEBAR ───────────────────────────────────────────────────────── */}
        <aside
          className="tc-sidebar"
          style={{ display: selectedChat ? undefined : "flex" }}
        >
          <div className="tc-sidebar-header">
            <div className="tc-sidebar-title">Team Chat</div>
            <button className="tc-new-btn" onClick={() => setShowCanvas(true)} title="New conversation">
              <MessageCircle size={16} />
            </button>
          </div>

          <div className="tc-tabs">
            <button
              className={`tc-tab ${activeTab === "chats" ? "active" : ""}`}
              onClick={() => setActiveTab("chats")}
            >
              Chats
            </button>
            <button
              className={`tc-tab ${activeTab === "groups" ? "active" : ""}`}
              onClick={() => setActiveTab("groups")}
            >
              Groups
            </button>
          </div>

          <div className="tc-search-wrap">
            <Search size={14} className="tc-search-icon" />
            <input
              type="text"
              className="tc-search"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="tc-conv-list">
            {displayedList.length === 0 ? (
              <div className="tc-no-list">
                {activeTab === "chats" ? "No chats yet" : "No groups yet"}
              </div>
            ) : (
              displayedList.map((conv) => (
                <div
                  key={`${conv.type}-${conv.id}`}
                  className={`tc-conv-item ${selectedChat?.id === conv.id && selectedChat?.type === conv.type ? "active" : ""}`}
                  onClick={() => openChatWith(conv)}
                >
                  <div className={`tc-avatar sm ${conv.type === "group" ? "group" : ""}`}>
                    {conv.type === "group" ? <Hash size={16} /> : conv.avatar}
                  </div>
                  <div className="tc-conv-info">
                    <div className="tc-conv-name">{conv.name}</div>
                    <div className="tc-conv-last">{conv.lastMessage || "Start chatting..."}</div>
                  </div>
                  <div className="tc-conv-time">
                    {formatTime(conv.time)}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* ── MAIN ──────────────────────────────────────────────────────────── */}
        <main className="tc-main">
          {selectedChat ? (
            <>
              {/* Header */}
              <header className="tc-chat-header">
                <button className="tc-icon-btn" onClick={() => setSelectedChat(null)}>
                  <ArrowLeft size={17} />
                </button>
                <div className={`tc-avatar sm ${selectedChat.type === "group" ? "group" : ""}`}>
                  {selectedChat.type === "group" ? <Hash size={16} /> : selectedChat.avatar}
                </div>
                <div className="tc-header-info">
                  <div className="tc-header-name">{selectedChat.name}</div>
                  <div className={`tc-header-sub ${selectedChat.type === "individual" ? "online" : ""}`}>
                    {selectedChat.type === "group" ? "Group Chat" : "● Active now"}
                  </div>
                </div>
                {selectedChat.type === "individual" && (
                  <>
               
                  </>
                )}
                <button className="tc-icon-btn"><MoreVertical size={16} /></button>
              </header>

              {/* Messages */}
              {loadingMessages ? (
                <div className="tc-loading-wrap">
                  {[55, 70, 45, 65, 50].map((w, i) => (
                    <div
                      key={i}
                      className="tc-skel"
                      style={{
                        width: `${w}%`,
                        alignSelf: i % 2 === 0 ? "flex-start" : "flex-end",
                        animationDelay: `${i * 0.1}s`,
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className={`tc-messages-area ${messagesVisible ? "visible" : "hidden"}`}>
                  {messages.map((msg: any, idx) => {
                    const isMe = msg.senderId === myId;
                    const prevMsg = messages[idx - 1];
                    const showDate =
                      !prevMsg ||
                      new Date(msg.time).toDateString() !== new Date(prevMsg.time).toDateString();
                    const showSender =
                      selectedChat.type === "group" &&
                      !isMe &&
                      (!prevMsg || prevMsg.senderId !== msg.senderId);

                    return (
                      <React.Fragment key={idx}>
                        {showDate && (
                          <div className="tc-date-sep">
                            <span>
                              {new Date(msg.time).toLocaleDateString([], {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>
                        )}
                        <div className={`tc-msg-row ${isMe ? "me" : "them"}`}>
                          <div className={`tc-bubble ${isMe ? "me" : "them"}`}>
                            {showSender && (
                              <div className="tc-sender-name">
                                {msg.senderName || "Team Member"}
                              </div>
                            )}
                            {msg.text}
                            <div className="tc-msg-time">{formatTime(msg.time)}</div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}

              {/* Footer */}
              <footer className="tc-footer">
                {showEmoji && (
                  <div className="tc-emoji-wrap">
                    <Suspense fallback={null}>
                      <EmojiPicker
                        onEmojiClick={(data: EmojiClickData) => {
                          setMessageInput((prev) => prev + data.emoji);
                          setShowEmoji(false);
                          inputRef.current?.focus();
                        }}
                        theme="light"
                        previewConfig={{ showPreview: false }}
                      />
                    </Suspense>
                  </div>
                )}
                <div className="tc-input-row">
                  <input
                    ref={inputRef}
                    type="text"
                    className="tc-text-input"
                    placeholder="Type a message..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
                  <button
                    className="tc-icon-btn"
                    style={{ width: 32, height: 32, borderRadius: 8 }}
                    onClick={() => setShowEmoji((v) => !v)}
                  >
                    <Smile size={16} />
                  </button>
                  <button
                    className="tc-send-btn"
                    onClick={sendMessage}
                    disabled={!messageInput.trim()}
                  >
                    <Send size={15} />
                  </button>
                </div>
              </footer>
            </>
          ) : (
            <div className="tc-empty">
              <div className="tc-empty-icon">
                <MessageCircle size={30} color="#4f46e5" strokeWidth={1.5} />
              </div>
              <h3>Team Chat</h3>
              <p>Select a conversation or start a new one with your team</p>
              <button className="tc-start-btn" onClick={() => setShowCanvas(true)}>
                <Users size={16} />
                New Conversation
              </button>
            </div>
          )}
        </main>

        {/* ── CANVAS (custom, no react-bootstrap) ───────────────────────────── */}
        <AnimatePresence>
          {showCanvas && (
            <motion.div
              className="tc-canvas-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(e) => e.target === e.currentTarget && setShowCanvas(false)}
            >
              <motion.div
                className="tc-canvas"
                initial={{ x: 340 }}
                animate={{ x: 0 }}
                exit={{ x: 340 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <div className="tc-canvas-header">
                  <div className="tc-canvas-title">New Conversation</div>
                  <button className="tc-canvas-close" onClick={() => setShowCanvas(false)}>
                    <X size={15} />
                  </button>
                </div>

                <div className="tc-canvas-search-wrap">
                  <Search size={14} style={{ position: "absolute", left: 28, top: "50%", transform: "translateY(-50%)", color: "#bbb" }} />
                  <input
                    type="text"
                    className="tc-canvas-search"
                    placeholder="Search people or groups..."
                    value={canvasSearch}
                    onChange={(e) => setCanvasSearch(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="tc-canvas-body">
                  {/* Groups section */}
                  <div className="tc-section-label">Team Groups</div>
                  {filteredTeams.length === 0 ? (
                    <div className="tc-no-list">No groups found</div>
                  ) : (
                    filteredTeams.map((team) => (
                      <div
                        key={`g-${team.id}`}
                        className="tc-canvas-item"
                        onClick={() => openChatWith({ ...team, type: "group", avatar: team.name.substring(0, 2).toUpperCase() })}
                      >
                        <div className="tc-avatar group" style={{ width: 44, height: 44, fontSize: 14 }}>
                          <Hash size={17} />
                        </div>
                        <div className="tc-canvas-item-info">
                          <h6>{team.name}</h6>
                          <p>{team.users?.length || 0} members</p>
                        </div>
                      </div>
                    ))
                  )}

                  {/* Divider */}
                  <div style={{ height: 1, background: "#f5f5f5", margin: "8px 0" }} />

                  {/* Agents section */}
                  <div className="tc-section-label">Team Members</div>
                  {filteredAgents.length === 0 ? (
                    <div className="tc-no-list">No members found</div>
                  ) : (
                    filteredAgents.map((agent) => (
                      <div
                        key={`a-${agent.id}`}
                        className="tc-canvas-item"
                        onClick={() => openChatWith({ ...agent, type: "individual", avatar: agent.name.substring(0, 2).toUpperCase() })}
                      >
                        <div className="tc-avatar" style={{ width: 44, height: 44, fontSize: 14 }}>
                          {agent.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="tc-canvas-item-info">
                          <h6>{agent.name}</h6>
                          <p>Individual chat</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}