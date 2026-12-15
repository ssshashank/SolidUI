import { createEffect, createMemo, createSignal, For, onCleanup, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { LucideIcon } from "../../_icons/lucide";

export interface VideoPlayerProps {
  /** Video source URL. */
  src: string;
  /** Optional poster image URL shown before playback. */
  poster?: string;
  /** Optional title badge shown in the top-left corner on hover/pause. */
  title?: string;
  /** Autoplay on mount (typically paired with muted). */
  autoPlay?: boolean;
  /** Loop playback. */
  loop?: boolean;
  /** Initial muted state. */
  muted?: boolean;
  /** Playback rate options (defaults to [0.5, 1, 1.25, 1.5, 2]). */
  playbackRates?: number[];
  /** Called when playback starts. */
  onPlay?: () => void;
  /** Called when playback pauses. */
  onPause?: () => void;
  /** Called when playback ends. */
  onEnded?: () => void;
  /** Optional extra class on the outer container. */
  class?: string;
}

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const hrs = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function VideoPlayer(props: VideoPlayerProps): JSX.Element {
  let containerRef: HTMLDivElement | undefined;
  let videoRef: HTMLVideoElement | undefined;
  let progressRef: HTMLDivElement | undefined;
  let hideControlsTimer: ReturnType<typeof setTimeout> | undefined;

  const [playing, setPlaying] = createSignal(false);
  const [buffering, setBuffering] = createSignal(false);
  const [currentTime, setCurrentTime] = createSignal(0);
  const [duration, setDuration] = createSignal(0);
  const [bufferedPercent, setBufferedPercent] = createSignal(0);
  const [volume, setVolume] = createSignal(1);
  const [muted, setMuted] = createSignal(false);
  const [playbackRate, setPlaybackRate] = createSignal(1);
  const [fullscreen, setFullscreen] = createSignal(false);
  const [miniPlayer, setMiniPlayer] = createSignal(false);
  const [controlsVisible, setControlsVisible] = createSignal(true);
  const [rateMenuOpen, setRateMenuOpen] = createSignal(false);

  createEffect(
    () => Boolean(props.muted),
    (isMuted) => {
      setMuted(isMuted);
      if (isMuted) setVolume(0);
    }
  );

  const rates = createMemo(() => props.playbackRates ?? [0.5, 1, 1.25, 1.5, 2]);
  const progressPercent = createMemo(() => {
    const dur = duration();
    if (!dur || dur <= 0) return 0;
    return Math.min(100, Math.max(0, (currentTime() / dur) * 100));
  });

  const scheduleHideControls = () => {
    if (hideControlsTimer) clearTimeout(hideControlsTimer);
    setControlsVisible(true);
    if (playing()) {
      hideControlsTimer = setTimeout(() => {
        setControlsVisible(false);
        setRateMenuOpen(false);
      }, 2400);
    }
  };

  onSettled(() => {
    if (typeof document === "undefined") return;
    const onFsChange = () => {
      setFullscreen(document.fullscreenElement === containerRef);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  });

  onCleanup(() => {
    if (hideControlsTimer) clearTimeout(hideControlsTimer);
  });

  const togglePlay = () => {
    const video = videoRef;
    if (!video) return;
    if (video.paused || video.ended) {
      const result = typeof video.play === "function" ? video.play() : undefined;
      if (result && typeof result.catch === "function") {
        result.catch(() => {});
      }
      setPlaying(true);
      scheduleHideControls();
      props.onPlay?.();
    } else {
      if (typeof video.pause === "function") {
        video.pause();
      }
      setPlaying(false);
      setControlsVisible(true);
      props.onPause?.();
    }
  };

  const seekTo = (targetSec: number) => {
    const video = videoRef;
    const dur = duration() || video?.duration || 0;
    const clamped = Math.min(dur > 0 ? dur : targetSec, Math.max(0, targetSec));
    if (video) {
      video.currentTime = clamped;
    }
    setCurrentTime(clamped);
    scheduleHideControls();
  };

  const skipBy = (delta: number) => {
    seekTo(currentTime() + delta);
  };

  const toggleMute = () => {
    const video = videoRef;
    const nextMuted = !muted();
    setMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && volume() === 0) {
        video.volume = 0.7;
        setVolume(0.7);
      }
    }
  };

  const handleVolumeChange = (val: number) => {
    const clamped = Math.min(1, Math.max(0, val));
    setVolume(clamped);
    setMuted(clamped === 0);
    if (videoRef) {
      videoRef.volume = clamped;
      videoRef.muted = clamped === 0;
    }
  };

  const handleSelectRate = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef) {
      videoRef.playbackRate = rate;
    }
    setRateMenuOpen(false);
  };

  const toggleMiniPlayer = () => {
    setMiniPlayer((prev) => !prev);
    scheduleHideControls();
  };

  const toggleFullscreen = async () => {
    if (typeof document === "undefined" || !containerRef) return;
    try {
      if (document.fullscreenElement === containerRef) {
        await document.exitFullscreen();
      } else if (typeof containerRef.requestFullscreen === "function") {
        await containerRef.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen errors in restricted environments
    }
  };

  const handleProgressClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (e) => {
    if (!progressRef) return;
    const rect = progressRef.getBoundingClientRect();
    const ratio = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
    seekTo(ratio * duration());
  };

  const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (e) => {
    const key = e.key.toLowerCase();
    if (key === " " || key === "k") {
      e.preventDefault();
      togglePlay();
    } else if (key === "m") {
      e.preventDefault();
      toggleMute();
    } else if (key === "f") {
      e.preventDefault();
      void toggleFullscreen();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      skipBy(-5);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      skipBy(5);
    }
  };

  return (
    <div class={_CN("relative w-full", props.class)}>
      {/* Placeholder shown in the original slot while mini-player is active */}
      <Show when={miniPlayer()}>
        <div class="flex w-full aspect-video flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-bg-surface-2 p-6 text-center text-text-secondary">
          <LucideIcon name="PictureInPicture2" size={26} class="text-text-tertiary" />
          <div class="space-y-1">
            <p class="text-sm font-medium text-text-primary">Playing in mini-player</p>
            <p class="text-xs text-text-tertiary">
              Click the mini-player icon or Restore to bring the video back here.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleMiniPlayer}
            class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-surface px-3.5 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-surface-3 transition-colors cursor-pointer"
          >
            Restore player
          </button>
        </div>
      </Show>

      <div
        ref={(el) => {
          containerRef = el;
        }}
        tabIndex={0}
        role="region"
        aria-label={props.title ?? "Video player"}
        onKeyDown={handleKeyDown}
        onMouseMove={scheduleHideControls}
        onMouseLeave={() => {
          if (playing()) {
            setControlsVisible(false);
            setRateMenuOpen(false);
          }
        }}
        class={[
          "group overflow-hidden rounded-2xl border border-border bg-black text-white select-none focus:outline-none aspect-video",
          miniPlayer()
            ? "fixed bottom-5 right-5 z-50 w-80 sm:w-96 shadow-2xl ring-1 ring-white/15"
            : "relative w-full shadow-sm",
        ]}
      >
      <video
        ref={(el) => {
          videoRef = el;
        }}
        src={props.src}
        poster={props.poster}
        autoplay={props.autoPlay}
        loop={props.loop}
        muted={muted()}
        playsinline
        preload="metadata"
        onClick={togglePlay}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
        }}
        onTimeUpdate={(e) => {
          const vid = e.currentTarget;
          setCurrentTime(vid.currentTime || 0);
          if (vid.buffered && vid.buffered.length > 0 && vid.duration > 0) {
            const end = vid.buffered.end(vid.buffered.length - 1);
            setBufferedPercent(Math.min(100, (end / vid.duration) * 100));
          }
        }}
        onPlay={() => {
          setPlaying(true);
          scheduleHideControls();
        }}
        onPause={() => {
          setPlaying(false);
          setControlsVisible(true);
        }}
        onEnded={() => {
          setPlaying(false);
          setControlsVisible(true);
          props.onEnded?.();
        }}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        class="h-full w-full object-cover cursor-pointer"
      />

      {/* Top Title Overlay */}
      <Show when={props.title && controlsVisible()}>
        <div class="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 py-3">
          <p class="truncate text-sm font-medium text-white">{props.title}</p>
        </div>
      </Show>

      {/* Center Play / Buffering Overlay */}
      <Show when={!playing() || buffering()}>
        <button
          type="button"
          aria-label={playing() ? "Buffering" : "Play video"}
          onClick={togglePlay}
          class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex h-14 w-14 items-center justify-center rounded-full bg-black/65 text-white border border-white/20 backdrop-blur-md hover:bg-black/80 hover:scale-105 transition-all cursor-pointer"
        >
          <Show
            when={!buffering()}
            fallback={<LucideIcon name="Loader2" size={22} class="animate-spin" />}
          >
            <LucideIcon name="Play" size={22} class="translate-x-0.5 fill-current" />
          </Show>
        </button>
      </Show>

      {/* Bottom Controls Bar */}
      <div
        class={[
          "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-3.5 pb-3 pt-8 transition-opacity duration-200",
          controlsVisible() || !playing()
            ? "opacity-100"
            : "opacity-0 pointer-events-none",
        ]}
      >
        {/* Seek Bar */}
        <div
          ref={(el) => {
            progressRef = el;
          }}
          role="slider"
          tabIndex={0}
          aria-label="Seek video"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration())}
          aria-valuenow={Math.round(currentTime())}
          onClick={handleProgressClick}
          class="group/seek relative mb-2.5 flex h-3 w-full cursor-pointer items-center"
        >
          <div class="relative h-1 w-full overflow-hidden rounded-full bg-white/25 group-hover/seek:h-1.5 transition-all">
            <div
              class="absolute inset-y-0 left-0 bg-white/35"
              style={{ width: `${bufferedPercent()}%` }}
            />
            <div
              class="absolute inset-y-0 left-0 bg-primary-500"
              style={{ width: `${progressPercent()}%` }}
            />
          </div>
          <span
            class="pointer-events-none absolute h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-sm opacity-0 group-hover/seek:opacity-100 transition-opacity"
            style={{ left: `${progressPercent()}%` }}
          />
        </div>

        {/* Control Buttons Row */}
        <div class="flex items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={playing() ? "Pause" : "Play"}
              onClick={togglePlay}
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            >
              <LucideIcon
                name={playing() ? "Pause" : "Play"}
                size={16}
                class="fill-current"
              />
            </button>

            <button
              type="button"
              aria-label="Rewind 10 seconds"
              onClick={() => skipBy(-10)}
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            >
              <LucideIcon name="RotateCcw" size={15} />
            </button>

            <button
              type="button"
              aria-label="Forward 10 seconds"
              onClick={() => skipBy(10)}
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            >
              <LucideIcon name="RotateCw" size={15} />
            </button>

            {/* Volume */}
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={muted() ? "Unmute" : "Mute"}
                onClick={toggleMute}
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              >
                <LucideIcon
                  name={muted() || volume() === 0 ? "VolumeX" : "Volume2"}
                  size={16}
                />
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={muted() ? 0 : volume()}
                onInput={(e) => handleVolumeChange(Number(e.currentTarget.value))}
                class="hidden sm:block h-1 w-16 accent-white cursor-pointer"
              />
            </div>

            <span class="ml-1 font-mono text-[11px] text-white/90 tabular-nums">
              {formatVideoTime(currentTime())} / {formatVideoTime(duration())}
            </span>
          </div>

          <div class="flex items-center gap-1">
            {/* Playback speed */}
            <div class="relative">
              <button
                type="button"
                aria-label="Playback speed"
                aria-expanded={rateMenuOpen() ? "true" : "false"}
                onClick={() => setRateMenuOpen((o) => !o)}
                class="inline-flex h-8 items-center justify-center rounded-lg px-2 font-mono text-[11px] hover:bg-white/15 transition-colors cursor-pointer"
              >
                {playbackRate()}x
              </button>

              <Show when={rateMenuOpen()}>
                <div
                  role="menu"
                  aria-label="Playback speed options"
                  class="absolute bottom-10 right-0 z-30 flex flex-col rounded-xl border border-white/15 bg-black/90 p-1 shadow-lg backdrop-blur-md"
                >
                  <For each={rates()}>
                    {(rate) => (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectRate(rate)}
                        class={[
                          "rounded-lg px-3 py-1 text-left font-mono text-[11px] transition-colors cursor-pointer",
                          playbackRate() === rate
                            ? "bg-white/20 text-white font-semibold"
                            : "text-white/80 hover:bg-white/10 hover:text-white",
                        ]}
                      >
                        {rate}x
                      </button>
                    )}
                  </For>
                </div>
              </Show>
            </div>

            <button
              type="button"
              aria-label={miniPlayer() ? "Exit mini-player" : "Mini-player"}
              aria-pressed={miniPlayer() ? "true" : "false"}
              onClick={toggleMiniPlayer}
              class={[
                "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                miniPlayer()
                  ? "bg-white/25 text-white"
                  : "hover:bg-white/15",
              ]}
            >
              <LucideIcon name="PictureInPicture2" size={15} />
            </button>

            <button
              type="button"
              aria-label={fullscreen() ? "Exit fullscreen" : "Fullscreen"}
              onClick={() => void toggleFullscreen()}
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            >
              <LucideIcon
                name={fullscreen() ? "Minimize" : "Maximize"}
                size={15}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

export default VideoPlayer;
