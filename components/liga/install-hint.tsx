"use client";

import { Share, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const KEY = "liga.installHint";

type InstallPromptEvent = Event & { prompt: () => Promise<unknown> };
type Mode = "ios" | "chromium";

export function InstallHint() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(KEY) === "dismissed";
    } catch {}
    if (dismissed || matchMedia("(display-mode: standalone)").matches || nav.standalone) return;

    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
      const t = setTimeout(() => setMode("ios"), 0); // async: lint forbids sync setState in effect
      return () => clearTimeout(t);
    }
    // shortcut: a beforeinstallprompt fired before hydration is missed; listen in an inline head script if that shows up.
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as InstallPromptEvent);
      setMode("chromium");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!mode) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "dismissed");
    } catch {}
    setMode(null);
  };
  const install = async () => {
    try {
      await promptEvent?.prompt();
    } catch {
    } finally {
      setMode(null); // hidden for this session only; not persisted
    }
  };

  return (
    <>
      <div aria-hidden className="h-16 shrink-0" />
      <div
        role="region"
        aria-label="App installieren"
        className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 border-t bg-background"
      >
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 pl-4 text-xs">
          {mode === "ios" ? (
            <p className="flex-1 text-muted-foreground">
              Zum Home-Bildschirm hinzufügen: Teilen <Share className="inline size-4 align-text-bottom" aria-hidden />{" "}
              dann ‚Zum Home-Bildschirm‘
            </p>
          ) : (
            <>
              <p className="flex-1 font-medium">App installieren</p>
              <Button
                onClick={install}
                className="h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid"
              >
                Installieren
              </Button>
            </>
          )}
          <button
            type="button"
            onClick={close}
            aria-label="Hinweis schließen"
            className="flex size-11 shrink-0 items-center justify-center text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring focus-visible:outline-solid"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
      </div>
    </>
  );
}
