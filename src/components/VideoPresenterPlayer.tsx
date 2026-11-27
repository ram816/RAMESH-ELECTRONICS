"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  FileText,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { buildGroundedDraftScript } from "@/lib/video/presenter-spec";
import type { Product } from "@/lib/types";

export interface PublishedPresenterClip {
  id: string;
  sku: string;
  language: string;
  character_ref_id: string;
  duration_sec: number;
  aspect_ratio: "9:16";
  mp4_url: string | null;
  vtt_url: string | null;
  script_hook_0_4s: string;
  script_intro_4_9s: string;
  script_features_9_19s: string;
  script_cta_19_25s: string;
}

const DISMISS_KEY = "reha_presenter_dismissed_session_v1";
const FREQ_COUNT_KEY = "reha_presenter_auto_opens_session_v1";
const MAX_AUTO_OPENS_PER_SESSION = 3;

export function VideoPresenterPlayer({
  product,
  clip,
}: {
  product: Product;
  clip: PublishedPresenterClip | null;
}) {
  const { language, t, prefersReducedMotion, dataSaverEnabled } = useApp();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [dismissed, setDismissed] = useState(false);
  const [freqCapped, setFreqCapped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true); // Always muted until explicit user gesture
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(clip?.duration_sec || 22);
  const [showTextVoicePreview, setShowTextVoicePreview] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Hydrate session dismissal & frequency cap
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
        return;
      }
      const opens = Number(window.sessionStorage.getItem(FREQ_COUNT_KEY) || "0");
      if (opens >= MAX_AUTO_OPENS_PER_SESSION) {
        setFreqCapped(true);
      } else {
        window.sessionStorage.setItem(FREQ_COUNT_KEY, String(opens + 1));
      }
    } catch {
      // ignore
    }
  }, [product.id]);

  // Stop & reset prior clip immediately on product OR language change
  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
      vid.muted = true;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
    setMuted(true);
    setCurrentTime(0);
    setSpeaking(false);
    setShowTextVoicePreview(false);

    // Muted autoplay ONLY when real MP4 exists AND allowed by reduced motion, data saver, dismissal, and cap
    const canAutoplay =
      Boolean(clip?.mp4_url) &&
      !dismissed &&
      !freqCapped &&
      !prefersReducedMotion &&
      !dataSaverEnabled;

    if (canAutoplay && vid) {
      vid.muted = true;
      vid
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [product.id, language, clip?.mp4_url, dismissed, freqCapped, prefersReducedMotion, dataSaverEnabled]);

  const handleDismiss = () => {
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
    setSpeaking(false);
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    // User gesture explicitly required to unmute
    const nextMuted = !muted;
    vid.muted = nextMuted;
    setMuted(nextMuted);
  };

  const handleReplay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    vid
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    const val = Number(e.target.value);
    if (vid) {
      vid.currentTime = val;
    }
    setCurrentTime(val);
  };

  const fallbackScript = buildGroundedDraftScript(product, language);

  const toggleReadPreview = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const fullText = [
      fallbackScript.script_hook_0_4s,
      fallbackScript.script_intro_4_9s,
      fallbackScript.script_features_9_19s,
      fallbackScript.script_cta_19_25s,
    ].join(" ");
    const utter = new SpeechSynthesisUtterance(fullText);
    utter.lang = language;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (dismissed) {
    return (
      <div
        data-testid="presenter-dismissed-pill"
        className="fixed z-30"
        style={{
          right: "max(1rem, env(safe-area-inset-right))",
          bottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <span className="sr-only">{t.video.dismissedNotice}</span>
      </div>
    );
  }

  const hasPublishedRealVideo = Boolean(clip && clip.mp4_url);

  return (
    <aside
      aria-label={t.a11y.videoPlayerRegion}
      data-testid="video-presenter-player"
      className={`fixed z-30 overflow-hidden rounded-2xl border-2 border-[#1256A4] bg-white shadow-xl ${
        hasPublishedRealVideo || showTextVoicePreview
          ? "w-[220px] sm:w-[245px]"
          : "w-[215px] sm:w-[235px]"
      }`}
      style={{
        right: "max(0.75rem, env(safe-area-inset-right))",
        bottom: "max(0.75rem, env(safe-area-inset-bottom))",
      }}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between bg-[#1256A4] px-2.5 py-1.5 text-white">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold">
          <span className="inline-block h-2 w-2 rounded-full bg-[#FFDC43]" aria-hidden="true" />
          {t.video.badge} ({language})
        </span>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t.a11y.dismissVideo}
          data-testid="presenter-dismiss-btn"
          className="rounded p-1 text-white hover:bg-white/20"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {hasPublishedRealVideo && clip?.mp4_url ? (
        <div className="bg-[#0B1F3A]">
          {/* Genuine MP4 + VTT Video Element (9:16 vertical container) */}
          <div className="relative aspect-[9/16] max-h-[290px] w-full overflow-hidden bg-black">
            <video
              key={`${product.id}-${language}-${clip.id}`}
              ref={videoRef}
              src={clip.mp4_url}
              playsInline
              muted={muted}
              preload={dataSaverEnabled ? "none" : "metadata"}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || clip.duration_sec)}
              onEnded={() => setPlaying(false)}
              className="h-full w-full object-cover"
            >
              {clip.vtt_url && (
                <track
                  kind="subtitles"
                  src={clip.vtt_url}
                  srcLang={language}
                  label={language}
                  default
                />
              )}
            </video>
          </div>

          {/* Native-equivalent Accessible Controls */}
          <div className="space-y-1.5 bg-[#0B2D57] p-2.5 text-white">
            <input
              type="range"
              min={0}
              max={duration || 25}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label={t.a11y.seekVideo}
              className="w-full accent-[#FFDC43]"
            />
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? t.a11y.pauseVideo : t.a11y.playVideo}
                  className="rounded bg-[#1256A4] p-1.5 hover:bg-[#1a6bc7]"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? t.a11y.unmuteVideo : t.a11y.muteVideo}
                  className="rounded bg-[#1256A4] p-1.5 hover:bg-[#1a6bc7]"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label={t.a11y.replayVideo}
                  className="rounded bg-[#1256A4] p-1.5 hover:bg-[#1a6bc7]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
              <span className="text-[10px] text-[#E1F4FF]">
                {Math.floor(currentTime)}s / {Math.floor(duration)}s
              </span>
            </div>
            {prefersReducedMotion && (
              <p className="text-[10px] text-[#FFDC43]">{t.video.reducedMotionNote}</p>
            )}
            {dataSaverEnabled && (
              <p className="text-[10px] text-[#FFDC43]">{t.video.dataSaverNote}</p>
            )}
            {muted && <p className="text-[10px] text-[#BFD9EE]">{t.video.unmuteHint}</p>}
          </div>
        </div>
      ) : (
        /* Ultra-compact Honest Fallback: NEVER pretends a CSS animation is a video & avoids overlapping content */
        <div
          data-testid="presenter-fallback"
          className="space-y-1.5 p-2.5 text-xs text-[#0F2238]"
        >
          <p className="text-[11px] font-bold text-[#0B3D7A]">{t.video.fallbackTitle}</p>

          {!showTextVoicePreview ? (
            <button
              type="button"
              onClick={() => setShowTextVoicePreview(true)}
              data-testid="presenter-text-preview-btn"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#FFDC43] px-2.5 py-1.5 text-[11px] font-extrabold text-[#0B1F3A] hover:bg-[#F4CE25]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {t.video.textVoicePreviewBtn}
            </button>
          ) : (
            <div
              data-testid="presenter-text-preview-content"
              className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-[#C9DFEE] bg-[#F8FBFF] p-2.5 text-[11px]"
            >
              <p className="text-[10px] text-[#425466]">{t.video.fallbackSubtitle}</p>
              <p className="font-semibold text-[#1256A4]">{t.video.characterCaption}</p>
              <p><strong>0–4s:</strong> {fallbackScript.script_hook_0_4s}</p>
              <p><strong>4–9s:</strong> {fallbackScript.script_intro_4_9s}</p>
              <p><strong>9–19s:</strong> {fallbackScript.script_features_9_19s}</p>
              <p><strong>19–25s:</strong> {fallbackScript.script_cta_19_25s}</p>
              <button
                type="button"
                onClick={toggleReadPreview}
                aria-label={speaking ? t.a11y.stopReading : t.a11y.readAloud}
                className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1256A4] px-2.5 py-1.5 font-bold text-white hover:bg-[#0B3D7A]"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {speaking ? t.a11y.stopReading : t.a11y.readAloud}
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
