import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { isEvmAddress, normalizeAddress } from "./addresses";
import { readDogeBalance } from "./doge";
import { readSolanaTokenBalance } from "./solana";

type FetchLike = typeof fetch;

export async function readSky444tBalance(address: string, fetchImpl: FetchLike = fetch): Promise<number | null> {
  const clean = normalizeAddress(address);
  if (!isEvmAddress(clean)) return null;
  const rpc = String(process.env.ETH_RPC_URL || process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com").trim();
  const data = `0x70a08231000000000000000000000000${clean.slice(2).toLowerCase()}`;
  try {
    const response = await fetchImpl(rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_call",
        params: [{ to: SKY444T_TOKEN.contractAddress, data }, "latest"],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as { result?: string };
    if (!payload.result) return null;
    return Number(BigInt(payload.result)) / 1e18;
  } catch {
    return null;
  }
}

export async function readLinkedWalletBalances(input: {
  dogeAddress?: string | null;
  solanaAddress?: string | null;
  sky444tAddress?: string | null;
}) {
  const [doge, trump, sky444t] = await Promise.all([
    input.dogeAddress ? readDogeBalance(input.dogeAddress) : Promise.resolve(null),
    input.solanaAddress ? readSolanaTokenBalance(input.solanaAddress) : Promise.resolve(null),
    input.sky444tAddress ? readSky444tBalance(input.sky444tAddress) : Promise.resolve(null),
  ]);
  return { doge, trump, sky444t };
}
