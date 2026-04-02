"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Mic2,
  Wand2,
  Play,
  Pause,
  Trash2,
  Plus,
  Loader2,
  AudioLines,
  Globe,
  Calendar,
  Sparkles,
} from "lucide-react";

interface Voice {
  id: string;
  name: string;
  voice_type: string;
  language: string;
  preview_audio_path?: string | null;
  created_at: string;
}

export default function VoicesPage() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    loadVoices();
  }, []);

  async function loadVoices() {
    try {
      const data = await api.getVoices();
      setVoices(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }

  function handlePlay(voice: Voice) {
    if (!voice.preview_audio_path) return;

    // Stop current
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }

    if (playingId === voice.id) {
      setPlayingId(null);
      setAudioEl(null);
      return;
    }

    const audio = new Audio(voice.preview_audio_path);
    audio.addEventListener("ended", () => {
      setPlayingId(null);
      setAudioEl(null);
    });
    audio.play();
    setPlayingId(voice.id);
    setAudioEl(audio);
  }

  async function handleDelete(voiceId: string) {
    setDeletingId(voiceId);
    try {
      await api.deleteVoice(voiceId);
      setVoices((prev) => prev.filter((v) => v.id !== voiceId));
    } catch {
      // silently fail
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  const typeBadge = (type: string) => {
    const isCloned = type === "cloned";
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
          isCloned
            ? "bg-emerald-500/15 text-emerald-400"
            : "bg-violet-500/15 text-violet-400"
        )}
      >
        {isCloned ? (
          <Mic2 className="h-2.5 w-2.5" />
        ) : (
          <Wand2 className="h-2.5 w-2.5" />
        )}
        {type}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 lg:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
            <AudioLines className="h-6 w-6 text-violet-400" />
            My Voices
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {voices.length} voice{voices.length !== 1 ? "s" : ""} in your library
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/clone">
            <Button variant="secondary" size="sm">
              <Mic2 className="h-3.5 w-3.5" />
              Clone a Voice
            </Button>
          </Link>
          <Link href="/dashboard/design">
            <Button size="sm">
              <Wand2 className="h-3.5 w-3.5" />
              Design a Voice
            </Button>
          </Link>
        </div>
      </div>

      {/* Empty state */}
      {voices.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800">
            <Sparkles className="h-7 w-7 text-zinc-500" />
          </div>
          <h2 className="text-lg font-semibold text-zinc-200">No voices yet</h2>
          <p className="mt-1 max-w-sm text-sm text-zinc-500">
            Create your first voice by cloning from audio or designing from a speaker preset.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Link href="/dashboard/clone">
              <Button variant="secondary">
                <Mic2 className="h-4 w-4" />
                Clone a Voice
              </Button>
            </Link>
            <Link href="/dashboard/design">
              <Button>
                <Wand2 className="h-4 w-4" />
                Design a Voice
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Voice grid */}
      {voices.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {voices.map((voice) => (
            <div
              key={voice.id}
              className="group relative flex flex-col rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition-colors hover:border-zinc-700"
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-zinc-100">
                    {voice.name}
                  </h3>
                  <div className="mt-1.5">{typeBadge(voice.voice_type)}</div>
                </div>
                {voice.preview_audio_path && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handlePlay(voice)}
                    className="shrink-0"
                  >
                    {playingId === voice.id ? (
                      <Pause className="h-4 w-4 text-violet-400" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>

              {/* Meta */}
              <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                <span className="flex items-center gap-1">
                  <Globe className="h-3 w-3" />
                  {voice.language.toUpperCase()}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(voice.created_at)}
                </span>
              </div>

              {/* Delete */}
              <div className="mt-3 border-t border-zinc-800 pt-3">
                {confirmDeleteId === voice.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">Delete this voice?</span>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(voice.id)}
                      disabled={deletingId === voice.id}
                    >
                      {deletingId === voice.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        "Yes, delete"
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteId(voice.id)}
                    className="text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
