"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Volume2, Play, Pause, RotateCcw, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

interface AudioPlayerProps {
  audioTextPrompt?: string;
  audioUrl?: string;
  autoPlayDelaySeconds?: number;
  onAudioEnded?: () => void;
  singlePlayOnly?: boolean;
}

const NEURAL_VOICES = [
  { id: "en-AU", label: "Aoede — Australian Female (Neural Human)" },
  { id: "en-GB", label: "Kore — British Female (Neural Human)" },
  { id: "en-US", label: "Zephyr — American Female (Neural Human)" },
  { id: "male-GB", label: "Charon — British Male (Neural Human)" },
  { id: "male-US", label: "Fenrir — American Male (Neural Human)" },
];

export default function AudioPlayer({
  audioTextPrompt,
  audioUrl,
  autoPlayDelaySeconds = 3,
  onAudioEnded,
  singlePlayOnly = false,
}: AudioPlayerProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused" | "ended" | "error">("idle");
  const [playedCount, setPlayedCount] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<string>("en-AU");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pte_neural_voice");
      if (saved && NEURAL_VOICES.some((v) => v.id === saved)) {
        setSelectedVoice(saved);
      }
    } catch {}
  }, []);

  // Build real playable audio source URL: explicit audioUrl OR server-side neural TTS audio file
  const resolvedAudioSrc = useMemo(() => {
    if (audioUrl && audioUrl.trim().length > 0) return audioUrl.trim();
    if (audioTextPrompt && audioTextPrompt.trim().length > 0) {
      return `/api/tts?voice=${encodeURIComponent(selectedVoice)}&text=${encodeURIComponent(audioTextPrompt.trim())}`;
    }
    return "";
  }, [audioUrl, audioTextPrompt, selectedVoice]);

  // Reset when prompt or voice changes
  useEffect(() => {
    setStatus("idle");
    setPlayedCount(0);
    setProgressPct(0);
    setDurationSec(0);
    setCurrentSec(0);
    setErrorMsg(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [resolvedAudioSrc, autoPlayDelaySeconds]);

  const handlePlayToggle = async () => {
    if (!resolvedAudioSrc || !audioRef.current) {
      setStatus("error");
      setErrorMsg("No audio source available for this item.");
      return;
    }

    if (status === "playing") {
      audioRef.current.pause();
      setStatus("paused");
      return;
    }

    if (singlePlayOnly && playedCount >= 1 && status === "ended") return;

    setErrorMsg(null);
    setStatus("loading");
    try {
      if (status === "ended" || audioRef.current.ended) {
        audioRef.current.currentTime = 0;
        setProgressPct(0);
      }
      await audioRef.current.play();
      setStatus("playing");
    } catch {
      setStatus("error");
      setErrorMsg("Unable to start audio playback. Please check your speakers and click Play Audio again.");
    }
  };

  const handleReplay = async () => {
    if (singlePlayOnly && playedCount >= 1) return;
    if (!audioRef.current) return;
    setErrorMsg(null);
    setStatus("loading");
    try {
      audioRef.current.currentTime = 0;
      setProgressPct(0);
      await audioRef.current.play();
      setStatus("playing");
    } catch {
      setStatus("error");
      setErrorMsg("Unable to replay audio. Please try again.");
    }
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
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
            {status === "loading" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : status === "ended" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : status === "error" ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <Volume2 className={`w-4 h-4 ${status === "playing" ? "animate-pulse" : ""}`} />
            )}
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 block">
              {status === "idle" && "Neural Audio Prompt Ready"}
              {status === "loading" && "Loading Human Voice Audio..."}
              {status === "playing" && "Playing Audio Prompt..."}
              {status === "paused" && "Audio Paused"}
              {status === "ended" && `Audio Complete (Played ${playedCount}${singlePlayOnly ? "/1" : "x"})`}
              {status === "error" && "Audio Playback Error"}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              {audioUrl ? "Official Studio Audio Track" : "HD Human Neural Voice Engine"}
              {durationSec > 0 ? ` · ${formatTime(currentSec)} / ${formatTime(durationSec)}` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            disabled={status === "loading" || (singlePlayOnly && playedCount >= 1 && status === "ended")}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            {status === "loading" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : status === "playing" ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>
              {status === "loading"
                ? "Loading..."
                : status === "playing"
                ? "Pause"
                : status === "paused"
                ? "Resume"
                : status === "ended"
                ? singlePlayOnly
                  ? "Played"
                  : "Replay Audio"
                : "Play Audio"}
            </span>
          </button>

          {!singlePlayOnly && playedCount > 0 && status !== "loading" && (
            <button
              type="button"
              onClick={handleReplay}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Replay from beginning"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay</span>
            </button>
          )}
        </div>
      </div>

      {/* Real HTML5 <audio> player backed by /api/tts or explicit audioUrl */}
      {resolvedAudioSrc && (
        <audio
          ref={audioRef}
          src={resolvedAudioSrc}
          preload="none"
          controls
          onLoadedMetadata={(e) => {
            setDurationSec(e.currentTarget.duration || 0);
          }}
          onPlay={() => {
            setErrorMsg(null);
            setStatus("playing");
          }}
          onPause={(e) => {
            if (!e.currentTarget.ended && status === "playing") {
              setStatus("paused");
            }
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentSec(el.currentTime || 0);
            if (el.duration > 0) {
              setDurationSec(el.duration);
              setProgressPct(Math.round((el.currentTime / el.duration) * 100));
            }
          }}
          onEnded={() => {
            setProgressPct(100);
            setPlayedCount((c) => c + 1);
            setStatus("ended");
            if (onAudioEnded) onAudioEnded();
          }}
          onError={() => {
            setStatus("error");
            setErrorMsg("Unable to load audio stream. Please click Play Audio to retry.");
          }}
          className="w-full h-9"
        />
      )}

      {/* Visual Progress Bar */}
      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-200 ${status === "ended" ? "bg-emerald-500" : "bg-indigo-600"}`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Human Neural Voice Selector */}
      {!audioUrl && (
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2">
          <label className="text-[11px] font-bold text-slate-500 shrink-0">Neural Voice Accent:</label>
          <select
            value={selectedVoice}
            onChange={(e) => {
              setSelectedVoice(e.target.value);
              try {
                localStorage.setItem("pte_neural_voice", e.target.value);
              } catch {}
            }}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
          >
            {NEURAL_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
