import { Link } from "wouter";

export default function Privacy() {
  return (
    <article className="container mx-auto max-w-3xl px-4 py-10 text-slate-200" data-testid="privacy-policy">
      <h1 className="mb-4 text-3xl font-black text-white">Privacy policy</h1>
      <p className="mb-4 text-sm leading-6">
        SKYCOIN4444 collects the account details you submit, session cookies needed to keep you signed in, and operational logs used to keep the service running.
        PGP private keys stay in your browser and are never uploaded.
      </p>
      <h2 className="mb-2 text-xl font-semibold text-white">What we store</h2>
      <p className="mb-4 text-sm leading-6">
        Email accounts store a password hash. PGP accounts store a public key and fingerprint. Optional email two-factor authentication stores an encrypted TOTP secret.
        Shop orders store the details needed to fulfill a purchase.
      </p>
      <h2 className="mb-2 text-xl font-semibold text-white">What we do not do</h2>
      <p className="mb-4 text-sm leading-6">
        We do not sell personal data. We do not invent user counts, testimonials, or activity. Market prices, when shown, come from an external provider and do not mean SKYCOIN4444 operates an exchange.
      </p>
      <h2 className="mb-2 text-xl font-semibold text-white">Your controls</h2>
      <p className="mb-4 text-sm leading-6">
        You can sign out, request account help, and review security settings. Privacy tools that are still experimental stay labeled Beta or Planned.
      </p>
      <p className="text-sm">
        <Link href="/privacy-vault" className="text-cyan-300 underline">Privacy vault preview</Link>
        {" · "}
        <Link href="/terms" className="text-cyan-300 underline">Terms</Link>
      </p>
    </article>
  );
}
