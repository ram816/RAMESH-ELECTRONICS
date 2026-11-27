"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Volume2,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { buildWhatsAppUrl } from "@/lib/config";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  safetyRefusal?: boolean;
  providerNotice?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function AiAssistantWidget() {
  const { language, t } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [providerBadge, setProviderBadge] = useState<string>(t.ai.providerDisabledBadge);

  // Voice permission & privacy workflow
  const [showVoiceNotice, setShowVoiceNotice] = useState(false);
  const [voiceConsented, setVoiceConsented] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        setProviderBadge(
          data.aiEnabled ? t.ai.providerLiveBadge : t.ai.providerDisabledBadge
        );
      })
      .catch(() => {
        setProviderBadge(t.ai.providerDisabledBadge);
      });
  }, [t.ai.providerDisabledBadge, t.ai.providerLiveBadge]);

  useEffect(() => {
    // Stop listening when language changes or panel closes
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
    }
  }, [language, open]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || sending) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: query },
    ]);
    setInput("");
    setSending(true);
    setVoiceError(null);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: "assistant", text: data.error || t.errors.serverError },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: data.answer,
            safetyRefusal: Boolean(data.safetyRefusal),
            providerNotice: data.providerNotice,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: t.errors.networkError },
      ]);
    } finally {
      setSending(false);
    }
  };

  const startBrowserSpeechRecognition = async () => {
    setVoiceError(null);
    setShowVoiceNotice(false);
    setVoiceConsented(true);

    // Check explicit microphone permission when supported
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((tr) => tr.stop());
      } catch {
        setVoiceError(t.ai.voiceDeniedError);
        return;
      }
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError(t.ai.voiceUnsupportedError);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setInput(transcript);
        }
      };
      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setVoiceError(t.ai.voiceDeniedError);
        } else {
          setVoiceError(t.ai.voiceUnsupportedError);
        }
        setListening(false);
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setVoiceError(t.ai.voiceUnsupportedError);
      setListening(false);
    }
  };

  const handleVoiceClick = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    if (!voiceConsented) {
      setShowVoiceNotice(true);
      return;
    }
    void startBrowserSpeechRecognition();
  };

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language;
    window.speechSynthesis.speak(utter);
  };

  return (
    <div
      className="fixed z-40"
      style={{
        left: "max(1rem, env(safe-area-inset-left))",
        bottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.a11y.openAssistant}
          data-testid="ai-open-btn"
          className="inline-flex items-center gap-2 rounded-full border-2 border-[#FFDC43] bg-[#1256A4] px-4 py-3 text-sm font-bold text-white shadow-lg hover:bg-[#0B3D7A]"
        >
          <Bot className="h-5 w-5 text-[#FFDC43]" aria-hidden="true" />
          <span className="hidden sm:inline">{t.ai.title}</span>
        </button>
      ) : (
        <section
          role="dialog"
          aria-label={t.ai.title}
          data-testid="ai-assistant-panel"
          className="flex max-h-[80vh] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border-2 border-[#1256A4] bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between bg-[#1256A4] px-4 py-3 text-white">
            <div>
              <h2 className="text-sm font-extrabold">{t.ai.title}</h2>
              <p className="text-[11px] text-[#E1F4FF]">{t.ai.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.a11y.closeAssistant}
              className="rounded-lg p-1 text-white hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Provider Status Disclosure */}
          <div className="border-b border-[#C9DFEE] bg-[#E1F4FF] px-3 py-1.5 text-[11px] font-semibold text-[#0B3D7A]">
            {providerBadge}
          </div>

          {/* Voice Privacy Notice Modal inside drawer */}
          {showVoiceNotice && (
            <div
              role="alertdialog"
              aria-labelledby="voice-privacy-title"
              data-testid="voice-privacy-notice"
              className="border-b border-[#FFDC43] bg-[#FFFBEB] p-3 text-xs text-[#0B1F3A]"
            >
              <h3 id="voice-privacy-title" className="font-bold text-[#0B3D7A]">
                {t.ai.voiceNoticeTitle}
              </h3>
              <p className="mt-1 leading-relaxed">{t.ai.voiceNoticeBody}</p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => void startBrowserSpeechRecognition()}
                  data-testid="voice-allow-btn"
                  className="rounded-lg bg-[#1256A4] px-3 py-1.5 font-bold text-white"
                >
                  {t.ai.voiceAllowBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVoiceNotice(false);
                    setVoiceError(t.ai.voiceDeniedError);
                  }}
                  data-testid="voice-cancel-btn"
                  className="rounded-lg border border-[#1256A4] bg-white px-3 py-1.5 font-bold text-[#0B3D7A]"
                >
                  {t.ai.voiceCancelBtn}
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm" aria-live="polite">
            <p className="rounded-lg bg-[#F1F8FE] p-2.5 text-xs text-[#1E3A5F]">
              {t.ai.groundedNotice}
            </p>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl p-3 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "ml-6 bg-[#1256A4] text-white"
                    : msg.safetyRefusal
                    ? "mr-2 border-2 border-red-600 bg-red-50 text-red-950"
                    : "mr-2 border border-[#C9DFEE] bg-[#F8FBFF] text-[#0F2238]"
                }`}
              >
                {msg.safetyRefusal && (
                  <p className="mb-1 flex items-center gap-1 font-extrabold text-red-700">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.ai.hazardousRefusalTitle}
                  </p>
                )}
                <p className="whitespace-pre-line">{msg.text}</p>
                {msg.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() => speakText(msg.text)}
                    aria-label={t.a11y.readAloud}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#1256A4] hover:underline"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.a11y.readAloud}
                  </button>
                )}
              </div>
            ))}
          </div>

          {voiceError && (
            <div
              role="alert"
              data-testid="voice-error-banner"
              className="border-t border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
            >
              {voiceError}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex items-center gap-1.5 border-t border-[#C9DFEE] p-2.5"
          >
            <button
              type="button"
              onClick={handleVoiceClick}
              aria-label={listening ? t.a11y.stopVoiceInput : t.a11y.startVoiceInput}
              data-testid="voice-input-btn"
              className={`rounded-lg border p-2 ${
                listening
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-[#1256A4]/40 bg-[#E1F4FF] text-[#0B3D7A]"
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? t.ai.voiceListening : t.ai.inputPlaceholder}
              data-testid="ai-chat-input"
              className="min-w-0 flex-1 rounded-lg border border-[#C9DFEE] px-2.5 py-2 text-xs text-[#0F2238]"
            />
            <button
              type="submit"
              disabled={sending}
              data-testid="ai-send-btn"
              className="inline-flex items-center gap-1 rounded-lg bg-[#1256A4] px-3 py-2 text-xs font-bold text-white hover:bg-[#0B3D7A] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {t.ai.send}
            </button>
          </form>

          {/* Human Handoff Footer — WhatsApp Only */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C9DFEE] bg-[#F8FBFF] px-3 py-2 text-[11px]">
            <span className="font-semibold text-[#425466]">WhatsApp Only Support:</span>
            <div className="flex items-center gap-3">
              <a
                href={buildWhatsAppUrl("Namaste RAMESH ELECTRONICS AND HOME APPLIANCES, I need assistance.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded bg-[#16A34A] px-2 py-0.5 font-bold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-3 w-3" aria-hidden="true" />
                WhatsApp Us
              </a>
              <Link href="/repairs" className="font-bold text-[#1256A4] hover:underline">
                {t.nav.repairs}
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
