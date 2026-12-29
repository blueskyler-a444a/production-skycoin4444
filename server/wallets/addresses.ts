const DOGE_ADDRESS = /^[DA9][1-9A-HJ-NP-Za-km-z]{25,34}$/;
const SOL_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/;

export function normalizeAddress(value: string | null | undefined): string {
  return String(value ?? "").trim();
}

export function isDogeAddress(value: string | null | undefined): boolean {
  return DOGE_ADDRESS.test(normalizeAddress(value));
}

export function isSolanaAddress(value: string | null | undefined): boolean {
  return SOL_ADDRESS.test(normalizeAddress(value));
}

export function isEvmAddress(value: string | null | undefined): boolean {
  return EVM_ADDRESS.test(normalizeAddress(value));
}

export function dogeReceiveAddress(env: NodeJS.ProcessEnv = process.env): string | null {
  const value = normalizeAddress(env.DOGE_RECEIVE_ADDRESS);
  return isDogeAddress(value) ? value : null;
}

export function trumpSolReceiveAddress(env: NodeJS.ProcessEnv = process.env): string | null {
  const value = normalizeAddress(env.TRUMP_SOL_RECEIVE_ADDRESS);
  return isSolanaAddress(value) ? value : null;
}

export function memeReceiveAddress(coin: "doge" | "trump", env: NodeJS.ProcessEnv = process.env): string | null {
  return coin === "doge" ? dogeReceiveAddress(env) : trumpSolReceiveAddress(env);
}

export function memeReceiveConfigured(env: NodeJS.ProcessEnv = process.env) {
  return {
    doge: Boolean(dogeReceiveAddress(env)),
    trump: Boolean(trumpSolReceiveAddress(env)),
    dogeEnv: "DOGE_RECEIVE_ADDRESS",
    trumpEnv: "TRUMP_SOL_RECEIVE_ADDRESS",
  };
}
