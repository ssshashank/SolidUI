import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { LucideIcon } from "../../_icons/lucide";

export type VoiceRecorderStatus = "idle" | "recording" | "paused" | "stopped" | "playing";

export interface VoiceRecorderBookmark {
  id: string;
  timeMs: number;
  label: string;
}

export interface VoiceRecorderProps {
  /** Initial waveform amplitude samples (0..1) to display before recording. */
  initialSamples?: number[];
  /** Initial elapsed time in milliseconds (e.g. 23040 -> "0:23:04"). */
  initialElapsedMs?: number;
  /** Initial recorder status (defaults to "paused" when initialSamples are provided, else "idle"). */
  initialStatus?: VoiceRecorderStatus;
  /** Maximum number of visible bars on the left half of the track (defaults to 34). */
  maxBars?: number;
  /** Use simulated live waveform when microphone permission is unavailable (defaults to true). */
  fallbackSimulation?: boolean;
  /** Called when recording/playback starts or resumes. */
  onStart?: () => void;
  /** Called when paused. */
  onPause?: (elapsedMs: number) => void;
  /** Called when stopped with duration, samples, and optional recorded Blob. */
  onStop?: (payload: { elapsedMs: number; samples: number[]; blob?: Blob }) => void;
  /** Called when clicking the bookmark button. */
  onBookmark?: (bookmark: VoiceRecorderBookmark) => void;
  /** Optional extra class on the outer container. */
  class?: string;
}

export function formatVoiceTimestamp(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centis = Math.floor((safe % 1000) / 10);
  return `${minutes}:${String(seconds).padStart(2, "0")}:${String(centis).padStart(2, "0")}`;
}

export function VoiceRecorder(props: VoiceRecorderProps): JSX.Element {
  const maxBars = () => props.maxBars ?? 34;

  const [samples, setSamples] = createSignal<number[]>(props.initialSamples ?? []);
  const [elapsedMs, setElapsedMs] = createSignal(props.initialElapsedMs ?? 0);
  const [status, setStatus] = createSignal<VoiceRecorderStatus>(
    props.initialStatus ?? (props.initialSamples?.length ? "paused" : "idle")
  );
  const [bookmarks, setBookmarks] = createSignal<VoiceRecorderBookmark[]>([]);

  let timerId: ReturnType<typeof setInterval> | undefined;
  let playbackTimerId: ReturnType<typeof setInterval> | undefined;
  let audioEl: HTMLAudioElement | undefined;
  let audioUrl: string | undefined;
  let mediaStream: MediaStream | undefined;
  let mediaRecorder: MediaRecorder | undefined;
  let audioCtx: AudioContext | undefined;
  let analyser: AnalyserNode | undefined;
  let recordedChunks: BlobPart[] = [];
  let lastBlob: Blob | undefined;
  let totalDurationMs = props.initialElapsedMs ?? 0;

  const stopPlayback = () => {
    if (playbackTimerId !== undefined) {
      clearInterval(playbackTimerId);
      playbackTimerId = undefined;
    }
    if (audioEl) {
      audioEl.pause();
    }
  };

  const stopTimersAndMedia = () => {
    if (timerId !== undefined) {
      clearInterval(timerId);
      timerId = undefined;
    }
    stopPlayback();
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try {
        mediaRecorder.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (mediaStream) {
      for (const track of mediaStream.getTracks()) {
        track.stop();
      }
      mediaStream = undefined;
    }
    if (audioCtx && typeof audioCtx.close === "function") {
      audioCtx.close().catch(() => {});
      audioCtx = undefined;
    }
    analyser = undefined;
  };

  onCleanup(() => {
    stopTimersAndMedia();
    if (audioUrl) {
      try {
        URL.revokeObjectURL(audioUrl);
      } catch {
        // Ignore
      }
      audioUrl = undefined;
    }
  });

  const formattedTime = createMemo(() => formatVoiceTimestamp(elapsedMs()));
  const visibleSamples = createMemo(() => {
    const list = samples();
    const limit = maxBars();
    return list.length > limit ? list.slice(list.length - limit) : list;
  });

  const sampleNextAmplitude = () => {
    if (analyser) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (let i = 0; i < data.length; i++) {
        const v = Math.abs(data[i] - 128) / 128;
        if (v > peak) peak = v;
      }
      if (peak > 0.01) {
        return Math.min(1, Math.max(0.18, Math.pow(peak * 3.2, 0.75)));
      }
    }
    const prev = samples();
    const last = prev.length > 0 ? prev[prev.length - 1] : 0.48;
    const delta = (Math.random() - 0.5) * 0.55;
    return Math.min(0.96, Math.max(0.18, last + delta));
  };

  const startPlayback = () => {
    const duration = Math.max(totalDurationMs, elapsedMs(), 1000);
    setElapsedMs(0);
    setStatus("playing");

    if (lastBlob && typeof Audio !== "undefined" && typeof URL.createObjectURL === "function") {
      if (audioUrl) {
        try {
          URL.revokeObjectURL(audioUrl);
        } catch {
          // Ignore
        }
      }
      audioUrl = URL.createObjectURL(lastBlob);
      audioEl = new Audio(audioUrl);
      audioEl.play().catch(() => {});
    }

    playbackTimerId = setInterval(() => {
      setElapsedMs((ms) => {
        const next = ms + 50;
        if (next >= duration) {
          stopPlayback();
          setStatus("stopped");
          return duration;
        }
        return next;
      });
    }, 50);
  };

  const handlePlay = async () => {
    const current = status();
    if (current === "recording" || current === "playing") return;

    if (current === "stopped") {
      startPlayback();
      return;
    }

    setStatus("recording");
    props.onStart?.();

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function"
    ) {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (typeof AudioContext !== "undefined") {
          audioCtx = new AudioContext();
          const source = audioCtx.createMediaStreamSource(mediaStream);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
        }
        if (typeof MediaRecorder !== "undefined") {
          recordedChunks = [];
          mediaRecorder = new MediaRecorder(mediaStream);
          mediaRecorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) recordedChunks.push(ev.data);
          };
          mediaRecorder.onstop = () => {
            if (recordedChunks.length > 0) {
              lastBlob = new Blob(recordedChunks, { type: "audio/webm" });
            }
          };
          mediaRecorder.start();
        }
      } catch {
        if (props.fallbackSimulation === false) {
          setStatus("idle");
          return;
        }
      }
    }

    timerId = setInterval(() => {
      setElapsedMs((ms) => {
        const next = ms + 80;
        totalDurationMs = next;
        return next;
      });
      setSamples((prev) => [...prev, sampleNextAmplitude()]);
    }, 80);
  };

  const handlePause = () => {
    const current = status();
    if (current === "recording") {
      stopTimersAndMedia();
      setStatus("paused");
      props.onPause?.(elapsedMs());
    } else if (current === "playing") {
      stopPlayback();
      setStatus("paused");
      props.onPause?.(elapsedMs());
    }
  };

  const handleBookmark = () => {
    const entry: VoiceRecorderBookmark = {
      id: `bm-${Date.now()}-${bookmarks().length + 1}`,
      timeMs: elapsedMs(),
      label: formattedTime(),
    };
    setBookmarks((prev) => [...prev, entry]);
    props.onBookmark?.(entry);
  };

  const isActive = () => status() === "recording" || status() === "playing";
  const isPaused = () => status() === "paused";

  return (
    <div
      role="region"
      aria-label="Voice recorder"
      class={_CN(
        "w-full max-w-md rounded-2xl border border-border bg-bg-surface p-4 text-text-primary shadow-sm",
        props.class
      )}
    >
      {/* Timestamp above red playhead */}
      <div class="relative flex flex-col items-center">
        <span
          aria-live="off"
          class="mb-1.5 font-mono text-xs font-medium tracking-wide text-red-500 tabular-nums"
        >
          {formattedTime()}
        </span>

        {/* Waveform Track */}
        <div class="relative w-full rounded-xl border border-border-subtle bg-bg-surface-2 px-4 py-4">
          {/* Center vertical red playhead with top dot */}
          <div
            aria-hidden="true"
            class="pointer-events-none absolute left-1/2 -top-2.5 bottom-0 z-10 flex -translate-x-1/2 flex-col items-center"
          >
            <span class="h-2 w-2 rounded-full bg-red-500 shadow-xs" />
            <span class="w-0.5 flex-1 bg-red-500" />
          </div>

          <div class="flex h-11 items-center">
            {/* Left half: recorded amplitude bars */}
            <div class="flex h-full w-1/2 items-center justify-end gap-[3px] pr-2 overflow-hidden">
              <For each={visibleSamples()}>
                {(amp) => (
                  <span
                    class="w-[2.5px] shrink-0 rounded-full bg-text-primary transition-all duration-75"
                    style={{
                      height: `${Math.round(Math.max(18, Math.min(100, amp * 100)))}%`,
                      "min-height": "4px",
                    }}
                  />
                )}
              </For>
            </div>

            {/* Right half: remaining unrecorded track line */}
            <div class="flex h-full w-1/2 items-center pl-1">
              <div class="h-[1.5px] w-full rounded-full bg-border-strong" />
            </div>
          </div>
        </div>
      </div>

      {/* Control Pill */}
      <div class="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-bg-surface-2 px-2.5 py-2">
        <button
          type="button"
          aria-label={isActive() ? "Pause" : "Play or record"}
          aria-pressed={isActive() ? "true" : "false"}
          onClick={() => {
            if (isActive()) {
              handlePause();
            } else {
              void handlePlay();
            }
          }}
          class={[
            "inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer",
            isActive()
              ? "bg-red-500/18 text-red-500 hover:bg-red-500/25"
              : isPaused()
                ? "bg-primary-500/18 text-primary-500 hover:bg-primary-500/25"
                : "bg-bg-surface-3 text-text-primary hover:brightness-110",
          ]}
        >
          <LucideIcon
            name={isActive() ? "Pause" : "Play"}
            size={14}
            class="fill-current"
          />
        </button>

        <button
          type="button"
          aria-label="Bookmark timestamp"
          onClick={handleBookmark}
          class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-500/18 text-red-500 hover:bg-red-500/25 transition-colors cursor-pointer"
        >
          <LucideIcon name="Bookmark" size={14} class="fill-current" />
        </button>
      </div>

      {/* Bookmarked timestamps strip */}
      <Show when={bookmarks().length > 0}>
        <div class="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
          <For each={bookmarks()}>
            {(bm) => (
              <span class="inline-flex items-center gap-1 rounded-md border border-red-500/25 bg-red-500/10 px-2 py-0.5 font-mono text-[11px] text-red-500">
                <LucideIcon name="Bookmark" size={10} class="fill-current" />
                <span>{bm.label}</span>
              </span>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

export default VoiceRecorder;
