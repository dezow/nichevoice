"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { SUPPORTED_LANGUAGES, VOICE_PRESETS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  ChevronDown,
  Globe,
  Wand2,
  User,
  UserCircle2,
  Sparkles,
  Play,
  Volume2,
} from "lucide-react";

const DESIGN_COST = 500;

export default function DesignPage() {
  const { credits, refresh } = useAuth();
  const router = useRouter();

  const [selectedSpeaker, setSelectedSpeaker] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("fr");
  const [instruct, setInstruct] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);

  async function handlePreview() {
    if (!selectedSpeaker) return;
    setPreviewing(true);
    setError("");

    try {
      // Generate a short preview using a preset sample text
      const sampleText = language === "fr"
        ? "Bonjour, voici un apercu de ma voix."
        : language === "en"
        ? "Hello, this is a preview of my voice."
        : language === "es"
        ? "Hola, esta es una muestra de mi voz."
        : language === "de"
        ? "Hallo, dies ist eine Vorschau meiner Stimme."
        : language === "it"
        ? "Ciao, questa e un anteprima della mia voce."
        : "Hello, this is a preview of my voice.";

      const data = await api.generate({
        voice_id: `preset:${selectedSpeaker}`,
        text: sampleText,
        language,
        temperature: 0.9,
      });

      // Poll for result
      const poll = setInterval(async () => {
        try {
          const job = await api.getJob(data.id);
          if (job.status === "completed") {
            clearInterval(poll);
            const url = api.getJobAudioUrl(data.id);
            const audio = new Audio(url);
            audio.play();
            setPreviewAudio(audio);
            setPreviewing(false);
          } else if (job.status === "failed") {
            clearInterval(poll);
            setError("Preview generation failed.");
            setPreviewing(false);
          }
        } catch {
          clearInterval(poll);
          setPreviewing(false);
        }
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Preview failed.");
      setPreviewing(false);
    }
  }

  async function handleCreate() {
    if (!selectedSpeaker || !name.trim()) return;
    if (credits < DESIGN_COST) {
      setError("Not enough credits.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await api.createDesignedVoice({
        name: name.trim(),
        speaker: selectedSpeaker,
        instruct: instruct.trim(),
        language,
      });
      await refresh();
      router.push("/dashboard/voices");
    } catch (err: any) {
      setError(err.message || "Failed to create voice.");
    } finally {
      setLoading(false);
    }
  }

  const formValid =
    selectedSpeaker !== null && name.trim().length > 0 && credits >= DESIGN_COST;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 lg:p-10">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
          <Wand2 className="h-6 w-6 text-violet-400" />
          Design a Voice
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Pick a speaker preset and style it with natural-language instructions. Costs {DESIGN_COST.toLocaleString()} credits.
        </p>
      </div>

      {/* Speaker grid */}
      <div>
        <label className="mb-3 block text-sm font-medium text-zinc-300">
          Choose a speaker preset
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {VOICE_PRESETS.map((preset) => {
            const selected = selectedSpeaker === preset.name;
            const isMale = preset.gender === "male";
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => setSelectedSpeaker(preset.name)}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer",
                  selected
                    ? "border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/50"
                    : "border-zinc-800 bg-zinc-900 hover:border-zinc-700 hover:bg-zinc-800/80"
                )}
              >
                <div className="flex w-full items-center gap-2">
                  <div
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full",
                      isMale ? "bg-sky-500/15 text-sky-400" : "bg-pink-500/15 text-pink-400"
                    )}
                  >
                    {isMale ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <UserCircle2 className="h-4 w-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-zinc-100 capitalize">
                      {preset.name.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {preset.gender} &middot; {preset.origin}
                    </p>
                  </div>
                  {selected && (
                    <div className="h-2.5 w-2.5 rounded-full bg-violet-500" />
                  )}
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice name */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-zinc-300">Voice name</label>
        <input
          type="text"
          required
          placeholder="e.g. French Storyteller"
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

      {/* Instruct */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300">
          <Sparkles className="h-3.5 w-3.5" />
          Style instructions
          <span className="ml-auto text-xs font-normal text-zinc-500">Optional</span>
        </label>
        <textarea
          rows={3}
          placeholder="Describe the speaking style you want. Examples:&#10;- Speak slowly and calmly, like a meditation guide&#10;- Energetic and upbeat, like a podcast host&#10;- Warm and gentle, as if reading a bedtime story"
          value={instruct}
          onChange={(e) => setInstruct(e.target.value)}
          className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          onClick={handlePreview}
          disabled={!selectedSpeaker || previewing}
        >
          {previewing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {previewing ? "Generating preview..." : "Preview Voice"}
        </Button>

        <Button
          onClick={handleCreate}
          disabled={!formValid || loading}
          size="lg"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          {loading ? "Creating voice..." : `Create Voice (${DESIGN_COST.toLocaleString()} credits)`}
        </Button>
      </div>
    </div>
  );
}
