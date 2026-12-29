import { isDogeAddress, normalizeAddress } from "./addresses";

export type DogeIncomingTx = {
  txid: string;
  amount: number;
  confirmations: number;
};

type FetchLike = typeof fetch;

async function readJson(url: string, fetchImpl: FetchLike) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`DOGE explorer HTTP ${response.status}`);
  }
  return response.json();
}

export async function readDogeBalance(address: string, fetchImpl: FetchLike = fetch): Promise<number | null> {
  const clean = normalizeAddress(address);
  if (!isDogeAddress(clean)) return null;
  try {
    const data = await readJson(`https://dogechain.info/api/v1/address/balance/${clean}`, fetchImpl) as {
      success?: number;
      balance?: string | number;
    };
    const balance = Number(data.balance);
    return Number.isFinite(balance) ? balance : null;
  } catch {
    try {
      const data = await readJson(`https://api.blockcypher.com/v1/doge/main/addrs/${clean}/balance`, fetchImpl) as {
        balance?: number;
      };
      return typeof data.balance === "number" ? data.balance / 1e8 : null;
    } catch {
      return null;
    }
  }
}

export async function listDogeIncoming(address: string, fetchImpl: FetchLike = fetch): Promise<DogeIncomingTx[]> {
  const clean = normalizeAddress(address);
  if (!isDogeAddress(clean)) return [];
  try {
    const data = await readJson(`https://api.blockcypher.com/v1/doge/main/addrs/${clean}?unspentOnly=false&limit=50`, fetchImpl) as {
      txrefs?: Array<{ tx_hash: string; value: number; confirmations: number; tx_output_n?: number; tx_input_n?: number }>;
      unconfirmed_txrefs?: Array<{ tx_hash: string; value: number; confirmations: number; tx_output_n?: number; tx_input_n?: number }>;
    };
    const rows = [...(data.txrefs ?? []), ...(data.unconfirmed_txrefs ?? [])];
    return rows
      .filter((row) => row.tx_input_n === undefined || row.tx_input_n < 0)
      .map((row) => ({
        txid: row.tx_hash,
        amount: row.value / 1e8,
        confirmations: row.confirmations ?? 0,
      }));
  } catch {
    try {
      const data = await readJson(`https://dogechain.info/api/v1/address/transactions/${clean}`, fetchImpl) as {
        transactions?: string[];
      };
      const hashes = (data.transactions ?? []).slice(0, 12);
      const found: DogeIncomingTx[] = [];
      for (const txid of hashes) {
        const tx = await readJson(`https://dogechain.info/api/v1/transaction/${txid}`, fetchImpl) as {
          transaction?: {
            outputs?: Array<{ value: string; address?: string }>;
            confirmations?: number;
          };
        };
        const amount = (tx.transaction?.outputs ?? [])
          .filter((output) => output.address === clean)
          .reduce((sum, output) => sum + Number(output.value || 0), 0);
        if (amount > 0) {
          found.push({
            txid,
            amount,
            confirmations: tx.transaction?.confirmations ?? 0,
          });
        }
      }
      return found;
    } catch {
      return [];
    }
  }
}
