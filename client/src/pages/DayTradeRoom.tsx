// @ts-nocheck
import { useState } from "react";
import { Card, IconTile } from "@/components/ui/sk";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TrendingUp, Volume2, Zap, Mic } from "lucide-react";

const SYMBOLS = ["BTC", "ETH", "DOGE", "SKY444", "TRUMP"];

export default function DayTradeRoom() {
  const [selectedSymbol, setSelectedSymbol] = useState("BTC");
  const [currentPrice, setCurrentPrice] = useState(45000);
  const [quantity, setQuantity] = useState(1);
  const [isVoiceOn, setIsVoiceOn] = useState(false);
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);

  // Local-only paper trades. Nothing is sent to a broker, wallet, or server.
  const handleOpenTrade = () => {
    if (!Number.isFinite(currentPrice) || currentPrice <= 0 || !Number.isFinite(quantity) || quantity <= 0) return;
    setTradeHistory((previous) => [{
      id: `${Date.now()}-${previous.length}`,
      symbol: selectedSymbol,
      entryPrice: currentPrice,
      quantity,
      profitLoss: 0,
      status: "open",
    }, ...previous]);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Paper Trading Lab</h1>
          <p className="text-muted-foreground">Simulation only. Sample prices and paper trades are not connected to live markets and do not move real funds.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trading Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Symbol Selector */}
            <Card className="p-6">
              <h2 className="text-xl font-bold mb-4">Select Trading Pair</h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {SYMBOLS.map(sym => (
                  <button
                    key={sym}
                    onClick={() => setSelectedSymbol(sym)}
                    className={`p-3 rounded-lg font-semibold transition-colors ${
                      selectedSymbol === sym
                        ? "bg-[var(--neon-cyan)] text-black"
                        : "bg-card border border-border hover:bg-secondary"
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </Card>

            {/* Price Input */}
            <Card className="p-6">
              <h2 className="text-xl font-bold mb-4">Paper Trade Simulation</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground">Sample Price ($) · simulation only</label>
                  <Input
                    type="number"
                    value={currentPrice}
                    onChange={e => setCurrentPrice(Number(e.target.value))}
                    className="mt-2"
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Quantity</label>
                  <Input
                    type="number"
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    className="mt-2"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  Total: ${(currentPrice * quantity).toLocaleString()}
                </div>
              </div>
            </Card>

            {/* AI Signals */}
            <Card className="p-6">
              <h2 className="text-xl font-bold mb-2">Signal Preview</h2>
              <p className="text-sm text-muted-foreground">No live market feed or validated signal provider is connected. AI trading signals are disabled; nothing here is investment advice.</p>
              <Button disabled className="w-full sk-gradient mt-4">
                <Zap className="w-4 h-4 mr-2" />Signal provider not connected
              </Button>
            </Card>

            {/* Trade Action */}
            <Card className="p-6">
              <Button
                onClick={handleOpenTrade}
                className="w-full bg-[var(--neon-green)] text-black hover:bg-[var(--neon-green)]/90 font-bold py-3"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Record Paper Trade
              </Button>
            </Card>
          </div>

          {/* Voice Partner Panel */}
          <div className="space-y-6">
            {/* AI Voice Partner */}
            <Card className="p-6 text-center">
              <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center transition-all ${
                isVoiceOn 
                  ? "bg-gradient-to-br from-[var(--neon-cyan)] to-[var(--neon-magenta)] animate-pulse"
                  : "bg-gradient-to-br from-[var(--neon-cyan)] to-[var(--neon-magenta)]"
              }`}>
                <Volume2 className="w-10 h-10 text-black" />
              </div>
              <h3 className="text-lg font-bold mb-2">AI Voice Partner</h3>
              <p className="text-sm text-muted-foreground mb-4">Local voice-control preview only. No market insights are being generated.</p>
              <Button
                onClick={() => setIsVoiceOn(!isVoiceOn)}
                variant={isVoiceOn ? "default" : "outline"}
                className="w-full"
              >
                <Mic className="w-4 h-4 mr-2" />
                {isVoiceOn ? "Voice: ON" : "Voice: OFF"}
              </Button>
              {isVoiceOn && (
                <p className="text-xs text-[var(--neon-cyan)] mt-3">Voice preview toggled on. No broker or trading tools are connected.</p>
              )}
            </Card>

            {/* Trade History */}
            <Card className="p-6">
              <h3 className="text-lg font-bold mb-4">Recent Trades</h3>
              {tradeHistory && tradeHistory.length > 0 ? (
                <div className="space-y-2">
                  {tradeHistory.slice(0, 5).map(trade => (
                    <div key={trade.id} className="p-2 bg-card border border-border rounded text-sm">
                      <div className="flex justify-between">
                        <span className="font-semibold">{trade.symbol} · {trade.quantity} @ ${trade.entryPrice.toLocaleString()}</span>
                        <span className={trade.profitLoss >= 0 ? "text-[var(--neon-green)]" : "text-red-500"}>
                          {trade.profitLoss >= 0 ? "+" : ""}{trade.profitLoss.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {trade.status === "open" ? "Paper position · local only" : "Paper position closed"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No paper trades yet. Record a local simulation above.</p>
              )}
            </Card>

            {/* Stats */}
            <Card className="p-6">
              <h3 className="text-lg font-bold mb-4">Quick Stats</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paper Trades:</span>
                  <span className="font-semibold">{tradeHistory?.length || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Realized results:</span>
                  <span className="font-semibold text-[var(--neon-green)]">
                    {tradeHistory && tradeHistory.length > 0
                      ? "Not calculated"
                      : "No trades"}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
