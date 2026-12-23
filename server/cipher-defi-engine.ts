/**
 * Quarantined unused Cipher DeFi seed catalog.
 * Production routers do not import this module.
 * Invented token prices, pools, farms, lending markets, treasury balances,
 * and simulated fills were removed so unused seed data cannot leak into a live path.
 */

export interface Token {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  chainId: number;
  logoURI?: string;
  price?: number;
  priceChange24h?: number;
  volume24h?: number;
  marketCap?: number;
  totalSupply?: number;
  circulatingSupply?: number;
  verified: boolean;
  tags: string[];
}

export interface LiquidityPool {
  id: string;
  address: string;
  token0: Token;
  token1: Token;
  reserve0: bigint;
  reserve1: bigint;
  totalLiquidity: number;
  volume24h: number;
  fees24h: number;
  apy: number;
  fee: number;
  protocol: "uniswap_v2" | "uniswap_v3" | "curve" | "balancer" | "skydex";
  createdAt: number;
  tvl: number;
  priceImpact?: number;
}

export interface YieldFarm {
  id: string;
  name: string;
  protocol: string;
  poolAddress: string;
  rewardToken: Token;
  stakedToken: Token;
  apy: number;
  tvl: number;
  rewardRate: number;
  totalStaked: bigint;
  startTime: number;
  endTime: number;
  multiplier: number;
  riskLevel: "low" | "medium" | "high" | "extreme";
  audited: boolean;
  tags: string[];
}

export interface LendingMarket {
  id: string;
  asset: Token;
  totalSupply: bigint;
  totalBorrow: bigint;
  supplyAPY: number;
  borrowAPY: number;
  utilizationRate: number;
  collateralFactor: number;
  liquidationThreshold: number;
  liquidationBonus: number;
  reserveFactor: number;
  protocol: "aave" | "compound" | "skylend";
  oracle: string;
  isActive: boolean;
  isFrozen: boolean;
}

export const SUPPORTED_CHAINS = {
  ETHEREUM: 1,
  BSC: 56,
  POLYGON: 137,
  ARBITRUM: 42161,
  OPTIMISM: 10,
  AVALANCHE: 43114,
  BASE: 8453,
} as const;

const unpublishedToken = (symbol: string, name: string): Token => ({
  symbol,
  name,
  address: "unpublished",
  decimals: 18,
  chainId: 1,
  price: 0,
  priceChange24h: 0,
  volume24h: 0,
  marketCap: 0,
  totalSupply: 0,
  circulatingSupply: 0,
  verified: false,
  tags: ["unpublished"],
});

export const SKY444_TOKEN: Token = unpublishedToken("SKY444", "SKYCOIN 4444");

export const SUPPORTED_TOKENS: Token[] = [SKY444_TOKEN];

export const YIELD_FARMS: YieldFarm[] = [];

export const LENDING_MARKETS: LendingMarket[] = [];

export class PriceFeedEngine {
  async getPrice(_symbol: string): Promise<number> {
    return 0;
  }

  async getPrices(symbols: string[]): Promise<Record<string, number>> {
    return Object.fromEntries(symbols.map((symbol) => [symbol, 0]));
  }

  async getHistoricalPrices(_symbol: string, _days: number): Promise<Array<{ time: number; price: number; volume: number }>> {
    return [];
  }
}

export class LiquidityPoolEngine {
  async getPools(): Promise<LiquidityPool[]> {
    return [];
  }

  async getPoolById(_id: string): Promise<LiquidityPool | null> {
    return null;
  }
}

export class CipherDeFiEngine {
  public readonly priceFeed = new PriceFeedEngine();
  public readonly liquidityPools = new LiquidityPoolEngine();

  async getMarketOverview() {
    return {
      status: "unpublished",
      totalTVL: 0,
      pools: 0,
      farms: 0,
      lendingMarkets: 0,
    };
  }

  async getTreasuryStats() {
    return {
      totalValue: 0,
      sky444Balance: 0,
      ethBalance: 0,
      usdcBalance: 0,
      monthlyRevenue: 0,
      monthlyBurn: 0,
    };
  }
}

export const cipherEngine = new CipherDeFiEngine();
