import { useEffect, useState } from "react";

let locks = 0;

function emit() {
  if (typeof document === "undefined") return;
  if (locks > 0) document.body.dataset.modalOpen = "1";
  else delete document.body.dataset.modalOpen;
  window.dispatchEvent(new Event("skycoin-modal-lock"));
}

export function lockModal() {
  locks += 1;
  emit();
  return () => {
    locks = Math.max(0, locks - 1);
    emit();
  };
}

export function useModalLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    return lockModal();
  }, [active]);
}

export function useModalOpen() {
  const [open, setOpen] = useState(() => typeof document !== "undefined" && document.body.dataset.modalOpen === "1");
  useEffect(() => {
    const sync = () => setOpen(document.body.dataset.modalOpen === "1");
    window.addEventListener("skycoin-modal-lock", sync);
    sync();
    return () => window.removeEventListener("skycoin-modal-lock", sync);
  }, []);
  return open;
}
