import type { LinkableChain } from "@shared/wallets";
import { findDogeSelfTransfer } from "./balances";
import {
  consumeWalletChallenge,
  findWalletOwner,
  getWalletChallenge,
  issueWalletChallenge,
  listLinkedWallets,
  saveLinkedWallet,
  unlinkWallet,
} from "./store";
import { verifyDogeSignedMessage, verifyEvmPersonalSign, verifySolanaSignMessage } from "./signatures";

export { listLinkedWallets, unlinkWallet };

export async function startWalletLink(input: {
  userId: number;
  chain: LinkableChain;
  address: string;
  method?: "signature" | "self-transfer";
}) {
  const owner = await findWalletOwner(input.chain, input.address);
  if (owner && owner.userId !== input.userId) {
    throw new Error("That wallet is already linked to another account.");
  }
  return issueWalletChallenge(input);
}

export async function completeWalletLink(input: {
  userId: number;
  challengeId: string;
  signature?: string;
  fetchImpl?: typeof fetch;
}) {
  const challenge = await getWalletChallenge(input.challengeId);
  if (!challenge || challenge.userId !== input.userId) {
    throw new Error("Wallet-link challenge was not found.");
  }
  if (challenge.consumedAt) throw new Error("Wallet-link challenge was already used.");
  if (challenge.expiresAt.getTime() < Date.now()) throw new Error("Wallet-link challenge expired.");

  if (challenge.method === "self-transfer") {
    if (challenge.chain !== "doge" || !challenge.challengeAmount) {
      throw new Error("Self-transfer fallback is only available for Dogecoin.");
    }
    const proof = await findDogeSelfTransfer({
      address: challenge.address,
      amountDoge: Number(challenge.challengeAmount),
      sinceMs: challenge.expiresAt.getTime() - 10 * 60 * 1000,
      fetchImpl: input.fetchImpl,
    });
    if (!proof.found) {
      throw new Error("No matching Dogecoin self-transfer was found yet.");
    }
  } else {
    const signature = input.signature?.trim() ?? "";
    if (!signature) throw new Error("A wallet signature is required.");
    const ok = challenge.chain === "evm"
      ? verifyEvmPersonalSign(challenge.address, challenge.message, signature)
      : challenge.chain === "solana"
        ? verifySolanaSignMessage(challenge.address, challenge.message, signature)
        : verifyDogeSignedMessage(challenge.address, challenge.message, signature);
    if (!ok) throw new Error("Wallet signature did not match the linked address.");
  }

  await consumeWalletChallenge(challenge.id);
  return saveLinkedWallet({
    userId: input.userId,
    chain: challenge.chain,
    address: challenge.address,
    method: challenge.method,
  });
}
