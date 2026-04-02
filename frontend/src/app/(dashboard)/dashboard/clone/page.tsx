"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { cn, formatDuration } from "@/lib/utils";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Upload,
  Loader2,
  ChevronDown,
  Globe,
  Mic2,
  FileAudio,
  Play,
  Pause,
  X,
  Info,
  Type,
  Crown,
} from "lucide-react";

const CLONE_COST = 1000;
const ACCEPTED_AUDIO = ".wav,.mp3,.flac,.ogg,.m4a,.webm";

export default function ClonePage() {
  const { plan, credits, refresh } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [language, setLanguage] = useState("fr");
  const [referenceText, setReferenceText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileDuration, setFileDuration] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canClone = plan !== "free";
  const canICL = plan === "creator" || plan === "pro";

  const processFile = useCallback((f: File) => {
    setFile(f);
    setError("");

    // Get duration
    const url = URL.createObjectURL(f);
    const audio = new Audio(url);
    audio.addEventListener("loadedmetadata", () => {
      setFileDuration(audio.duration);
      URL.revokeObjectURL(url);
    });
    audio.addEventListener("error", () => {
      setFileDuration(null);
      URL.revokeObjectURL(url);
    });
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("audio/")) {
      processFile(f);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  }

  function togglePlay() {
    if (!file) return;
    if (!audioRef.current) {
      const url = URL.createObjectURL(file);
      audioRef.current = new Audio(url);
      audioRef.current.addEventListener("ended", () => setPlaying(false));
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  }

  function removeFile() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setFile(null);
    setFileDuration(null);
    setPlaying(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit() {
    if (!file || !name.trim()) return;
    if (!canClone) {
      setError("Upgrade to Starter or higher to clone voices.");
      return;
    }
    if (credits < CLONE_COST) {
      setError("Not enough credits. Voice cloning costs 1,000 credits.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("language", language);
      formData.append("audio", file);
      if (referenceText.trim()) {
        formData.append("reference_text", referenceText.trim());
      }
      await api.createClonedVoice(formData);
      await refresh();
      router.push("/dashboard/voices");
    } catch (err: any) {
      setError(err.message || "Failed to create voice clone.");
    } finally {
      setLoading(false);
    }
  }

  const formValid = name.trim().length > 0 && file !== null && canClone && credits >= CLONE_COST;

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6 lg:p-10">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
          <Mic2 className="h-6 w-6 text-violet-400" />
          Clone a Voice
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Upload reference audio to create a cloned voice. Costs {CLONE_COST.toLocaleString()} credits.
        </p>
      </div>

      {/* Plan restrictions */}
      {!canClone && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300 flex items-start gap-2">
          <Crown className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Upgrade required</p>
            <p className="text-amber-400">
              Voice cloning requires <span className="font-semibold">Starter</span> plan or higher.
              Upgrade in Settings to unlock this feature.
            </p>
          </div>
        </div>
      )}

      {/* Plan capability info */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-xs text-zinc-400 flex items-start gap-2">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
        <div className="space-y-1">
          <p><span className="text-zinc-300 font-medium">Starter+</span>: x-vector cloning (voice similarity from audio features)</p>
          <p><span className="text-zinc-300 font-medium">Creator+</span>: ICL cloning (in-context learning for higher fidelity — provide transcription below)</p>
        </div>
      </div>

      {/* Voice name */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-zinc-300">Voice name</label>
        <input
          type="text"
          required
          placeholder="e.g. My narrator voice"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
        />
      </div>

      {/* Language */}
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

      {/* Audio upload */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
          <FileAudio className="h-3.5 w-3.5" />
          Reference audio
        </label>

        {!file ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 transition-colors",
              dragOver
                ? "border-violet-500 bg-violet-500/10"
                : "border-zinc-700 bg-zinc-800/50 hover:border-zinc-600 hover:bg-zinc-800"
            )}
          >
            <Upload className="mb-3 h-8 w-8 text-zinc-500" />
            <p className="text-sm text-zinc-300">
              Drag and drop audio, or{" "}
              <span className="font-medium text-violet-400">browse</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              WAV, MP3, FLAC, OGG, M4A (5-30 seconds recommended)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_AUDIO}
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-3">
            <Button variant="ghost" size="icon" onClick={togglePlay} className="shrink-0">
              {playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-200">{file.name}</p>
              <p className="text-xs text-zinc-500">
                {(file.size / 1024 / 1024).toFixed(1)} MB
                {fileDuration !== null && ` \u2022 ${formatDuration(fileDuration)}`}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={removeFile} className="shrink-0 text-zinc-500 hover:text-red-400">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Reference text (ICL) */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
          <Type className="h-3.5 w-3.5" />
          Reference transcription
          <span className="ml-1 rounded bg-violet-600/20 px-1.5 py-0.5 text-[10px] font-medium text-violet-400">
            Creator+
          </span>
          <span className="ml-auto text-xs font-normal text-zinc-500">Optional</span>
        </label>
        <textarea
          rows={3}
          disabled={!canICL}
          placeholder={
            canICL
              ? "Paste the exact transcription of your reference audio for higher-fidelity ICL cloning..."
              : "Upgrade to Creator plan to use ICL cloning with transcription"
          }
          value={referenceText}
          onChange={(e) => setReferenceText(e.target.value)}
          className={cn(
            "w-full resize-y rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20",
            !canICL && "cursor-not-allowed opacity-50"
          )}
        />
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Submit */}
      <Button
        onClick={handleSubmit}
        disabled={!formValid || loading}
        size="lg"
        className="w-full sm:w-auto"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Mic2 className="h-4 w-4" />
        )}
        {loading ? "Creating voice..." : `Create Voice (${CLONE_COST.toLocaleString()} credits)`}
      </Button>
    </div>
  );
}
