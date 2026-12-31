export type SkySchoolLevel = "beginner" | "intermediate" | "advanced";

export type SkySchoolTrack = {
  id: string;
  title: string;
  summary: string;
  accent: string;
  glyph: string;
  courseId: string;
  badgeId: string;
};

export type SkySchoolLesson = {
  id: string;
  trackId: string;
  courseId: string;
  title: string;
  summary: string;
  minutes: number;
  order: number;
  body: string[];
  keyPoints: string[];
  practice: string;
};

export type SkySchoolQuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type SkySchoolQuiz = {
  id: string;
  trackId: string;
  courseId: string;
  title: string;
  passPercent: number;
  questions: SkySchoolQuizQuestion[];
};

export type SkySchoolBadge = {
  id: string;
  trackId: string;
  title: string;
  summary: string;
};

export type SkySchoolMilestone = {
  id: string;
  title: string;
  summary: string;
  rewardReason: "studyLesson" | "studyQuizMastery" | "studyTrackComplete" | "studyAcademyComplete";
};

export const SKY_SCHOOL_TRACKS: SkySchoolTrack[] = [
  {
    id: "full-stack",
    title: "Full-Stack Engineering",
    summary: "Ship a typed React + Node feature from HTTP contract to MySQL persistence, with tests and fail-closed errors.",
    accent: "cyan",
    glyph: "FS",
    courseId: "full-stack-engineering",
    badgeId: "badge-full-stack",
  },
  {
    id: "devops-cloud",
    title: "DevOps & Cloud Security",
    summary: "Build, migrate, and operate a Node service with health checks, secrets hygiene, and production fail-closed flags.",
    accent: "amber",
    glyph: "OPS",
    courseId: "devops-cloud-security",
    badgeId: "badge-devops-cloud",
  },
  {
    id: "ai-integration",
    title: "AI Integration",
    summary: "Call an env-gated LLM adapter, ground answers in lesson context, and fall back honestly when no key is configured.",
    accent: "violet",
    glyph: "AI",
    courseId: "ai-integration",
    badgeId: "badge-ai-integration",
  },
  {
    id: "crypto-pgp",
    title: "Cryptography & PGP",
    summary: "Use hashes, signatures, and PGP signed-challenge login without uploading private keys or treating crypto as cash.",
    accent: "emerald",
    glyph: "PGP",
    courseId: "cryptography-pgp",
    badgeId: "badge-crypto-pgp",
  },
  {
    id: "web3-testnet",
    title: "Web3 Testnet Basics",
    summary: "Read Sepolia explorers, label SKY444T as a $0-value test token, and keep wagering fail-closed in production.",
    accent: "pink",
    glyph: "W3",
    courseId: "web3-testnet-basics",
    badgeId: "badge-web3-testnet",
  },
];

export const SKY_SCHOOL_LESSONS: SkySchoolLesson[] = [
  {
    id: "fs-http-contracts",
    trackId: "full-stack",
    courseId: "full-stack-engineering",
    title: "HTTP contracts and typed APIs",
    summary: "Define request and response shapes before writing UI or SQL.",
    minutes: 14,
    order: 1,
    body: [
      "A full-stack feature starts with a contract: which fields the client may send, which fields the server returns, and which errors are allowed. In this codebase that contract lives in tRPC procedures validated with Zod. If a score is negative or a lesson id is unknown, the procedure rejects the input instead of guessing.",
      "Keep public queries read-only. Mutations that change progress, award tokens, or submit quizzes require a signed-in PGP session. Anonymous callers can browse the catalog, but they cannot write another learner's progress.",
      "Return honest empty states. A fresh database should list real lessons from seed data, not lorem paragraphs or invented enrollment counts. The UI should say when a learner has not started a track yet.",
    ],
    keyPoints: [
      "Validate every mutation input with a schema.",
      "Separate public catalog reads from authenticated writes.",
      "Never invent success when persistence fails.",
    ],
    practice: "Sketch the input and output for completeLesson: lesson id in, progress percent and any newly earned badge out.",
  },
  {
    id: "fs-react-state",
    trackId: "full-stack",
    courseId: "full-stack-engineering",
    title: "React state that matches the server",
    summary: "Treat the server as the source of truth for enrollment, progress, and badges.",
    minutes: 12,
    order: 2,
    body: [
      "Local React state is useful for quiz selections, tutor drafts, and animation. Durable learning state belongs on the server: completed lessons, quiz attempts, mastery badges, and SKY444T milestone claims.",
      "After a mutation, refetch the progress query so the track page, lesson page, and hub all show the same percent complete. Optimistic UI is fine for instant quiz coloring, but the recorded score must come from the server answer key.",
      "If the learner is signed out, show a PGP login link instead of a fake progress bar. Do not store quiz answers in localStorage as if they were graded.",
    ],
    keyPoints: [
      "Refetch progress after every graded action.",
      "Keep answer keys on the server.",
      "Signed-out learners can read lessons and cannot claim rewards.",
    ],
    practice: "List three pieces of Sky School state that must survive a page reload.",
  },
  {
    id: "fs-mysql-progress",
    trackId: "full-stack",
    courseId: "full-stack-engineering",
    title: "Persisting lesson progress in MySQL",
    summary: "Use unique keys so completing the same lesson twice does not double-count.",
    minutes: 13,
    order: 3,
    body: [
      "Progress rows should be unique per learner and lesson. An INSERT that collides with that unique key becomes an update, which keeps seed and replay safe. The same pattern applies to badge awards and SKY444T milestone claims.",
      "Store the lesson slug, not a display title. Titles can be edited later; slugs stay stable so a fresh migrate-and-seed still matches existing progress.",
      "When MySQL is unavailable in local development, an in-memory fallback can keep the UI usable. Production still expects the migrated tables. Either path must refuse unknown lesson ids.",
    ],
    keyPoints: [
      "Unique (user, lesson) keys make completion idempotent.",
      "Seed by stable slug, not auto-increment ids.",
      "Unknown ids fail closed.",
    ],
    practice: "Write the unique key you would use for a mastery badge table.",
  },
  {
    id: "fs-tests-errors",
    trackId: "full-stack",
    courseId: "full-stack-engineering",
    title: "Tests, errors, and release gates",
    summary: "Prove the catalog, scoring, and disclosures before shipping the page.",
    minutes: 11,
    order: 4,
    body: [
      "Unit tests should score a quiz from the answer key, reject a short answer list, and confirm a second completion does not mint a second reward. Static tests should confirm the live Sky School page names the five tracks and the $0-value SKY444T disclaimer.",
      "Error messages should tell the learner what to do next: sign in with PGP, pick a valid option, or retry after a network failure. Do not leak stack traces or environment secrets.",
      "A release gate is a checklist, not a slogan. Typecheck, lint, unit tests, static policy tests, and a production build all have to pass before the pull request is ready.",
    ],
    keyPoints: [
      "Grade quizzes on the server.",
      "Keep disclosures in the UI and in tests.",
      "Fail the build when contracts drift.",
    ],
    practice: "Name one static assertion that would catch a missing SKY444T disclaimer on /sky-school.",
  },
  {
    id: "ops-build-migrate",
    trackId: "devops-cloud",
    courseId: "devops-cloud-security",
    title: "Builds, migrations, and health checks",
    summary: "Ship schema changes as numbered MySQL migrations and verify the process is alive.",
    minutes: 13,
    order: 1,
    body: [
      "A production Node service is not ready because it compiled once on a laptop. The release artifact must typecheck, lint, test, and build. Database changes travel as ordered Drizzle SQL files registered in the journal, using MySQL syntax such as CREATE TABLE IF NOT EXISTS.",
      "Health checks should report whether financial features and PGP registration are enabled. Operators can then confirm production is fail-closed without reading application logs for secrets.",
      "Migrations must be additive and reversible in operations even when SQL itself is forward-only: new tables, unique keys, and indexes. Avoid ADD COLUMN IF NOT EXISTS; that syntax is not portable across the MySQL versions this project supports.",
    ],
    keyPoints: [
      "Journal every migration.",
      "Keep production flags visible on health checks.",
      "Use MySQL-compatible DDL.",
    ],
    practice: "List the three commands you would run after adding migration 0017.",
  },
  {
    id: "ops-secrets-flags",
    trackId: "devops-cloud",
    courseId: "devops-cloud-security",
    title: "Secrets, flags, and fail-closed defaults",
    summary: "Keep keys in the environment and treat missing flags as disabled.",
    minutes: 12,
    order: 2,
    body: [
      "JWT secrets, database URLs, and LLM keys belong in environment variables, never in git. Example files may show placeholders such as replace-with-db-password. A committed real secret is an incident, not a convenience.",
      "ENABLE_FINANCIAL_FEATURES must equal the string true before sandbox checkout or charity wagers run. Any other value, including unset, keeps those mutations blocked. ENABLE_PGP_REGISTRATION stays false until an independent review enables it; login with an existing PGP key still works.",
      "Fail-closed means the safe answer is no. If the flag cannot be read, the wager does not run. If the LLM key is missing, the tutor returns an offline study prompt instead of inventing a model response.",
    ],
    keyPoints: [
      "Never commit secrets.",
      "Financial mutations require ENABLE_FINANCIAL_FEATURES=true.",
      "PGP registration stays gated; /login remains the auth path.",
    ],
    practice: "Explain what a charity wager mutation should return when the financial flag is false.",
  },
  {
    id: "ops-observability",
    trackId: "devops-cloud",
    courseId: "devops-cloud-security",
    title: "Logs, rate limits, and blast radius",
    summary: "Record operational events without writing tokens, seeds, or private keys.",
    minutes: 11,
    order: 3,
    body: [
      "Useful logs name the procedure, the outcome, and a request id. They do not print session cookies, PGP private keys, LLM API keys, or unrevealed server seeds. After a wager settles, the revealed seed may be shown to the player who owns that round.",
      "Rate-limit login challenges and tutor calls so a single client cannot exhaust the model budget. Bound list queries: leaderboards return a top slice, wager history returns recent rounds.",
      "When a dependency fails, degrade the specific feature. Sky School can still render seeded lessons if the tutor is offline. Gaming can still show disclosures if the leaderboard query is empty.",
    ],
    keyPoints: [
      "Redact secrets in logs.",
      "Bound list endpoints.",
      "Degrade one feature without taking down the page.",
    ],
    practice: "Name two values that must never appear in application logs.",
  },
  {
    id: "ops-cloud-hardening",
    trackId: "devops-cloud",
    courseId: "devops-cloud-security",
    title: "Cloud hardening for a public web app",
    summary: "Assume the browser is hostile and keep authorization on the server.",
    minutes: 12,
    order: 4,
    body: [
      "The browser can edit JavaScript, replay requests, and forge scores. The server must re-check authentication, ownership, and input bounds. A hidden button is not access control.",
      "Set secure cookies, restrict CORS to the public origin, and keep admin procedures behind role checks. File uploads stay disabled until object storage is fully configured.",
      "Document the production posture: PGP signed-challenge login, financial features off, PGP registration off, SKY444T labeled as a $0-value Sepolia test token. Drift from that posture is a release-gate failure.",
    ],
    keyPoints: [
      "Authorize on the server.",
      "Keep admin routes role-gated.",
      "Treat production defaults as fail-closed.",
    ],
    practice: "Give one example of a client-side check that is not sufficient authorization.",
  },
  {
    id: "ai-adapter-gating",
    trackId: "ai-integration",
    courseId: "ai-integration",
    title: "Env-gated LLM adapters",
    summary: "Call the existing Forge-compatible adapter only when a key is configured.",
    minutes: 12,
    order: 1,
    body: [
      "HOPE AI does not embed a provider key in the client. The server adapter reads BUILT_IN_FORGE_API_KEY and optional LLM_MODEL, then posts to an OpenAI-compatible chat completions URL. If the key is missing, invokeLLM throws and the caller must catch that failure.",
      "Sky School uses the same adapter as the language tutor. The study tutor is not a second unofficial model path. Keeping one adapter means retries, model selection, and key handling stay in one place.",
      "Never send private keys, seed phrases, or session cookies to the model. Lesson text and the learner's question are enough context.",
    ],
    keyPoints: [
      "The LLM key stays on the server.",
      "Reuse the existing adapter.",
      "Do not send secrets to the model.",
    ],
    practice: "What should the study tutor return when no LLM key is configured?",
  },
  {
    id: "ai-grounded-tutor",
    trackId: "ai-integration",
    courseId: "ai-integration",
    title: "Grounding a tutor in the active lesson",
    summary: "Put the current lesson body in the system prompt so answers stay on topic.",
    minutes: 13,
    order: 2,
    body: [
      "A study tutor that ignores the open lesson will wander into unrelated trivia. The server loads the lesson by slug, then instructs HOPE AI to teach from that body, key points, and practice prompt. If the learner asks about a different track, the tutor can say so and point back to the current page.",
      "Keep replies short enough to read beside the lesson. Ask the model to explain, quiz, or give a worked example, and to refuse requests for exploit steps or secret material.",
      "When the adapter is offline, return a deterministic fallback that quotes the lesson summary and one key point. The UI should label that reply as offline so learners do not mistake it for a live model.",
    ],
    keyPoints: [
      "Inject the active lesson into the prompt.",
      "Label offline fallbacks.",
      "Refuse secret and exploit requests.",
    ],
    practice: "Write the first sentence of a fallback tutor reply for this lesson.",
  },
  {
    id: "ai-eval-safety",
    trackId: "ai-integration",
    courseId: "ai-integration",
    title: "Evaluating tutor answers and safety",
    summary: "Check that replies stay grounded, bounded, and free of credential requests.",
    minutes: 11,
    order: 3,
    body: [
      "A useful tutor answer cites the lesson, uses the same vocabulary, and offers a next practice step. An unsafe answer asks the learner to paste a private key, claims a token payout, or invents a production flag change.",
      "Bound the user message length before it reaches the adapter. Truncate or reject empty prompts. Record fallback versus live replies in the API response so the UI can show the right badge.",
      "Quizzes remain the graded assessment. The tutor can help a learner prepare, but mastery badges come from server-scored quiz attempts, not from a chat transcript.",
    ],
    keyPoints: [
      "Grade with quizzes, not chat.",
      "Bound tutor input length.",
      "Flag fallback replies in the UI.",
    ],
    practice: "Name two signs that a tutor reply is unsafe for this platform.",
  },
  {
    id: "ai-product-loop",
    trackId: "ai-integration",
    courseId: "ai-integration",
    title: "Closing the lesson, tutor, and quiz loop",
    summary: "Read, ask, practice, then take the track quiz for a mastery badge.",
    minutes: 10,
    order: 4,
    body: [
      "The learning loop is: open a lesson, mark it complete, ask HOPE AI about a confusing paragraph, then take the track quiz. Instant quiz feedback explains each missed question so the learner can reopen the matching lesson.",
      "Progress percent is completed lessons divided by lessons in the track. A mastery badge requires a passing quiz score, currently 70 percent. SKY444T study milestones pay from the 1,000,000 test-token treasury and never represent cash.",
      "If the learner leaves mid-quiz, the attempt is not stored until submit. That keeps partial guesses from becoming a recorded score.",
    ],
    keyPoints: [
      "Complete lessons before treating a track as finished.",
      "Mastery requires a passing server-scored quiz.",
      "SKY444T study rewards are $0-value test tokens.",
    ],
    practice: "Describe the order of actions that earns a track mastery badge.",
  },
  {
    id: "pgp-hash-basics",
    trackId: "crypto-pgp",
    courseId: "cryptography-pgp",
    title: "Hashes, fingerprints, and integrity",
    summary: "Use SHA-256 hashes to commit to data without revealing it yet.",
    minutes: 12,
    order: 1,
    body: [
      "A cryptographic hash maps arbitrary bytes to a fixed-length digest. SHA-256 is used in this platform for PGP fingerprints and for committing to a server seed before a charity game reveals it. If the revealed seed does not hash to the published digest, the round is invalid.",
      "Hashes are not encryption. Anyone can hash a guess. They are useful because finding a different input with the same digest is impractical for SHA-256.",
      "Show hashes in monospace and let learners copy them. A fairness viewer should display the server seed hash, the revealed server seed, the client seed, and the nonce used in the HMAC.",
    ],
    keyPoints: [
      "Publish the hash first, reveal the seed later.",
      "A mismatched hash means the round cannot be trusted.",
      "Hashes do not hide data that is already public.",
    ],
    practice: "If a revealed server seed hashes to a different value than the committed hash, what should the UI say?",
  },
  {
    id: "pgp-keys-signatures",
    trackId: "crypto-pgp",
    courseId: "cryptography-pgp",
    title: "PGP keys and signed challenges",
    summary: "Login proves control of a private key without uploading that key.",
    minutes: 14,
    order: 2,
    body: [
      "Skycoin4444 login is a PGP signed-challenge. The server issues a short-lived challenge. The learner signs it locally with a private key that never leaves the device. The server verifies the signature against the registered public key.",
      "Registration of new PGP identities stays disabled while ENABLE_PGP_REGISTRATION is false. Existing identities can still sign in at /login. Password and OAuth login paths are closed.",
      "A public key fingerprint is safe to display. A private key, passphrase, or recovery phrase is not. The study tutor and any support flow must refuse those secrets.",
    ],
    keyPoints: [
      "Private keys stay on the learner's device.",
      "/login is the sole auth method.",
      "PGP registration remains gated.",
    ],
    practice: "Why is uploading a private key to the server the wrong way to prove identity?",
  },
  {
    id: "pgp-hmac-fairness",
    trackId: "crypto-pgp",
    courseId: "cryptography-pgp",
    title: "HMAC rolls for game fairness",
    summary: "Combine server seed, client seed, and nonce so neither side alone picks the outcome.",
    minutes: 13,
    order: 3,
    body: [
      "Charity dice, wheel, and coin flip rounds compute HMAC-SHA256(serverSeed, clientSeed:nonce). The first eight hex characters become an integer roll. Dice maps that roll onto 1-100. Coin flip uses even or odd. The wheel indexes a fixed slot list.",
      "The client seed can be chosen by the player. The server seed is committed as a hash before or at the start of the round and revealed after settlement. The nonce increments per player so the same seeds do not repeat an outcome.",
      "This is still a $0-value testnet sandbox. Provably fair math does not make wagering legal tender, and production keeps wager mutations fail-closed unless ENABLE_FINANCIAL_FEATURES is true.",
    ],
    keyPoints: [
      "HMAC binds server seed, client seed, and nonce.",
      "Players can verify the revealed seed against the hash.",
      "Fairness math does not enable real-money wagering.",
    ],
    practice: "List the four values a player needs to recompute a dice roll.",
  },
  {
    id: "pgp-operational-hygiene",
    trackId: "crypto-pgp",
    courseId: "cryptography-pgp",
    title: "Operational crypto hygiene",
    summary: "Separate identity keys, test tokens, and production secrets.",
    minutes: 11,
    order: 4,
    body: [
      "Identity keys, JWT secrets, and database passwords solve different problems. Mixing them creates confusing incident response. Rotate a leaked JWT secret without asking learners to replace PGP keys, and never store PGP private keys in MySQL.",
      "SKY444T is a Sepolia test token with a published contract and treasury wallet. It is not a substitute for PGP identity and it is not cash. Display the $0-value disclaimer wherever study or gaming rewards appear.",
      "If a verification step fails, stop. Do not fall back to an unsigned session or an unverified wager. Fail-closed crypto is slower to demo and safer to operate.",
    ],
    keyPoints: [
      "Do not store private keys server-side.",
      "Label SKY444T as $0-value testnet.",
      "Failed verification stops the action.",
    ],
    practice: "Name the login route and the two production flags that must stay false by default.",
  },
  {
    id: "web3-sepolia-read",
    trackId: "web3-testnet",
    courseId: "web3-testnet-basics",
    title: "Reading Sepolia without spending funds",
    summary: "Use a public explorer to inspect the SKY444T contract and treasury wallet.",
    minutes: 12,
    order: 1,
    body: [
      "Ethereum Sepolia is a public test network. Chain id 11155111 identifies it. The SKY444T contract and treasury wallet addresses are published in the app so learners can open them on Sepolia Etherscan.",
      "Reading a balance or a contract page does not require a private key. This course never asks for a seed phrase. If a site asks you to paste a recovery phrase to view a test token, leave that site.",
      "Testnet ETH from a faucet is for paying test gas, not for buying goods. SKY444T itself is labeled $0-value and cannot be cashed out.",
    ],
    keyPoints: [
      "Sepolia chain id is 11155111.",
      "Explorers are read-only unless you sign a transaction.",
      "Never paste a seed phrase into a website.",
    ],
    practice: "Open the treasury banner links and confirm they point at sepolia.etherscan.io.",
  },
  {
    id: "web3-sky444t-ledger",
    trackId: "web3-testnet",
    courseId: "web3-testnet-basics",
    title: "The 1,000,000 SKY444T rewards treasury",
    summary: "Study and gaming milestones draw from a capped in-app ledger tied to the test token.",
    minutes: 13,
    order: 2,
    body: [
      "The rewards treasury starts at 1,000,000 SKY444T. In-app credits decrement the remaining pool. When the pool cannot cover a grant, the award fails instead of minting extra supply.",
      "Study milestones pay for a first completed lesson, a passed quiz, a finished track, and completion of all five tracks. Gaming milestones pay when an impact game records points. Each milestone claim is idempotent per learner.",
      "The ledger is an application record of sandbox rewards. It is not a promise of mainnet value, fiat cash-out, or real-money wagering. Production still blocks wager mutations while financial features are disabled.",
    ],
    keyPoints: [
      "Supply is capped at 1,000,000.",
      "Milestone claims are idempotent.",
      "Ledger credits are not cash.",
    ],
    practice: "What should happen if a learner completes the same lesson twice?",
  },
  {
    id: "web3-wager-disclosures",
    trackId: "web3-testnet",
    courseId: "web3-testnet-basics",
    title: "Charity games, disclosures, and fail-closed wagers",
    summary: "Impact games can award points while wager games stay blocked in production.",
    minutes: 12,
    order: 3,
    body: [
      "Gaming for Charity has two layers. Casual impact games such as Token Tap record a score, convert it to Charity Impact Points, and may credit a SKY444T gaming milestone. Charity dice, wheel, coin flip, and raffle are sandbox wager games that move test-token balances only when ENABLE_FINANCIAL_FEATURES is true.",
      "Every gaming page must keep the disclosure: SKY444T is a $0-value Ethereum Sepolia testnet token, there is no real-money wagering, and there is no fiat cash-out. Impact points are sandbox accounting, not audited live donations.",
      "A fairness history viewer lists recent rounds with hashes and seeds so a learner can verify the HMAC. Verification is an educational check, not a cash prize claim.",
    ],
    keyPoints: [
      "Impact games and wager games have different gates.",
      "Keep $0-value and no cash-out copy on the page.",
      "Wagers stay fail-closed in production.",
    ],
    practice: "Which flag must be true before a charity dice round can settle?",
  },
  {
    id: "web3-testnet-checklist",
    trackId: "web3-testnet",
    courseId: "web3-testnet-basics",
    title: "A safe testnet checklist",
    summary: "Confirm network, token labeling, auth, and flags before treating a demo as complete.",
    minutes: 10,
    order: 4,
    body: [
      "Before sharing a demo, confirm the wallet network is Sepolia if any wallet UI is shown, the token symbol is SKY444T, and the page states $0 value. Confirm login still goes through /login with a PGP signature.",
      "Confirm ENABLE_FINANCIAL_FEATURES is false in production templates and that wager buttons are disabled with an explanation. Confirm ENABLE_PGP_REGISTRATION is false and that founder portraits on /about were not replaced.",
      "If any check fails, the demo is not ready. A polished UI with a missing disclosure is a regression, not a visual upgrade.",
    ],
    keyPoints: [
      "Check network, token label, and auth path.",
      "Production flags stay fail-closed.",
      "Disclosures are part of the feature.",
    ],
    practice: "Write a four-item checklist you would run on /gaming-for-charity.",
  },
];

export const SKY_SCHOOL_QUIZZES: SkySchoolQuiz[] = [
  {
    id: "quiz-full-stack",
    trackId: "full-stack",
    courseId: "full-stack-engineering",
    title: "Full-Stack Engineering mastery quiz",
    passPercent: 70,
    questions: [
      {
        id: "fs-q1",
        prompt: "Where should durable lesson progress live?",
        options: ["Only in React component state", "On the server, keyed by learner and lesson", "In a public spreadsheet", "In the browser URL hash"],
        correctIndex: 1,
        explanation: "Reloading the page must not erase progress, so the server stores it.",
      },
      {
        id: "fs-q2",
        prompt: "Who grades a Sky School quiz?",
        options: ["The client, by sending correctAnswers", "The server answer key", "The LLM tutor", "A random coin flip"],
        correctIndex: 1,
        explanation: "Client-supplied scores can be forged. The server compares submitted options to the answer key.",
      },
      {
        id: "fs-q3",
        prompt: "What makes lesson completion idempotent?",
        options: ["A unique key per learner and lesson", "Hiding the complete button", "Clearing cookies", "Storing only the lesson title"],
        correctIndex: 0,
        explanation: "A second completion updates the same row and does not mint a second reward.",
      },
      {
        id: "fs-q4",
        prompt: "What should a signed-out learner see on a lesson page?",
        options: ["A fake 100% progress bar", "A PGP login link to save progress", "An automatic SKY444T payout", "An admin seed button"],
        correctIndex: 1,
        explanation: "Guests may read lessons. Writes and rewards require PGP login.",
      },
      {
        id: "fs-q5",
        prompt: "Which check belongs in a release gate?",
        options: ["Invented student counts", "Typecheck, lint, tests, and build", "Disabling disclosures", "Committing .env secrets"],
        correctIndex: 1,
        explanation: "The gate proves the contract still holds before merge.",
      },
    ],
  },
  {
    id: "quiz-devops-cloud",
    trackId: "devops-cloud",
    courseId: "devops-cloud-security",
    title: "DevOps & Cloud Security mastery quiz",
    passPercent: 70,
    questions: [
      {
        id: "ops-q1",
        prompt: "When is a financial sandbox mutation allowed?",
        options: ["Whenever NODE_ENV is development", "Only when ENABLE_FINANCIAL_FEATURES equals true", "When the UI button is visible", "When SKY444T is displayed"],
        correctIndex: 1,
        explanation: "The flag is fail-closed. Any value other than true blocks wagers and sandbox checkout.",
      },
      {
        id: "ops-q2",
        prompt: "Where do database passwords belong?",
        options: ["In a committed .env file", "In environment variables outside git", "In lesson markdown", "In client localStorage"],
        correctIndex: 1,
        explanation: "Secrets never belong in the repository.",
      },
      {
        id: "ops-q3",
        prompt: "Which MySQL migration habit matches this repo?",
        options: ["ADD COLUMN IF NOT EXISTS everywhere", "Numbered SQL files registered in the Drizzle journal", "Editing production tables by hand only", "Skipping indexes"],
        correctIndex: 1,
        explanation: "Journaled, MySQL-compatible migrations are the source of truth.",
      },
      {
        id: "ops-q4",
        prompt: "What does fail-closed mean for PGP registration?",
        options: ["Registration opens if the flag is missing", "Registration stays off unless explicitly enabled", "Login is disabled too", "OAuth becomes the fallback"],
        correctIndex: 1,
        explanation: "ENABLE_PGP_REGISTRATION=false keeps new registration closed. /login still works.",
      },
      {
        id: "ops-q5",
        prompt: "What must logs omit?",
        options: ["Procedure names", "API keys, private keys, and session cookies", "HTTP status codes", "Lesson slugs"],
        correctIndex: 1,
        explanation: "Operational logs should not become a secret store.",
      },
    ],
  },
  {
    id: "quiz-ai-integration",
    trackId: "ai-integration",
    courseId: "ai-integration",
    title: "AI Integration mastery quiz",
    passPercent: 70,
    questions: [
      {
        id: "ai-q1",
        prompt: "Where does the HOPE AI adapter read its key?",
        options: ["From React props", "From server environment variables", "From the lesson URL", "From a PGP signature"],
        correctIndex: 1,
        explanation: "BUILT_IN_FORGE_API_KEY stays on the server.",
      },
      {
        id: "ai-q2",
        prompt: "How is the study tutor grounded?",
        options: ["It ignores the open lesson", "The active lesson body is placed in the prompt", "It only returns the quiz answers", "It searches unrelated social posts"],
        correctIndex: 1,
        explanation: "Grounding keeps answers tied to the page the learner is studying.",
      },
      {
        id: "ai-q3",
        prompt: "What happens when no LLM key is configured?",
        options: ["The page crashes", "An offline fallback quotes the lesson", "The tutor invents a live model reply", "Quizzes auto-pass"],
        correctIndex: 1,
        explanation: "Honest fallback is required. The UI labels the reply as offline.",
      },
      {
        id: "ai-q4",
        prompt: "What awards a mastery badge?",
        options: ["A long chat with HOPE AI", "A passing server-scored quiz", "Opening the track page", "Changing a CSS color"],
        correctIndex: 1,
        explanation: "Chat helps study. Quizzes grade mastery.",
      },
      {
        id: "ai-q5",
        prompt: "Which tutor request should be refused?",
        options: ["Explain this lesson's key point", "Paste your private key so I can debug login", "Give a practice question", "Summarize the lesson in two sentences"],
        correctIndex: 1,
        explanation: "Private keys and seed phrases must never be collected.",
      },
    ],
  },
  {
    id: "quiz-crypto-pgp",
    trackId: "crypto-pgp",
    courseId: "cryptography-pgp",
    title: "Cryptography & PGP mastery quiz",
    passPercent: 70,
    questions: [
      {
        id: "pgp-q1",
        prompt: "What does a PGP signed-challenge login prove?",
        options: ["The learner uploaded a private key", "The learner can sign with the matching private key", "The learner paid a fee", "The learner disabled hashing"],
        correctIndex: 1,
        explanation: "The private key stays on the device. The server verifies the signature.",
      },
      {
        id: "pgp-q2",
        prompt: "Why publish a server seed hash before revealing the seed?",
        options: ["To decorate the UI", "To commit to the seed so it cannot be swapped after the bet", "To encrypt the database", "To replace PGP login"],
        correctIndex: 1,
        explanation: "If the revealed seed does not match the hash, the round is invalid.",
      },
      {
        id: "pgp-q3",
        prompt: "Which inputs feed the fairness HMAC?",
        options: ["Username and password", "Server seed, client seed, and nonce", "Only Math.random()", "The SKY444T contract address"],
        correctIndex: 1,
        explanation: "HMAC-SHA256(serverSeed, clientSeed:nonce) produces the roll.",
      },
      {
        id: "pgp-q4",
        prompt: "What is the sole login route?",
        options: ["/about", "/login", "/school/quiz", "/arcade"],
        correctIndex: 1,
        explanation: "PGP signed-challenge login lives at /login.",
      },
      {
        id: "pgp-q5",
        prompt: "If signature verification fails, what should the server do?",
        options: ["Create an anonymous session", "Reject the login", "Fall back to OAuth", "Mint SKY444T"],
        correctIndex: 1,
        explanation: "Failed verification stops the action.",
      },
    ],
  },
  {
    id: "quiz-web3-testnet",
    trackId: "web3-testnet",
    courseId: "web3-testnet-basics",
    title: "Web3 Testnet Basics mastery quiz",
    passPercent: 70,
    questions: [
      {
        id: "w3-q1",
        prompt: "What is SKY444T on this platform?",
        options: ["A cash-out stablecoin", "A $0-value Ethereum Sepolia test token", "A PGP private key", "A production wager chip with fiat value"],
        correctIndex: 1,
        explanation: "The token is labeled $0-value testnet and cannot be cashed out.",
      },
      {
        id: "w3-q2",
        prompt: "What is the rewards treasury supply?",
        options: ["Unlimited", "1,000,000 SKY444T", "21 million", "Zero"],
        correctIndex: 1,
        explanation: "The published supply is 1,000,000. Awards stop if the pool cannot cover them.",
      },
      {
        id: "w3-q3",
        prompt: "Which network chain id is used for SKY444T?",
        options: ["1", "11155111", "56", "137"],
        correctIndex: 1,
        explanation: "11155111 is Ethereum Sepolia.",
      },
      {
        id: "w3-q4",
        prompt: "When do charity wager games settle in production defaults?",
        options: ["Always", "Only if ENABLE_FINANCIAL_FEATURES is true", "When a guest opens the page", "After a tutor reply"],
        correctIndex: 1,
        explanation: "Production stays fail-closed. Wager mutations are blocked while the flag is false.",
      },
      {
        id: "w3-q5",
        prompt: "What must a gaming page keep visible?",
        options: ["A promise of fiat cash-out", "The $0-value Sepolia / no real-money wagering disclosure", "A seed phrase form", "Invented live donation totals"],
        correctIndex: 1,
        explanation: "Disclosures are part of the feature, not optional footer text.",
      },
    ],
  },
];

export const SKY_SCHOOL_BADGES: SkySchoolBadge[] = [
  { id: "badge-full-stack", trackId: "full-stack", title: "Full-Stack Builder", summary: "Passed the Full-Stack Engineering mastery quiz." },
  { id: "badge-devops-cloud", trackId: "devops-cloud", title: "Cloud Operator", summary: "Passed the DevOps & Cloud Security mastery quiz." },
  { id: "badge-ai-integration", trackId: "ai-integration", title: "Grounded Tutor", summary: "Passed the AI Integration mastery quiz." },
  { id: "badge-crypto-pgp", trackId: "crypto-pgp", title: "PGP Signer", summary: "Passed the Cryptography & PGP mastery quiz." },
  { id: "badge-web3-testnet", trackId: "web3-testnet", title: "Testnet Cartographer", summary: "Passed the Web3 Testnet Basics mastery quiz." },
];

export const SKY_SCHOOL_MILESTONES: SkySchoolMilestone[] = [
  { id: "first-lesson", title: "First lesson complete", summary: "Finish any Sky School lesson.", rewardReason: "studyLesson" },
  { id: "first-mastery", title: "First mastery badge", summary: "Pass any track quiz at 70% or higher.", rewardReason: "studyQuizMastery" },
  { id: "track-complete", title: "Track complete", summary: "Finish every lesson in a track and pass its quiz.", rewardReason: "studyTrackComplete" },
  { id: "academy-complete", title: "Academy complete", summary: "Earn all five mastery badges.", rewardReason: "studyAcademyComplete" },
];

export function getSkySchoolTrack(trackId: string) {
  return SKY_SCHOOL_TRACKS.find((track) => track.id === trackId) ?? null;
}

export function getSkySchoolLesson(lessonId: string) {
  return SKY_SCHOOL_LESSONS.find((lesson) => lesson.id === lessonId) ?? null;
}

export function getSkySchoolQuiz(quizId: string) {
  return SKY_SCHOOL_QUIZZES.find((quiz) => quiz.id === quizId) ?? null;
}

export function lessonsForTrack(trackId: string) {
  return SKY_SCHOOL_LESSONS.filter((lesson) => lesson.trackId === trackId).sort((a, b) => a.order - b.order);
}

export function quizForTrack(trackId: string) {
  return SKY_SCHOOL_QUIZZES.find((quiz) => quiz.trackId === trackId) ?? null;
}

export function publicQuiz(quiz: SkySchoolQuiz) {
  return {
    id: quiz.id,
    trackId: quiz.trackId,
    courseId: quiz.courseId,
    title: quiz.title,
    passPercent: quiz.passPercent,
    questions: quiz.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options,
    })),
  };
}

/** Validate answer count and per-question option bounds before grading or persistence. */
export function validateSkySchoolQuizAnswers(quiz: SkySchoolQuiz, answers: unknown): answers is number[] {
  if (!Array.isArray(answers) || answers.length !== quiz.questions.length) return false;
  return answers.every((answer, index) =>
    Number.isInteger(answer) && answer >= 0 && answer < quiz.questions[index].options.length
  );
}

export function scoreQuiz(quiz: SkySchoolQuiz, answers: number[]) {
  const safeAnswers = validateSkySchoolQuizAnswers(quiz, answers) ? answers : [];
  const results = quiz.questions.map((question, index) => {
    const selected = safeAnswers[index];
    const correct = selected === question.correctIndex;
    return {
      id: question.id,
      selected: Number.isInteger(selected) ? selected : -1,
      correct,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
    };
  });
  const correctCount = results.filter((result) => result.correct).length;
  const percent = Math.round((correctCount / quiz.questions.length) * 100);
  return {
    correctCount,
    total: quiz.questions.length,
    percent,
    passed: percent >= quiz.passPercent,
    results,
  };
}

/** Redact common credential formats before learner text is sent to an LLM provider. */
export function redactSkySchoolTutorInput(value: string): string {
  return value
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\\s\\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[REDACTED PRIVATE KEY]")
    .replace(/\\b(seed phrase|recovery phrase|mnemonic)\\s*[:=]\\s*[^\\n]+/gi, "$1: [REDACTED]")
    .replace(/\\b(password|passphrase|api[_-]?key|access[_-]?token|secret)\\s*[:=]\\s*[^\\s,;]+/gi, "$1: [REDACTED]");
}

export const SKY_SCHOOL_TUTOR_REPLY_MAX_CHARS = 1_200;

/** Normalize untrusted model output and cap it before returning it to the learner. */
export function guardSkySchoolTutorReply(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.replace(/\\u0000/g, "").trim();
  if (!normalized) return null;
  if (normalized.length <= SKY_SCHOOL_TUTOR_REPLY_MAX_CHARS) return normalized;
  const clipped = normalized.slice(0, SKY_SCHOOL_TUTOR_REPLY_MAX_CHARS - 1);
  const boundary = clipped.lastIndexOf(" ");
  return `${(boundary > 800 ? clipped.slice(0, boundary) : clipped).trim()}…`;
}

export function studyTutorFallback(lesson: SkySchoolLesson, message: string) {
  return [
    "HOPE AI Study Tutor is offline because no LLM key is configured.",
    `Lesson: ${lesson.title}.`,
    lesson.summary,
    `Key point: ${lesson.keyPoints[0]}`,
    message.trim() ? `You asked: ${message.trim().slice(0, 180)}` : "Ask a question about this lesson.",
  ].join(" ");
}

export type SkySchoolCatalogIssue = {
  code: "duplicate-id" | "missing-track" | "track-course-mismatch" | "invalid-duration" | "invalid-order" | "empty-content" | "invalid-quiz-threshold" | "invalid-question" | "invalid-answer-key" | "missing-badge";
  entity: string;
  message: string;
};

/** Inspect catalog records before they are seeded or exposed to learners. */
export function validateSkySchoolCatalog(): SkySchoolCatalogIssue[] {
  const issues: SkySchoolCatalogIssue[] = [];
  const uniqueIds = <T extends { id: string }>(items: T[], kind: string) => {
    const seen = new Set<string>();
    for (const item of items) {
      if (seen.has(item.id)) issues.push({ code: "duplicate-id", entity: item.id, message: `Duplicate ${kind} id: ${item.id}` });
      seen.add(item.id);
    }
  };

  uniqueIds(SKY_SCHOOL_TRACKS, "track");
  uniqueIds(SKY_SCHOOL_LESSONS, "lesson");
  uniqueIds(SKY_SCHOOL_QUIZZES, "quiz");
  uniqueIds(SKY_SCHOOL_BADGES, "badge");

  const tracks = new Map(SKY_SCHOOL_TRACKS.map((track) => [track.id, track]));
  const badges = new Set(SKY_SCHOOL_BADGES.map((badge) => badge.id));
  for (const track of SKY_SCHOOL_TRACKS) {
    if (!badges.has(track.badgeId)) issues.push({ code: "missing-badge", entity: track.id, message: `Track ${track.id} references missing badge ${track.badgeId}` });
  }
  for (const lesson of SKY_SCHOOL_LESSONS) {
    const track = tracks.get(lesson.trackId);
    if (!track) issues.push({ code: "missing-track", entity: lesson.id, message: `Lesson ${lesson.id} references missing track ${lesson.trackId}` });
    else if (lesson.courseId !== track.courseId) issues.push({ code: "track-course-mismatch", entity: lesson.id, message: `Lesson ${lesson.id} course does not match its track` });
    if (!Number.isInteger(lesson.minutes) || lesson.minutes <= 0 || lesson.minutes > 600) issues.push({ code: "invalid-duration", entity: lesson.id, message: `Lesson ${lesson.id} has an invalid duration` });
    if (!Number.isInteger(lesson.order) || lesson.order < 1) issues.push({ code: "invalid-order", entity: lesson.id, message: `Lesson ${lesson.id} has an invalid order` });
    if (!lesson.title.trim() || !lesson.summary.trim() || lesson.body.length === 0 || lesson.body.some((part) => !part.trim()) || lesson.keyPoints.length === 0 || lesson.keyPoints.some((point) => !point.trim()) || !lesson.practice.trim()) {
      issues.push({ code: "empty-content", entity: lesson.id, message: `Lesson ${lesson.id} is missing learner-facing content` });
    }
  }
  for (const quiz of SKY_SCHOOL_QUIZZES) {
    const track = tracks.get(quiz.trackId);
    if (!track) issues.push({ code: "missing-track", entity: quiz.id, message: `Quiz ${quiz.id} references missing track ${quiz.trackId}` });
    else if (quiz.courseId !== track.courseId) issues.push({ code: "track-course-mismatch", entity: quiz.id, message: `Quiz ${quiz.id} course does not match its track` });
    if (!Number.isFinite(quiz.passPercent) || quiz.passPercent < 1 || quiz.passPercent > 100) issues.push({ code: "invalid-quiz-threshold", entity: quiz.id, message: `Quiz ${quiz.id} has an invalid pass threshold` });
    if (quiz.questions.length === 0) issues.push({ code: "invalid-question", entity: quiz.id, message: `Quiz ${quiz.id} has no questions` });
    for (const question of quiz.questions) {
      if (!question.id.trim() || !question.prompt.trim() || question.options.length < 2 || question.options.some((option) => !option.trim()) || !question.explanation.trim()) {
        issues.push({ code: "invalid-question", entity: question.id || quiz.id, message: `Question in ${quiz.id} is incomplete` });
      }
      if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= question.options.length) {
        issues.push({ code: "invalid-answer-key", entity: question.id || quiz.id, message: `Question in ${quiz.id} has an invalid answer key` });
      }
    }
  }
  return issues;
}
