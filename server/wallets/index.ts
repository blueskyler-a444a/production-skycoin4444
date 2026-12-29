/**
 * Reusable wallet-link and balance module.
 * Sprint 97 (TRUMP/DOGE hub) should import from here instead of duplicating RPC or signature code.
 */
export {
  normalizeDogeAddress,
  normalizeEvmAddress,
  normalizeLinkedAddress,
  normalizeSolanaAddress,
} from "./addresses";
export {
  clearBalanceCacheForTests,
  findDogeSelfTransfer,
  readDogeBalance,
  readLinkedBalances,
  readSky444tBalance,
  readTrumpBalance,
} from "./balances";
export { completeWalletLink, listLinkedWallets, startWalletLink, unlinkWallet } from "./linking";
export {
  decodeSignatureBytes,
  dogecoinMessageHash,
  verifyDogeSignedMessage,
  verifyEvmPersonalSign,
  verifySolanaSignMessage,
} from "./signatures";
export {
  findWalletOwner,
  issueWalletChallenge,
  rememberBalanceCache,
  resetWalletMemoryForTests,
  saveLinkedWallet,
} from "./store";
export { fetchWithTimeout, rpcJson } from "./timeout";
