'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Volume2, Mic, CheckCircle2, Play, Square, ArrowRight, ShieldCheck, AlertTriangle, Loader2 } from 'lucide-react';

interface MockTestEquipmentCheckProps {
  onComplete?: () => void;
  onProceed?: () => void;
  onCancel?: () => void;
  testTitle?: string;
}

const SAMPLE_AUDIO_URL =
  '/api/tts?sample=1&voice=en-AU&text=' +
  encodeURIComponent(
    'This is an official PTE Academic audio verification test. If you can hear this voice clearly, check the box below to confirm your headphones.'
  );

export default function MockTestEquipmentCheck({
  onComplete,
  onProceed,
  onCancel,
  testTitle = 'Full-Length PTE Academic Mock Test',
}: MockTestEquipmentCheckProps) {
  const handleProceed = () => {
    if (onProceed) onProceed();
    else if (onComplete) onComplete();
  };
  const [samplePlayed, setSamplePlayed] = useState(false);
  const [audioConfirmed, setAudioConfirmed] = useState(false);
  const [isPlayingSample, setIsPlayingSample] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const [micTested, setMicTested] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sampleAudioRef.current) sampleAudioRef.current.pause();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const handlePlaySample = async () => {
    setAudioError(null);
    if (!sampleAudioRef.current) return;

    if (isPlayingSample) {
      sampleAudioRef.current.pause();
      setIsPlayingSample(false);
      return;
    }

    setIsLoadingSample(true);
    try {
      sampleAudioRef.current.currentTime = 0;
      await sampleAudioRef.current.play();
      setIsLoadingSample(false);
      setIsPlayingSample(true);
    } catch {
      setIsLoadingSample(false);
      setIsPlayingSample(false);
      setAudioError('Audio playback failed in this browser. Please check speaker permissions and retry.');
    }
  };

  const handleStartMicTest = async () => {
    setMicError(null);
    setRecordingUrl(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAudioLevel(Math.min(100, Math.round(avg * 1.5)));
        animFrameRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordingUrl(url);
        setMicTested(true);
        setIsRecording(false);
        setAudioLevel(0);
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      setIsRecording(true);

      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 4000);
    } catch {
      setMicError('Microphone access denied. Please allow microphone permissions in your browser settings.');
    }
  };

  const handleStopMicTest = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-8">
        {/* Header */}
        <div className="border-b border-slate-100 pb-6 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-widest mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Official Test Readiness Check
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">{testTitle}</h1>
            <p className="text-sm text-slate-500 mt-1">
              Verify your headphones and microphone before the exam timer begins.
            </p>
          </div>
        </div>

        {/* Step 1: Headset / Audio Check */}
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${audioConfirmed ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>
                <Volume2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">1. Headset &amp; Speaker Check</h3>
                <p className="text-xs text-slate-500">Play the human neural voice sample and confirm you can hear it clearly.</p>
              </div>
            </div>
            {audioConfirmed && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> Audio Verified
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePlaySample}
              disabled={isLoadingSample}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              {isLoadingSample ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isPlayingSample ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              {isLoadingSample ? 'Loading Sample...' : isPlayingSample ? 'Stop Sample' : samplePlayed ? 'Replay Sample Audio' : 'Play Sample Audio'}
            </button>

            <label className={`flex items-center gap-2 text-xs font-semibold ${samplePlayed ? 'text-slate-700 cursor-pointer' : 'text-slate-400 cursor-not-allowed'}`}>
              <input
                type="checkbox"
                checked={audioConfirmed}
                disabled={!samplePlayed}
                onChange={(e) => setAudioConfirmed(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 disabled:opacity-40"
              />
              I can hear the test sound clearly
            </label>
          </div>

          <audio
            ref={sampleAudioRef}
            src={SAMPLE_AUDIO_URL}
            preload="none"
            controls
            onPlay={() => {
              setAudioError(null);
              setIsLoadingSample(false);
              setIsPlayingSample(true);
            }}
            onPause={() => setIsPlayingSample(false)}
            onEnded={() => {
              setIsPlayingSample(false);
              setSamplePlayed(true);
            }}
            onError={() => {
              setIsLoadingSample(false);
              setIsPlayingSample(false);
              setSamplePlayed(false);
              setAudioConfirmed(false);
              setAudioError('Audio playback failed in this browser. Please check speaker permissions and click Play Sample Audio again.');
            }}
            className="w-full h-9"
          />

          {samplePlayed && !audioConfirmed && (
            <p className="text-[11px] font-bold text-indigo-600">
              Sample audio finished playing. Check the confirmation box above if you heard it clearly.
            </p>
          )}

          {audioError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {audioError}
            </div>
          )}
        </div>

        {/* Step 2: Microphone Check */}
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${micTested ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">2. Microphone Recording Check</h3>
                <p className="text-xs text-slate-500">Record a 4-second clip saying &quot;Testing my microphone for PTE Academic&quot;.</p>
              </div>
            </div>
            {micTested && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> Mic Verified
              </span>
            )}
          </div>

          {micError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {micError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartMicTest}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" /> {micTested ? 'Re-test Microphone' : 'Record 4s Sample'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopMicTest}
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-2 transition animate-pulse cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current text-rose-500" /> Recording... Click to Stop
              </button>
            )}

            {isRecording && (
              <div className="flex-1 min-w-[140px] max-w-[200px] h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-75"
                  style={{ width: `${Math.max(8, audioLevel)}%` }}
                />
              </div>
            )}

            {recordingUrl && (
              <audio src={recordingUrl} controls className="h-9 max-w-[240px]" />
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            {audioConfirmed && micTested
              ? 'All equipment verified. You are ready to start the timed mock test.'
              : 'Complete the audio verification above (microphone optional for Writing/Reading-only practice).'}
          </p>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleProceed}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Start Mock Exam <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
