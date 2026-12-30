import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Heart, MessageCircle, Share2, Bookmark, MoreHorizontal,
  Image, Video, Smile, Send, TrendingUp, Users, Zap,
  Flame, Hash, Plus, Play, Eye, Repeat2,
  ChevronRight, Sparkles, Crown, CheckCircle2, Globe,
  X, BarChart2, HelpCircle, Info, DollarSign, Star,
  Lock, ShieldAlert, EyeOff, Radio
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/EmptyState";
import { TipButton } from "@/components/TipButton";
import { ProfileFrameBadges } from "@/components/ProfileFrameBadges";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { compressAndUploadImage, uploadPreparedFile } from "@/lib/imageUpload";
import { IMAGE_ACCEPT } from "@shared/image-upload";
import { InlineTranslateButton } from "@/components/InlineTranslateButton";
import { CharityBotCard } from "@/components/CharityBotCard";


function SocialBadgeSpend() {
  const spend = trpc.dropship.spendBoardsSocial.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Social profile badge unlocked for 2 SKY444T");
    },
  });
  return (
    <div className="mb-4">
      <Button size="sm" variant="outline" onClick={() => spend.mutate({ sinkId: "social-profile-badge" })}>
        Unlock profile badge · 2 SKY444T ($0.88 utility)
      </Button>
    </div>
  );
}

function timeAgo(date: Date | string) {
  const d = new Date(date);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

const GRAD = [
  "from-[#00ff9d] to-[#f59e0b]",
  "from-[#f59e0b] to-[#00ff9d]",
  "from-[#00ff9d] to-[#f59e0b]",
  "from-[#f59e0b] to-[#00ff9d]",
];

function WhySeeingButton({ postId }: { postId: number }) {
  const [open, setOpen] = useState(false);
  const { data, isFetching } = trpc.feed.whySeeing.useQuery({ postId }, { enabled: open });
  return (
    <div className="relative">
      <button onClick={() => setOpen(p => !p)}
        aria-label="Why you're seeing this post"
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-white/25 hover:text-[#00ff9d] hover:bg-[#00ff9d]/10 transition-all duration-150">
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute bottom-8 left-0 z-50 w-56 bg-[#10141c] border border-white/10 rounded-xl p-3 shadow-xl">
          <div className="flex items-center gap-1.5 mb-2">
            <HelpCircle className="w-3.5 h-3.5 text-[#00ff9d]" />
            <span className="text-xs font-semibold text-white/70">Why you're seeing this</span>
          </div>
          {isFetching ? (
            <div className="space-y-1.5">{[0,1].map(i => <div key={i} className="h-3 bg-white/10 rounded animate-pulse" />)}</div>
          ) : (
            <ul className="space-y-1">
              {(data?.reasons || ["Recommendation reasons are unpublished"]).map((r: string, i: number) => (
                <li key={i} className="text-xs text-white/50 flex items-start gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-[#00ff9d] mt-1.5 shrink-0" />{r}
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => setOpen(false)} aria-label="Close recommendation reasons" className="absolute top-2 right-2 text-white/30 hover:text-white/60">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

function PostCard({ post, onLike, onComment, onBookmark, showNSFW }: {
  post: any;
  onLike: (id: number) => Promise<void>;
  onComment: (id: number, text: string) => Promise<void>;
  onBookmark: (id: number) => Promise<void>;
  showNSFW?: boolean;
}) {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likeCount || 0);
  const [optimisticComments, setOptimisticComments] = useState<Array<{ id: string; content: string }>>([]);
  const [likeError, setLikeError] = useState("");
  const [commentError, setCommentError] = useState("");
  const isCharityBotPost = Array.isArray(post.hashtags) && post.hashtags.includes("charitybot");
  // NSFW detection: flag on post data or hashtag hints
  const isNSFW = !!(post.isNSFW || post.tags?.includes("nsfw") || post.tags?.includes("18+"));
  const [nsfwRevealed, setNsfwRevealed] = useState(false);
  const shouldBlur = isNSFW && !showNSFW && !nsfwRevealed;

  const { data: comments, isLoading: commentsLoading, isError: commentsError, refetch: refetchComments } = trpc.feed.comments.useQuery(
    { postId: post.id, limit: 5 },
    { enabled: showComments }
  );

  const handleLike = async () => {
    if (!user) { window.location.href = "/login"; return; }
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c: number) => nextLiked ? c + 1 : c - 1);
    setLikeError("");
    try {
      await onLike(post.id);
    } catch {
      setLiked(!nextLiked);
      setLikeCount((c: number) => nextLiked ? c - 1 : c + 1);
      setLikeError("Like could not be saved.");
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;
    const pendingComment = commentText;
    const pendingId = `tmp-${Date.now()}`;
    setOptimisticComments(prev => [...prev, { id: pendingId, content: pendingComment }]);
    setCommentError("");
    onComment(post.id, pendingComment).then(() => {
      setOptimisticComments(prev => prev.filter((comment) => comment.id !== pendingId));
      void refetchComments();
    }).catch(() => {
      setOptimisticComments(prev => prev.filter((comment) => comment.id !== pendingId));
      setCommentText(pendingComment);
      setCommentError("Comment could not be posted.");
    });
    setCommentText("");
  };

  const grad = GRAD[post.id % GRAD.length];

  return (
    <article className="group relative bg-[#10141c]/90 border border-white/5 rounded-md overflow-hidden hover:border-white/10 transition-all duration-200">
      <div className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r ${grad} opacity-50 group-hover:opacity-100 transition-opacity`} />
      <div className="p-4">
        {/* Author */}
        <div className="flex items-start justify-between mb-3">
          <Link href={`/profile/${post.author?.username || post.authorId}`}>
            <div className="flex items-center gap-3 cursor-pointer group/author">
              <div className="relative">
                <Avatar className="w-10 h-10 ring-2 ring-white/5 group-hover/author:ring-[#00ff9d]/40 transition-all">
                  <AvatarImage src={post.author?.avatar} />
                  <AvatarFallback className="bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] text-[#07090d] text-sm font-bold">
                    {(post.author?.displayName || post.author?.name || "U")[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {post.author?.verified && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
                    <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-white group-hover/author:text-[#00ff9d] transition-colors">
                    {post.author?.displayName || post.author?.name || "User"}
                  </span>
                  {post.author?.level >= 5 && <Crown className="w-3 h-3 text-yellow-400" />}
                  {post.authorId ? <ProfileFrameBadges userId={post.authorId} compact /> : null}
                  {(post.author?.pgpVerified || post.author?.verified) && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-mono text-emerald-300">PGP</span>
                  )}
                  {(post.isPulseHost || post.authorBadge) && (
                    <span className="rounded-full border border-white/15 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400" data-testid="ai-host-badge">AI Host · community bot</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/40">
                  <span>@{post.author?.username || `user${post.authorId}`}</span>
                  <span>·</span>
                  <span>{timeAgo(post.createdAt)}</span>
                  {post.visibility === "public" && <Globe className="w-3 h-3" />}
                </div>
              </div>
            </div>
          </Link>
          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/70">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* NSFW badge */}
        {isNSFW && (
          <div className="flex items-center gap-1.5 mb-2">
            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px] px-1.5 py-0.5">
              <ShieldAlert className="w-2.5 h-2.5 mr-1" />18+ Mature Content
            </Badge>
            {shouldBlur && (
              <span className="text-[10px] text-white/30">Click to reveal</span>
            )}
          </div>
        )}

        {isCharityBotPost ? <div className="mb-3"><CharityBotCard compact /></div> : null}

        {/* Content */}
        {post.content && !isCharityBotPost && (
          <>
            <p className={`text-[15px] text-white/85 leading-relaxed mb-3 whitespace-pre-wrap transition-all ${shouldBlur ? "blur-sm select-none" : ""}`}>
              {post.content.length > 300 ? post.content.slice(0, 300) + "…" : post.content}
            </p>
            {!shouldBlur && <InlineTranslateButton text={post.content} surface="social-post" contentId={post.id} />}
          </>
        )}

        {/* Hashtags */}
        {post.hashtags && Array.isArray(post.hashtags) && post.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.hashtags.slice(0, 4).map((tag: string) => (
              <span key={tag} className="text-xs text-[#00ff9d] hover:text-[#00ff9d] cursor-pointer transition-colors">#{tag}</span>
            ))}
          </div>
        )}

        {/* Media */}
        {post.mediaUrl && (
          <div className="relative rounded-xl overflow-hidden mb-3 bg-black/30">
            {shouldBlur && (
              <button
                onClick={() => setNsfwRevealed(true)}
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/60 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white/20 transition-colors">
                  <EyeOff className="w-6 h-6 text-white/70" />
                </div>
                <span className="text-white/70 text-sm font-medium">Tap to reveal mature content</span>
                <Badge className="bg-red-500/80 text-white text-xs">18+ Only</Badge>
              </button>
            )}
            {post.type === "video" || post.type === "reel" ? (
              <div className={`relative aspect-video ${shouldBlur ? "blur-xl" : ""}`}>
                <video src={post.mediaUrl} className="w-full h-full object-cover" controls poster={post.thumbnailUrl} />
              </div>
            ) : (
              <img src={post.mediaUrl} alt="Post media" className={`w-full max-h-80 object-cover transition-all ${shouldBlur ? "blur-xl" : ""}`} loading="lazy" />
            )}
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 text-xs text-white/25 mb-3 pt-2 border-t border-white/5">
          <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{post.viewCount || 0}</span>
          <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{post.commentCount || 0}</span>
          <span className="flex items-center gap-1"><Repeat2 className="w-3 h-3" />{post.repostCount || 0}</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button onClick={handleLike}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 active:scale-95 ${liked ? "text-[#f59e0b] bg-[#f59e0b]/10" : "text-white/40 hover:text-[#f59e0b] hover:bg-[#f59e0b]/10"}`}>
            <Heart className={`w-4 h-4 ${liked ? "fill-[#f59e0b]" : ""}`} />
            <span>{likeCount}</span>
          </button>
          <button onClick={() => setShowComments(p => !p)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/40 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-150 active:scale-95">
            <MessageCircle className="w-4 h-4" />
            <span>{post.commentCount || 0}</span>
          </button>
          <button onClick={() => { navigator.clipboard.writeText(window.location.origin + `/post/${post.id}`); toast.success("Link copied!"); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/40 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all duration-150 active:scale-95">
            <Share2 className="w-4 h-4" />
          </button>
          <WhySeeingButton postId={post.id} />
          <TipButton recipientId={post.authorId} recipientName={post.author?.displayName || post.author?.name || "Creator"} surface="social-post" targetId={String(post.id)} />
          <button onClick={async () => {
            const nextBookmarked = !bookmarked;
            setBookmarked(nextBookmarked);
            try {
              await onBookmark(post.id);
            } catch {
              setBookmarked(!nextBookmarked);
              toast.error("Bookmark could not be saved");
            }
          }}
            className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 active:scale-95 ${bookmarked ? "text-yellow-400 bg-yellow-500/10" : "text-white/40 hover:text-yellow-400 hover:bg-yellow-500/10"}`}>
            <Bookmark className={`w-4 h-4 ${bookmarked ? "fill-yellow-400" : ""}`} />
          </button>
        </div>

        {/* Comments */}
        {showComments && (
          <div className="mt-3 pt-3 border-t border-white/5 space-y-3">
            {likeError && <p role="alert" className="text-xs text-rose-300">{likeError} <button type="button" className="underline" onClick={() => void handleLike()}>Retry</button></p>}
            {commentError && <p role="alert" className="text-xs text-rose-300">{commentError}</p>}
            {commentsLoading && <p role="status" className="text-xs text-white/30 text-center py-2">Loading comments…</p>}
            {commentsError && (
              <p role="alert" className="text-xs text-amber-200 text-center py-2">
                Comments could not load.
                <button type="button" className="ml-2 underline" onClick={() => void refetchComments()}>Retry</button>
              </p>
            )}
            {user && (
              <div className="flex items-center gap-2">
                <Avatar className="w-7 h-7 shrink-0">
                  <AvatarImage src={user.avatar ?? undefined} />
                  <AvatarFallback className="bg-[#00ff9d] text-[#07090d] text-xs">{(user.name || "U")[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2">
                  <input value={commentText} onChange={e => setCommentText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleComment()}
                    placeholder="Add a comment…"
                    className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none" />
                  <button onClick={handleComment} disabled={!commentText.trim()} className="text-[#00ff9d] hover:text-[#00ff9d] disabled:opacity-30 transition-colors">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
            {optimisticComments.map(c => (
              <div key={c.id} className="flex items-start gap-2 opacity-70">
                <div className="flex-1 bg-white/5 rounded-xl px-3 py-2">
                  <span className="text-xs text-white/60">{c.content}</span>
                </div>
              </div>
            ))}
            {!commentsLoading && !commentsError && comments && comments.length > 0 ? comments.map((c: any) => (
              <div key={c.id} className="flex items-start gap-2">
                <Avatar className="w-7 h-7 shrink-0">
                  <AvatarImage src={c.author?.avatar} />
                  <AvatarFallback className="bg-slate-700 text-white text-xs">{(c.author?.name || "U")[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 bg-white/5 rounded-xl px-3 py-2">
                  <span className="text-xs font-semibold text-white/70 mr-2">{c.author?.displayName || c.author?.name}</span>
                  {c.author?.loginMethod === "skypulse-host" && (
                    <span className="mr-2 rounded-full border border-white/15 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400" data-testid="ai-host-badge">AI Host · community bot</span>
                  )}
                  <span className="text-xs text-white/60">{c.content}</span>
                  <InlineTranslateButton text={c.content} surface="social-comment" contentId={c.id} />
                  <TipButton recipientId={c.authorId || c.author?.id} recipientName={c.author?.displayName || c.author?.name || "Commenter"} surface="social-comment" targetId={String(c.id)} compact />
                </div>
              </div>
            )            ) : !commentsLoading && !commentsError ? (
              <p className="text-xs text-white/30 text-center py-2">No comments yet — be first!</p>
            ) : null}
          </div>
        )}
      </div>
    </article>
  );
}

function StoryRing({ story, isOwn, onAddStory }: { story: any; isOwn?: boolean; onAddStory?: () => void }) {
  const grads = [
    "from-[#00ff9d] via-[#f59e0b] to-[#00ff9d]",
    "from-[#00ff9d] via-[#10141c] to-[#f59e0b]",
    "from-[#f59e0b] via-[#00ff9d] to-[#f59e0b]",
    "from-green-400 via-teal-500 to-cyan-500",
    "from-yellow-400 via-orange-500 to-red-500",
  ];
  const g = grads[(story.userId || 0) % grads.length];
  return (
    <button className="flex flex-col items-center gap-1.5 shrink-0 group" onClick={isOwn ? onAddStory : undefined}>
      <div className={`relative p-0.5 rounded-full bg-gradient-to-br ${g}`}>
        <div className="p-0.5 rounded-full bg-[#07090d]">
          <Avatar className="w-14 h-14">
            <AvatarImage src={story.author?.avatar || story.avatar} />
            <AvatarFallback className="bg-slate-800 text-white text-lg font-bold">
              {isOwn ? "+" : (story.author?.name || story.name || "U")[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
        {isOwn && (
          <div className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#00ff9d] border-2 border-[#07090d] flex items-center justify-center">
            <Plus className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
      <span className="text-[11px] text-white/50 group-hover:text-white/80 transition-colors max-w-[60px] truncate">
        {isOwn ? "Your story" : (story.author?.displayName || story.author?.name || story.name || "User")}
      </span>
    </button>
  );
}

function PostComposer({ user, onPost }: { user: any; onPost: () => void }) {
  const [content, setContent] = useState("");
  const [type, setType] = useState<"text" | "image" | "video" | "poll">("text");
  const [mediaUrl, setMediaUrl] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [postError, setPostError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const createPost = trpc.feed.create.useMutation({
    onSuccess: () => { setPostError(""); setContent(""); setMediaUrl(""); setExpanded(false); setType("text"); toast.success("Posted!"); onPost(); },
    onError: (error) => {
      setPostError(error.message || "Failed to post.");
    },
  });

  const handleSubmit = () => {
    if (!content.trim() && !mediaUrl) return;
    setPostError("");
    createPost.mutate({ content: content.trim() || (mediaUrl ? " " : ""), type, mediaUrl: mediaUrl || undefined, visibility: "public" });
  };

  if (!user) {
    return (
      <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-5 text-center">
        <p className="text-white/50 text-sm mb-3">Sign in to share your thoughts</p>
        <a href="/login">
          <Button size="sm" className="bg-gradient-to-r from-[#00ff9d] to-[#f59e0b] hover:opacity-90 text-[#07090d] border-0">Sign In</Button>
        </a>
      </div>
    );
  }

  return (
    <div className="bg-[#10141c]/90 border border-white/5 rounded-md overflow-hidden hover:border-white/10 transition-all">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <Avatar className="w-9 h-9 shrink-0 ring-2 ring-[#00ff9d]/20">
            <AvatarImage src={user.avatar} />
            <AvatarFallback className="bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] text-[#07090d] text-sm font-bold">
              {(user.name || "U")[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <textarea value={content} onChange={e => setContent(e.target.value)} onFocus={() => setExpanded(true)}
              placeholder="What's happening in the ecosystem? 🚀"
              rows={expanded ? 3 : 1}
              className="w-full bg-transparent text-[15px] text-white placeholder-white/25 outline-none resize-none leading-relaxed" />
            {uploadProgress != null && (
              <p className="mt-2 text-xs text-white/50">Uploading {uploadProgress}%</p>
            )}
            {expanded && mediaUrl && (
              <div className="relative mt-2 rounded-xl overflow-hidden">
                <img src={mediaUrl} alt="Preview" className="w-full max-h-48 object-cover rounded-xl" />
                <button onClick={() => setMediaUrl("")} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/70 flex items-center justify-center">
                  <X className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            )}
          </div>
        </div>
        {expanded && (
          <>
          {postError && (
            <div role="alert" className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">
              {postError}
              <button type="button" className="ml-2 underline" onClick={handleSubmit}>Retry</button>
            </div>
          )}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
            <div className="flex items-center gap-1">
              <input ref={fileRef} type="file" accept={`${IMAGE_ACCEPT},video/mp4,video/webm,video/quicktime`} className="hidden" onChange={async e => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  setUploadProgress(1);
                  if (file.type.startsWith("video/")) {
                    const uploaded = await uploadPreparedFile(file, setUploadProgress);
                    setMediaUrl(uploaded.url);
                    setType("video");
                  } else {
                    const uploaded = await compressAndUploadImage(file, setUploadProgress);
                    setMediaUrl(uploaded.url);
                    setType("image");
                  }
                } catch (err: any) {
                  toast.error(err?.message || "Could not attach that file.");
                } finally {
                  setUploadProgress(null);
                }
              }} />
              <button onClick={() => fileRef.current?.click()} className="p-2 rounded-lg text-white/40 hover:text-[#00ff9d] hover:bg-[#00ff9d]/10 transition-all" title="Image" aria-label="Attach image">
                <Image className="w-4 h-4" />
              </button>
              <button onClick={() => fileRef.current?.click()} className="p-2 rounded-lg text-white/40 hover:text-[#f59e0b] hover:bg-[#f59e0b]/10 transition-all" title="Video" aria-label="Attach video">
                <Video className="w-4 h-4" />
              </button>
              <button onClick={() => setType(t => t === "poll" ? "text" : "poll")}
                className={`p-2 rounded-lg transition-all ${type === "poll" ? "text-cyan-400 bg-cyan-500/10" : "text-white/40 hover:text-cyan-400 hover:bg-cyan-500/10"}`} title="Poll" aria-label="Toggle poll">
                <BarChart2 className="w-4 h-4" />
              </button>
              <button className="p-2 rounded-lg text-white/40 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all" title="Emoji" aria-label="Insert emoji">
                <Smile className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {content.length > 0 && (
                <span className={`text-xs ${content.length > 450 ? "text-red-400" : "text-white/30"}`}>{500 - content.length}</span>
              )}
              <Button size="sm" onClick={handleSubmit}
                disabled={(!content.trim() && !mediaUrl) || createPost.isPending}
                className="bg-gradient-to-r from-[#00ff9d] to-[#f59e0b] hover:opacity-90 text-[#07090d] border-0 text-xs px-4 disabled:opacity-40">
                {createPost.isPending ? "Posting…" : "Post"}
              </Button>
            </div>
          </div>
          </>
        )}
      </div>
    </div>
  );
}

function TrendingSidebar() {
  const { data: trending } = trpc.feed.trending.useQuery();
  const { user } = useAuth();
  const { data: suggestions } = trpc.user.suggestedFollows.useQuery(undefined, { enabled: !!user, retry: false });
  const { data: stats } = trpc.platform.stats.useQuery();
  const followUser = trpc.user.follow.useMutation({ onSuccess: () => toast.success("Following!") });

  return (
    <div className="space-y-4 sticky top-20">
      {/* Platform stats */}
      <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-yellow-400" />
          <h3 className="text-sm font-bold text-white">Platform</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Members", value: stats?.totalUsers ?? "—" },
            { label: "Posts", value: stats?.totalPosts ?? "—" },
            { label: "Communities", value: stats?.totalCommunities ?? "—" },
            { label: "Streams", value: stats?.totalStreams ?? "—" },
          ].map(s => (
            <div key={s.label} className="bg-white/3 rounded-xl p-2.5 text-center">
              <p className="text-base font-bold text-white">{s.value}</p>
              <p className="text-[11px] text-white/40">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Trending */}
      <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-4">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-bold text-white">Trending</h3>
        </div>
        {trending && trending.length > 0 ? (
          <div className="space-y-3">
            {trending.slice(0, 7).map((tag: any, i: number) => (
              <div key={tag.hashtag || i} className="flex items-center justify-between group cursor-pointer">
                <div>
                  <p className="text-[11px] text-white/30">#{i + 1} · Trending</p>
                  <p className="text-sm font-semibold text-white group-hover:text-[#00ff9d] transition-colors">#{tag.hashtag}</p>
                  {tag.count && <p className="text-[11px] text-white/25">{tag.count} posts</p>}
                </div>
                <Flame className="w-3.5 h-3.5 text-orange-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-white/30">No trending hashtags are published yet.</p>
        )}
      </div>

      {/* Who to follow */}
      {user && (
        <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-4">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Who to Follow</h3>
          </div>
          {suggestions && suggestions.length > 0 ? (
            <div className="space-y-3">
              {suggestions.slice(0, 5).map((u: any) => (
                <div key={u.id} className="flex items-center gap-3">
                  <Link href={`/profile/${u.username}`}>
                    <Avatar className="w-9 h-9 cursor-pointer hover:ring-2 hover:ring-[#00ff9d]/40 transition-all">
                      <AvatarImage src={u.avatar} />
                      <AvatarFallback className="bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] text-[#07090d] text-xs font-bold">
                        {(u.displayName || u.name || "U")[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-semibold text-white truncate">{u.displayName || u.name}</p>
                      {u.verified && <CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-white/40 truncate">@{u.username}</p>
                  </div>
                  <Button size="sm" variant="outline"
                    onClick={() => followUser.mutate({ userId: u.id })}
                    className="text-xs h-7 px-3 border-[#00ff9d]/30 text-[#00ff9d] hover:bg-[#00ff9d]/10 hover:border-[#00ff9d]/60 bg-transparent">
                    Follow
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-white/30 text-center py-2">Invite friends to grow your network</p>
          )}
        </div>
      )}

      {/* SKY444 price */}
      <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-yellow-400" />
          <h3 className="text-sm font-bold text-white">SKY444</h3>
          <Badge className="ml-auto text-[10px] bg-white/5 text-white/50 border-white/10">UNVERIFIED</Badge>
        </div>
        <div className="flex items-end gap-2">
          <span className="text-sm font-medium text-white/70">No verified price source is connected.</span>
        </div>
        <Link href="/token">
          <Button size="sm" variant="outline" className="w-full mt-3 text-xs border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/10 bg-transparent">
            View Token <ChevronRight className="w-3 h-3 ml-1" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

type FeedTab = "foryou" | "following" | "live";

export default function Social() {
  const { user, isAuthenticated } = useAuth();
  const [tab, setTab] = useState<FeedTab>("foryou");
  const [topic, setTopic] = useState("all");
  const award = trpc.ecosystemPillars.award.useMutation();
  const [showNSFW, setShowNSFW] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyMediaUrl, setStoryMediaUrl] = useState("");
  const storyFileRef = useRef<HTMLInputElement>(null);

  const createStory = trpc.story.create.useMutation({
    onSuccess: () => {
      setShowStoryModal(false);
      setStoryCaption("");
      setStoryMediaUrl("");
      toast.success("Story posted! 🌟");
    },
    onError: (e) => toast.error("Failed to post story: " + e.message),
  });

  const handleStoryImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.type.startsWith("video/")) {
        const uploaded = await uploadPreparedFile(file);
        setStoryMediaUrl(uploaded.url);
      } else {
        const uploaded = await compressAndUploadImage(file);
        setStoryMediaUrl(uploaded.url);
      }
    } catch (err: any) {
      toast.error(err?.message || "Could not attach that story media.");
    }
  };

  const [pageCount, setPageCount] = useState(1);
  const [pendingNew, setPendingNew] = useState(0);
  const seenTopId = useRef<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const pageSize = 12;
  const publicFeed = trpc.feed.list.useQuery({ limit: Math.min(50, pageCount * pageSize), offset: 0, live: tab === "live" });
  const forYouFeed = trpc.feed.forYou.useQuery({ limit: Math.min(50, pageCount * pageSize), offset: 0 }, { enabled: isAuthenticated && tab === "foryou" });
  const followingFeed = trpc.feed.following.useQuery({ limit: Math.min(50, pageCount * pageSize), offset: 0 }, { enabled: isAuthenticated && tab === "following" });
  const followingLocked = tab === "following" && !isAuthenticated;
  const presence = trpc.sprint100.presence.useQuery(undefined, { refetchInterval: 8000 });
  const newestPeek = trpc.feed.list.useQuery({ limit: 1, offset: 0 }, { refetchInterval: 12000 });
  const { data: stories } = trpc.story.feed.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const { data: reels } = trpc.socialCore.reelsFeed.useQuery({ limit: 8 }, { retry: false });

  const utils = trpc.useUtils();
  const likePost = trpc.feed.like.useMutation({
    onMutate: async ({ postId }) => {
      await utils.feed.list.cancel();
      const prev = utils.feed.list.getData({ limit: Math.min(50, pageCount * pageSize), offset: 0, live: tab === "live" });
      utils.feed.list.setData({ limit: Math.min(50, pageCount * pageSize), offset: 0, live: tab === "live" }, (old: any) =>
        Array.isArray(old) ? old.map((post: any) => post.id === postId ? { ...post, likeCount: (post.likeCount || 0) + 1 } : post) : old,
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) utils.feed.list.setData({ limit: Math.min(50, pageCount * pageSize), offset: 0, live: tab === "live" }, ctx.prev);
      toast.error("Failed to like");
    },
    onSuccess: () => { if (isAuthenticated) award.mutate({ reason: "socialEngage" }); },
  });
  const addComment = trpc.feed.comment.useMutation({
    onSuccess: () => { publicFeed.refetch(); forYouFeed.refetch(); if (isAuthenticated) award.mutate({ reason: "socialEngage" }); },
    onError: () => toast.error("Failed to comment"),
  });
  const bookmarkPost = trpc.feed.bookmark.useMutation({
    onSuccess: () => toast.success("Bookmarked!"),
    onError: () => toast.error("Failed to bookmark"),
  });

  const activeFeed = tab === "live"
    ? publicFeed
    : isAuthenticated
      ? (tab === "following" ? followingFeed : forYouFeed)
      : publicFeed;

  const rawPosts: any[] = activeFeed.data || publicFeed.data || [];
  const rankedPosts: any[] = rawPosts;
  const topicTags = Array.from(new Set(rankedPosts.flatMap((post) => Array.isArray(post.hashtags) ? post.hashtags : []))).slice(0, 8);
  const posts: any[] = topic === "all" ? rankedPosts : rankedPosts.filter((post) => Array.isArray(post.hashtags) && post.hashtags.includes(topic));
  const isLoading = activeFeed.isLoading;

  const handleRefresh = useCallback(() => {
    publicFeed.refetch();
    forYouFeed.refetch();
    followingFeed.refetch();
  }, [publicFeed, forYouFeed, followingFeed]);

  const tabs: { id: FeedTab; label: string; icon: any; auth?: boolean }[] = [
    { id: "foryou", label: "For You", icon: Sparkles },
    { id: "following", label: "Following", icon: Users },
    { id: "live", label: "Live", icon: Radio },
  ];

  useEffect(() => {
    setPageCount(1);
    setPendingNew(0);
  }, [tab]);

  useEffect(() => {
    const topId = (newestPeek.data?.[0] as { id?: number } | undefined)?.id ?? null;
    if (topId && seenTopId.current && topId !== seenTopId.current) setPendingNew(count => count + 1);
    if (topId) seenTopId.current = topId;
  }, [newestPeek.data]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setPageCount(count => count + 1);
    }, { rootMargin: "240px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [posts.length, tab]);

  const virtualPosts = useMemo(() => {
    if (posts.length <= 16) return posts;
    return posts.slice(0, Math.min(posts.length, pageCount * pageSize + 8));
  }, [posts, pageCount]);

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24">
      {/* Story Creation Modal */}
      <Dialog open={showStoryModal} onOpenChange={setShowStoryModal}>
        <DialogContent className="bg-[#10141c] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Add Your Story</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {storyMediaUrl && (
              <div className="relative rounded-xl overflow-hidden bg-black/30 aspect-video">
                <img src={storyMediaUrl} alt="Story preview" className="w-full h-full object-cover" />
                <button onClick={() => setStoryMediaUrl("")} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center">
                  <X className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            )}
            <button
              onClick={() => storyFileRef.current?.click()}
              className="w-full border-2 border-dashed border-white/10 rounded-xl p-4 text-center text-white/40 hover:border-[#00ff9d]/40 hover:text-[#00ff9d] transition-all flex flex-col items-center gap-2"
            >
              <Image className="w-6 h-6" />
              <span className="text-sm">{storyMediaUrl ? "Change photo/video" : "Add photo or video"}</span>
            </button>
            <input ref={storyFileRef} type="file" accept={`${IMAGE_ACCEPT},video/mp4,video/webm,video/quicktime`} className="hidden" onChange={handleStoryImagePick} />
            <Textarea
              placeholder="Write a caption... (optional)"
              value={storyCaption}
              onChange={e => setStoryCaption(e.target.value)}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30 resize-none"
              rows={3}
            />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 border-white/10 text-white/60 bg-transparent" onClick={() => setShowStoryModal(false)}>Cancel</Button>
              <Button
                className="flex-1 bg-gradient-to-r from-[#00ff9d] to-[#f59e0b] text-[#07090d] border-0"
                disabled={createStory.isPending || (!storyCaption.trim() && !storyMediaUrl)}
                onClick={() => createStory.mutate({ content: storyCaption, mediaUrl: storyMediaUrl || undefined, visibility: "public" })}
              >
                {createStory.isPending ? "Posting..." : "Post Story"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="max-w-screen-xl mx-auto px-3 py-4 pb-28 sm:px-4 sm:py-6">
        <div className="mb-4"><Sky444tTreasuryBanner compact /></div>
        <div className="mb-4"><GuestBrowseCta surface="social" /></div>
        <Link href="/crypto" className="mb-4 block rounded-2xl border border-cyan-300/20 bg-cyan-400/10 p-4" data-testid="skypulse-trade-room-link">
          <p className="font-mono text-[10px] tracking-[0.22em] text-cyan-200">SKYPULSE · COMMUNITY DESK</p>
          <p className="mt-1 text-sm font-semibold text-white">SkyPulse is hanging out in the Day Trade Room</p>
          <p className="mt-1 text-xs text-white/55">Paper trading for education and fun. Open the room for the live board and Sky Trader.</p>
        </Link>
        <SocialBadgeSpend />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">

          {/* Main feed */}
          <div className="space-y-4 min-w-0">

            {/* Stories */}
            {isAuthenticated && (
              <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-4">
                <div className="flex items-center gap-4 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                  <StoryRing story={{ userId: user?.id, author: user, name: user?.name || "You" }} isOwn onAddStory={() => setShowStoryModal(true)} />
                  {stories && stories.length > 0 ? (
                    stories.slice(0, 10).map((s: any) => <StoryRing key={s.id} story={s} />)
                  ) : (
                    <p className="text-xs text-white/40 px-2">No stories yet. Add one when you have something to share.</p>
                  )}
                </div>
              </div>
            )}

            {/* Reels Row */}
            {reels && (reels as any[]).length > 0 && (
              <div className="bg-[#10141c]/90 border border-white/5 rounded-md p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Play className="w-4 h-4 text-[#f59e0b]" />
                    <span className="text-sm font-bold text-white">Reels</span>
                  </div>
                  <button className="text-xs text-[#00ff9d] hover:text-[#00ff9d]">See all</button>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                  {(reels as any[]).slice(0, 8).map((reel: any) => (
                    <div key={reel.id} className="relative flex-shrink-0 w-28 h-48 rounded-xl overflow-hidden bg-black/40 cursor-pointer group">
                      {reel.thumbnailUrl ? (
                        <img src={reel.thumbnailUrl} alt={reel.caption} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#00ff9d]/20 to-[#f59e0b]/20 flex items-center justify-center">
                          <Play className="w-8 h-8 text-white/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-all" />
                      <div className="absolute bottom-2 left-2 right-2">
                        <p className="text-xs text-white font-medium truncate">{reel.caption || "Reel"}</p>
                        <div className="flex items-center gap-1 text-xs text-white/60">
                          <Eye className="w-3 h-3" />
                          <span>{reel.viewCount || 0}</span>
                        </div>
                      </div>
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/50 flex items-center justify-center">
                        <Play className="w-3 h-3 text-white fill-white" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Feed header: tabs + NSFW toggle */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-1 bg-[#10141c]/90 border border-white/5 rounded-md p-1.5 flex-1">
                {tabs.map(t => {
                  const active = tab === t.id;
                  return (
                    <button key={t.id} onClick={() => setTab(t.id)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-sm font-medium transition-all duration-200 ${active ? "text-white" : "text-white/40 hover:text-white/70"}`}
                      style={active ? { background: "linear-gradient(135deg, rgba(0, 255, 157, 0.25), rgba(245, 158, 11, 0.15))" } : {}}>
                      <t.icon className="w-3.5 h-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
              {/* NSFW toggle */}
              <div className="flex items-center gap-2 px-3 py-2 bg-[#10141c]/90 border border-white/5 rounded-md shrink-0">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <Label className="text-xs text-white/50 cursor-pointer whitespace-nowrap">18+</Label>
                <Switch
                  checked={showNSFW}
                  onCheckedChange={(v) => {
                    if (v && !localStorage.getItem("age_verified")) {
                      toast.error("Visit Stories to verify your age first");
                      return;
                    }
                    setShowNSFW(v);
                    toast.success(v ? "Mature content enabled" : "Mature content hidden");
                  }}
                  className="scale-75"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href="/boards" className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 font-mono text-xs text-emerald-300">
                Open topic boards
              </Link>
            </div>

            {topicTags.length > 0 && (
              <div className="flex gap-2 overflow-x-auto">
                <button onClick={() => setTopic("all")} className={`rounded-full px-3 py-1 text-xs ${topic === "all" ? "bg-[#00ff9d]/20 text-[#00ff9d]" : "bg-white/5 text-white/40"}`}>All topics</button>
                {topicTags.map((tag) => (
                  <button key={tag} onClick={() => setTopic(tag)} className={`rounded-full px-3 py-1 text-xs ${topic === tag ? "bg-[#00ff9d]/20 text-[#00ff9d]" : "bg-white/5 text-white/40"}`}>#{tag}</button>
                ))}
              </div>
            )}

            {pendingNew > 0 ? (
              <button
                data-testid="new-posts-pill"
                onClick={() => { setPendingNew(0); handleRefresh(); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="sticky top-16 z-20 mx-auto block rounded-full bg-[#00ff9d] px-4 py-1.5 text-xs font-bold text-[#07090d]"
              >
                {pendingNew} new post{pendingNew === 1 ? "" : "s"}
              </button>
            ) : null}
            {presence.data?.posting ? (
              <p className="text-xs text-[#00ff9d]" data-testid="bot-posting-presence">{presence.data.posting.displayName} is posting… · community bot</p>
            ) : null}
            {tab === "live" ? <CharityBotCard /> : null}

            {/* Composer */}
            <PostComposer user={user} onPost={() => { handleRefresh(); if (isAuthenticated) award.mutate({ reason: "socialPost" }); }} />

            {/* Feed */}
            {followingLocked ? (
              <EmptyState
                icon={Users}
                title="Sign in to see Following"
                description="The Following tab shows posts from people you follow."
                actionLabel="Sign in"
                actionHref="/login"
              />
            ) : isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="bg-[#10141c]/90 border border-white/5 rounded-md p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white/5 animate-pulse" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3 bg-white/5 rounded animate-pulse w-32" />
                        <div className="h-2.5 bg-white/5 rounded animate-pulse w-20" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-white/5 rounded animate-pulse" />
                      <div className="h-3 bg-white/5 rounded animate-pulse w-4/5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length > 0 ? (
              <div className="space-y-3">
                {virtualPosts.map((post: any) => (
                  <PostCard key={post.id} post={post}
                    onLike={async id => { await likePost.mutateAsync({ postId: id }); }}
                    onComment={async (id, text) => { await addComment.mutateAsync({ postId: id, content: text }); }}
                    onBookmark={async id => { await bookmarkPost.mutateAsync({ postId: id }); }}
                    showNSFW={showNSFW}
                  />
                ))}
                <div ref={sentinelRef} className="h-8" data-testid="feed-scroll-sentinel" />
              </div>
            ) : activeFeed.isError ? (
              <EmptyState
                icon={Sparkles}
                title="The feed could not load"
                description="Check your connection and try again. Public pages remain available."
                actionLabel="Retry"
                onAction={handleRefresh}
              />
            ) : (
              <EmptyState
                icon={Sparkles}
                title={tab === "following" ? "Follow people to see their posts" : tab === "live" ? "The live lane is quiet" : "The feed is quiet right now"}
                description={tab === "following"
                  ? "Discover creators and follow them to build your personalized feed."
                  : tab === "live"
                    ? "Lucky the Charity Bot and community bots show up here when a live hand or pulse post lands."
                    : "Share a first post, or browse Explore while the community grows."}
                actionLabel={tab === "following" ? "Discover people" : isAuthenticated ? "Create post" : "Explore"}
                actionHref={tab === "following" || isAuthenticated ? undefined : "/explore"}
                onAction={tab === "following" ? () => setTab("foryou") : isAuthenticated ? () => document.querySelector("textarea")?.focus() : undefined}
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="hidden lg:block">
            <TrendingSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
