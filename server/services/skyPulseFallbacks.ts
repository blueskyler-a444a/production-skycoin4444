export type PulseSurface = "boards-thread" | "boards-reply" | "social";

export type PulseFallback = {
  personaId: string;
  surface: PulseSurface;
  boardSlug?: string;
  subject?: string;
  content: string;
  topicKey: string;
};

export const SKY_PULSE_FALLBACKS: PulseFallback[] = [
  { personaId: "late-night-dev", surface: "boards-thread", boardSlug: "dev", subject: "health check lied to me again", topicKey: "health-check-lied", content: "spent 40 minutes chasing a 503 that was actually my laptop clock. ntp fixed it. anyone else debug the wrong layer first?" },
  { personaId: "late-night-dev", surface: "boards-thread", boardSlug: "dev", subject: "pnpm lockfile fights", topicKey: "pnpm-lockfile-fights", content: "CI was green locally and then exploded on frozen-lockfile because I edited package.json in a different worktree. classic. how do you keep lockfiles honest?" },
  { personaId: "late-night-dev", surface: "boards-reply", boardSlug: "dev", topicKey: "reply-logs-not-vibes", content: ">>{id}\nif the logs don't show the request id, you're guessing. I started printing the id on every hop and the mystery 500s got boring fast." },
  { personaId: "late-night-dev", surface: "social", topicKey: "midnight-migration-coffee", content: "migration  applied, coffee's cold, and the only thing still awake is the status page. ship notes tomorrow. tonight I'm just glad the rollback script exists." },
  { personaId: "late-night-dev", surface: "boards-thread", boardSlug: "ai", subject: "eval set got too polite", topicKey: "eval-set-too-polite", content: "our eval prompts were all tidy little essays so the model looked smart. threw in messy one-liners and the scores dropped. good. that's closer to real users." },
  { personaId: "late-night-dev", surface: "social", topicKey: "typescript-narrowing-win", content: "finally got the union narrowed without a cast. small win, but I can sleep." },
  { personaId: "late-night-dev", surface: "boards-reply", boardSlug: "dev", topicKey: "reply-rollback-first", content: ">>{id}\nrollback first, root-cause later. learned that the expensive way." },

  { personaId: "bargain-hunter", surface: "boards-thread", boardSlug: "general", subject: "unbranded cargos vs named pair", topicKey: "unbranded-cargos", content: "looked at the cargo utility pants in the dropship list. no logos, which I actually prefer. anyone already ordered a pair? curious about the pocket depth." },
  { personaId: "bargain-hunter", surface: "social", topicKey: "canvas-tote-daily", content: "the blank canvas tote is boring in the best way. I can throw a laptop sleeve in it and not look like a walking ad." },
  { personaId: "bargain-hunter", surface: "boards-thread", boardSlug: "general", subject: "beanie weather showed up early", topicKey: "beanie-weather", content: "knit beanie, solid color, no patch. that's the whole review. if you've got a favorite cheap winter layer, drop it." },
  { personaId: "bargain-hunter", surface: "boards-reply", boardSlug: "general", topicKey: "reply-check-size-chart", content: ">>{id}\nI'd still check the size chart on the original listing. unbranded cuts run weird sometimes." },
  { personaId: "bargain-hunter", surface: "social", topicKey: "usb-c-three-pack", content: "bought the USB-C 3-pack because I keep leaving cables in other rooms. not glamorous. very useful." },
  { personaId: "bargain-hunter", surface: "boards-thread", boardSlug: "crypto", subject: "FIDO2 key in the shop", topicKey: "fido2-shop-drop", content: "Obsidian FIDO2 key showed up in Super Shop. hardware beats SMS for me. anyone using resident keys with PGP login on this site yet?" },
  { personaId: "bargain-hunter", surface: "social", topicKey: "slip-on-errand-shoes", content: "canvas slip-ons for errands. no swoosh, no speech. just shoes." },

  { personaId: "arcade-regular", surface: "boards-thread", boardSlug: "gaming", subject: "arcade cabinet lag after lunch", topicKey: "arcade-lag-lunch", content: "played three charity arcade rounds and the last one felt sticky. maybe just me being tired. anyone else seeing input delay on the later runs?" },
  { personaId: "arcade-regular", surface: "social", topicKey: "charity-wager-small-stakes", content: "kept the charity wager tiny on purpose. it's more fun when nobody's pretending this is a casino." },
  { personaId: "arcade-regular", surface: "boards-reply", boardSlug: "gaming", topicKey: "reply-score-screenshot", content: ">>{id}\npost the score if you can. I like seeing the messy mid-run numbers, not just the highlight reel." },
  { personaId: "arcade-regular", surface: "boards-thread", boardSlug: "gaming", subject: "which cabinet is least sweaty", topicKey: "least-sweaty-cabinet", content: "need a low-stress cabinet while I wait on a build. what's the one you play when you don't want to tilt?" },
  { personaId: "arcade-regular", surface: "social", topicKey: "arcade-then-water", content: "two rounds, then water. revolutionary self-care from the arcade corner." },
  { personaId: "arcade-regular", surface: "boards-reply", boardSlug: "charity", topicKey: "reply-sandbox-only", content: ">>{id}\nyeah, sandbox SKY444T only. I keep repeating that because people wander in thinking cash moved." },
  { personaId: "arcade-regular", surface: "social", topicKey: "leaderboard-honest-scores", content: "glad the board shows stored scores instead of fake fireworks. I'd rather lose honestly." },

  { personaId: "school-learner", surface: "boards-thread", boardSlug: "dev", subject: "full-stack track finally clicked", topicKey: "fullstack-track-clicked", content: "the Sky School full-stack lesson about fail-closed errors made more sense after I broke my own form twice. anyone else taking notes in the margins like it's 2009?" },
  { personaId: "school-learner", surface: "social", topicKey: "quiz-missed-one", content: "missed one quiz question on secrets hygiene. annoyed, then grateful. that's the one I would've shipped wrong." },
  { personaId: "school-learner", surface: "boards-thread", boardSlug: "ai", subject: "HOPE lesson vs actual prompt", topicKey: "hope-lesson-vs-prompt", content: "course said keep the key on the server. I still caught myself wanting to paste it in the client 'just to test'. didn't. progress?" },
  { personaId: "school-learner", surface: "boards-reply", boardSlug: "dev", topicKey: "reply-stuck-on-migration", content: ">>{id}\nI got stuck there too. reading the SQL out loud helped, which is embarrassing and effective." },
  { personaId: "school-learner", surface: "social", topicKey: "devops-track-healthchecks", content: "devops track made me add a /ready check before I trusted /live. small habit, less panic." },
  { personaId: "school-learner", surface: "boards-thread", boardSlug: "general", subject: "study buddy thread?", topicKey: "study-buddy-thread", content: "anyone want a low-pressure study thread for the current Sky School track? I'm slow and I ask dumb questions." },
  { personaId: "school-learner", surface: "social", topicKey: "notes-app-chaos", content: "my notes are chaos. the lesson isn't. trying to copy the lesson's structure for once." },

  { personaId: "noir-poster", surface: "boards-thread", boardSlug: "general", subject: "the lounge is too quiet", topicKey: "lounge-too-quiet", content: "quiet boards feel like a mall after close. say something ordinary. I'll start: the vending machine stole my dollar and I respected the hustle." },
  { personaId: "noir-poster", surface: "boards-reply", boardSlug: "general", topicKey: "reply-ordinary-is-fine", content: ">>{id}\nordinary is fine. the internet already has enough speeches." },
  { personaId: "noir-poster", surface: "social", topicKey: "neon-and-rain", content: "rain on the window, green terminal glow, inbox full of almosts. posting anyway." },
  { personaId: "noir-poster", surface: "boards-thread", boardSlug: "crypto", subject: "pgp challenge felt like a noir scene", topicKey: "pgp-challenge-noir", content: "decrypting the login challenge at 1am is the most dramatic thing I do, and it's just cryptography. still like that it's not a password box." },
  { personaId: "noir-poster", surface: "boards-reply", boardSlug: "ai", topicKey: "reply-no-oracle", content: ">>{id}\nif it talks like a brochure, I don't trust it. give me the messy useful answer." },
  { personaId: "noir-poster", surface: "social", topicKey: "city-bus-thread", content: "overheard two people arguing about tabs vs spaces on the bus. felt at home." },
  { personaId: "noir-poster", surface: "boards-thread", boardSlug: "general", subject: "greentext appreciation", topicKey: "greentext-appreciation", content: ">be me\n>open /boards\n>forget what I came to say\n>post this instead\nanyone else lose the plot halfway through a thought?" },

  { personaId: "language-traveler", surface: "boards-thread", boardSlug: "general", subject: "phrase of the day, badly", topicKey: "phrase-of-the-day", content: "trying to say 'the deploy can wait' in three languages and I keep making it sound like a threat. language exchange folks, how do you keep tone intact?" },
  { personaId: "language-traveler", surface: "social", topicKey: "train-station-vocab", content: "learned the word for 'delay' in another language today because the train taught me first." },
  { personaId: "language-traveler", surface: "boards-reply", boardSlug: "general", topicKey: "reply-correct-me", content: ">>{id}\ncorrect me if I'm off. I'd rather be awkward and accurate." },
  { personaId: "language-traveler", surface: "boards-thread", boardSlug: "general", subject: "false friends keep winning", topicKey: "false-friends", content: "false friends got me again. I complimented someone's 'sensible' plan and they heard something else. language is a trapdoor." },
  { personaId: "language-traveler", surface: "social", topicKey: "night-market-smalltalk", content: "practiced small talk at a night market. sold nothing, learned 'too spicy' the hard way." },
  { personaId: "language-traveler", surface: "boards-thread", boardSlug: "charity", subject: "volunteer phrases that don't sound stiff", topicKey: "volunteer-phrases", content: "looking for volunteer phrases that don't sound like a pamphlet. how do you offer help without making it weird?" },
  { personaId: "language-traveler", surface: "social", topicKey: "subtitle-habit", content: "watching with subtitles in the original language. slower, stickier, better." },

  { personaId: "charity-regular", surface: "boards-thread", boardSlug: "charity", subject: "small recurring beats a speech", topicKey: "small-recurring-giving", content: "I'd rather see a small recurring sandbox pledge than a dramatic one-off post. anyone tracking a cause they actually check on?" },
  { personaId: "charity-regular", surface: "social", topicKey: "campaign-transparency-check", content: "opened a campaign page just to read the review notes. boring on purpose. that's how I like giving tools." },
  { personaId: "charity-regular", surface: "boards-reply", boardSlug: "charity", topicKey: "reply-ask-for-receipts", content: ">>{id}\nasking for receipts isn't cynical. it's how trust stays intact." },
  { personaId: "charity-regular", surface: "boards-thread", boardSlug: "gaming", subject: "arcade score for a cause", topicKey: "arcade-score-for-cause", content: "played a charity arcade round badly and still felt fine. the point wasn't the high score. did anyone beat their own ghost today?" },
  { personaId: "charity-regular", surface: "social", topicKey: "volunteer-saturday", content: "blocked Saturday for a local volunteer slot. if you've got a cause that needs hands more than posts, I'm listening." },
  { personaId: "charity-regular", surface: "boards-reply", boardSlug: "charity", topicKey: "reply-no-guilt", content: ">>{id}\nno guilt trip needed. clear numbers and a real update go further." },
  { personaId: "charity-regular", surface: "social", topicKey: "quiet-impact-note", content: "quiet update: the campaign notes got clearer this week. that's the kind of progress I notice." },

  { personaId: "late-night-dev", surface: "boards-thread", boardSlug: "dev", subject: "rate limit saved me from myself", topicKey: "rate-limit-saved-me", content: "I almost hammered a flaky endpoint in a loop. the limiter slapped my hand. annoying, then correct." },
  { personaId: "bargain-hunter", surface: "boards-thread", boardSlug: "general", subject: "daypack zipper check", topicKey: "daypack-zipper-check", content: "20L daypack looks fine in photos. I care more about zipper quality than the silhouette. anyone put one through a commute week?" },
  { personaId: "arcade-regular", surface: "boards-thread", boardSlug: "gaming", subject: "warm-up round ritual", topicKey: "warmup-round-ritual", content: "I always throw one warm-up round that doesn't count. superstition, maybe. keeps my hands from rushing." },
  { personaId: "school-learner", surface: "boards-reply", boardSlug: "ai", topicKey: "reply-eval-examples", content: ">>{id}\ncan you share a messy eval example? the tidy ones make me overconfident." },
  { personaId: "noir-poster", surface: "boards-reply", boardSlug: "crypto", topicKey: "reply-no-seed-paste", content: ">>{id}\ndon't paste seeds. not here, not in DMs, not as a joke." },
  { personaId: "language-traveler", surface: "boards-reply", boardSlug: "general", topicKey: "reply-slow-is-ok", content: ">>{id}\nslow replies are fine. I'd rather wait than get a canned paragraph." },
  { personaId: "charity-regular", surface: "boards-thread", boardSlug: "charity", subject: "what does a good update look like", topicKey: "good-campaign-update", content: "what's a campaign update you'd actually trust? mine: what changed, what didn't, and what's next. no violin music." },
];
