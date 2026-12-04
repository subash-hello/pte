"use client";

import React, { useState, useEffect, useRef } from "react";
import { Volume2, Play, AlertTriangle, CheckCircle2 } from "lucide-react";

interface AudioPlayerProps {
  audioTextPrompt?: string;
  audioUrl?: string;
  autoPlayDelaySeconds?: number;
  onAudioEnded?: () => void;
  singlePlayOnly?: boolean;
}

export default function AudioPlayer({
  audioTextPrompt,
  audioUrl,
  autoPlayDelaySeconds = 3,
  onAudioEnded,
  singlePlayOnly = false,
}: AudioPlayerProps) {
  const [status, setStatus] = useState<"idle" | "countdown" | "playing" | "ended" | "error">("idle");
  const [countdownLeft, setCountdownLeft] = useState(autoPlayDelaySeconds);
  const [playedCount, setPlayedCount] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Reset when prompt changes
  useEffect(() => {
    setStatus("idle");
    setCountdownLeft(autoPlayDelaySeconds);
    setPlayedCount(0);
    setProgressPct(0);
    setErrorMsg(null);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [audioUrl, audioTextPrompt, autoPlayDelaySeconds]);

  // Load available voices
  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const loadVoices = () => {
      const avail = window.speechSynthesis.getVoices();
      if (avail.length > 0) {
        setVoices(avail);
        const saved = localStorage.getItem("pte_selected_voice");
        if (saved && avail.some((v) => v.voiceURI === saved)) {
          setSelectedVoiceURI(saved);
          return;
        }
        const enVoice = avail.find((v) => v.lang.startsWith("en"));
        setSelectedVoiceURI(enVoice ? enVoice.voiceURI : avail[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  // Countdown before playing
  useEffect(() => {
    if (status !== "countdown") return;
    if (countdownLeft > 0) {
      const timer = setTimeout(() => setCountdownLeft((p) => p - 1), 1000);
      return () => clearTimeout(timer);
    }
    startPlayback();
  }, [status, countdownLeft]);

  const startPlayback = () => {
    if (singlePlayOnly && playedCount >= 1) return;
    setErrorMsg(null);

    // 1. Prefer real audio file when audioUrl is present
    if (audioUrl && audioRef.current) {
      setStatus("playing");
      audioRef.current.currentTime = 0;
      audioRef.current
        .play()
        .then(() => {
          setPlayedCount((c) => c + 1);
        })
        .catch(() => {
          setStatus("error");
          setErrorMsg("Audio file failed to play. Click Play Audio to retry.");
        });
      return;
    }

    // 2. Real browser SpeechSynthesis playback (only marks ended on actual onend event)
    if (audioTextPrompt && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(audioTextPrompt);
      utterance.rate = 0.95;
      utterance.lang = "en-US";
      const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
      if (chosen) utterance.voice = chosen;

      utterance.onstart = () => {
        setStatus("playing");
        setProgressPct(15);
      };
      utterance.onboundary = (ev: any) => {
        if (audioTextPrompt.length > 0 && typeof ev.charIndex === "number") {
          setProgressPct(Math.min(98, Math.round((ev.charIndex / audioTextPrompt.length) * 100)));
        }
      };
      utterance.onend = () => {
        setProgressPct(100);
        setPlayedCount((c) => c + 1);
        setStatus("ended");
        if (onAudioEnded) onAudioEnded();
      };
      utterance.onerror = () => {
        setStatus("error");
        setErrorMsg("Audio playback failed in this browser. Please check speaker permissions or try Chrome/Edge.");
      };

      setStatus("playing");
      window.speechSynthesis.speak(utterance);
      return;
    }

    setStatus("error");
    setErrorMsg("No audio source available for this item.");
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              status === "playing"
                ? "bg-indigo-600 text-white"
                : status === "ended"
                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                : status === "error"
                ? "bg-rose-50 text-rose-600 border border-rose-200"
                : "bg-indigo-50 text-indigo-600 border border-indigo-100"
            }`}
          >
            {status === "ended" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : status === "error" ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <Volume2 className={`w-4 h-4 ${status === "playing" ? "animate-pulse" : ""}`} />
            )}
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 block">
              {status === "idle" && "Audio Prompt Ready"}
              {status === "countdown" && `Audio Starting in ${countdownLeft}s`}
              {status === "playing" && "Playing Audio Prompt..."}
              {status === "ended" && `Audio Complete (Played ${playedCount}${singlePlayOnly ? "/1" : "x"})`}
              {status === "error" && "Audio Playback Error"}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              {audioUrl ? "Audio Recording Track" : "Spoken Prompt Engine"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={startPlayback}
          disabled={status === "playing" || (singlePlayOnly && playedCount >= 1)}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>
            {status === "playing"
              ? "Playing..."
              : playedCount > 0
              ? singlePlayOnly
                ? "Played"
                : "Replay Audio"
              : "Play Audio"}
          </span>
        </button>
      </div>

      {/* Real <audio> element when audioUrl is provided */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          controls
          onPlay={() => setStatus("playing")}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration > 0) {
              setProgressPct(Math.round((el.currentTime / el.duration) * 100));
            }
          }}
          onEnded={() => {
            setProgressPct(100);
            setStatus("ended");
            if (onAudioEnded) onAudioEnded();
          }}
          onError={() => {
            setStatus("error");
            setErrorMsg("Unable to load audio file.");
          }}
          className="w-full h-9"
        />
      )}

      {/* Playback Progress Bar */}
      {!audioUrl && (
        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
          <div
            className="bg-indigo-600 h-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Voice selector (only when using speechSynthesis) */}
      {!audioUrl && voices.length > 0 && (
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2">
          <label className="text-[11px] font-bold text-slate-500 shrink-0">Voice Accent:</label>
          <select
            value={selectedVoiceURI}
            onChange={(e) => {
              setSelectedVoiceURI(e.target.value);
              try {
                localStorage.setItem("pte_selected_voice", e.target.value);
              } catch {}
            }}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
          >
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
