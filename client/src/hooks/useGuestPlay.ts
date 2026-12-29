import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { readGuestPlayCache, writeGuestPlayCache } from "@/lib/guestPlay";

export function useGuestPlay() {
  const [token, setToken] = useState<string | null>(null);
  const start = trpc.guestPlay.start.useMutation();
  const state = trpc.guestPlay.state.useQuery(
    { token: token ?? "pending-guest-play-token-xx" },
    { enabled: Boolean(token), refetchOnWindowFocus: false },
  );

  const openGuestTable = () => {
    const cached = readGuestPlayCache();
    start.mutate(
      { token: cached?.token },
      {
        onSuccess: (result) => {
          setToken(result.token);
          writeGuestPlayCache({
            token: result.token,
            nonce: result.nonce,
            handle: result.handle,
            chips: result.chips,
          });
        },
      },
    );
  };

  useEffect(() => {
    openGuestTable();
    // Start once on mount; retry is exposed to the player if startup fails.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!state.data || !("token" in state.data) || !state.data.success) return;
    writeGuestPlayCache({
      token: state.data.token,
      nonce: state.data.nonce,
      handle: state.data.handle,
      chips: state.data.chips,
    });
  }, [state.data]);

  return {
    token,
    start,
    state,
    session: state.data && "chips" in state.data ? state.data : start.data ?? null,
    ready: Boolean(token && (state.data || start.data)),
    refresh: () => state.refetch(),
    retry: openGuestTable,
  };
}
