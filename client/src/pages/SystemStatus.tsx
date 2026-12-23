import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Activity, Database, Server, Cpu, MemoryStick, Clock, RefreshCw,
  CheckCircle, AlertTriangle, XCircle, Wifi, Shield, Zap, Globe
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { EmptyState } from "@/components/EmptyState";
import { PageSkeleton } from "@/components/PageSkeleton";

interface HealthData {
  status: "ok" | "degraded" | "down";
  timestamp: string;
  uptime: number;
  environment: string;
  financialFeaturesEnabled?: boolean;
  pgpRegistrationEnabled?: boolean;
  services: {
    database: { status: string; latencyMs: number };
    server: { status: string; memoryMB: number; rssMB: number };
  };
}

interface ProbeState {
  live: string;
  ready: string;
}

interface HistoryPoint {
  time: string;
  latency: number;
  memory: number;
  status: number;
}

const StatusIcon = ({ status }: { status: string }) => {
  if (status === "ok" || status === "healthy") return <CheckCircle className="w-5 h-5 text-green-400" />;
  if (status === "degraded") return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
  return <XCircle className="w-5 h-5 text-red-400" />;
};

const StatusBadge = ({ status }: { status: string }) => {
  const color = status === "ok" || status === "healthy" ? "bg-green-500/20 text-green-400 border-green-500/30"
    : status === "degraded" ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
    : "bg-red-500/20 text-red-400 border-red-500/30";
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${status === "ok" || status === "healthy" ? "bg-green-400 animate-pulse" : status === "degraded" ? "bg-yellow-400" : "bg-red-400"}`} />
    {status.toUpperCase()}
  </span>;
};

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export default function SystemStatus() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [probes, setProbes] = useState<ProbeState>({ live: "unknown", ready: "unknown" });
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchStatus = useCallback(async () => {
    try {
      const [healthRes, liveRes, readyRes] = await Promise.all([
        fetch("/api/health"),
        fetch("/api/live"),
        fetch("/api/ready"),
      ]);
      if (!healthRes.ok) throw new Error("Health endpoint returned an error");
      const healthData: HealthData = await healthRes.json();
      const liveJson = liveRes.ok ? await liveRes.json() : null;
      const readyJson = readyRes.ok ? await readyRes.json() : null;
      setProbes({
        live: liveJson?.status === "live" ? "live" : "unavailable",
        ready: readyJson?.status === "ready" ? "ready" : "unavailable",
      });
      setHealth(healthData);
      setError(null);
      setLastUpdated(new Date());
      // Add to history (keep last 20 points)
      setHistory(prev => {
        const point: HistoryPoint = {
          time: new Date().toLocaleTimeString(),
          latency: healthData.services.database.latencyMs,
          memory: healthData.services.server.memoryMB,
          status: healthData.status === "ok" ? 1 : 0,
        };
        return [...prev.slice(-19), point];
      });
    } catch {
      setHealth(prev => prev ? { ...prev, status: "down" } : null);
      setError("System status could not be loaded. Retry to check the process again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchStatus, 15_000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchStatus]);

  const services = [
    { name: "API Server", icon: <Server className="w-4 h-4" />, status: health?.services.server.status || "unknown", detail: health ? `Heap ${health.services.server.memoryMB} MB` : "Health unavailable" },
    { name: "Database", icon: <Database className="w-4 h-4" />, status: health?.services.database.status || "unknown", detail: `${health?.services.database.latencyMs || 0}ms latency` },
    { name: "tRPC Layer", icon: <Zap className="w-4 h-4" />, status: health?.status === "ok" ? "healthy" : "unknown", detail: "Checked only through /api/health" },
    { name: "Auth System", icon: <Shield className="w-4 h-4" />, status: "unknown", detail: "Not independently verified" },
    { name: "Storage", icon: <Globe className="w-4 h-4" />, status: "unknown", detail: "Not independently verified" },
    { name: "Rate Limiter", icon: <Activity className="w-4 h-4" />, status: "unknown", detail: "Configured in process; not probed here" },
  ];

  const heapUsed = health?.services.server.memoryMB ?? 0;
  const rssUsed = health?.services.server.rssMB ?? 0;
  const memPercent = rssUsed > 0 ? Math.min(100, Math.round((heapUsed / rssUsed) * 100)) : 0;

  return (
    <div className="mx-auto max-w-6xl overflow-x-hidden px-4 py-6 sm:py-8 space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              System Status
            </h1>
            <p className="text-muted-foreground mt-1">
              Process health from /api/health, /api/live, and /api/ready. This is not an independent monitoring certification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-muted-foreground">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={autoRefresh ? "border-green-500/50 text-green-400" : ""}
            >
              <Wifi className="w-3 h-3 mr-1" />
              {autoRefresh ? "Auto-refresh" : "Paused"}
            </Button>
            <Button variant="outline" size="sm" onClick={fetchStatus} disabled={loading}>
              <RefreshCw className={`w-3 h-3 mr-1 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {loading && !health && <PageSkeleton rows={4} />}

        {error && !health && (
          <EmptyState
            icon={AlertTriangle}
            title="Status unavailable"
            description={error ?? "System status could not be loaded."}
            actionLabel="Retry"
            onAction={() => { void fetchStatus(); }}
          />
        )}

        {/* Overall Status Banner */}
        {health && (
        <>
        <Card className={`border-2 ${health?.status === "ok" ? "border-green-500/30 bg-green-500/5" : health?.status === "degraded" ? "border-yellow-500/30 bg-yellow-500/5" : "border-red-500/30 bg-red-500/5"}`}>
          <CardContent className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <StatusIcon status={health?.status || "unknown"} />
              <div>
                <div className="font-semibold text-lg">
                  {health?.status === "ok" ? "Process responding" : health?.status === "degraded" ? "Degraded — some services unavailable" : loading ? "Checking..." : "Monitoring Not Connected"}
                </div>
                <div className="text-sm text-muted-foreground">
                  Environment: {health?.environment || "—"} · Uptime: {health ? formatUptime(health.uptime) : "—"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  /api/live: {probes.live} · /api/ready: {probes.ready} · financial features: {health?.financialFeaturesEnabled === false ? "disabled" : "unknown"} · PGP registration: {health?.pgpRegistrationEnabled === false ? "disabled" : "unknown"}
                </div>
              </div>
            </div>
            <StatusBadge status={health?.status || "unknown"} />
          </CardContent>
        </Card>

        {/* Service Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {services.map((svc) => (
            <Card key={svc.name} className="border border-border/50 hover:border-purple-500/30 transition-colors">
              <CardContent className="py-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm font-medium min-w-0">
                    <span className="text-muted-foreground">{svc.icon}</span>
                    <span className="truncate">{svc.name}</span>
                  </div>
                  <StatusBadge status={svc.status} />
                </div>
                <div className="text-xs text-muted-foreground">{svc.detail}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Memory */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <MemoryStick className="w-4 h-4 text-purple-400" />
                Memory Usage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-400">
                {heapUsed} <span className="text-sm font-normal text-muted-foreground">MB</span>
              </div>
              <Progress value={memPercent} className="mt-2 h-1.5" />
              <div className="text-xs text-muted-foreground mt-1">
                Heap {heapUsed}MB · RSS {rssUsed}MB from /api/health
              </div>
            </CardContent>
          </Card>

          {/* DB Latency */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Database className="w-4 h-4 text-cyan-400" />
                DB Latency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-cyan-400">
                {health?.services.database.latencyMs || 0} <span className="text-sm font-normal text-muted-foreground">ms</span>
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                Status: <span className={health?.services.database.status === "healthy" ? "text-green-400" : "text-yellow-400"}>
                  {health?.services.database.status || "unknown"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Uptime */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-green-400" />
                Server Uptime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">
                {health ? formatUptime(health.uptime) : "—"}
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                Public health only; process metrics require admin
              </div>
            </CardContent>
          </Card>
        </div>

        {/* History Charts */}
        {history.length > 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Database className="w-4 h-4 text-cyan-400" />
                  DB Latency History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={120}>
                  <AreaChart data={history}>
                    <defs>
                      <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: "#888" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#888" }} unit="ms" />
                    <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, fontSize: 12 }} />
                    <Area type="monotone" dataKey="latency" stroke="#06b6d4" fill="url(#latencyGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MemoryStick className="w-4 h-4 text-purple-400" />
                  Memory History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={120}>
                  <AreaChart data={history}>
                    <defs>
                      <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: "#888" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#888" }} unit="MB" />
                    <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, fontSize: 12 }} />
                    <Area type="monotone" dataKey="memory" stroke="#a855f7" fill="url(#memGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Infrastructure Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Cpu className="w-4 h-4 text-orange-400" />
              Infrastructure Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              {[
                { label: "Security headers", value: "Expected in process; not independently probed", color: "text-slate-300" },
                { label: "Compression", value: "Expected in process; not independently probed", color: "text-slate-300" },
                { label: "Rate limiting", value: "Configured in process; not probed here", color: "text-slate-300" },
                { label: "Liveness probe", value: probes.live, color: probes.live === "live" ? "text-green-400" : "text-yellow-400" },
                { label: "Readiness probe", value: probes.ready, color: probes.ready === "ready" ? "text-green-400" : "text-yellow-400" },
                { label: "Financial features", value: health?.financialFeaturesEnabled === false ? "Disabled" : "Unknown", color: "text-slate-300" },
                { label: "PGP registration", value: health?.pgpRegistrationEnabled === false ? "Disabled" : "Unknown", color: "text-slate-300" },
                { label: "External monitor", value: "Not connected", color: "text-slate-300" },
              ].map(item => (
                <div key={item.label} className="space-y-1">
                  <div className="text-muted-foreground text-xs">{item.label}</div>
                  <div className={`font-medium ${item.color}`}>{item.value}</div>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="flex flex-wrap gap-2">
              {["helmet", "compression", "express-rate-limit", "morgan", "tRPC v11", "Drizzle ORM", "JWT Auth"].map(pkg => (
                <Badge key={pkg} variant="outline" className="text-xs border-purple-500/30 text-purple-300">
                  {pkg}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
        </>
        )}
    </div>
  );
}
