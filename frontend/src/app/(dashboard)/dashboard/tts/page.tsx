"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { cn, formatCredits } from "@/lib/utils";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Volume2,
  Download,
  ChevronDown,
  Thermometer,
  Type,
  Globe,
  Mic,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
} from "lucide-react";

interface Voice {
  id: string;
  name: string;
  voice_type: string;
  language: string;
}

type JobStatus = "pending" | "processing" | "completed" | "failed";

interface Job {
  id: string;
  status: JobStatus;
  error?: string;
}

const MAX_CHARS = 5000;

export default function TTSPage() {
  const { credits, refresh } = useAuth();

  // Form state
  const [voices, setVoices] = useState<Voice[]>([]);
  const [voiceId, setVoiceId] = useState("");
  const [language, setLanguage] = useState("fr");
  const [text, setText] = useState("");
  const [temperature, setTemperature] = useState(0.9);

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load voices
  useEffect(() => {
    api
      .getVoices()
      .then((data: Voice[]) => {
        setVoices(data);
        if (data.length > 0 && !voiceId) setVoiceId(data[0].id);
      })
      .catch(() => {});
  }, []);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const pollJob = useCallback((jobId: string) => {
    pollRef.current = setInterval(async () => {
      try {
        const data = await api.getJob(jobId);
        setJob(data);
        if (data.status === "completed") {
          if (pollRef.current) clearInterval(pollRef.current);
          setAudioUrl(api.getJobAudioUrl(jobId));
          setGenerating(false);
          refresh();
        } else if (data.status === "failed") {
          if (pollRef.current) clearInterval(pollRef.current);
          setError(data.error || "Generation failed.");
          setGenerating(false);
        }
      } catch {
        if (pollRef.current) clearInterval(pollRef.current);
        setError("Failed to check job status.");
        setGenerating(false);
      }
    }, 2000);
  }, [refresh]);

  async function handleGenerate() {
    if (!voiceId || !text.trim()) return;
    setError("");
    setAudioUrl(null);
    setJob(null);
    setGenerating(true);

    try {
      const data = await api.generate({
        voice_id: voiceId,
        text: text.trim(),
        language,
        temperature,
      });
      setJob(data);
      pollJob(data.id);
    } catch (err: any) {
      setError(err.message || "Generation failed.");
      setGenerating(false);
    }
  }

  const cost = text.length;
  const canGenerate = voiceId && text.trim().length > 0 && text.length <= MAX_CHARS && cost <= credits;

  const statusIcon = {
    pending: <Clock className="h-4 w-4 text-zinc-400" />,
    processing: <Loader2 className="h-4 w-4 animate-spin text-violet-400" />,
    completed: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
    failed: <XCircle className="h-4 w-4 text-red-400" />,
  };

  const statusLabel = {
    pending: "Queued",
    processing: "Generating...",
    completed: "Done",
    failed: "Failed",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 lg:p-10">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-violet-400" />
          Text to Speech
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Generate natural speech from text using your voices.
        </p>
      </div>

      {/* Controls row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Voice selector */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
            <Mic className="h-3.5 w-3.5" />
            Voice
          </label>
          <div className="relative">
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-zinc-700 bg-zinc-800 pl-3 pr-9 text-sm text-zinc-100 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            >
              {voices.length === 0 && (
                <option value="">No voices available</option>
              )}
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.voice_type})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          </div>
        </div>

        {/* Language selector */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
            <Globe className="h-3.5 w-3.5" />
            Language
          </label>
          <div className="relative">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-zinc-700 bg-zinc-800 pl-3 pr-9 text-sm text-zinc-100 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.native})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          </div>
        </div>

        {/* Temperature */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
            <Thermometer className="h-3.5 w-3.5" />
            Temperature
            <span className="ml-auto text-xs text-zinc-500">{temperature.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min={0.1}
            max={1.5}
            step={0.1}
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-700 accent-violet-500 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-violet-500"
          />
          <div className="mt-1 flex justify-between text-[10px] text-zinc-600">
            <span>Precise</span>
            <span>Creative</span>
          </div>
        </div>
      </div>

      {/* Text input */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
          <Type className="h-3.5 w-3.5" />
          Text
        </label>
        <textarea
          rows={6}
          maxLength={MAX_CHARS}
          placeholder="Enter the text you want to convert to speech..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
        />
        <div className="mt-1 flex items-center justify-between text-xs">
          <span className={cn("text-zinc-500", text.length > MAX_CHARS && "text-red-400")}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
          </span>
          <span className="text-zinc-500">
            Cost: <span className="font-medium text-zinc-300">{formatCredits(cost)} credits</span>
            {" "}(you have {formatCredits(credits)})
          </span>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Generate button */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleGenerate}
          disabled={!canGenerate || generating}
          size="lg"
          className="min-w-[180px]"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          {generating ? "Generating..." : "Generate Speech"}
        </Button>

        {cost > credits && text.length > 0 && (
          <p className="text-sm text-amber-400">Not enough credits</p>
        )}
      </div>

      {/* Job status */}
      {job && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-sm">
            {statusIcon[job.status]}
            <span className="font-medium text-zinc-200">{statusLabel[job.status]}</span>
          </div>
        </div>
      )}

      {/* Audio player */}
      {audioUrl && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
          <p className="mb-3 text-sm font-medium text-zinc-300">Generated Audio</p>
          <audio controls src={audioUrl} className="w-full mb-3" />
          <a
            href={audioUrl}
            download
            className="inline-flex items-center gap-1.5 text-sm text-violet-400 hover:text-violet-300 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download audio
          </a>
        </div>
      )}
    </div>
  );
}
