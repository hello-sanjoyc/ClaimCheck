import { useEffect } from "react";

interface Handlers {
  next: () => void;
  previous: () => void;
  uphold: () => void;
  dismiss: () => void;
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export function useReviewShortcuts(handlers: Handlers) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target) || document.querySelector("dialog[open]")) return;
      const action = { j: handlers.next, k: handlers.previous, u: handlers.uphold, d: handlers.dismiss }[
        event.key.toLowerCase()
      ];
      if (!action) return;
      event.preventDefault();
      action();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}
