import { Contract, JsonRpcProvider, formatUnits } from "ethers";
import { Connection, PublicKey } from "@solana/web3.js";
import {
  BALANCE_CACHE_TTL_MS,
  DOGE_MAINNET,
  RPC_TIMEOUT_MS,
  SKY444T_SEPOLIA,
  TRUMP_SOLANA,
} from "@shared/wallets";
import { fetchWithTimeout, rpcJson } from "./timeout";
import { normalizeDogeAddress, normalizeEvmAddress, normalizeSolanaAddress } from "./addresses";

export type TokenBalanceSnapshot = {
  SKY444T: number;
  DOGE: number;
  TRUMP: number;
  fetchedAt: string;
  sources: Record<"SKY444T" | "DOGE" | "TRUMP", string>;
};

type CacheEntry = { expiresAt: number; value: TokenBalanceSnapshot };

const cache = new Map<string, CacheEntry>();

const SEPOLIA_RPCS = [
  process.env.SEPOLIA_RPC_URL,
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://rpc.sepolia.org",
].filter((value): value is string => Boolean(value && value.trim()));

const SOLANA_RPCS = [
  process.env.SOLANA_RPC_URL,
  "https://api.mainnet-beta.solana.com",
  "https://solana-rpc.publicnode.com",
].filter((value): value is string => Boolean(value && value.trim()));

const ERC20_ABI = ["function balanceOf(address owner) view returns (uint256)"];

function cacheKey(parts: string[]): string {
  return parts.join("|").toLowerCase();
}

async function withFallback<T>(label: string, attempts: Array<() => Promise<T>>): Promise<{ value: T; source: string } | { value: T; source: string; failed: true }> {
  let lastError: unknown;
  for (const [index, attempt] of attempts.entries()) {
    try {
      return { value: await attempt(), source: `${label}:${index}` };
    } catch (error) {
      lastError = error;
    }
  }
  return { value: 0 as T, source: `${label}:unavailable`, failed: true };
}

export async function readSky444tBalance(address: string, fetchImpl: typeof fetch = fetch): Promise<{ amount: number; source: string }> {
  const owner = normalizeEvmAddress(address);
  const result = await withFallback("sepolia", SEPOLIA_RPCS.map((url) => async () => {
    const provider = new JsonRpcProvider(url, SKY444T_SEPOLIA.chainId, { staticNetwork: true });
    const timer = setTimeout(() => provider.destroy(), RPC_TIMEOUT_MS);
    try {
      const contract = new Contract(SKY444T_SEPOLIA.contractAddress, ERC20_ABI, provider);
      const raw = await Promise.race([
        contract.balanceOf(owner) as Promise<bigint>,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), RPC_TIMEOUT_MS)),
      ]);
      return Number(formatUnits(raw, SKY444T_SEPOLIA.decimals));
    } finally {
      clearTimeout(timer);
      provider.destroy();
    }
  }));
  void fetchImpl;
  return { amount: Number.isFinite(result.value) ? result.value : 0, source: result.source };
}

export async function readDogeBalance(address: string, fetchImpl: typeof fetch = fetch): Promise<{ amount: number; source: string }> {
  const owner = normalizeDogeAddress(address);
  const endpoints = [
    `https://dogechain.info/api/v1/address/balance/${owner}`,
    `https://api.blockcypher.com/v1/doge/main/addrs/${owner}/balance`,
  ];
  const result = await withFallback("doge", endpoints.map((url) => async () => {
    const response = await fetchWithTimeout(url, {}, RPC_TIMEOUT_MS, fetchImpl);
    if (!response.ok) throw new Error(`doge ${response.status}`);
    const body = await response.json() as { balance?: number | string; final_balance?: number };
    if (typeof body.balance === "string" || typeof body.balance === "number") {
      return Number(body.balance);
    }
    if (typeof body.final_balance === "number") {
      return body.final_balance / 10 ** DOGE_MAINNET.decimals;
    }
    throw new Error("doge balance missing");
  }));
  return { amount: Number.isFinite(result.value) ? result.value : 0, source: result.source };
}

export async function readTrumpBalance(address: string): Promise<{ amount: number; source: string }> {
  const owner = new PublicKey(normalizeSolanaAddress(address));
  const mint = new PublicKey(TRUMP_SOLANA.mint);
  const result = await withFallback("solana", SOLANA_RPCS.map((url) => async () => {
    const connection = new Connection(url, { commitment: "confirmed", disableRetryOnRateLimit: true });
    const accounts = await Promise.race([
      connection.getParsedTokenAccountsByOwner(owner, { mint }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), RPC_TIMEOUT_MS)),
    ]);
    return accounts.value.reduce((sum, account) => {
      const amount = account.account.data.parsed?.info?.tokenAmount?.uiAmount;
      return sum + (typeof amount === "number" ? amount : 0);
    }, 0);
  }));
  return { amount: Number.isFinite(result.value) ? result.value : 0, source: result.source };
}

export async function readLinkedBalances(input: {
  evm?: string | null;
  doge?: string | null;
  solana?: string | null;
  fetchImpl?: typeof fetch;
  now?: number;
}): Promise<TokenBalanceSnapshot> {
  const key = cacheKey([input.evm ?? "", input.doge ?? "", input.solana ?? ""]);
  const now = input.now ?? Date.now();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return hit.value;

  const [sky, doge, trump] = await Promise.all([
    input.evm ? readSky444tBalance(input.evm, input.fetchImpl) : Promise.resolve({ amount: 0, source: "unlinked" }),
    input.doge ? readDogeBalance(input.doge, input.fetchImpl) : Promise.resolve({ amount: 0, source: "unlinked" }),
    input.solana ? readTrumpBalance(input.solana) : Promise.resolve({ amount: 0, source: "unlinked" }),
  ]);

  const snapshot: TokenBalanceSnapshot = {
    SKY444T: sky.amount,
    DOGE: doge.amount,
    TRUMP: trump.amount,
    fetchedAt: new Date(now).toISOString(),
    sources: { SKY444T: sky.source, DOGE: doge.source, TRUMP: trump.source },
  };
  cache.set(key, { expiresAt: now + BALANCE_CACHE_TTL_MS, value: snapshot });
  return snapshot;
}

export function clearBalanceCacheForTests() {
  cache.clear();
}

export async function findDogeSelfTransfer(input: {
  address: string;
  amountDoge: number;
  sinceMs: number;
  fetchImpl?: typeof fetch;
}): Promise<{ found: boolean; txid: string | null }> {
  const owner = normalizeDogeAddress(input.address);
  const fetchImpl = input.fetchImpl ?? fetch;
  const urls = [
    `https://dogechain.info/api/v1/address/transactions/${owner}`,
    `https://api.blockcypher.com/v1/doge/main/addrs/${owner}?limit=20`,
  ];
  for (const url of urls) {
    try {
      const response = await fetchWithTimeout(url, {}, RPC_TIMEOUT_MS, fetchImpl);
      if (!response.ok) continue;
      const body = await response.json() as Record<string, unknown>;
      const rows = Array.isArray(body.transactions)
        ? body.transactions
        : Array.isArray(body.txrefs)
          ? body.txrefs
          : [];
      for (const row of rows as Array<Record<string, unknown>>) {
        const txid = String(row.hash ?? row.tx_hash ?? row.txid ?? "");
        const value = Number(row.value ?? row.amount ?? 0);
        const amount = value > 1000 ? value / 10 ** DOGE_MAINNET.decimals : value;
        const time = Date.parse(String(row.time ?? row.confirmed ?? row.block_time ?? "")) || Number(row.time ?? 0) * 1000;
        if (txid && Math.abs(amount - input.amountDoge) < 1e-8 && (!time || time >= input.sinceMs - 60_000)) {
          return { found: true, txid };
        }
      }
    } catch {
      // Try the next public explorer.
    }
  }
  return { found: false, txid: null };
}

export async function pingPublicRpc(): Promise<boolean> {
  try {
    await rpcJson(SEPOLIA_RPCS[0]!, { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }, RPC_TIMEOUT_MS);
    return true;
  } catch {
    return false;
  }
}
