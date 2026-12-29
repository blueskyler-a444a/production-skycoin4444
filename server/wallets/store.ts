import { and, eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { getDb } from "../db";
import {
  linkedChainWallets,
  walletBalanceCache,
  walletLinkChallenges,
} from "../../drizzle/schema-extended";
import type { LinkableChain } from "@shared/wallets";
import { WALLET_LINK_TTL_MS, walletLinkMessage } from "@shared/wallets";
import { normalizeLinkedAddress } from "./addresses";

export type LinkedWalletRow = {
  id: number;
  userId: number;
  chain: LinkableChain;
  address: string;
  verifiedAt: Date;
  method: "signature" | "self-transfer";
};

export type WalletChallengeRow = {
  id: string;
  userId: number;
  chain: LinkableChain;
  address: string;
  nonce: string;
  message: string;
  method: "signature" | "self-transfer";
  challengeAmount: string | null;
  expiresAt: Date;
  consumedAt: Date | null;
};

const memory = {
  wallets: [] as LinkedWalletRow[],
  challenges: [] as WalletChallengeRow[],
  nextWalletId: 1,
};

export function resetWalletMemoryForTests() {
  memory.wallets = [];
  memory.challenges = [];
  memory.nextWalletId = 1;
}

export async function listLinkedWallets(userId: number): Promise<LinkedWalletRow[]> {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(linkedChainWallets).where(eq(linkedChainWallets.userId, userId));
      return rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        chain: row.chain as LinkableChain,
        address: row.address,
        verifiedAt: row.verifiedAt,
        method: row.method as LinkedWalletRow["method"],
      }));
    } catch {
      // Fall through to memory when the table is not migrated yet.
    }
  }
  return memory.wallets.filter((row) => row.userId === userId);
}

export async function findWalletOwner(chain: LinkableChain, address: string): Promise<LinkedWalletRow | null> {
  const normalized = normalizeLinkedAddress(chain, address);
  const db = await getDb();
  if (db) {
    try {
      const [row] = await db.select().from(linkedChainWallets)
        .where(and(eq(linkedChainWallets.chain, chain), eq(linkedChainWallets.address, normalized)))
        .limit(1);
      if (row) {
        return {
          id: row.id,
          userId: row.userId,
          chain: row.chain as LinkableChain,
          address: row.address,
          verifiedAt: row.verifiedAt,
          method: row.method as LinkedWalletRow["method"],
        };
      }
    } catch {
      // memory fallback
    }
  }
  return memory.wallets.find((row) => row.chain === chain && row.address === normalized) ?? null;
}

export async function issueWalletChallenge(input: {
  userId: number;
  chain: LinkableChain;
  address: string;
  method?: "signature" | "self-transfer";
}): Promise<WalletChallengeRow> {
  const address = normalizeLinkedAddress(input.chain, input.address);
  const method = input.method ?? (input.chain === "doge" ? "signature" : "signature");
  const nonce = randomBytes(16).toString("hex");
  const issuedAt = new Date().toISOString();
  const message = walletLinkMessage({
    userId: input.userId,
    chain: input.chain,
    address,
    nonce,
    issuedAt,
  });
  const challengeAmount = method === "self-transfer"
    ? (0.001 + (Number.parseInt(nonce.slice(0, 4), 16) % 800) / 1_000_000).toFixed(8)
    : null;
  const row: WalletChallengeRow = {
    id: `wlc_${nonce}`,
    userId: input.userId,
    chain: input.chain,
    address,
    nonce,
    message: method === "self-transfer"
      ? `${message}\nFallback: send exactly ${challengeAmount} DOGE from this address back to itself.`
      : message,
    method,
    challengeAmount,
    expiresAt: new Date(Date.now() + WALLET_LINK_TTL_MS),
    consumedAt: null,
  };

  const db = await getDb();
  if (db) {
    try {
      await db.insert(walletLinkChallenges).values({
        id: row.id,
        userId: row.userId,
        chain: row.chain,
        address: row.address,
        nonce: row.nonce,
        message: row.message,
        method: row.method,
        challengeAmount: row.challengeAmount,
        expiresAt: row.expiresAt,
      });
      return row;
    } catch {
      // memory fallback
    }
  }
  memory.challenges.push(row);
  return row;
}

export async function getWalletChallenge(id: string): Promise<WalletChallengeRow | null> {
  const db = await getDb();
  if (db) {
    try {
      const [row] = await db.select().from(walletLinkChallenges).where(eq(walletLinkChallenges.id, id)).limit(1);
      if (row) {
        return {
          id: row.id,
          userId: row.userId,
          chain: row.chain as LinkableChain,
          address: row.address,
          nonce: row.nonce,
          message: row.message,
          method: row.method as WalletChallengeRow["method"],
          challengeAmount: row.challengeAmount,
          expiresAt: row.expiresAt,
          consumedAt: row.consumedAt,
        };
      }
    } catch {
      // memory fallback
    }
  }
  return memory.challenges.find((row) => row.id === id) ?? null;
}

export async function consumeWalletChallenge(id: string): Promise<void> {
  const db = await getDb();
  if (db) {
    try {
      await db.update(walletLinkChallenges).set({ consumedAt: new Date() }).where(eq(walletLinkChallenges.id, id));
    } catch {
      // memory fallback
    }
  }
  const row = memory.challenges.find((item) => item.id === id);
  if (row) row.consumedAt = new Date();
}

export async function saveLinkedWallet(input: {
  userId: number;
  chain: LinkableChain;
  address: string;
  method: "signature" | "self-transfer";
}): Promise<LinkedWalletRow> {
  const address = normalizeLinkedAddress(input.chain, input.address);
  const existing = await findWalletOwner(input.chain, address);
  if (existing && existing.userId !== input.userId) {
    throw new Error("That wallet is already linked to another account.");
  }
  const verifiedAt = new Date();
  const db = await getDb();
  if (db) {
    try {
      const mine = (await listLinkedWallets(input.userId)).find((row) => row.chain === input.chain);
      if (mine) {
        await db.update(linkedChainWallets).set({
          address,
          method: input.method,
          verifiedAt,
        }).where(eq(linkedChainWallets.id, mine.id));
        return { ...mine, address, method: input.method, verifiedAt };
      }
      const result = await db.insert(linkedChainWallets).values({
        userId: input.userId,
        chain: input.chain,
        address,
        method: input.method,
        verifiedAt,
      });
      const id = Number((result as unknown as { insertId?: number; 0?: { insertId?: number } })?.[0]?.insertId
        ?? (result as unknown as { insertId?: number }).insertId
        ?? 0);
      return { id, userId: input.userId, chain: input.chain, address, verifiedAt, method: input.method };
    } catch (error) {
      if (error instanceof Error && /already linked/.test(error.message)) throw error;
    }
  }

  memory.wallets = memory.wallets.filter((row) => !(row.userId === input.userId && row.chain === input.chain));
  const row: LinkedWalletRow = {
    id: memory.nextWalletId++,
    userId: input.userId,
    chain: input.chain,
    address,
    verifiedAt,
    method: input.method,
  };
  memory.wallets.push(row);
  return row;
}

export async function unlinkWallet(userId: number, chain: LinkableChain): Promise<void> {
  const db = await getDb();
  if (db) {
    try {
      await db.delete(linkedChainWallets).where(and(eq(linkedChainWallets.userId, userId), eq(linkedChainWallets.chain, chain)));
    } catch {
      // memory fallback
    }
  }
  memory.wallets = memory.wallets.filter((row) => !(row.userId === userId && row.chain === chain));
}

export async function rememberBalanceCache(userId: number, payload: unknown): Promise<void> {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(walletBalanceCache).values({
      userId,
      payload: payload as Record<string, unknown>,
      fetchedAt: new Date(),
    }).onDuplicateKeyUpdate({
      set: { payload: payload as Record<string, unknown>, fetchedAt: new Date() },
    });
  } catch {
    // Cache table is optional.
  }
}
