"use client";

import { useEffect, useState, useCallback } from "react";
import {
  History,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Download,
  Play,
  Pause,
  Mic,
  Wand2,
  Headphones,
  FileAudio,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn, formatCredits } from "@/lib/utils";

interface Job {
  id: string;
  type: "tts" | "clone" | "design";
  text: string;
  language: string;
  status: "completed" | "processing" | "failed" | "pending";
  duration: number | null;
  credits: number;
  created_at: string;
}

interface JobsResponse {
  jobs: Job[];
  total: number;
  page: number;
  pages: number;
}

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  processing: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  failed: "bg-red-500/10 text-red-400 border-red-500/20",
  pending: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

const TYPE_ICON: Record<string, typeof Headphones> = {
  tts: Headphones,
  clone: Mic,
  design: Wand2,
};

const TYPE_LABEL: Record<string, string> = {
  tts: "TTS",
  clone: "Clone",
  design: "Design",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return "--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function HistoryPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  const fetchJobs = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const data: JobsResponse = await api.getJobs(p);
      setJobs(data.jobs);
      setTotalPages(data.pages);
      setPage(data.page);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs(page);
  }, [page, fetchJobs]);

  function toggleExpand(id: string) {
    if (expandedId === id) {
      stopAudio();
      setExpandedId(null);
    } else {
      stopAudio();
      setExpandedId(id);
    }
  }

  function stopAudio() {
    if (audioEl) {
      audioEl.pause();
      audioEl.src = "";
    }
    setPlayingId(null);
  }

  function togglePlay(jobId: string) {
    if (playingId === jobId) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(api.getJobAudioUrl(jobId));
    audio.onended = () => setPlayingId(null);
    audio.play();
    setAudioEl(audio);
    setPlayingId(jobId);
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <History className="h-6 w-6 text-violet-400" />
          <h1 className="text-2xl font-bold">Generation History</h1>
        </div>
        <p className="text-sm text-zinc-500">
          View your past voice generation jobs.
        </p>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/50 py-20">
          <FileAudio className="mb-4 h-12 w-12 text-zinc-700" />
          <h3 className="mb-1 text-lg font-semibold text-zinc-400">
            No generations yet
          </h3>
          <p className="text-sm text-zinc-600">
            Your voice generation history will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-zinc-800">
            {/* Table header */}
            <div className="hidden border-b border-zinc-800 bg-zinc-900/80 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 md:grid md:grid-cols-[140px_80px_1fr_80px_100px_80px_80px_40px]">
              <div>Date</div>
              <div>Type</div>
              <div>Text</div>
              <div>Language</div>
              <div>Status</div>
              <div>Duration</div>
              <div>Credits</div>
              <div />
            </div>

            {/* Rows */}
            {jobs.map((job) => {
              const isExpanded = expandedId === job.id;
              const TypeIcon = TYPE_ICON[job.type] || Headphones;

              return (
                <div key={job.id} className="border-b border-zinc-800 last:border-b-0">
                  {/* Main row */}
                  <button
                    onClick={() => toggleExpand(job.id)}
                    className="w-full px-4 py-3.5 text-left transition hover:bg-zinc-900/50 md:grid md:grid-cols-[140px_80px_1fr_80px_100px_80px_80px_40px] md:items-center"
                  >
                    {/* Date */}
                    <div className="mb-1 text-sm text-zinc-300 md:mb-0">
                      {formatDate(job.created_at)}
                    </div>

                    {/* Type */}
                    <div className="mb-1 md:mb-0">
                      <span className="inline-flex items-center gap-1.5 text-sm text-zinc-400">
                        <TypeIcon className="h-3.5 w-3.5" />
                        {TYPE_LABEL[job.type] || job.type}
                      </span>
                    </div>

                    {/* Text */}
                    <div className="mb-1 truncate pr-4 text-sm text-zinc-300 md:mb-0">
                      {job.text.length > 50
                        ? job.text.slice(0, 50) + "..."
                        : job.text}
                    </div>

                    {/* Language */}
                    <div className="mb-1 text-sm uppercase text-zinc-500 md:mb-0">
                      {job.language}
                    </div>

                    {/* Status */}
                    <div className="mb-1 md:mb-0">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                          STATUS_STYLES[job.status] || STATUS_STYLES.pending
                        )}
                      >
                        {job.status}
                      </span>
                    </div>

                    {/* Duration */}
                    <div className="mb-1 text-sm text-zinc-500 md:mb-0">
                      {formatDuration(job.duration)}
                    </div>

                    {/* Credits */}
                    <div className="mb-1 text-sm text-zinc-400 md:mb-0">
                      {formatCredits(job.credits)}
                    </div>

                    {/* Expand icon */}
                    <div className="hidden md:block">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-zinc-600" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-zinc-600" />
                      )}
                    </div>
                  </button>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="border-t border-zinc-800 bg-zinc-900/30 px-4 py-5">
                      <div className="mb-4">
                        <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                          Full Text
                        </h4>
                        <p className="whitespace-pre-wrap rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 text-sm leading-relaxed text-zinc-300">
                          {job.text}
                        </p>
                      </div>

                      {job.status === "completed" && (
                        <div className="flex items-center gap-3">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePlay(job.id);
                            }}
                          >
                            {playingId === job.id ? (
                              <>
                                <Pause className="h-4 w-4" />
                                Pause
                              </>
                            ) : (
                              <>
                                <Play className="h-4 w-4" />
                                Play
                              </>
                            )}
                          </Button>
                          <a
                            href={api.getJobAudioUrl(job.id)}
                            download
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button variant="ghost" size="sm">
                              <Download className="h-4 w-4" />
                              Download
                            </Button>
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-zinc-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
