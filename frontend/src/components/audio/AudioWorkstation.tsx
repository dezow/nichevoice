"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { cn, formatDuration } from "@/lib/utils";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Upload,
  Play,
  Pause,
  Scissors,
  Download,
  RotateCcw,
  Volume2,
  X,
  FileAudio,
  Loader2,
} from "lucide-react";
import type WaveSurfer from "wavesurfer.js";
import type RegionsPlugin from "wavesurfer.js/dist/plugins/regions.js";

// ---------- types ----------
interface Region {
  id: string;
  start: number;
  end: number;
  remove: () => void;
}

interface UploadResult {
  file_id: string;
  duration: number;
  sample_rate: number;
  channels: number;
  format: string;
}

interface ProcessResult {
  file_id: string;
}

type OutputFormat = "wav" | "mp3" | "flac" | "ogg";
type Bitrate = "128k" | "192k" | "320k";

// ---------- component ----------
export default function AudioWorkstation() {
  // refs
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const regionsRef = useRef<RegionsPlugin | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  // file state
  const [fileId, setFileId] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<UploadResult | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [sourceFormat, setSourceFormat] = useState<string>("wav");

  // playback
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // region / trim
  const [regionStart, setRegionStart] = useState<number | null>(null);
  const [regionEnd, setRegionEnd] = useState<number | null>(null);
  const [activeRegion, setActiveRegion] = useState<Region | null>(null);

  // effects
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("wav");
  const [bitrate, setBitrate] = useState<Bitrate>("192k");
  const [gainDb, setGainDb] = useState(0);
  const [reverb, setReverb] = useState(false);
  const [eqBass, setEqBass] = useState(0);
  const [eqMid, setEqMid] = useState(0);
  const [eqTreble, setEqTreble] = useState(0);
  const [normalize, setNormalize] = useState(false);

  // UI
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // -------- wavesurfer init --------
  const initWaveSurfer = useCallback(async (audioUrl: string) => {
    // dynamically import wavesurfer (no SSR)
    const [WaveSurferMod, RegionsMod] = await Promise.all([
      import("wavesurfer.js"),
      import("wavesurfer.js/dist/plugins/regions.esm.js"),
    ]);
    const WS = WaveSurferMod.default;
    const Regions = RegionsMod.default;

    // destroy previous instance
    if (wsRef.current) {
      wsRef.current.destroy();
      wsRef.current = null;
      regionsRef.current = null;
    }

    if (!containerRef.current) return;

    const ws = WS.create({
      container: containerRef.current,
      waveColor: "rgba(139, 92, 246, 0.5)",
      progressColor: "rgb(167, 139, 250)",
      cursorColor: "rgb(167, 139, 250)",
      height: 120,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      backend: "WebAudio",
      url: audioUrl,
    });

    const regions = ws.registerPlugin(Regions.create());

    // events
    ws.on("ready", () => {
      setDuration(ws.getDuration());
    });
    ws.on("timeupdate", (time: number) => {
      setCurrentTime(time);
    });
    ws.on("play", () => setIsPlaying(true));
    ws.on("pause", () => setIsPlaying(false));
    ws.on("finish", () => setIsPlaying(false));

    // drag selection for regions
    regions.enableDragSelection({
      color: "rgba(139, 92, 246, 0.2)",
    });

    regions.on("region-created", (region: Region) => {
      // only keep one region at a time
      if (activeRegion) {
        try {
          activeRegion.remove();
        } catch {
          // region may already be gone
        }
      }
      setActiveRegion(region);
      setRegionStart(region.start);
      setRegionEnd(region.end);
    });

    regions.on(
      "region-updated",
      (region: Region) => {
        setRegionStart(region.start);
        setRegionEnd(region.end);
        setActiveRegion(region);
      }
    );

    regions.on("region-removed", () => {
      setActiveRegion(null);
      setRegionStart(null);
      setRegionEnd(null);
    });

    wsRef.current = ws;
    regionsRef.current = regions;
  }, [activeRegion]);

  // cleanup
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.destroy();
      }
    };
  }, []);

  // -------- file handling --------
  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setUploading(true);
      setIsPlaying(false);
      setRegionStart(null);
      setRegionEnd(null);
      setActiveRegion(null);

      // reset effects
      setOutputFormat("wav");
      setBitrate("192k");
      setGainDb(0);
      setReverb(false);
      setEqBass(0);
      setEqMid(0);
      setEqTreble(0);
      setNormalize(false);

      try {
        const result: UploadResult = await api.uploadAudio(file);
        setFileId(result.file_id);
        setFileInfo(result);
        setFileName(file.name);
        setSourceFormat(result.format || file.name.split(".").pop() || "wav");
        setDuration(result.duration);

        // load waveform from the uploaded file's preview URL
        const previewUrl = api.getAudioPreviewUrl(result.file_id);
        await initWaveSurfer(previewUrl);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Upload failed";
        setError(message);
      } finally {
        setUploading(false);
      }
    },
    [initWaveSurfer]
  );

  // -------- drag & drop --------
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith("audio/")) {
        handleFile(file);
      } else if (file) {
        setError("Please drop an audio file (WAV, MP3, FLAC, OGG).");
      }
    },
    [handleFile]
  );

  const onFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  // -------- playback --------
  const togglePlay = useCallback(() => {
    if (!wsRef.current) return;
    wsRef.current.playPause();
  }, []);

  // -------- clear region --------
  const clearRegion = useCallback(() => {
    if (activeRegion) {
      try {
        activeRegion.remove();
      } catch {
        // already gone
      }
    }
    setActiveRegion(null);
    setRegionStart(null);
    setRegionEnd(null);
  }, [activeRegion]);

  // -------- reset file --------
  const resetFile = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.destroy();
      wsRef.current = null;
      regionsRef.current = null;
    }
    setFileId(null);
    setFileInfo(null);
    setFileName("");
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setRegionStart(null);
    setRegionEnd(null);
    setActiveRegion(null);
    setError(null);
    setOutputFormat("wav");
    setBitrate("192k");
    setGainDb(0);
    setReverb(false);
    setEqBass(0);
    setEqMid(0);
    setEqTreble(0);
    setNormalize(false);
  }, []);

  // -------- export --------
  const handleExport = useCallback(async () => {
    if (!fileId) return;
    setExporting(true);
    setError(null);

    try {
      let currentFileId = fileId;
      const srcExt = sourceFormat;

      // 1. Apply effects if any are enabled
      const hasEffects =
        reverb ||
        eqBass !== 0 ||
        eqMid !== 0 ||
        eqTreble !== 0 ||
        normalize;

      if (hasEffects) {
        const effectsResult: ProcessResult = await api.applyEffects({
          file_id: currentFileId,
          src_ext: srcExt,
          reverb: reverb || undefined,
          eq_bass_db: eqBass !== 0 ? eqBass : undefined,
          eq_mid_db: eqMid !== 0 ? eqMid : undefined,
          eq_treble_db: eqTreble !== 0 ? eqTreble : undefined,
          normalize: normalize || undefined,
        });
        currentFileId = effectsResult.file_id;
      }

      // 2. Trim if region is selected
      const hasTrim = regionStart !== null && regionEnd !== null;
      if (hasTrim) {
        const trimResult: ProcessResult = await api.trimAudio({
          file_id: currentFileId,
          src_ext: srcExt,
          start: regionStart!,
          end: regionEnd!,
          out_format: outputFormat,
        });
        currentFileId = trimResult.file_id;
      }

      // 3. Convert format / apply gain if needed
      const needsConvert =
        outputFormat !== srcExt || gainDb !== 0 || (!hasTrim && !hasEffects);
      if (needsConvert || (!hasTrim && !hasEffects)) {
        const convertResult: ProcessResult = await api.convertAudio({
          file_id: currentFileId,
          src_ext: srcExt,
          out_format: outputFormat,
          bitrate: outputFormat === "mp3" ? bitrate : undefined,
          gain_db: gainDb !== 0 ? gainDb : undefined,
        });
        currentFileId = convertResult.file_id;
      }

      // 4. Trigger download
      const downloadUrl = api.getAudioDownloadUrl(currentFileId);
      const a = document.createElement("a");
      a.href = downloadUrl;
      const baseName = fileName.replace(/\.[^.]+$/, "");
      a.download = `${baseName}_edited.${outputFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Export failed";
      setError(message);
    } finally {
      setExporting(false);
    }
  }, [
    fileId,
    sourceFormat,
    outputFormat,
    bitrate,
    gainDb,
    reverb,
    eqBass,
    eqMid,
    eqTreble,
    normalize,
    regionStart,
    regionEnd,
    fileName,
  ]);

  // ========================================
  // RENDER
  // ========================================

  // Drop zone (no file loaded)
  if (!fileId && !uploading) {
    return (
      <div
        ref={dropRef}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 transition-all cursor-pointer",
          dragOver
            ? "border-violet-400 bg-violet-600/10"
            : "border-zinc-700 bg-zinc-900/50 hover:border-zinc-600 hover:bg-zinc-900"
        )}
      >
        <Upload
          size={48}
          className={cn(
            "mb-4 transition-colors",
            dragOver ? "text-violet-400" : "text-zinc-600"
          )}
        />
        <p className="text-lg font-semibold text-zinc-300 mb-2">
          Drop your audio file here
        </p>
        <p className="text-sm text-zinc-500 mb-6">
          WAV, MP3, FLAC, OGG - up to 50 MB
        </p>
        <label>
          <input
            type="file"
            accept="audio/*"
            onChange={onFileSelect}
            className="hidden"
          />
          <span className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors cursor-pointer">
            <FileAudio size={16} />
            Choose file
          </span>
        </label>
        {error && (
          <p className="mt-4 text-sm text-red-400">{error}</p>
        )}
      </div>
    );
  }

  // Uploading state
  if (uploading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16">
        <Loader2 size={40} className="text-violet-400 animate-spin mb-4" />
        <p className="text-zinc-300 font-medium">Uploading audio...</p>
      </div>
    );
  }

  // Main workstation
  return (
    <div className="space-y-6">
      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg bg-red-600/10 border border-red-600/20 px-4 py-3">
          <span className="text-sm text-red-400">{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-400 hover:text-red-300"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* File info bar */}
      <div className="flex items-center gap-4 rounded-xl bg-zinc-900 border border-zinc-800 px-5 py-3">
        <FileAudio size={20} className="text-violet-400 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-zinc-200 truncate">
            {fileName}
          </p>
          {fileInfo && (
            <p className="text-xs text-zinc-500">
              {fileInfo.format.toUpperCase()} &middot;{" "}
              {fileInfo.sample_rate} Hz &middot; {fileInfo.channels}ch &middot;{" "}
              {formatDuration(fileInfo.duration)}
            </p>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={resetFile}>
          <X size={16} />
          <span className="ml-1.5">Remove</span>
        </Button>
      </div>

      {/* Waveform */}
      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
        <div ref={containerRef} className="w-full" />
      </div>

      {/* Playback controls */}
      <div className="flex items-center gap-4 rounded-xl bg-zinc-900 border border-zinc-800 px-5 py-3">
        <Button
          variant="primary"
          size="icon"
          onClick={togglePlay}
          className="rounded-full h-10 w-10 flex-shrink-0"
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
        </Button>
        <div className="text-sm text-zinc-400 tabular-nums font-mono min-w-[100px]">
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </div>

        {/* Region info */}
        {regionStart !== null && regionEnd !== null && (
          <div className="flex items-center gap-3 ml-4 text-sm">
            <Scissors size={14} className="text-violet-400" />
            <span className="text-zinc-400">
              Selection: {formatDuration(regionStart)} -{" "}
              {formatDuration(regionEnd)}
            </span>
            <span className="text-zinc-500">
              ({formatDuration(regionEnd - regionStart)})
            </span>
            <button
              onClick={clearRegion}
              className="text-zinc-500 hover:text-red-400 transition-colors"
              title="Clear selection"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {regionStart === null && (
          <p className="text-xs text-zinc-600 ml-4">
            Click and drag on the waveform to select a region for trimming
          </p>
        )}
      </div>

      {/* Trim controls */}
      {regionStart !== null && regionEnd !== null && (
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-5 py-4">
          <h3 className="text-sm font-semibold text-zinc-300 mb-3 flex items-center gap-2">
            <Scissors size={16} className="text-violet-400" />
            Trim Controls
          </h3>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-500 w-10">Start</label>
              <input
                type="number"
                min={0}
                max={regionEnd}
                step={0.01}
                value={regionStart.toFixed(2)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!isNaN(val) && val >= 0 && val < regionEnd) {
                    setRegionStart(val);
                    // update region visually
                    if (activeRegion && regionsRef.current) {
                      clearRegion();
                      regionsRef.current.addRegion({
                        start: val,
                        end: regionEnd,
                        color: "rgba(139, 92, 246, 0.2)",
                        drag: true,
                        resize: true,
                      });
                    }
                  }
                }}
                className="w-24 rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-1.5 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              />
              <span className="text-xs text-zinc-600">sec</span>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-500 w-10">End</label>
              <input
                type="number"
                min={regionStart}
                max={duration}
                step={0.01}
                value={regionEnd.toFixed(2)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!isNaN(val) && val > regionStart && val <= duration) {
                    setRegionEnd(val);
                    if (activeRegion && regionsRef.current) {
                      clearRegion();
                      regionsRef.current.addRegion({
                        start: regionStart,
                        end: val,
                        color: "rgba(139, 92, 246, 0.2)",
                        drag: true,
                        resize: true,
                      });
                    }
                  }
                }}
                className="w-24 rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-1.5 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              />
              <span className="text-xs text-zinc-600">sec</span>
            </div>
          </div>
        </div>
      )}

      {/* Effects panel */}
      <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-5 py-5">
        <h3 className="text-sm font-semibold text-zinc-300 mb-5 flex items-center gap-2">
          <Volume2 size={16} className="text-violet-400" />
          Effects &amp; Output
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Output format */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Output Format
            </label>
            <div className="flex gap-1.5">
              {(["wav", "mp3", "flac", "ogg"] as OutputFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setOutputFormat(fmt)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    outputFormat === fmt
                      ? "bg-violet-600 text-white"
                      : "bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700"
                  )}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Bitrate (MP3 only) */}
          <div
            className={cn(
              "transition-opacity",
              outputFormat !== "mp3" && "opacity-30 pointer-events-none"
            )}
          >
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Bitrate (MP3)
            </label>
            <div className="flex gap-1.5">
              {(["128k", "192k", "320k"] as Bitrate[]).map((br) => (
                <button
                  key={br}
                  onClick={() => setBitrate(br)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    bitrate === br
                      ? "bg-violet-600 text-white"
                      : "bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700"
                  )}
                >
                  {br}
                </button>
              ))}
            </div>
          </div>

          {/* Gain slider */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Gain:{" "}
              <span className="text-violet-300">
                {gainDb > 0 ? "+" : ""}
                {gainDb} dB
              </span>
            </label>
            <input
              type="range"
              min={-20}
              max={20}
              step={1}
              value={gainDb}
              onChange={(e) => setGainDb(parseInt(e.target.value))}
              className="w-full accent-violet-500 h-2 rounded-lg bg-zinc-800 appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-600 mt-1">
              <span>-20</span>
              <span>0</span>
              <span>+20</span>
            </div>
          </div>

          {/* EQ: Bass */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Bass:{" "}
              <span className="text-violet-300">
                {eqBass > 0 ? "+" : ""}
                {eqBass} dB
              </span>
            </label>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={eqBass}
              onChange={(e) => setEqBass(parseInt(e.target.value))}
              className="w-full accent-violet-500 h-2 rounded-lg bg-zinc-800 appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-600 mt-1">
              <span>-12</span>
              <span>0</span>
              <span>+12</span>
            </div>
          </div>

          {/* EQ: Mid */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Mid:{" "}
              <span className="text-violet-300">
                {eqMid > 0 ? "+" : ""}
                {eqMid} dB
              </span>
            </label>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={eqMid}
              onChange={(e) => setEqMid(parseInt(e.target.value))}
              className="w-full accent-violet-500 h-2 rounded-lg bg-zinc-800 appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-600 mt-1">
              <span>-12</span>
              <span>0</span>
              <span>+12</span>
            </div>
          </div>

          {/* EQ: Treble */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Treble:{" "}
              <span className="text-violet-300">
                {eqTreble > 0 ? "+" : ""}
                {eqTreble} dB
              </span>
            </label>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={eqTreble}
              onChange={(e) => setEqTreble(parseInt(e.target.value))}
              className="w-full accent-violet-500 h-2 rounded-lg bg-zinc-800 appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-600 mt-1">
              <span>-12</span>
              <span>0</span>
              <span>+12</span>
            </div>
          </div>

          {/* Reverb toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setReverb(!reverb)}
              className={cn(
                "relative h-6 w-11 rounded-full transition-colors",
                reverb ? "bg-violet-600" : "bg-zinc-700"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                  reverb && "translate-x-5"
                )}
              />
            </button>
            <span className="text-sm text-zinc-300">Reverb</span>
          </div>

          {/* Normalize toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setNormalize(!normalize)}
              className={cn(
                "relative h-6 w-11 rounded-full transition-colors",
                normalize ? "bg-violet-600" : "bg-zinc-700"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                  normalize && "translate-x-5"
                )}
              />
            </button>
            <span className="text-sm text-zinc-300">Normalize</span>
          </div>

          {/* Reset effects */}
          <div className="flex items-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGainDb(0);
                setReverb(false);
                setEqBass(0);
                setEqMid(0);
                setEqTreble(0);
                setNormalize(false);
              }}
            >
              <RotateCcw size={14} />
              <span className="ml-1.5">Reset effects</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Export button */}
      <div className="flex justify-end">
        <Button
          variant="primary"
          size="lg"
          onClick={handleExport}
          disabled={exporting}
          className="min-w-[200px]"
        >
          {exporting ? (
            <>
              <Loader2 size={18} className="animate-spin mr-2" />
              Processing...
            </>
          ) : (
            <>
              <Download size={18} className="mr-2" />
              Export {outputFormat.toUpperCase()}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
