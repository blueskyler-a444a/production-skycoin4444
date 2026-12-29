import { Connection, PublicKey } from "@solana/web3.js";
import { TRUMP_SOLANA_MINT } from "@shared/meme-coins";
import { isSolanaAddress, normalizeAddress } from "./addresses";

export type SolIncomingTx = {
  signature: string;
  amount: number;
  confirmations: number;
  memoOrReference: string | null;
};

export function solanaRpcUrl(env: NodeJS.ProcessEnv = process.env): string {
  const custom = String(env.SOLANA_RPC_URL ?? "").trim();
  return custom || "https://api.mainnet-beta.solana.com";
}

export function createSolanaConnection(env: NodeJS.ProcessEnv = process.env): Connection {
  return new Connection(solanaRpcUrl(env), "confirmed");
}

export function randomSolanaReference(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return new PublicKey(bytes).toBase58();
}

export async function readSolanaTokenBalance(
  ownerAddress: string,
  mint = TRUMP_SOLANA_MINT,
  connection = createSolanaConnection(),
): Promise<number | null> {
  const owner = normalizeAddress(ownerAddress);
  if (!isSolanaAddress(owner) || !isSolanaAddress(mint)) return null;
  try {
    const accounts = await connection.getParsedTokenAccountsByOwner(new PublicKey(owner), {
      mint: new PublicKey(mint),
    });
    return accounts.value.reduce((sum, account) => {
      const amount = Number(account.account.data.parsed?.info?.tokenAmount?.uiAmount ?? 0);
      return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0);
  } catch {
    return null;
  }
}

function tokenAmountFromParsed(tx: Awaited<ReturnType<Connection["getParsedTransaction"]>>, mint: string, owner: string): number {
  if (!tx?.meta) return 0;
  const pre = tx.meta.preTokenBalances ?? [];
  const post = tx.meta.postTokenBalances ?? [];
  const postMatch = post.find((row) => row.mint === mint && row.owner === owner);
  const preMatch = pre.find((row) => row.mint === mint && row.owner === owner);
  const postAmount = Number(postMatch?.uiTokenAmount?.uiAmount ?? 0);
  const preAmount = Number(preMatch?.uiTokenAmount?.uiAmount ?? 0);
  const delta = postAmount - preAmount;
  return delta > 0 ? delta : 0;
}

function extractReference(tx: Awaited<ReturnType<Connection["getParsedTransaction"]>>, reference: string | null): string | null {
  if (!tx || !reference) return null;
  const keys = tx.transaction.message.accountKeys.map((key) => ("pubkey" in key ? key.pubkey.toBase58() : String(key)));
  return keys.includes(reference) ? reference : null;
}

export async function findSolanaIncoming(input: {
  receiveAddress: string;
  mint?: string;
  reference?: string | null;
  connection?: Connection;
}): Promise<SolIncomingTx[]> {
  const owner = normalizeAddress(input.receiveAddress);
  const mint = input.mint ?? TRUMP_SOLANA_MINT;
  if (!isSolanaAddress(owner)) return [];
  const connection = input.connection ?? createSolanaConnection();
  const lookup = input.reference && isSolanaAddress(input.reference) ? input.reference : owner;
  try {
    const signatures = await connection.getSignaturesForAddress(new PublicKey(lookup), { limit: 25 });
    const found: SolIncomingTx[] = [];
    for (const row of signatures) {
      const tx = await connection.getParsedTransaction(row.signature, { maxSupportedTransactionVersion: 0 });
      const amount = tokenAmountFromParsed(tx, mint, owner);
      if (amount <= 0) continue;
      const confirmed = row.confirmationStatus === "finalized" || row.confirmationStatus === "confirmed";
      found.push({
        signature: row.signature,
        amount,
        confirmations: confirmed ? 1 : 0,
        memoOrReference: extractReference(tx, input.reference ?? null),
      });
    }
    return found;
  } catch {
    return [];
  }
}
