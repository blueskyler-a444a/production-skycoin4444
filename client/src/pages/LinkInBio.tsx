import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";

export default function LinkInBio() {
  const [, params] = useRoute("/links/:handle");
  const handle = params?.handle ?? "";
  const page = trpc.missingAreas.publicLinks.useQuery({ handle }, { enabled: handle.length >= 3 });

  if (page.isLoading) return <div className="min-h-screen bg-[#07090d] p-8 text-white/60">Loading links…</div>;
  if (!page.data) {
    return (
      <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] p-6 text-white">
        <h1 className="text-2xl font-black">No public link page</h1>
        <p className="mt-2 text-sm text-white/60">That handle has not published a link-in-bio page.</p>
        <Link href="/" className="mt-4 inline-block text-cyan-300 underline">Home</Link>
      </div>
    );
  }

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-10 text-white">
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">LINKS · LIVE</p>
        <h1 className="text-3xl font-black">{page.data.profile?.displayName || page.data.handle}</h1>
        <p className="text-sm text-white/60">{page.data.headline}</p>
        {page.data.profile?.bio && <p className="text-sm text-white/50">{page.data.profile.bio}</p>}
        <div className="space-y-2">
          {page.data.links.map((link) => (
            <a key={`${link.label}-${link.href}`} href={link.href} className="block rounded-2xl border border-white/10 px-4 py-3 text-sm hover:border-cyan-300/40">
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
