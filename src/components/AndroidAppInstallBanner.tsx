"use client";

import React, { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PWA_COPY = {
  "en-IN": {
    banner:
      "Android Customer App Ready — Browse Products & Track Repairs Easily (No OTP Needed!)",
    installBtn: "Install Android App",
    closeLabel: "Close app install banner",
    guide:
      "On Android Chrome: tap the ⋮ (3 dots menu) → Install app / Add to Home screen to install RAMESH ELECTRONICS AND HOME APPLIANCES directly on your phone.",
  },
  "hi-IN": {
    banner:
      "एंड्रॉइड ग्राहक ऐप तैयार है — उत्पाद देखें और बिना OTP के आसानी से रिपेयर ट्रैक करें!",
    installBtn: "एंड्रॉइड ऐप इंस्टॉल करें",
    closeLabel: "ऐप इंस्टॉल बैनर बंद करें",
    guide:
      "एंड्रॉइड क्रोम में: ऊपर ⋮ (3 डॉट्स मेनू) पर टैप करें → Install app / Add to Home screen चुनें।",
  },
  "kn-IN": {
    banner:
      "ಆಂಡ್ರಾಯ್ಡ್ ಗ್ರಾಹಕ ಆ್ಯಪ್ ಸಿದ್ಧವಾಗಿದೆ — ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ ಮತ್ತು OTP ಇಲ್ಲದೆ ದುರಸ್ತಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ!",
    installBtn: "ಆಂಡ್ರಾಯ್ಡ್ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ",
    closeLabel: "ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಬ್ಯಾನರ್ ಮುಚ್ಚಿ",
    guide:
      "ಆಂಡ್ರಾಯ್ಡ್ ಕ್ರೋಮ್‌ನಲ್ಲಿ: ⋮ (3 ಚುಕ್ಕೆಗಳ ಮೆನು) ಟ್ಯಾಪ್ ಮಾಡಿ → Install app / Add to Home screen ಆಯ್ಕೆಮಾಡಿ.",
  },
} as const;

export function AndroidAppInstallBanner() {
  const { language } = useApp();
  const copy = PWA_COPY[language] || PWA_COPY["en-IN"];

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (dismissed || installed) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowInstructions((v) => !v);
    }
  };

  return (
    <div
      data-testid="android-pwa-banner"
      className="border-b border-[#99F6E4] bg-gradient-to-r from-[#0D9488] via-[#1256A4] to-[#6D28D9] px-4 py-2 text-white"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold">
          <Smartphone className="h-4 w-4 shrink-0 text-[#FFDC43]" aria-hidden="true" />
          <span>{copy.banner}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            data-testid="android-install-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFDC43] px-3 py-1 font-extrabold text-[#0B1F3A] hover:bg-[#F4CE25]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.installBtn}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={copy.closeLabel}
            className="rounded p-1 text-white/90 hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {showInstructions && (
        <p className="mx-auto mt-1.5 max-w-7xl rounded-lg bg-black/25 px-3 py-1.5 text-[11px] text-[#E1F4FF]">
          {copy.guide}
        </p>
      )}
    </div>
  );
}
