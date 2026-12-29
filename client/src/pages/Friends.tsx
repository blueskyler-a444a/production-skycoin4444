import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";
import { qrSvg } from "@/lib/inviteQr";
import { useMessagingRealtime } from "@/hooks/useMessagingRealtime";
import { SPRINT95_REPORT_REASONS } from "@shared/sprint95";

export default function Friends() {
  const { isAuthenticated } = useAuth();
  const [query, setQuery] = useState("");
  const [inviteInput, setInviteInput] = useState("");
  const utils = trpc.useUtils();
  useMessagingRealtime(isAuthenticated, () => {
    void utils.sprint95.friends.invalidate();
    void utils.sprint95.friendRequests.invalidate();
  });
  const friends = trpc.sprint95.friends.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 12_000 });
  const requests = trpc.sprint95.friendRequests.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 8_000 });
  const suggestions = trpc.sprint95.friendSuggestions.useQuery(undefined, { enabled: isAuthenticated });
  const invite = trpc.sprint95.friendInvite.useQuery(undefined, { enabled: isAuthenticated });
  const privacy = trpc.sprint95.presencePrivacy.useQuery(undefined, { enabled: isAuthenticated });
  const search = trpc.sprint95.searchPeople.useQuery({ query }, { enabled: isAuthenticated && query.trim().length >= 2 });
  const heartbeat = trpc.sprint95.heartbeat.useMutation();
  const sendRequest = trpc.sprint95.sendFriendRequest.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.reused ? "Request already pending." : "Friend request sent.");
      void requests.refetch();
      void friends.refetch();
    },
  });
  const accept = trpc.sprint95.acceptFriendRequest.useMutation({ onSuccess: () => { void requests.refetch(); void friends.refetch(); } });
  const decline = trpc.sprint95.declineFriendRequest.useMutation({ onSuccess: () => requests.refetch() });
  const cancel = trpc.sprint95.cancelFriendRequest.useMutation({ onSuccess: () => requests.refetch() });
  const unfriend = trpc.sprint95.unfriend.useMutation({ onSuccess: () => friends.refetch() });
  const block = trpc.sprint95.block.useMutation({ onSuccess: () => { toast.success("User blocked."); void friends.refetch(); } });
  const report = trpc.sprint95.report.useMutation({ onSuccess: (result) => result.success ? toast.success("Report submitted.") : toast.error(result.message) });
  const setPrivacy = trpc.sprint95.setPresencePrivacy.useMutation({ onSuccess: () => privacy.refetch() });
  const resolved = trpc.sprint95.resolveFriendInvite.useQuery(
    { token: inviteInput.trim() },
    { enabled: isAuthenticated && inviteInput.trim().length >= 8 },
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    heartbeat.mutate();
    const timer = window.setInterval(() => heartbeat.mutate(), 30_000);
    const params = new URLSearchParams(window.location.search);
    const token = params.get("invite");
    if (token) setInviteInput(token);
    return () => window.clearInterval(timer);
  }, [isAuthenticated]);

  const inviteUrl = useMemo(() => {
    if (!invite.data?.path || typeof window === "undefined") return "";
    return `${window.location.origin}${invite.data.path}`;
  }, [invite.data?.path]);
  const qr = inviteUrl ? qrSvg(inviteUrl) : "";

  if (!isAuthenticated) {
    return (
      <div className="cyber-shell flex min-h-[70vh] items-center justify-center px-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 p-6 text-center">
          <h1 className="text-xl font-bold">Friends</h1>
          <p className="mt-2 text-sm text-zinc-400">Sign in to manage friends, invites, and presence.</p>
          <a href={getLoginUrl()}><Button className="mt-4">Sign in</Button></a>
        </div>
      </div>
    );
  }

  return (
    <div className="cyber-shell mx-auto min-h-[calc(100vh-5rem)] w-full max-w-3xl overflow-x-hidden px-3 pb-24 pt-4 text-white" data-testid="friends-page">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-lg text-[#00ff9d]">Friends</h1>
          <p className="text-xs text-zinc-500">Requests, suggestions, QR invites, and last seen.</p>
        </div>
        <Link href="/messages"><Button size="sm" variant="outline">Messages</Button></Link>
      </div>

      <section className="mt-4 rounded-2xl border border-white/10 p-3">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Find people</p>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or handle" className="mt-2 border-white/10 bg-white/5" data-testid="friend-search" />
        <div className="mt-2 space-y-2">
          {(search.data ?? []).map((person) => (
            <div key={person.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 p-2">
              <div className="min-w-0">
                <p className="truncate text-sm">{person.displayName}</p>
                <p className="truncate text-xs text-zinc-500">@{person.handle} · {person.presenceLabel || "Presence hidden"}</p>
              </div>
              {person.friends ? <span className="text-xs text-[#00ff9d]">Friends</span> : (
                <Button size="sm" onClick={() => sendRequest.mutate({ userId: person.id })}>Add</Button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-white/10 p-3" data-testid="friend-requests">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Requests</p>
        {(requests.data?.incoming ?? []).length === 0 && <p className="mt-2 text-sm text-zinc-500">No incoming requests.</p>}
        {(requests.data?.incoming ?? []).map((item) => (
          <div key={item.id} className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white/5 p-2">
            <p className="truncate text-sm">{item.person.displayName}</p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => accept.mutate({ requestId: item.id })}>Accept</Button>
              <Button size="sm" variant="outline" onClick={() => decline.mutate({ requestId: item.id })}>Decline</Button>
            </div>
          </div>
        ))}
        {(requests.data?.outgoing ?? []).map((item) => (
          <div key={item.id} className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white/5 p-2">
            <p className="truncate text-sm">Pending · {item.person.displayName}</p>
            <Button size="sm" variant="outline" onClick={() => cancel.mutate({ requestId: item.id })}>Cancel</Button>
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-2xl border border-white/10 p-3" data-testid="friends-list">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Friends list</p>
        {(friends.data ?? []).length === 0 && <p className="mt-2 text-sm text-zinc-500">No friends yet.</p>}
        {(friends.data ?? []).map((friend) => (
          <div key={friend.id} className="mt-2 rounded-lg bg-white/5 p-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm">{friend.displayName}</p>
                <p className="truncate text-xs text-zinc-500">@{friend.handle} · {friend.presenceLabel}</p>
              </div>
              <Link href={`/messages`}><Button size="sm" variant="outline">Message</Button></Link>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => unfriend.mutate({ userId: friend.id })}>Unfriend</Button>
              <Button size="sm" variant="outline" onClick={() => report.mutate({ targetUserId: friend.id, reason: SPRINT95_REPORT_REASONS[0] })}>Report</Button>
              <Button size="sm" variant="outline" onClick={() => block.mutate({ userId: friend.id })}>Block</Button>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-2xl border border-white/10 p-3">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Suggestions</p>
        {(suggestions.data ?? []).map((person) => (
          <div key={person.id} className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white/5 p-2">
            <div className="min-w-0">
              <p className="truncate text-sm">{person.displayName}</p>
              <p className="truncate text-xs text-zinc-500">{person.reason}</p>
            </div>
            <Button size="sm" onClick={() => sendRequest.mutate({ userId: person.id })}>Add</Button>
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-2xl border border-white/10 p-3" data-testid="friend-invite">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">QR and invite link</p>
        {qr && <div className="mt-3 inline-block rounded-lg bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} />}
        <p className="mt-2 break-all text-xs text-zinc-400">{inviteUrl}</p>
        <Button size="sm" className="mt-2" variant="outline" onClick={() => { void navigator.clipboard.writeText(inviteUrl); toast.success("Invite link copied."); }}>Copy link</Button>
        <Input value={inviteInput} onChange={(event) => setInviteInput(event.target.value)} placeholder="Paste invite token" className="mt-3 border-white/10 bg-white/5" />
        {resolved.data && (
          <div className="mt-2 flex items-center justify-between rounded-lg bg-white/5 p-2">
            <p className="text-sm">{resolved.data.displayName}</p>
            <Button size="sm" onClick={() => sendRequest.mutate({ userId: resolved.data!.id })}>Add from invite</Button>
          </div>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-white/10 p-3">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Presence privacy</p>
        <label className="mt-3 flex items-center justify-between text-sm">
          Show when I am online
          <Switch checked={privacy.data?.showOnline ?? true} onCheckedChange={(showOnline) => setPrivacy.mutate({ showOnline })} />
        </label>
        <label className="mt-3 flex items-center justify-between text-sm">
          Show last seen
          <Switch checked={privacy.data?.showLastSeen ?? true} onCheckedChange={(showLastSeen) => setPrivacy.mutate({ showLastSeen })} />
        </label>
      </section>
    </div>
  );
}
