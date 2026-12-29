import { useLocation } from "wouter";
import { PriceTicker } from "@/components/PriceTicker";

const MARKET_PATHS = [
  "/wallet",
  "/crypto",
  "/crypto-hub",
  "/crypto-center",
  "/trump-mining",
  "/day-trade",
  "/trading",
  "/mining",
  "/staking",
  "/token-swap",
  "/defi",
  "/nft-gallery",
  "/farming",
  "/marketplace",
  "/token-metrics",
  "/crypto-mine",
  "/multi-crypto-mine",
  "/yield-farming",
];

export function MarketDataNotice() {
  const [location] = useLocation();
  const show = location !== "/trading/integrations" && MARKET_PATHS.some(path => location === path || location.startsWith(`${path}/`));
  if (!show) return null;
  return <PriceTicker />;
}
