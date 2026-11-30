import { ServerProblem } from '@/types';

export interface PredefinedSituation {
  id: string;
  label: string;
  severity: 'critical' | 'warning';
  service: string;
  filePath: string;
  metric: string;
  summary: string;
  cpuPercent: number;
  memoryPercent: number;
  p95LatencyMs: number;
  errorRatePercent: number;
}

export const DEFAULT_PREDEFINED_SITUATIONS: PredefinedSituation[] = [
  {
    id: 'INC-501',
    label: 'Redis Pool Exhaustion',
    severity: 'critical',
    service: 'redis-pool',
    filePath: 'src/cache/redisPool.ts',
    metric: '64/64 active connections',
    summary: 'ioredis connection pool saturated causing checkout rate-limiter timeouts.',
    cpuPercent: 86,
    memoryPercent: 88,
    p95LatencyMs: 790,
    errorRatePercent: 5.4,
  },
  {
    id: 'INC-502',
    label: 'Postgres Replica Lag',
    severity: 'critical',
    service: 'postgres-read-replica',
    filePath: 'src/db/readReplica.ts',
    metric: 'replication lag 4.8s',
    summary: 'Read replica lag causing stale inventory checks during checkout.',
    cpuPercent: 92,
    memoryPercent: 81,
    p95LatencyMs: 1120,
    errorRatePercent: 4.1,
  },
  {
    id: 'INC-503',
    label: 'Auth Cache Stampede',
    severity: 'critical',
    service: 'auth-gateway',
    filePath: 'src/auth/authCache.ts',
    metric: 'cache hit rate 18%',
    summary: 'Cold token cache triggered simultaneous JWT verification fallback to DB.',
    cpuPercent: 95,
    memoryPercent: 90,
    p95LatencyMs: 940,
    errorRatePercent: 7.2,
  },
  {
    id: 'INC-504',
    label: 'Stripe Webhook Backlog',
    severity: 'warning',
    service: 'payment-worker',
    filePath: 'src/payments/paymentWebhook.ts',
    metric: 'queue depth 1,840 jobs',
    summary: 'Synchronous webhook retries saturating payment worker heap.',
    cpuPercent: 74,
    memoryPercent: 93,
    p95LatencyMs: 580,
    errorRatePercent: 2.9,
  },
];

export function getPredefinedSituations(): PredefinedSituation[] {
  const raw = import.meta.env.VITE_PREDEFINED_SITUATIONS;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as PredefinedSituation[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // Fall back to default predefined situations if env JSON is malformed
    }
  }
  return DEFAULT_PREDEFINED_SITUATIONS;
}

export function situationToProblem(s: PredefinedSituation): ServerProblem {
  return {
    id: s.id,
    title: s.label,
    severity: s.severity,
    service: s.service,
    affectedNodeIds: ['mod-redis-pool', 'svc-api-gateway'],
    filePath: s.filePath,
    metric: s.metric,
    detectedAt: new Date().toISOString(),
    summary: s.summary,
    resolved: false,
  };
}
