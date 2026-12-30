type Content = "announcements" | "masses";

export function notifyContentUpdate(content: Content) {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(`parish-${content}`);
  channel.postMessage("updated");
  channel.close();
}

export function watchContentUpdates(content: Content, refresh: () => void) {
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(`parish-${content}`);
  channel?.addEventListener("message", refresh);
  window.addEventListener("focus", refresh);
  return () => {
    channel?.close();
    window.removeEventListener("focus", refresh);
  };
}
