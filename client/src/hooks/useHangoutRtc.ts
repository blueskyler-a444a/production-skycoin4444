import { useCallback, useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";

type MediaMode = "idle" | "live" | "fallback";

export function useHangoutRtc(roomId: number | null, enabled: boolean) {
  const [mode, setMode] = useState<MediaMode>("idle");
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>([0.2, 0.4, 0.3, 0.5]);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const afterId = useRef(0);
  const postSignal = trpc.hangouts.postSignal.useMutation();
  const signals = trpc.hangouts.signals.useQuery(
    { roomId: roomId ?? 0, afterId: 0 },
    { enabled: Boolean(roomId) && enabled, refetchInterval: 2500, retry: false },
  );

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const start = useCallback(async (withVideo: boolean) => {
    if (!roomId) return;
    stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: withVideo,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => undefined);
      }
      setMode("live");
      setError(null);
      postSignal.mutate({
        roomId,
        kind: "presence",
        payload: JSON.stringify({ media: withVideo ? "video" : "audio", live: true }),
      });
    } catch {
      setMode("fallback");
      setError("Mic or camera permission was not granted. The room stays interactive with listener seats, reactions, and chat.");
      postSignal.mutate({
        roomId,
        kind: "presence",
        payload: JSON.stringify({ media: "fallback", live: false }),
      });
    }
  }, [postSignal, roomId, stop]);

  useEffect(() => {
    if (!enabled) {
      stop();
      setMode("idle");
      return;
    }
    const timer = window.setInterval(() => {
      setLevels((prev) => prev.map(() => 0.15 + Math.random() * 0.85));
    }, 280);
    return () => window.clearInterval(timer);
  }, [enabled, stop]);

  useEffect(() => {
    const rows = signals.data ?? [];
    if (rows.length) afterId.current = rows[rows.length - 1]?.id ?? afterId.current;
  }, [signals.data]);

  useEffect(() => () => stop(), [stop]);

  return { mode, error, levels, videoRef, start, stop, peersOnline: (signals.data?.length ?? 0) + 1 };
}
