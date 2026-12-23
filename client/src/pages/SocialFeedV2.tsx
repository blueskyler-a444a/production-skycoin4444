// @ts-nocheck
import React, { useState } from "react";
import { Heart, MessageCircle, Send, Bookmark, RefreshCw, Globe, Lock, Flag, UserX, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

function authorLabel(author: any, authorId: number) {
  return author?.displayName || author?.name || author?.username || `Member #${authorId}`;
}

function timeLabel(value: string | Date | null | undefined) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

export default function SocialFeedV2() {
  const { user, isAuthenticated } = useAuth();
  const [content, setContent] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [openComments, setOpenComments] = useState<number | null>(null);
  const [reportingPost, setReportingPost] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState("spam");
  const [reportDetails, setReportDetails] = useState("");
  const [appealDrafts, setAppealDrafts] = useState<Record<number, string>>({});
  const utils = trpc.useUtils();

  const publicFeed = trpc.feed.list.useQuery({ limit: 30, offset: 0, ranked: false }, { enabled: !isAuthenticated });
  const personalFeed = trpc.feed.personalizedList.useQuery({ limit: 30, offset: 0 }, { enabled: isAuthenticated });
  const feed = isAuthenticated ? personalFeed : publicFeed;
  const trends = trpc.feed.trending.useQuery();
  const blockedUsers = trpc.user.blockedUsers.useQuery(undefined, { enabled: isAuthenticated });
  const appealableRemovals = trpc.feed.appealableRemovals.useQuery(undefined, { enabled: isAuthenticated });
  const comments = trpc.feed.comments.useQuery(
    { postId: openComments || 0, limit: 20, offset: 0 },
    { enabled: openComments !== null }
  );

  const refresh = () => { utils.feed.list.invalidate(); utils.feed.personalizedList.invalidate(); };
  const createPost = trpc.feed.create.useMutation({
    onSuccess: (result: any) => {
      if (!result?.success) {
        toast.error(result?.error || "Your post could not be published.");
        return;
      }
      setContent("");
      refresh();
      toast.success("Post published.");
    },
    onError: () => toast.error("Your post could not be published. Please try again."),
  });
  const likePost = trpc.feed.like.useMutation({
    onSuccess: () => refresh(),
    onError: () => toast.error("Like could not be saved."),
  });
  const addComment = trpc.feed.comment.useMutation({
    onSuccess: (result: any, variables: any) => {
      if (!result?.success) {
        toast.error(result?.error || "Comment could not be saved.");
        return;
      }
      setCommentDrafts((current) => ({ ...current, [variables.postId]: "" }));
      utils.feed.comments.invalidate({ postId: variables.postId, limit: 20, offset: 0 });
      refresh();
      toast.success("Comment added.");
    },
    onError: () => toast.error("Comment could not be saved. Please try again."),
  });
  const bookmarkPost = trpc.feed.bookmark.useMutation({
    onSuccess: () => toast.success("Post saved to your bookmarks."),
    onError: () => toast.error("Post could not be bookmarked."),
  });
  const blockUser = trpc.user.block.useMutation({
    onSuccess: (result: any) => {
      if (!result?.success) { toast.error(result?.error || "This account could not be blocked."); return; }
      refresh();
      utils.user.blockedUsers.invalidate();
      toast.success("Account blocked. Their posts and interactions are hidden from your feed.");
    },
    onError: () => toast.error("This account could not be blocked. Please try again."),
  });
  const unblockUser = trpc.user.unblock.useMutation({
    onSuccess: (result: any) => {
      if (!result?.success) { toast.error("This account could not be unblocked."); return; }
      refresh();
      utils.user.blockedUsers.invalidate();
      toast.success("Account unblocked.");
    },
    onError: () => toast.error("This account could not be unblocked. Please try again."),
  });
  const appealRemoval = trpc.feed.appealRemoval.useMutation({
    onSuccess: (result: any) => {
      if (!result?.success) { toast.error(result?.error || "Appeal could not be submitted."); return; }
      utils.feed.appealableRemovals.invalidate();
      toast.success("Appeal submitted for moderator review.");
    },
    onError: () => toast.error("Appeal could not be submitted. Please try again."),
  });
  const reportPost = trpc.feed.report.useMutation({
    onSuccess: (result: any) => {
      if (!result?.success) { toast.error(result?.error || "Report could not be submitted."); return; }
      setReportingPost(null); setReportDetails("");
      toast.success(result.duplicate ? "You have already reported this post." : "Report submitted for review.");
    },
    onError: () => toast.error("Report could not be submitted. Please try again."),
  });

  const posts = feed.data || [];
  const trendItems = trends.data || [];

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/40 to-slate-950 text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 p-4 md:p-6 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          <header className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Community feed</h1>
              <p className="text-sm text-slate-400">Posts published by members of the SKYCOIN4444 community.</p>
            </div>
            <Button variant="outline" size="icon" aria-label="Refresh feed" onClick={() => feed.refetch()} disabled={feed.isFetching}>
              <RefreshCw className={`h-4 w-4 ${feed.isFetching ? "animate-spin" : ""}`} />
            </Button>
          </header>

          <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={5000}
              placeholder={isAuthenticated ? "Share something with the community…" : "Sign in to publish a post."}
              disabled={!isAuthenticated || createPost.isPending}
              className="min-h-28 border-slate-700 bg-slate-950/70 text-white"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Public text post · {content.length}/5,000</span>
              <Button
                onClick={() => createPost.mutate({ content: content.trim(), type: "text", visibility: "public" })}
                disabled={!isAuthenticated || !content.trim() || createPost.isPending}
              >
                <Send className="mr-2 h-4 w-4" />{createPost.isPending ? "Publishing…" : "Publish"}
              </Button>
            </div>
            {!isAuthenticated && <p className="mt-2 text-xs text-amber-300">Sign in to create posts, like, comment, bookmark, or report content.</p>}
          </div>

          {feed.isLoading && <p className="py-10 text-center text-slate-400">Loading community posts…</p>}
          {feed.isError && <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-200">The feed could not be loaded. Try refreshing.</div>}
          {!feed.isLoading && !feed.isError && posts.length === 0 && (
            <div className="rounded-xl border border-slate-700 bg-slate-900/50 p-10 text-center">
              <Globe className="mx-auto mb-3 h-9 w-9 text-slate-500" />
              <h2 className="font-semibold">No public posts yet</h2>
              <p className="mt-1 text-sm text-slate-400">When members publish public posts, they’ll appear here.</p>
            </div>
          )}

          {posts.map((post: any) => (
            <article key={post.id} className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{authorLabel(post.author, post.authorId)}</p>
                  <p className="text-xs text-slate-500">{timeLabel(post.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-400">Public</span>
                  {isAuthenticated && post.authorId !== user?.id && <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-slate-400 hover:text-rose-300" disabled={blockUser.isPending} onClick={() => { if (window.confirm(`Block ${authorLabel(post.author, post.authorId)}? Their posts and interactions will be hidden from your view.`)) blockUser.mutate({ userId: post.authorId }); }}><UserX className="mr-1 h-3 w-3"/>Block</Button>}
                </div>
              </div>
              {post.content ? <p className="whitespace-pre-wrap break-words leading-relaxed">{post.content}</p> : <p className="text-sm italic text-slate-500">This post has no text content.</p>}
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-800 pt-3 text-sm text-slate-400">
                <button disabled={!isAuthenticated || likePost.isPending} onClick={() => likePost.mutate({ postId: post.id })} className="inline-flex items-center gap-2 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-50">
                  <Heart className="h-4 w-4" />{post.likeCount ?? 0} Like
                </button>
                <button onClick={() => setOpenComments((current) => current === post.id ? null : post.id)} className="inline-flex items-center gap-2 hover:text-purple-300">
                  <MessageCircle className="h-4 w-4" />{post.commentCount ?? 0} Comments
                </button>
                <button disabled={!isAuthenticated || bookmarkPost.isPending} onClick={() => bookmarkPost.mutate({ postId: post.id })} className="inline-flex items-center gap-2 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-50">
                  <Bookmark className="h-4 w-4" />Save
                </button>
                <button disabled={!isAuthenticated} onClick={() => { setReportingPost((current) => current === post.id ? null : post.id); setReportReason("spam"); setReportDetails(""); }} className="inline-flex items-center gap-2 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-50">
                  <Flag className="h-4 w-4" />Report
                </button>
              </div>

              {reportingPost === post.id && (
                <div className="mt-4 space-y-3 rounded-lg border border-amber-900/60 bg-amber-950/20 p-3">
                  <p className="text-sm font-semibold text-amber-200">Report this post</p>
                  <label className="block text-xs text-slate-300" htmlFor={`report-reason-${post.id}`}>Reason</label>
                  <select id={`report-reason-${post.id}`} value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="w-full rounded-md border border-slate-700 bg-slate-950 p-2 text-sm text-white">
                    <option value="spam">Spam or scam</option><option value="harassment">Harassment</option><option value="hate_speech">Hate speech</option><option value="misinformation">Misleading information</option><option value="copyright">Copyright concern</option><option value="violence">Violence or threats</option><option value="other">Other</option>
                  </select>
                  <Textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} maxLength={500} placeholder="Additional context (optional)" className="min-h-16 border-slate-700 bg-slate-950 text-white" />
                  <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setReportingPost(null)}>Cancel</Button><Button disabled={reportPost.isPending} onClick={() => reportPost.mutate({ postId: post.id, reason: reportReason as any, details: reportDetails.trim() || undefined })}>{reportPost.isPending ? "Submitting…" : "Submit report"}</Button></div>
                </div>
              )}

              {openComments === post.id && (
                <div className="mt-4 space-y-3 border-t border-slate-800 pt-3">
                  {comments.isLoading && <p className="text-xs text-slate-500">Loading comments…</p>}
                  {comments.data?.map((comment: any) => (
                    <div key={comment.id} className="rounded-lg bg-slate-950/70 p-3">
                      <p className="text-xs font-semibold text-slate-300">{authorLabel(comment.author, comment.authorId)}</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-300">{comment.content}</p>
                    </div>
                  ))}
                  {isAuthenticated ? (
                    <div className="flex gap-2">
                      <Textarea
                        value={commentDrafts[post.id] || ""}
                        onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))}
                        maxLength={2000}
                        placeholder="Write a comment…"
                        className="min-h-16 border-slate-700 bg-slate-950/70 text-white"
                      />
                      <Button
                        aria-label="Send comment"
                        disabled={!(commentDrafts[post.id] || "").trim() || addComment.isPending}
                        onClick={() => addComment.mutate({ postId: post.id, content: commentDrafts[post.id].trim() })}
                      ><Send className="h-4 w-4" /></Button>
                    </div>
                  ) : <p className="text-xs text-slate-500">Sign in to comment.</p>}
                </div>
              )}
            </article>
          ))}
        </section>

        <aside className="space-y-4">
          {isAuthenticated && <section className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
            <div className="mb-3 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-amber-300"/><h2 className="font-semibold">Content removal appeals</h2></div>
            <p className="mb-3 text-xs text-slate-400">Only removals with preserved original content can be appealed here. Approved appeals restore the preserved post.</p>
            {appealableRemovals.isLoading && <p className="text-sm text-slate-500">Checking appeal eligibility…</p>}
            {appealableRemovals.isError && <p className="text-sm text-rose-300">Appeal eligibility could not be loaded.</p>}
            {!appealableRemovals.isLoading && (appealableRemovals.data || []).length === 0 && <p className="text-sm text-slate-500">No appealable removals are available.</p>}
            <div className="space-y-3">{(appealableRemovals.data || []).map((item: any) => <div key={item.reportId} className="rounded-lg bg-slate-950/60 p-3">
              <p className="text-xs text-slate-400">Post #{item.postId} · Report #{item.reportId} · {item.reason}</p>
              <Textarea value={appealDrafts[item.reportId] || ""} onChange={(event) => setAppealDrafts((current) => ({ ...current, [item.reportId]: event.target.value }))} placeholder="Explain why you believe this removal should be reconsidered (20–2,000 characters)." maxLength={2000} className="my-2 min-h-20 border-slate-700 bg-slate-900 text-white" />
              <Button size="sm" disabled={(appealDrafts[item.reportId] || "").trim().length < 20 || appealRemoval.isPending} onClick={() => appealRemoval.mutate({ reportId: item.reportId, reason: appealDrafts[item.reportId].trim() })}>Submit appeal</Button>
            </div>)}</div>
          </section>}
          {isAuthenticated && <section className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
            <div className="mb-3 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300"/><h2 className="font-semibold">Blocked accounts</h2></div>
            {blockedUsers.isLoading && <p className="text-sm text-slate-500">Loading blocked accounts…</p>}
            {blockedUsers.isError && <p className="text-sm text-rose-300">Blocked accounts could not be loaded.</p>}
            {!blockedUsers.isLoading && (blockedUsers.data || []).length === 0 && <p className="text-sm text-slate-500">You have not blocked any accounts.</p>}
            <div className="space-y-2">{(blockedUsers.data || []).map((blocked: any) => <div key={blocked.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/60 p-2"><span className="min-w-0 truncate text-sm">{blocked.displayName || blocked.name || blocked.username || `Member #${blocked.id}`}</span><Button size="sm" variant="outline" className="h-7 shrink-0 px-2 text-xs" disabled={unblockUser.isPending} onClick={() => unblockUser.mutate({ userId: blocked.id })}>Unblock</Button></div>)}</div>
          </section>}
          <section className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
            <h2 className="mb-3 font-semibold">Trending hashtags</h2>
            {trends.isLoading && <p className="text-sm text-slate-500">Loading trends…</p>}
            {!trends.isLoading && trendItems.length === 0 && <p className="text-sm text-slate-500">No trending hashtags yet.</p>}
            <div className="space-y-3">
              {trendItems.map((trend: any) => (
                <div key={trend.hashtag || trend.id || trend.rank} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-purple-300">{trend.hashtag || trend.tag}</span>
                  {typeof trend.mentions === "number" && <span className="text-xs text-slate-500">{trend.mentions} mentions</span>}
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
            <h2 className="mb-2 font-semibold">Community guidelines</h2>
            <p className="text-sm leading-relaxed text-slate-400">Be respectful, share accurate information, and don’t post private information or misleading financial claims. Public posts are subject to platform moderation.</p>
          </section>
          {user && <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-sm text-slate-400"><span className="text-slate-200">Signed in as</span><br />{user.name || user.email || `Member #${user.id}`}<div className="mt-2 flex items-center gap-2 text-xs"><Lock className="h-3 w-3" />Account actions require sign-in.</div></div>}
        </aside>
      </div>
    </main>
  );
}
