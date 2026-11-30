import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  MemoryStick,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileTree } from '@/components/FileTree';
import { api } from '@/lib/api';
import { fallbackGraphifyData } from '@/lib/fallbackGraphify';
import {
  getPredefinedSituations,
  PredefinedSituation,
  situationToProblem,
} from '@/lib/predefinedSituations';
import { loadUploadedRepoGraph, REPO_UPDATED_EVENT } from '@/lib/repoGraphBuilder';
import { ServerProblem, StatusResponse } from '@/types';

interface ConnectionsStatusPageProps {
  onStatusChanged: () => void;
}

const FALLBACK_STATUS: StatusResponse = {
  connectedRepo: fallbackGraphifyData.repo,
  fileTree: fallbackGraphifyData.fileTree,
  activeCount: 2,
  condition: {
    environment: 'production',
    cluster: 'us-east-1a',
    repoName: fallbackGraphifyData.repo.repoName,
    branch: fallbackGraphifyData.repo.branch,
    uptime: '14d 06h 22m',
    cpuPercent: 78,
    memoryPercent: 84,
    p95LatencyMs: 640,
    errorRatePercent: 3.8,
    requestsPerSec: 1420,
    lastUpdated: new Date().toISOString(),
    services: [
      {
        name: 'api-gateway',
        status: 'degraded',
        latencyMs: 310,
        errorRate: '1.9%',
        cpuPercent: 72,
        memoryPercent: 68,
      },
      {
        name: 'redis-pool',
        status: 'critical',
        latencyMs: 890,
        errorRate: '6.4%',
        cpuPercent: 91,
        memoryPercent: 94,
      },
    ],
  },
  problems: [
    {
      id: 'INC-402',
      title: 'Redis Connection Pool Exhaustion',
      severity: 'critical',
      service: 'redis-pool',
      affectedNodeIds: ['mod-redis-pool', 'mod-rate-limiter', 'svc-api-gateway'],
      filePath: 'src/cache/redisPool.ts',
      metric: '64/64 active connections',
      detectedAt: new Date(Date.now() - 12 * 60_000).toISOString(),
      summary: 'ioredis connection pool saturated causing checkout rate-limiter timeouts.',
      resolved: false,
    },
    {
      id: 'INC-403',
      title: 'API Gateway P95 Latency Spike',
      severity: 'warning',
      service: 'api-gateway',
      affectedNodeIds: ['svc-api-gateway'],
      filePath: 'src/gateway/apiRouter.ts',
      metric: 'p95 640ms (threshold 300ms)',
      detectedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      summary: 'Elevated tail latency on /api/checkout due to upstream Redis lock contention.',
      resolved: false,
    },
  ],
};

function mergeUploadedRepo(status: StatusResponse): StatusResponse {
  const uploaded = loadUploadedRepoGraph();
  if (!uploaded) return status;
  return {
    ...status,
    connectedRepo: {
      ...status.connectedRepo,
      repoName: uploaded.repoName,
    },
    condition: {
      ...status.condition,
      repoName: uploaded.repoName,
    },
    fileTree: uploaded.fileTree,
  };
}

export function ConnectionsStatusPage({ onStatusChanged }: ConnectionsStatusPageProps) {
  const situations = getPredefinedSituations();
  const [data, setData] = useState<StatusResponse>(() => mergeUploadedRepo(FALLBACK_STATUS));
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [triggering, setTriggering] = useState(false);

  const applyPredefinedSituation = (situation: PredefinedSituation) => {
    const newProblem = situationToProblem(situation);
    setData((prev) => {
      const remaining = prev.problems.filter((p) => p.id !== newProblem.id);
      const nextProblems = [newProblem, ...remaining];
      return {
        ...prev,
        activeCount: nextProblems.filter((p) => !p.resolved).length,
        condition: {
          ...prev.condition,
          cpuPercent: situation.cpuPercent,
          memoryPercent: situation.memoryPercent,
          p95LatencyMs: situation.p95LatencyMs,
          errorRatePercent: situation.errorRatePercent,
          lastUpdated: new Date().toISOString(),
        },
        problems: nextProblems,
      };
    });
    onStatusChanged();
  };

  const loadStatus = async () => {
    try {
      const res = await api.getStatus();
      setData(mergeUploadedRepo(res));
    } catch {
      setData((prev) => mergeUploadedRepo(prev || FALLBACK_STATUS));
    }
  };

  useEffect(() => {
    void loadStatus();
    const handleRepoUpdate = () => {
      setData((prev) => mergeUploadedRepo(prev));
    };
    window.addEventListener(REPO_UPDATED_EVENT, handleRepoUpdate);
    return () => window.removeEventListener(REPO_UPDATED_EVENT, handleRepoUpdate);
  }, []);

  const handleTriggerAlert = async () => {
    setTriggering(true);
    try {
      await api.triggerAlert();
      await loadStatus();
      onStatusChanged();
    } catch {
      const simulated: ServerProblem = {
        id: `INC-${Math.floor(404 + Math.random() * 90)}`,
        title: 'Simulated Worker Memory Pressure',
        severity: 'critical',
        service: 'checkout-worker',
        affectedNodeIds: ['mod-redis-pool'],
        filePath: 'src/gateway/rateLimiter.ts',
        metric: 'heap 94% used',
        detectedAt: new Date().toISOString(),
        summary: 'Simulated alert triggered from Connection Status console.',
        resolved: false,
      };
      setData((prev) => ({
        ...prev,
        activeCount: prev.activeCount + 1,
        problems: [simulated, ...prev.problems],
      }));
      onStatusChanged();
    } finally {
      setTriggering(false);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await api.resolveAlert(id);
      await loadStatus();
      onStatusChanged();
    } catch {
      setData((prev) => {
        const nextProblems = prev.problems.map((p) =>
          p.id === id ? { ...p, resolved: true } : p
        );
        return {
          ...prev,
          activeCount: nextProblems.filter((p) => !p.resolved).length,
          problems: nextProblems,
        };
      });
      onStatusChanged();
    }
  };

  const activeProblems = data.problems.filter((p) => !p.resolved);

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel rounded-2xl px-5 py-3.5">
        <div>
          <h1 className="text-lg font-semibold text-foreground">
            Status and Health
          </h1>
          <p className="text-xs text-muted-foreground">
            {data.connectedRepo.repoName} ({data.connectedRepo.branch}) &bull;{' '}
            {data.condition.environment}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void loadStatus()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleTriggerAlert}
            disabled={triggering}
          >
            <Flame className="h-3.5 w-3.5" />
            {triggering ? 'Triggering...' : 'Trigger Simulated Alert'}
          </Button>
        </div>
      </div>

      {/* Predefined Incident Situations (configured via .env) */}
      <div className="flex flex-wrap items-center gap-2 glass-panel rounded-2xl px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground mr-1">
          Predefined Situations:
        </span>
        {situations.map((s) => (
          <Button
            key={s.id}
            size="sm"
            variant="outline"
            onClick={() => applyPredefinedSituation(s)}
            className="h-7 px-3 text-xs"
          >
            {s.id}: {s.label}
          </Button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Repo Tree */}
        <Card className="lg:col-span-4 flex flex-col overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle>Connected Repository</CardTitle>
            <CardDescription>{data.connectedRepo.serverUrl}</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto">
            <FileTree
              items={data.fileTree}
              selectedPath={selectedFile}
              onSelectFile={(item) => setSelectedFile(item.path)}
            />
          </CardContent>
        </Card>

        {/* Right Split: Condition + Problems */}
        <div className="lg:col-span-8 flex min-h-0 flex-col gap-4">
          {/* Condition */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    Condition
                  </CardTitle>
                  <CardDescription>
                    Cluster {data.condition.cluster} &bull; Uptime {data.condition.uptime}
                  </CardDescription>
                </div>
                <Badge variant={activeProblems.length > 0 ? 'warning' : 'success'}>
                  {activeProblems.length > 0 ? 'Degraded' : 'Nominal'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-white/60 p-4 border border-black/8 shadow-xs">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Cpu className="h-4 w-4" /> CPU
                  </div>
                  <p className="mt-2 text-2xl font-semibold">{data.condition.cpuPercent}%</p>
                </div>
                <div className="rounded-xl bg-white/60 p-4 border border-black/8 shadow-xs">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MemoryStick className="h-4 w-4" /> Memory
                  </div>
                  <p className="mt-2 text-2xl font-semibold">{data.condition.memoryPercent}%</p>
                </div>
                <div className="rounded-xl bg-white/60 p-4 border border-black/8 shadow-xs">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Gauge className="h-4 w-4" /> P95 Latency
                  </div>
                  <p className="mt-2 text-2xl font-semibold">{data.condition.p95LatencyMs}ms</p>
                </div>
                <div className="rounded-xl bg-white/60 p-4 border border-black/8 shadow-xs">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <AlertTriangle className="h-4 w-4" /> Error Rate
                  </div>
                  <p className="mt-2 text-2xl font-semibold">{data.condition.errorRatePercent}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Problems */}
          <Card className="flex flex-1 flex-col overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  Problems ({activeProblems.length} active)
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-2.5 overflow-hidden">
              {data.problems.map((problem) => (
                <div
                  key={problem.id}
                  className="rounded-xl bg-white/60 p-3.5 border border-black/8 shadow-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          problem.resolved
                            ? 'success'
                            : problem.severity === 'critical'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {problem.resolved ? 'resolved' : problem.severity}
                      </Badge>
                      <span className="text-sm font-semibold text-foreground">
                        {problem.id}: {problem.title}
                      </span>
                    </div>
                    {!problem.resolved && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleResolve(problem.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{problem.summary}</p>
                  <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-muted-foreground">
                    <span>File: {problem.filePath}</span>
                    <span>Metric: {problem.metric}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
