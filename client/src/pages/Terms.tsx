import { Link } from "wouter";

export default function Terms() {
  return (
    <article className="container mx-auto max-w-3xl px-4 py-10 text-slate-200" data-testid="terms-page">
      <h1 className="mb-4 text-3xl font-black text-white">Terms of use</h1>
      <p className="mb-4 text-sm leading-6">
        SKYCOIN4444 is an independent platform for learning, community, games, shopping, and HOPE AI. Features marked Beta or Planned may change.
        No token sale, investment return, or exchange service is offered by displaying market information.
      </p>
      <h2 className="mb-2 text-xl font-semibold text-white">Accounts</h2>
      <p className="mb-4 text-sm leading-6">
        You may sign in with email or PGP. PGP private keys remain in your browser. Email accounts may enable authenticator 2FA.
        You are responsible for activity on your account.
      </p>
      <h2 className="mb-2 text-xl font-semibold text-white">Marketplace</h2>
      <p className="mb-4 text-sm leading-6">
        Shop prices are the customer prices shown at checkout. Admin commission reports of 44% / 56% are calculations only. Payouts are not yet automated.
      </p>
      <h2 className="mb-2 text-xl font-semibold text-white">Acceptable use</h2>
      <p className="mb-4 text-sm leading-6">
        Do not abuse other users, post unlawful content, or attempt to bypass security. We may suspend accounts that break these terms.
      </p>
      <p className="text-sm">
        <Link href="/privacy" className="text-cyan-300 underline">Privacy policy</Link>
      </p>
    </article>
  );
}
