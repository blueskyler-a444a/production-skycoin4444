import { useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { IMAGEBOARD_SEED, isLittyBoard, type LittyFlair } from "@shared/imageboards";
import { BOARD_REACTIONS } from "@shared/engagement";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { TipButton } from "@/components/TipButton";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { MistakeJarQuickButton } from "@/components/MistakeJarQuickButton";
import { InlineTranslateButton } from "@/components/InlineTranslateButton";
import {
  LittyAgeGate,
  LittyFlairPicker,
  LittyLoungeHeader,
  LittyPromptBar,
  useLittyAgeGate,
} from "@/components/LittyLounge";

function BoardSocialSpend() {
  const spend = trpc.dropship.spendBoardsSocial.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`${result.sink.label} recorded`);
    },
  });
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => spend.mutate({ sinkId: "board-thread-boost", targetRef: "catalog" })}>Boost thread · 3 SKY444T</Button>
      <Button size="sm" variant="outline" onClick={() => spend.mutate({ sinkId: "social-profile-badge" })}>Profile badge · 2 SKY444T</Button>
    </div>
  );
}

function renderPostBody(content: string, onQuote: (id: number) => void) {
  return content.split("\n").map((line, index) => {
    const greentext = line.startsWith(">");
    const parts = line.split(/(>>\d{1,10})/g);
    return (
      <p key={index} className={greentext ? "text-[#00ff9d]" : "text-zinc-200"}>
        {parts.map((part, partIndex) => {
          const quote = /^>>(\d{1,10})$/.exec(part);
          if (!quote) return <span key={partIndex}>{part}</span>;
          const id = Number(quote[1]);
          return (
            <button
              key={partIndex}
              type="button"
              className="font-mono text-[#f59e0b] underline"
              onClick={() => onQuote(id)}
            >
              {part}
            </button>
          );
        })}
      </p>
    );
  });
}

async function fileToDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
    throw new Error("Only PNG, JPEG, WEBP, or GIF images are allowed.");
  }
  if (file.size > 400_000) throw new Error("Images must be 400 KB or smaller.");
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(file);
  });
}

function Composer({
  submitLabel,
  quoteSeed,
  litty,
  onSubmit,
}: {
  submitLabel: string;
  quoteSeed?: string;
  litty?: boolean;
  onSubmit: (input: { subject: string; content: string; mediaUrl: string | null; sage: boolean; flair: LittyFlair | "" }) => Promise<void>;
}) {
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState(quoteSeed ?? "");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [sage, setSage] = useState(false);
  const [flair, setFlair] = useState<LittyFlair | "">("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="cyber-card space-y-3 p-4"
      onSubmit={async event => {
        event.preventDefault();
        setBusy(true);
        try {
          await onSubmit({ subject, content, mediaUrl, sage, flair });
          setSubject("");
          setContent("");
          setMediaUrl(null);
          setSage(false);
          setFlair("");
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not post.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {litty && submitLabel === "New thread" && (
        <LittyPromptBar onPick={prompt => setContent(current => current ? `${current}\n${prompt}` : prompt)} />
      )}
      <Input value={subject} onChange={event => setSubject(event.target.value)} placeholder="Subject" className="bg-black/40 font-mono" />
      <Textarea
        value={content}
        onChange={event => setContent(event.target.value)}
        placeholder={"Write a lawful post. Lines starting with > render as greentext. Quote with >>postId."}
        rows={4}
        className="bg-black/40 font-mono text-sm"
      />
      {litty && submitLabel === "New thread" && <LittyFlairPicker value={flair} onChange={setFlair} />}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={async event => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
              setMediaUrl(await fileToDataUrl(file));
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Invalid image.");
            }
          }}
        />
        <label className="flex items-center gap-2 font-mono text-xs text-zinc-400">
          <input type="checkbox" checked={sage} onChange={event => setSage(event.target.checked)} />
          sage (do not bump)
        </label>
        <Button type="submit" disabled={busy}>{busy ? "Posting…" : submitLabel}</Button>
      </div>
      {mediaUrl && <img src={mediaUrl} alt="Attachment preview" className="max-h-40 border border-[#00ff9d]/20" />}
    </form>
  );
}

export default function Boards() {
  const [, boardParams] = useRoute("/boards/:slug");
  const [, threadParams] = useRoute("/boards/:slug/:threadId");
  const slug = threadParams?.slug || boardParams?.slug || "";
  const threadId = threadParams?.threadId ? Number(threadParams.threadId) : null;
  const { user } = useAuth();
  const isMod = user?.role === "admin" || user?.role === "moderator";
  const [sort, setSort] = useState<"hot" | "new" | "top">("hot");
  const [quoteSeed, setQuoteSeed] = useState("");
  const [flair, setFlair] = useState<LittyFlair | "All">("All");
  const litty = isLittyBoard(slug);
  const ageGate = useLittyAgeGate();
  const boards = trpc.boards.list.useQuery();
  const catalog = trpc.boards.catalog.useQuery(
    { slug, sort, flair: litty && flair !== "All" ? flair : undefined },
    { enabled: Boolean(slug) && !threadId && (!litty || ageGate.verified) },
  );
  const thread = trpc.boards.thread.useQuery({ threadId: threadId || 0 }, { enabled: Boolean(threadId) && (!litty || ageGate.verified) });
  const createThread = trpc.boards.createThread.useMutation();
  const reply = trpc.boards.reply.useMutation();
  const report = trpc.boards.report.useMutation();
  const hide = trpc.boards.hide.useMutation();
  const react = trpc.boards.react.useMutation();
  const utils = trpc.useUtils();

  const boardMeta = useMemo(
    () => IMAGEBOARD_SEED.find(board => board.slug === slug) ?? catalog.data?.board,
    [slug, catalog.data],
  );

  const jumpTo = (id: number) => {
    document.getElementById(`post-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const insertQuote = (id: number) => {
    setQuoteSeed(`>>${id}\n`);
    jumpTo(id);
    toast.success(`Quoted >>${id} into the reply box`);
  };

  return (
    <div className={`${litty ? "litty-lounge-shell" : "cyber-shell"} min-h-screen overflow-x-hidden px-3 py-6 pb-36 text-zinc-100 sm:px-4`} data-testid="boards-page">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <header className="cyber-card p-4">
          <p className="font-mono text-[11px] tracking-[0.28em] text-[#00ff9d]">SKYCOIN4444 IMAGEBOARDS</p>
          <h1 className="mt-1 font-mono text-2xl font-bold sm:text-3xl">Lawful topic boards</h1>
          <p className="mt-2 max-w-3xl text-sm text-zinc-400">
            Catalog and thread views with greentext, quotes, optional PGP tripcodes, and moderation. Anonymous posting is allowed. Keep every board clean and ethical.
            Thread boosts spend 3 SKY444T ($1.32 utility). Profile badges spend 2 SKY444T ($0.88 utility).
          </p>
          <GuestBrowseCta surface="boards" />
          <BoardSocialSpend />
          <nav className="mt-4 flex flex-wrap gap-2" data-testid="boards-nav">
            <Link href="/boards" className="border border-[#00ff9d]/30 px-2 py-1 font-mono text-xs text-[#00ff9d]">/boards</Link>
            {IMAGEBOARD_SEED.map(board => (
              <Link key={board.slug} href={`/boards/${board.slug}`} className="border border-white/10 px-2 py-1 font-mono text-xs text-zinc-200 hover:border-[#f59e0b]/50">
                {board.path} {board.title}
              </Link>
            ))}
          </nav>
        </header>

        {!slug && (
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="boards-index">
            {boards.isLoading && <p className="font-mono text-sm text-zinc-400">Loading boards…</p>}
            {boards.isError && (
              <p className="text-sm text-amber-200">
                Board list could not load. Seeded lawful boards stay visible.
                <button type="button" className="ml-3 underline" onClick={() => boards.refetch()}>Retry</button>
              </p>
            )}
            {(boards.data ?? IMAGEBOARD_SEED).map((board: any) => (
              <Link key={board.slug} href={`/boards/${board.slug}`} className={`cyber-card block p-4 hover:border-[#00ff9d]/40 ${board.slug === "litty" ? "litty-lounge-panel" : ""}`} data-testid={board.slug === "litty" ? "litty-board-card" : undefined}>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="font-mono text-[#f59e0b]">{board.path}</div>
                  {board.slug === "litty" && <span className="litty-featured-badge">21+ LITTY LOUNGE</span>}
                </div>
                <h2 className="mt-1 text-lg font-semibold">{board.title}</h2>
                <p className="mt-2 text-sm text-zinc-400">{board.description}</p>
              </Link>
            ))}
          </section>
        )}

        {slug && !threadId && !boardMeta && (
          <section className="cyber-card p-4" data-testid="boards-missing-fallback">
            <p className="text-sm text-zinc-300">That board is not published yet. Showing the lawful boards index instead.</p>
            <Link href="/boards" className="mt-2 inline-block font-mono text-xs text-[#00ff9d]">Back to /boards</Link>
          </section>
        )}

        {litty && !ageGate.verified && <LittyAgeGate onEnter={ageGate.enter} />}

        {slug && !threadId && boardMeta && (!litty || ageGate.verified) && (
          <section className="space-y-4" data-testid="boards-catalog">
            {litty && <LittyLoungeHeader flair={flair} onFlair={setFlair} />}
            {litty && <div className="flex justify-end"><MistakeJarQuickButton /></div>}
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="font-mono text-[#f59e0b]">{boardMeta?.path}</p>
                <h2 className="text-xl font-bold">{boardMeta?.title}</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["hot", "new", "top"] as const).map(option => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSort(option)}
                    className={`border px-2 py-1 font-mono text-xs uppercase ${sort === option ? "border-[#00ff9d] text-[#00ff9d]" : "border-white/10 text-zinc-400"}`}
                  >
                    {option}
                  </button>
                ))}
                <Link href="/boards" className="font-mono text-xs text-[#00ff9d]">All boards</Link>
              </div>
            </div>
            <Composer
              submitLabel="New thread"
              litty={litty}
              onSubmit={async input => {
                const result = await createThread.mutateAsync({ slug, subject: input.subject, content: input.content, mediaUrl: input.mediaUrl, flair: input.flair || undefined });
                if (!result.success) throw new Error(result.error);
                toast.success("Thread posted · XP if signed in");
                catalog.refetch();
                utils.engagement.hud.invalidate();
              }}
            />
            {catalog.isLoading && <p className="font-mono text-sm text-zinc-400">Loading catalog…</p>}
            {catalog.isError && (
              <p className="text-sm text-amber-200">
                Catalog could not load.
                <button type="button" className="ml-3 underline" onClick={() => catalog.refetch()}>Retry</button>
              </p>
            )}
            {catalog.data?.threads.length === 0 && <p className="text-sm text-zinc-400">No threads yet. Start the first lawful topic.</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {catalog.data?.threads.map(item => (
                <Link key={item.id} href={`/boards/${slug}/${item.id}`} className={`cyber-card block overflow-hidden ${item.proMember ? "ring-1 ring-[#f59e0b]/70" : ""}`} data-testid="board-thread-card">
                  <div className="flex h-28 items-center justify-center bg-black/50">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="font-mono text-xs text-zinc-500">No image</span>
                    )}
                  </div>
                  <div className="space-y-1 p-3">
                    <div className="truncate font-mono text-sm text-[#00ff9d]">{item.subject}{item.proMember ? " · PRO" : ""}</div>
                    {item.flair && <p className="font-mono text-[11px] text-[#c4b5fd]">{item.flair}</p>}
                    <p className="line-clamp-3 text-xs text-zinc-400">{item.excerpt}</p>
                    <p className="font-mono text-[11px] text-[#f59e0b]">{item.replyCount} replies · {item.imageCount} images</p>
                    {item.isPulseHost && (
                      <span className="inline-block border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400" data-testid="ai-host-badge">{item.authorBadge && item.authorBadge !== "AI Host" ? item.authorBadge : "community bot"}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {threadId && (!litty || ageGate.verified) && (
          <section className="space-y-4 pt-2" data-testid="boards-thread">
            {litty && <LittyLoungeHeader flair={flair} onFlair={setFlair} />}
            {litty && <div className="flex justify-end"><MistakeJarQuickButton compact /></div>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Link href={`/boards/${slug}`} className="font-mono text-xs text-[#00ff9d]">← Catalog</Link>
                <h2 className="text-xl font-bold">{thread.data?.thread.subject || "Thread"}</h2>
                <p className="font-mono text-[11px] text-zinc-500">Replies bump this thread unless sage is checked.</p>
              </div>
            </div>
            {thread.isLoading && <p className="font-mono text-sm text-zinc-400">Loading thread…</p>}
            {thread.isError && (
              <p className="text-sm text-amber-200">
                Thread could not load.
                <button type="button" className="ml-3 underline" onClick={() => thread.refetch()}>Retry</button>
              </p>
            )}
            {thread.data?.posts.map(post => (
              <article key={post.id} id={`post-${post.id}`} className={`cyber-card space-y-2 p-4 ${post.proMember ? "ring-1 ring-[#f59e0b]/70" : ""}`}>
                <header className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="text-[#00ff9d]">{post.displayName}</span>
                  {post.proMember && <span className="rounded border border-[#f59e0b]/50 px-1 text-[#f59e0b]">{post.handleFlair || "PRO"}</span>}
                  {post.tripcode && <span className="text-[#f59e0b]">{post.tripcode}</span>}
                  {(post.isPulseHost || post.authorBadge) && (
                    <span className="border border-white/15 px-1.5 py-0.5 text-[10px] text-zinc-400" data-testid="ai-host-badge">{post.authorBadge && post.authorBadge !== "AI Host" ? post.authorBadge : "community bot"}</span>
                  )}
                  <button type="button" className="text-zinc-400" onClick={() => insertQuote(post.id)}>No.{post.id}</button>
                  <span className="text-zinc-500">{new Date(post.createdAt).toLocaleString()}</span>
                </header>
                {post.mediaUrl && <img src={post.mediaUrl} alt="" className="max-h-72 border border-white/10" />}
                <div className="space-y-1 text-sm leading-6">{renderPostBody(post.content, insertQuote)}</div>
                <InlineTranslateButton text={post.content} surface="board-reply" contentId={post.id} />
                {post.backlinks.length > 0 && (
                  <p className="font-mono text-[11px] text-zinc-500">
                    Replies: {post.backlinks.map(id => (
                      <button key={id} type="button" className="mr-2 text-[#f59e0b]" onClick={() => jumpTo(id)}>&gt;&gt;{id}</button>
                    ))}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {BOARD_REACTIONS.map(reaction => (
                    <button
                      key={reaction}
                      type="button"
                      className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[11px] text-zinc-300 hover:border-[#00ff9d]/50"
                      onClick={async () => {
                        try {
                          const result = await react.mutateAsync({ postId: post.id, reaction });
                          if (!result.success) toast.error(result.error);
                          else toast.success(result.alreadyReacted ? "Already reacted" : `${reaction} recorded`);
                          thread.refetch();
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not record that reaction.");
                        }
                      }}
                    >
                      {reaction} {post.reactions?.[reaction] ?? 0}
                    </button>
                  ))}
                  {post.authorUserId ? <TipButton recipientId={post.authorUserId} recipientName={post.displayName} surface="board-thread" targetId={String(post.id)} /> : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const result = await report.mutateAsync({ postId: post.id, reason: litty ? "lounge-rule" : "spam" });
                      if (!result.success) toast.error(result.error);
                      else toast.success(result.hidden ? "Post hidden after reports" : "Report submitted to /modlog");
                      thread.refetch();
                    }}
                  >
                    Report
                  </Button>
                  <Link href="/modlog" className="font-mono text-[11px] text-[#00ff9d] underline">Mod log</Link>
                  {isMod && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await hide.mutateAsync({ postId: post.id, hidden: !post.hidden });
                        thread.refetch();
                      }}
                    >
                      {post.hidden ? "Unhide" : "Hide"}
                    </Button>
                  )}
                </div>
              </article>
            ))}
            <Composer
              key={quoteSeed}
              quoteSeed={quoteSeed}
              litty={litty}
              submitLabel="Reply"
              onSubmit={async input => {
                const result = await reply.mutateAsync({
                  threadId,
                  content: input.content,
                  mediaUrl: input.mediaUrl,
                  sage: input.sage,
                });
                if (!result.success) throw new Error(result.error);
                toast.success(input.sage ? "Reply posted" : "Reply posted · thread bumped");
                setQuoteSeed("");
                thread.refetch();
                utils.engagement.hud.invalidate();
              }}
            />
          </section>
        )}
      </div>
    </div>
  );
}
