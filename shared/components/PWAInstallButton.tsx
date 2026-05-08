"use client";

import { useEffect, useMemo, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const DISMISS_KEY = "sp_pwa_install_dismissed_v1";

function isStandalone() {
  // @ts-expect-error iOS Safari only
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function isIOSDevice() {
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isIPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  return isIOS || isIPadOS;
}

function isMobileOrTablet() {
  // Prefer modern UA Client Hints if available
  // @ts-expect-error - userAgentData not in all TS dom libs
  const uaMobile = navigator.userAgentData?.mobile === true;

  const coarsePointer = window.matchMedia("(pointer: coarse)").matches; // touch primary
  const smallScreen = window.matchMedia("(max-width: 1024px)").matches; // tablet-ish breakpoint

  // iPadOS sometimes reports as Macintosh
  const ua = navigator.userAgent || "";
  const isIPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;

  return uaMobile || isIPadOS || (coarsePointer && smallScreen);
}

export default function PwaInstallButton() {
  const [bipEvent, setBipEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const canShow = useMemo(() => {
    if (typeof window === "undefined") return false;
    if (installed) return false;
    // if (dismissed) return false;
    if (isStandalone()) return false;
    if (!isMobileOrTablet()) return false; // ✅ hide on desktop/laptop
    return true;
  }, [installed]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setInstalled(isStandalone());
    setDismissed(localStorage.getItem(DISMISS_KEY) === "1");

    const onAppInstalled = () => setInstalled(true);

    const onBeforeInstall = (e: Event) => {
      // Chrome/Edge/Android mostly
      e.preventDefault();
      setBipEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    // iOS: no prompt available, just keep showing instructions
    if (isIOSDevice()) return;

    if (!bipEvent) return;

    await bipEvent.prompt();
    const choice = await bipEvent.userChoice;

    if (choice.outcome === "accepted") setInstalled(true);

    // can only be used once
    setBipEvent(null);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    console.log(DISMISS_KEY, "setdddd");
    setDismissed(true);
  };

  const isIOS =
    (typeof window !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent)) ||
    (typeof window !== "undefined" && /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  const showIOSHelp = canShow && isIOS && !bipEvent;
  // if (dismissed) return null;
  if (!canShow) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-[360px] z-50">
      <div className="rounded-xl border bg-white shadow-lg p-4">
        <div className="font-semibold text-sm">Install SamePage</div>
        <div className="text-xs text-gray-600 mt-1">Get faster access and offline support.</div>

        {showIOSHelp ? (
          <div className="mt-3 text-xs text-gray-700 leading-5">
            On iPhone/iPad: tap <b>Share</b> → <b>Add to Home Screen</b>.
          </div>
        ) : (
          <button
            onClick={handleInstall}
            disabled={!bipEvent}
            className="mt-3 w-full rounded-lg bg-blue-600 text-white text-sm py-2 disabled:opacity-60"
          >
            Install / Download
          </button>
        )}

        <button onClick={handleDismiss} className="mt-2 w-full rounded-lg border text-sm py-2">
          Not now
        </button>
      </div>
    </div>
  );
}
