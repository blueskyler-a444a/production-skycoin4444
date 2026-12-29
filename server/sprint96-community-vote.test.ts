import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Wallet, SigningKey, sha256, getBytes } from "ethers";
import { Keypair } from "@solana/web3.js";
import {
  applyVoterCap,
  eligibilityReason,
  uncappedVotingPower,
} from "@shared/community-vote";
import {
  dogecoinMessageHash,
  verifyDogeSignedMessage,
  verifyEvmPersonalSign,
  verifySolanaSignMessage,
} from "./wallets";
import { resetWalletMemoryForTests, saveLinkedWallet } from "./wallets/store";
import {
  castVote,
  createPoll,
  getVotingPower,
  resetCommunityVoteMemoryForTests,
  setVoteBalanceReaderForTests,
} from "./community-vote-store";

const aged = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

function voter(id: number, extras: Record<string, unknown> = {}) {
  return {
    id,
    loginMethod: "pgp",
    emailVerifiedAt: null,
    createdAt: aged,
    reputation: 16,
    xp: 9,
    role: "user",
    openId: `pgp:vote-${id}`,
    ...extras,
  };
}

beforeEach(() => {
  resetCommunityVoteMemoryForTests();
  resetWalletMemoryForTests();
  setVoteBalanceReaderForTests(async () => ({
    SKY444T: 100,
    DOGE: 25,
    TRUMP: 9,
    fetchedAt: new Date().toISOString(),
    sources: { SKY444T: "test", DOGE: "test", TRUMP: "test" },
  }));
});

afterEach(() => {
  setVoteBalanceReaderForTests(null);
});

describe("Sprint 96 voting power math", () => {
  it("adds base 1, sqrt token units, and sqrt reputation+xp", () => {
    const power = uncappedVotingPower({
      eligible: true,
      balances: { SKY444T: 100, DOGE: 0, TRUMP: 0 },
      table: { SKY444T: 1, DOGE: 1, TRUMP: 1 },
      reputation: 16,
      xp: 9,
    });
    expect(power.base).toBe(1);
    expect(power.tokenWeight).toBeCloseTo(10);
    expect(power.reputationWeight).toBeCloseTo(5);
    expect(power.uncapped).toBeCloseTo(16);
  });

  it("caps a whale once enough voters exist for a 10% share", () => {
    const weights = [100, 10, 10, 10, 10, 10, 10, 10, 10, 10];
    const capped = applyVoterCap(weights, 0.1);
    const total = capped.reduce((sum, value) => sum + value, 0);
    expect(capped[0]! / total).toBeLessThanOrEqual(0.1 + 1e-9);
    expect(capped[0]!).toBeLessThan(100);
  });
});

describe("Sprint 96 sybil guards and snapshot lock", () => {
  it("blocks unverified, young, and guest voters", () => {
    expect(eligibilityReason({ signedIn: false, emailVerified: false, pgpVerified: false, createdAt: aged })).toMatch(/Sign in/);
    expect(eligibilityReason({ signedIn: true, emailVerified: false, pgpVerified: false, createdAt: aged })).toMatch(/verified/);
    expect(eligibilityReason({
      signedIn: true,
      emailVerified: true,
      pgpVerified: false,
      createdAt: new Date(),
    })).toMatch(/24 hours/);
    expect(eligibilityReason({
      signedIn: true,
      emailVerified: true,
      pgpVerified: false,
      createdAt: aged,
    })).toBeNull();
  });

  it("locks snapshot weight on the first vote even if balances later change", async () => {
    const user = voter(96001);
    await saveLinkedWallet({
      userId: user.id,
      chain: "evm",
      address: "0x2a6a0CdB97256a2822Fb83071Dd8615823c37885",
      method: "signature",
    });
    const poll = await createPoll({
      actor: voter(1, { role: "admin" }),
      title: "Pick a charity stream",
      description: "Non-binding community pick for the next charity stream.",
      category: "charity",
      options: ["Water", "Meals"],
      startsAt: new Date(Date.now() - 1000),
      endsAt: new Date(Date.now() + 86400000),
    });
    const optionA = poll.options[0]!.optionId;
    const optionB = poll.options[1]!.optionId;
    await castVote({ user, pollId: poll.id, optionId: optionA });
    const locked = await getVotingPower(user, poll.id);
    expect(locked.snapshotLocked).toBe(true);
    const first = locked.uncapped;
    setVoteBalanceReaderForTests(async () => ({
      SKY444T: 1_000_000,
      DOGE: 1_000_000,
      TRUMP: 1_000_000,
      fetchedAt: new Date().toISOString(),
      sources: { SKY444T: "test", DOGE: "test", TRUMP: "test" },
    }));
    await castVote({ user, pollId: poll.id, optionId: optionB });
    const again = await getVotingPower(user, poll.id);
    expect(again.uncapped).toBeCloseTo(first);
    expect(again.snapshotLocked).toBe(true);
  });
});

describe("Sprint 96 signature verification", () => {
  it("accepts a matching EVM personal_sign and rejects a different signer", async () => {
    const wallet = Wallet.createRandom();
    const other = Wallet.createRandom();
    const message = "SKYCOIN4444 WALLET LINK\nUser: 1";
    const signature = await wallet.signMessage(message);
    expect(verifyEvmPersonalSign(wallet.address, message, signature)).toBe(true);
    expect(verifyEvmPersonalSign(other.address, message, signature)).toBe(false);
  });

  it("accepts a matching Solana signMessage", () => {
    const keypair = Keypair.generate();
    const message = "SKYCOIN4444 WALLET LINK\nChain: solana";
    const signature = naclSign(keypair, message);
    expect(verifySolanaSignMessage(keypair.publicKey.toBase58(), message, signature)).toBe(true);
    expect(verifySolanaSignMessage(Keypair.generate().publicKey.toBase58(), message, signature)).toBe(false);
  });

  it("accepts a Dogecoin-style signed message for a derived address", () => {
    const key = SigningKey.computePublicKey(Wallet.createRandom().signingKey.publicKey, true);
    void key;
    const wallet = Wallet.createRandom();
    const message = "SKYCOIN4444 WALLET LINK\nChain: doge";
    const digest = dogecoinMessageHash(message);
    const sig = wallet.signingKey.sign(digest);
    const packed = Buffer.concat([
      Buffer.from([31 + (sig.v - 27)]),
      Buffer.from(sig.r.slice(2), "hex"),
      Buffer.from(sig.s.slice(2), "hex"),
    ]).toString("base64");
    const address = dogeAddressFromEthWallet(wallet);
    expect(verifyDogeSignedMessage(address, message, packed)).toBe(true);
    expect(verifyDogeSignedMessage(address, message + "x", packed)).toBe(false);
  });
});

function naclSign(keypair: Keypair, message: string): string {
  const { sign } = require("node:crypto") as typeof import("node:crypto");
  const secret = keypair.secretKey;
  // tweetnacl secret is 64 bytes: seed+pubkey. Node wants PKCS8.
  const pkcs8 = Buffer.concat([
    Buffer.from("302e020100300506032b657004220420", "hex"),
    Buffer.from(secret.subarray(0, 32)),
  ]);
  const signature = sign(null, Buffer.from(message, "utf8"), { key: pkcs8, format: "der", type: "pkcs8" });
  return Buffer.from(signature).toString("base64");
}

function dogeAddressFromEthWallet(wallet: Wallet): string {
  const { ripemd160 } = require("ethers") as typeof import("ethers");
  const compressed = Buffer.from(wallet.signingKey.compressedPublicKey.slice(2), "hex");
  const hash = Buffer.from(ripemd160(sha256(compressed)).slice(2), "hex");
  const payload = Buffer.concat([Buffer.from([0x1e]), hash]);
  const checksum = Buffer.from(sha256(getBytes(sha256(payload))).slice(2), "hex").subarray(0, 4);
  return encodeBase58(Buffer.concat([payload, checksum]));
}

function encodeBase58(bytes: Buffer): string {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const digits = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i += 1) {
      carry += digits[i]! << 8;
      digits[i] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((digit) => alphabet[digit]).join("");
}
