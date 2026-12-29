import { useEffect, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function CreatorTools() {
  const { user, isAuthenticated } = useAuth();
  const mine = trpc.missingAreas.myLinks.useQuery(undefined, { enabled: isAuthenticated });
  const pinned = trpc.missingAreas.pinnedPosts.useQuery({ userId: user?.id ?? 0 }, { enabled: Boolean(user?.id) });
  const save = trpc.missingAreas.saveLinks.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Link page saved");
      mine.refetch();
    },
  });
  const pin = trpc.missingAreas.pinPost.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.pinned ? "Post pinned" : "Pin cleared");
      pinned.refetch();
    },
  });
  const feed = trpc.feed.list.useQuery({ limit: 20, offset: 0 });
  const [handle, setHandle] = useState("");
  const [headline, setHeadline] = useState("My links");
  const [theme, setTheme] = useState("cyber");
  const [links, setLinks] = useState([{ label: "Sky School", href: "/sky-school" }]);
  const [postId, setPostId] = useState("");

  useEffect(() => {
    if (mine.data) {
      setHandle(mine.data.handle);
      setHeadline(mine.data.headline);
      setTheme(mine.data.theme);
      setLinks(mine.data.links.length ? mine.data.links : [{ label: "Sky School", href: "/sky-school" }]);
    } else if (user?.username) {
      setHandle(user.username);
    }
  }, [mine.data, user?.username]);

  if (!isAuthenticated) {
    return (
      <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] p-6 text-white">
        <h1 className="text-3xl font-black">Creator tools</h1>
        <p className="mt-2 text-sm text-white/60"><Link href="/login" className="text-cyan-300 underline">Sign in</Link> to pin posts and publish a link-in-bio page.</p>
      </div>
    );
  }

  const myPosts = (feed.data ?? []).filter((post: any) => post.authorId === user?.id);

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">CREATOR TOOLS · BETA</p>
        <h1 className="text-3xl font-black">Profile, pins, and link-in-bio</h1>
        <p className="text-sm text-white/60">Customize your public links page, pin one post, and keep profile edits on <Link href="/settings" className="text-cyan-300 underline">Settings</Link>.</p>

        <section className="space-y-3 rounded-3xl border border-white/10 p-4">
          <h2 className="font-semibold">Link-in-bio</h2>
          <Input value={handle} onChange={(event) => setHandle(event.target.value)} placeholder="handle" className="border-white/10 bg-white/5" />
          <Input value={headline} onChange={(event) => setHeadline(event.target.value)} placeholder="Headline" className="border-white/10 bg-white/5" />
          <Input value={theme} onChange={(event) => setTheme(event.target.value)} placeholder="Theme" className="border-white/10 bg-white/5" />
          {links.map((link, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-2">
              <Input value={link.label} onChange={(event) => setLinks((current) => current.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} placeholder="Label" className="border-white/10 bg-white/5" />
              <Input value={link.href} onChange={(event) => setLinks((current) => current.map((item, i) => i === index ? { ...item, href: event.target.value } : item))} placeholder="https:// or /path" className="border-white/10 bg-white/5" />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setLinks((current) => [...current, { label: "", href: "/" }])}>Add link</Button>
            <Button onClick={() => save.mutate({ handle, headline, theme, links })} disabled={save.isPending}>Save page</Button>
            {handle && <Link href={`/links/${handle}`} className="rounded-full border border-white/10 px-4 py-2 text-sm">Open public page</Link>}
          </div>
        </section>

        <section className="space-y-3 rounded-3xl border border-white/10 p-4">
          <h2 className="font-semibold">Pinned post</h2>
          {(pinned.data ?? []).length === 0 && <p className="text-sm text-white/50">No pinned post yet.</p>}
          {(pinned.data ?? []).map((post) => (
            <p key={post.id} className="rounded-2xl border border-amber-300/20 p-3 text-sm">{post.content}</p>
          ))}
          <div className="flex flex-wrap gap-2">
            <Input value={postId} onChange={(event) => setPostId(event.target.value)} placeholder="Your post id" className="max-w-[10rem] border-white/10 bg-white/5" />
            <Button onClick={() => pin.mutate({ postId: Number(postId), pinned: true })} disabled={!Number(postId)}>Pin</Button>
            <Button variant="outline" onClick={() => pin.mutate({ postId: Number(postId), pinned: false })} disabled={!Number(postId)}>Unpin</Button>
          </div>
          <div className="space-y-2">
            {myPosts.slice(0, 5).map((post: any) => (
              <button key={post.id} type="button" className="block w-full rounded-xl border border-white/10 p-3 text-left text-sm" onClick={() => setPostId(String(post.id))}>
                #{post.id} · {post.content?.slice(0, 80) || "Media post"}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
