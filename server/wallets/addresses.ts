import { PublicKey } from "@solana/web3.js";
import { getAddress, isAddress } from "ethers";
import type { LinkableChain } from "@shared/wallets";

const DOGE_P2PKH = /^D[1-9A-HJ-NP-Za-km-z]{25,34}$/;
const DOGE_P2SH = /^[A9][1-9A-HJ-NP-Za-km-z]{25,34}$/;

export function normalizeEvmAddress(address: string): string {
  if (!isAddress(address)) throw new Error("Enter a valid Ethereum address.");
  return getAddress(address);
}

export function normalizeSolanaAddress(address: string): string {
  try {
    return new PublicKey(address).toBase58();
  } catch {
    throw new Error("Enter a valid Solana address.");
  }
}

export function normalizeDogeAddress(address: string): string {
  const trimmed = address.trim();
  if (!DOGE_P2PKH.test(trimmed) && !DOGE_P2SH.test(trimmed)) {
    throw new Error("Enter a valid Dogecoin address.");
  }
  return trimmed;
}

export function normalizeLinkedAddress(chain: LinkableChain, address: string): string {
  if (chain === "evm") return normalizeEvmAddress(address);
  if (chain === "solana") return normalizeSolanaAddress(address);
  return normalizeDogeAddress(address);
}
