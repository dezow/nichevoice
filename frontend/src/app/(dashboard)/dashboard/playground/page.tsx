"use client";

import dynamic from "next/dynamic";
import { Music } from "lucide-react";

const AudioWorkstation = dynamic(
  () => import("@/components/audio/AudioWorkstation"),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16">
        <div className="text-zinc-500 text-sm">Loading audio workstation...</div>
      </div>
    ),
  }
);

export default function PlaygroundPage() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-violet-600/20">
            <Music size={20} className="text-violet-400" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Audio Playground</h1>
        </div>
        <p className="text-zinc-500 text-sm ml-[52px]">
          Free audio editing tools &mdash; no account required. Upload, trim,
          convert, and apply effects to any audio file.
        </p>
      </div>

      {/* Workstation */}
      <AudioWorkstation />
    </div>
  );
}
