"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, Sparkles, Copy, Check, Volume2, Mic, MicOff, Trash2, AlertTriangle } from "lucide-react";
import { authFetch, getUser } from "@/lib/session";

interface ChatMessage {
  id: string;
  sender: "user" | "tutor";
  text: string;
  timestamp: string;
  aiEvaluated?: boolean;
}

function renderFormattedMarkdown(text: string) {
  const renderInline = (line: string) =>
    line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-extrabold text-slate-950">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return (
          <em key={idx} className="italic">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={idx} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[11px]">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });

  return (
    <div className="space-y-1.5">
      {text.split("\n").map((rawLine, i) => {
        const line = rawLine.trim();
        if (!line) return <div key={i} className="h-1" />;
        if (line.startsWith("### ")) {
          return (
            <h3 key={i} className="text-sm font-black text-indigo-900 pt-1">
              {renderInline(line.slice(4))}
            </h3>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h2 key={i} className="text-base font-black text-slate-950 pt-1">
              {renderInline(line.slice(3))}
            </h2>
          );
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-indigo-600 font-black">•</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+\.)\s(.*)$/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="font-extrabold text-indigo-600 shrink-0">{numMatch[1]}</span>
              <span>{renderInline(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

export default function AITutorView() {
  const [user, setUser] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const u = getUser();
    setUser(u);
    const firstName = u?.name ? u.name.split(" ")[0] : "there";
    const target = Number((u as any)?.pteGoal) || 79;
    setMessages([
      {
        id: "msg_welcome",
        sender: "tutor",
        text: `### 🤖 Hello ${firstName}! I am your PTE AI Master Coach

Ask me anything about your **${target}+ GSE** preparation:
- **Paste any Essay or Summarize Written Text** and I will grade it and fix grammar & vocabulary errors.
- **Task Strategies**: Read Aloud fluency, Repeat Sentence memory, Describe Image templates, Re-order Paragraphs, or Write From Dictation.
- **Personalized Study Plans** based on your target score and weak modules.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  }, []);

  const suggestedPrompts = [
    { label: "📊 Describe Image Template", query: "Give me the 90-band Describe Image template with an example" },
    { label: "✍️ 200-300w Essay Structure", query: "How do I structure a 200-300 word PTE Essay for 79+ GSE?" },
    { label: "🗣️ Read Aloud Fluency", query: "What are the best tips to improve Read Aloud oral fluency and pronunciation?" },
    { label: "🔄 Repeat Sentence Tips", query: "How can I score 85+ in Repeat Sentence without forgetting long sentences?" },
    { label: "🎧 Write From Dictation", query: "Give me a high-score strategy for Write From Dictation and Summarize Spoken Text" },
    { label: "📈 Daily Study Plan", query: "Build me a daily PTE study schedule to hit my target GSE score" },
  ];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = (queryText || inputQuery).trim();
    if (!textToSend || isLoading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputQuery("");
    setIsLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== "msg_welcome")
        .map((m) => ({
          role: m.sender === "user" ? "user" : "model",
          content: m.text,
        }));

      const res = await authFetch("/api/tutor", {
        method: "POST",
        body: JSON.stringify({
          messages: historyPayload,
          userMessage: textToSend,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.reply) {
        setErrorMsg(data.error || data.message || "AI Tutor could not respond. Please try again.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `tutor_${Date.now()}`,
          sender: "tutor",
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          aiEvaluated: Boolean(data.aiEvaluated),
        },
      ]);
    } catch (err: any) {
      setErrorMsg(err.message || "Network error while reaching AI Tutor. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (typeof window === "undefined") return;
    if (isListeningMic) {
      recognitionRef.current?.stop();
      setIsListeningMic(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg("Voice input is not supported in this browser. Please type your question or use Chrome/Edge.");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const spoken = e.results?.[0]?.[0]?.transcript || "";
      if (spoken.trim()) {
        setInputQuery((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    rec.onend = () => setIsListeningMic(false);
    rec.onerror = () => setIsListeningMic(false);
    recognitionRef.current = rec;
    setIsListeningMic(true);
    rec.start();
  };

  const tutorAudioRef = useRef<HTMLAudioElement | null>(null);

  const speakMessage = async (text: string) => {
    if (typeof window === "undefined") return;
    if (tutorAudioRef.current) {
      tutorAudioRef.current.pause();
      tutorAudioRef.current = null;
    }
    const clean = text.replace(/[#*_`>~]/g, "").replace(/\s+/g, " ").trim().slice(0, 900);
    if (!clean) return;
    try {
      const voice = localStorage.getItem("pte_neural_voice") || "en-US";
      const audio = new Audio(`/api/tts?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(clean)}`);
      tutorAudioRef.current = audio;
      await audio.play();
    } catch {
      setErrorMsg("Unable to play AI coach voice right now. Please check speaker permissions.");
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "U";

  return (
    <div className="flex flex-col h-[calc(100dvh-135px)] min-h-[500px] max-w-5xl mx-auto bg-white border border-slate-200 rounded-2xl sm:rounded-3xl shadow-sm overflow-hidden">
      {/* Top Header */}
      <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-md shrink-0">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-100">PTE AI Master Coach</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live AI Coach
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
              Personalized Speaking, Writing, Reading, Listening &amp; Essay Feedback
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setErrorMsg(null);
            setMessages([
              {
                id: "msg_welcome",
                sender: "tutor",
                text: "Chat cleared! Ask me any PTE Academic question or paste an essay/summary for instant feedback.",
                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              },
            ]);
          }}
          className="text-xs font-semibold text-slate-300 hover:text-rose-400 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear Chat
        </button>
      </div>

      {/* Preset Suggested Prompts */}
      <div className="p-2.5 sm:p-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto scrollbar-thin">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap ml-1">
          Quick Ask:
        </span>
        {suggestedPrompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(p.query)}
            disabled={isLoading}
            className="text-xs font-bold text-slate-700 hover:text-indigo-600 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 px-3 py-1.5 rounded-xl whitespace-nowrap shadow-2xs transition-all cursor-pointer disabled:opacity-50"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"} items-start gap-2.5 sm:gap-3`}
          >
            {m.sender === "tutor" && (
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0 mt-1">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[85%] sm:max-w-2xl rounded-2xl p-4 sm:p-5 shadow-xs text-xs leading-relaxed break-words ${
                m.sender === "user"
                  ? "bg-indigo-600 text-white font-medium rounded-tr-none"
                  : "bg-white border border-slate-200 text-slate-800 rounded-tl-none"
              }`}
            >
              {m.sender === "tutor" ? (
                renderFormattedMarkdown(m.text)
              ) : (
                <div className="whitespace-pre-wrap">{m.text}</div>
              )}

              <div
                className={`mt-3 pt-2 border-t flex items-center justify-between gap-3 text-[10px] ${
                  m.sender === "user" ? "border-indigo-500/50 text-indigo-200" : "border-slate-100 text-slate-400"
                }`}
              >
                <span>{m.timestamp}</span>
                {m.sender === "tutor" && (
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => speakMessage(m.text)}
                      className="text-slate-500 hover:text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
                      title="Listen to reply"
                    >
                      <Volume2 className="w-3 h-3" /> Listen
                    </button>
                    <button
                      onClick={() => handleCopy(m.text, m.id)}
                      className="text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="w-3 h-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {m.sender === "user" && (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black shrink-0 mt-1">
                {userInitial}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 shadow-xs flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" />
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.15s]" />
              <div className="w-2 h-2 rounded-full bg-purple-500 animate-bounce [animation-delay:0.3s]" />
              <span className="text-xs text-slate-500 font-semibold ml-1">AI Coach is preparing your answer...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Bar */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleVoiceInput}
          className={`p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer shrink-0 ${
            isListeningMic
              ? "bg-rose-50 border-rose-300 text-rose-600 animate-pulse"
              : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600"
          }`}
          title={isListeningMic ? "Stop voice input" : "Ask by voice"}
        >
          {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSendMessage();
          }}
          placeholder="Ask any PTE question or paste an essay/summary to review..."
          className="flex-1 min-w-0 bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 sm:py-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-medium"
        />

        <button
          onClick={() => handleSendMessage()}
          disabled={!inputQuery.trim() || isLoading}
          className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
