import { useEffect, useRef, useState } from "react";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
const api = () => (window as unknown as { turnstile: Turnstile }).turnstile;
export const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function useTurnstile(onError: (text: string) => void) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef("");

  useEffect(() => {
    if (!ready || !box.current || !SITE_KEY) return;
    const id = api().render(box.current, {
      sitekey: SITE_KEY,
      theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
      size: "flexible",
      callback: setToken,
      "expired-callback": () => setToken(""),
      "error-callback": () => { setToken(""); onError("Bot check failed. Reload the page."); },
    });
    widget.current = id;
    return () => { api().remove(id); widget.current = ""; setToken(""); };
  }, [ready, onError]);

  // tokens are single-use
  function reset() {
    setToken("");
    if (widget.current) api().reset(widget.current);
  }

  return { box, token, reset, onReady: () => setReady(true) };
}