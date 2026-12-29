import { useEffect, useState } from "react";

export const HOPE_PANEL_EVENT = "skycoin-hope-panel";

export function setHopePanelOpen(open: boolean) {
  if (typeof document === "undefined") return;
  if (open) document.body.dataset.hopePanel = "1";
  else delete document.body.dataset.hopePanel;
  window.dispatchEvent(new Event(HOPE_PANEL_EVENT));
}

export function useHopePanelOpen() {
  const [open, setOpen] = useState(
    () => typeof document !== "undefined" && document.body.dataset.hopePanel === "1",
  );
  useEffect(() => {
    const sync = () => setOpen(document.body.dataset.hopePanel === "1");
    window.addEventListener(HOPE_PANEL_EVENT, sync);
    sync();
    return () => window.removeEventListener(HOPE_PANEL_EVENT, sync);
  }, []);
  return open;
}
