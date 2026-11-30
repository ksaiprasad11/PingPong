export type NodeType = 'service' | 'module' | 'file' | 'function';
export type EdgeRelation = 'imports' | 'calls' | 'depends_on';
export type ProblemSeverity = 'critical' | 'warning' | 'info';
export type TeamStatus = 'On-Call' | 'Online' | 'Investigating' | 'Offline';

export interface GraphNode {
  id: string;
  label: string;
  type: NodeType;
  path: string;
  group: string;
  summary: string;
  x?: number;
  y?: number;
}

export interface GraphLink {
  source: string;
  target: string;
  relation: EdgeRelation;
}

export interface FileTreeItem {
  id: string;
  name: string;
  path: string;
  type: 'folder' | 'file';
  status?: 'healthy' | 'degraded' | 'critical';
  children?: FileTreeItem[];
}

export interface ServerProblem {
  id: string;
  title: string;
  severity: ProblemSeverity;
  service: string;
  affectedNodeIds: string[];
  filePath: string;
  metric: string;
  detectedAt: string;
  summary: string;
  resolved: boolean;
}

export interface ServiceHealth {
  name: string;
  status: 'healthy' | 'degraded' | 'critical';
  latencyMs: number;
  errorRate: string;
  cpuPercent: number;
  memoryPercent: number;
}

export interface ServerCondition {
  environment: string;
  cluster: string;
  repoName: string;
  branch: string;
  uptime: string;
  cpuPercent: number;
  memoryPercent: number;
  p95LatencyMs: number;
  errorRatePercent: number;
  requestsPerSec: number;
  lastUpdated: string;
  services: ServiceHealth[];
}

export interface HumanHistoryItem {
  id: string;
  timestamp: string;
  developer: string;
  question: string;
  agentResponse: string;
  decision: string;
  relatedNodes: string[];
  incidentId?: string;
}

export interface WisprFlowHistoryItem {
  id: string;
  timestamp: string;
  type: 'spoken_alert' | 'voice_qa';
  speaker: string;
  alertTitle?: string;
  transcript: string;
  agentSpokenResponse: string;
  durationSec: number;
  severity?: ProblemSeverity;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  avatarInitials: string;
  status: TeamStatus;
  focus: string;
  isCurrentUser?: boolean;
}

export interface ConnectedRepo {
  repoName: string;
  serverUrl: string;
  branch: string;
  connectedAt: string;
  wisprFlowLinked: boolean;
}

const initialFileTree: FileTreeItem[] = [
  {
    id: 'dir-src',
    name: 'src',
    path: 'src',
    type: 'folder',
    children: [
      {
        id: 'dir-gateway',
        name: 'gateway',
        path: 'src/gateway',
        type: 'folder',
        children: [
          {
            id: 'file-api-router',
            name: 'apiRouter.ts',
            path: 'src/gateway/apiRouter.ts',
            type: 'file',
            status: 'degraded',
          },
          {
            id: 'file-rate-limiter',
            name: 'rateLimiter.ts',
            path: 'src/gateway/rateLimiter.ts',
            type: 'file',
            status: 'critical',
          },
        ],
      },
      {
        id: 'dir-services',
        name: 'services',
        path: 'src/services',
        type: 'folder',
        children: [
          {
            id: 'file-checkout',
            name: 'checkoutService.ts',
            path: 'src/services/checkoutService.ts',
            type: 'file',
            status: 'degraded',
          },
          {
            id: 'file-auth',
            name: 'authService.ts',
            path: 'src/services/authService.ts',
            type: 'file',
            status: 'healthy',
          },
          {
            id: 'file-inventory',
            name: 'inventorySync.ts',
            path: 'src/services/inventorySync.ts',
            type: 'file',
            status: 'healthy',
          },
        ],
      },
      {
        id: 'dir-cache',
        name: 'cache',
        path: 'src/cache',
        type: 'folder',
        children: [
          {
            id: 'file-redis-pool',
            name: 'redisPool.ts',
            path: 'src/cache/redisPool.ts',
            type: 'file',
            status: 'critical',
          },
        ],
      },
      {
        id: 'dir-webhooks',
        name: 'webhooks',
        path: 'src/webhooks',
        type: 'folder',
        children: [
          {
            id: 'file-stripe',
            name: 'stripeHandler.ts',
            path: 'src/webhooks/stripeHandler.ts',
            type: 'file',
            status: 'critical',
          },
        ],
      },
      {
        id: 'dir-db',
        name: 'db',
        path: 'src/db',
        type: 'folder',
        children: [
          {
            id: 'file-pg-client',
            name: 'postgresClient.ts',
            path: 'src/db/postgresClient.ts',
            type: 'file',
            status: 'healthy',
          },
        ],
      },
    ],
  },
];

const initialNodes: GraphNode[] = [
  {
    id: 'svc-api-gateway',
    label: 'API Gateway',
    type: 'service',
    path: 'src/gateway/apiRouter.ts',
    group: 'gateway',
    summary: 'Ingress HTTP router handling TLS termination, auth middleware, and checkout traffic.',
    x: 160,
    y: 120,
  },
  {
    id: 'mod-rate-limiter',
    label: 'rateLimiter.ts',
    type: 'module',
    path: 'src/gateway/rateLimiter.ts',
    group: 'gateway',
    summary: 'Sliding-window token bucket backed by Redis cluster.',
    x: 340,
    y: 80,
  },
  {
    id: 'svc-checkout',
    label: 'checkoutService.ts',
    type: 'service',
    path: 'src/services/checkoutService.ts',
    group: 'services',
    summary: 'Orchestrates cart validation, payment intent creation, and order persistence.',
    x: 340,
    y: 240,
  },
  {
    id: 'svc-auth',
    label: 'authService.ts',
    type: 'service',
    path: 'src/services/authService.ts',
    group: 'services',
    summary: 'JWT verification and session lookup service.',
    x: 160,
    y: 300,
  },
  {
    id: 'mod-redis-pool',
    label: 'redisPool.ts',
    type: 'module',
    path: 'src/cache/redisPool.ts',
    group: 'cache',
    summary: 'Shared ioredis connection pool (max 64 connections) used by rate limiter & sessions.',
    x: 540,
    y: 120,
  },
  {
    id: 'fn-acquire-conn',
    label: 'acquireConnection()',
    type: 'function',
    path: 'src/cache/redisPool.ts#L42',
    group: 'cache',
    summary: 'Blocks up to 2500ms waiting for an idle socket before throwing PoolExhaustedError.',
    x: 710,
    y: 90,
  },
  {
    id: 'file-stripe-handler',
    label: 'stripeHandler.ts',
    type: 'file',
    path: 'src/webhooks/stripeHandler.ts',
    group: 'webhooks',
    summary: 'Processes Stripe payment_intent.succeeded webhooks and triggers order fulfillment.',
    x: 540,
    y: 280,
  },
  {
    id: 'fn-verify-sig',
    label: 'verifyStripeSignature()',
    type: 'function',
    path: 'src/webhooks/stripeHandler.ts#L18',
    group: 'webhooks',
    summary: 'Validates webhook HMAC signature and enqueues idempotency key in Redis.',
    x: 720,
    y: 250,
  },
  {
    id: 'mod-pg-client',
    label: 'postgresClient.ts',
    type: 'module',
    path: 'src/db/postgresClient.ts',
    group: 'db',
    summary: 'Primary PostgreSQL read/write pool for orders and ledger entries.',
    x: 540,
    y: 410,
  },
  {
    id: 'svc-inventory',
    label: 'inventorySync.ts',
    type: 'service',
    path: 'src/services/inventorySync.ts',
    group: 'services',
    summary: 'Reserves SKU stock and emits warehouse fulfillment events.',
    x: 340,
    y: 400,
  },
];

const initialLinks: GraphLink[] = [
  { source: 'svc-api-gateway', target: 'mod-rate-limiter', relation: 'calls' },
  { source: 'svc-api-gateway', target: 'svc-checkout', relation: 'calls' },
  { source: 'svc-api-gateway', target: 'svc-auth', relation: 'imports' },
  { source: 'mod-rate-limiter', target: 'mod-redis-pool', relation: 'depends_on' },
  { source: 'svc-auth', target: 'mod-redis-pool', relation: 'depends_on' },
  { source: 'mod-redis-pool', target: 'fn-acquire-conn', relation: 'calls' },
  { source: 'svc-checkout', target: 'file-stripe-handler', relation: 'calls' },
  { source: 'svc-checkout', target: 'mod-pg-client', relation: 'depends_on' },
  { source: 'svc-checkout', target: 'svc-inventory', relation: 'calls' },
  { source: 'file-stripe-handler', target: 'fn-verify-sig', relation: 'calls' },
  { source: 'fn-verify-sig', target: 'mod-redis-pool', relation: 'depends_on' },
  { source: 'file-stripe-handler', target: 'mod-pg-client', relation: 'imports' },
  { source: 'svc-inventory', target: 'mod-pg-client', relation: 'depends_on' },
];

export const store = {
  connectedRepo: {
    repoName: 'acme-cloud/checkout-api',
    serverUrl: 'wss://prod-us-east-1.acme.internal',
    branch: 'main',
    connectedAt: new Date(Date.now() - 1000 * 60 * 145).toISOString(),
    wisprFlowLinked: true,
  } as ConnectedRepo,

  fileTree: initialFileTree,
  graphNodes: initialNodes,
  graphLinks: initialLinks,

  condition: {
    environment: 'production-us-east-1',
    cluster: 'eks-core-02',
    repoName: 'acme-cloud/checkout-api',
    branch: 'main',
    uptime: '99.94%',
    cpuPercent: 78,
    memoryPercent: 82,
    p95LatencyMs: 640,
    errorRatePercent: 4.2,
    requestsPerSec: 1840,
    lastUpdated: new Date().toISOString(),
    services: [
      {
        name: 'api-gateway',
        status: 'degraded',
        latencyMs: 410,
        errorRate: '2.4%',
        cpuPercent: 74,
        memoryPercent: 68,
      },
      {
        name: 'checkout-service',
        status: 'degraded',
        latencyMs: 640,
        errorRate: '4.2%',
        cpuPercent: 81,
        memoryPercent: 79,
      },
      {
        name: 'redis-session-cache',
        status: 'critical',
        latencyMs: 2490,
        errorRate: '11.8%',
        cpuPercent: 94,
        memoryPercent: 91,
      },
      {
        name: 'postgres-orders-db',
        status: 'healthy',
        latencyMs: 18,
        errorRate: '0.02%',
        cpuPercent: 42,
        memoryPercent: 61,
      },
    ],
  } as ServerCondition,

  problems: [
    {
      id: 'INC-402',
      title: 'Redis Connection Pool Exhaustion',
      severity: 'critical',
      service: 'redis-session-cache',
      affectedNodeIds: ['mod-redis-pool', 'fn-acquire-conn', 'mod-rate-limiter', 'svc-api-gateway'],
      filePath: 'src/cache/redisPool.ts',
      metric: '64 / 64 active sockets (wait queue: 189)',
      detectedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
      summary:
        'acquireConnection() is timing out after 2500ms under burst load, causing rateLimiter.ts and checkoutService.ts to return 503.',
      resolved: false,
    },
    {
      id: 'INC-403',
      title: 'Stripe Webhook Idempotency Lock Contention',
      severity: 'warning',
      service: 'checkout-service',
      affectedNodeIds: ['file-stripe-handler', 'fn-verify-sig', 'svc-checkout'],
      filePath: 'src/webhooks/stripeHandler.ts',
      metric: '420ms lock wait / 14% retry rate',
      detectedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
      summary:
        'verifyStripeSignature() is stalling on Redis SETNX idempotency checks, triggering duplicate Stripe webhook retries.',
      resolved: false,
    },
  ] as ServerProblem[],

  humanAgentHistory: [
    {
      id: 'hh-1',
      timestamp: new Date(Date.now() - 1000 * 60 * 52).toISOString(),
      developer: 'Maya Lin (SRE Lead)',
      question: 'Why did p95 latency jump right after deploy v2.18.4?',
      agentResponse:
        'Graphify trace shows rateLimiter.ts now invokes redisPool.acquireConnection() twice per request when burst-cache is cold. Increasing pool max from 32 to 64 or bypassing secondary check restores baseline.',
      decision: 'Rolled out hotfix config REDIS_POOL_MAX=64 and added circuit-breaker fallback.',
      relatedNodes: ['mod-rate-limiter', 'mod-redis-pool', 'fn-acquire-conn'],
      incidentId: 'INC-399',
    },
    {
      id: 'hh-2',
      timestamp: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
      developer: 'Devon Brooks (Backend)',
      question: 'Is postgresClient.ts impacted if Stripe webhook retries spike?',
      agentResponse:
        'postgresClient.ts is healthy at 18ms latency. Contention is isolated upstream in stripeHandler.ts -> verifyStripeSignature() before DB writes occur.',
      decision: 'Kept primary DB pool untouched; enabled webhook jitter backoff.',
      relatedNodes: ['file-stripe-handler', 'fn-verify-sig', 'mod-pg-client'],
      incidentId: 'INC-395',
    },
  ] as HumanHistoryItem[],

  wisprFlowHistory: [
    {
      id: 'wf-1',
      timestamp: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
      type: 'spoken_alert',
      speaker: 'PingPong Voice Alert',
      alertTitle: 'INC-402: Redis Connection Pool Exhaustion',
      transcript: '[Automated Alert Broadcast -> Wispr Flow]',
      agentSpokenResponse:
        'Heads up. Production Redis pool in redisPool.ts is saturated at 64 of 64 sockets. Rate limiter and checkout are seeing 503s.',
      durationSec: 6,
      severity: 'critical',
    },
    {
      id: 'wf-2',
      timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
      type: 'voice_qa',
      speaker: 'Maya Lin (via Wispr Flow)',
      transcript: 'What is the fastest mitigation for the Redis pool right now?',
      agentSpokenResponse:
        'Fail open on rateLimiter.ts for authenticated sessions and flush idle webhook locks in stripeHandler.ts. Postgres is completely healthy.',
      durationSec: 9,
    },
    {
      id: 'wf-3',
      timestamp: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
      type: 'voice_qa',
      speaker: 'Devon Brooks (via Wispr Flow)',
      transcript: 'Which downstream services depend on redisPool.ts?',
      agentSpokenResponse:
        'Three components depend on redisPool.ts: rateLimiter.ts, authService.ts, and verifyStripeSignature in stripeHandler.ts.',
      durationSec: 7,
    },
  ] as WisprFlowHistoryItem[],

  team: [
    {
      id: 'tm-1',
      name: 'Maya Lin',
      role: 'Founding SRE / On-Call Lead',
      email: 'maya@acme.dev',
      avatarInitials: 'ML',
      status: 'On-Call',
      focus: 'Mitigating INC-402 Redis Pool Exhaustion',
      isCurrentUser: true,
    },
    {
      id: 'tm-2',
      name: 'Devon Brooks',
      role: 'Staff Backend Engineer',
      email: 'devon@acme.dev',
      avatarInitials: 'DB',
      status: 'Investigating',
      focus: 'Auditing stripeHandler.ts idempotency locks',
    },
    {
      id: 'tm-3',
      name: 'Aria Patel',
      role: 'Platform & Infra',
      email: 'aria@acme.dev',
      avatarInitials: 'AP',
      status: 'Online',
      focus: 'Monitoring EKS autoscaler & Redis memory',
    },
    {
      id: 'tm-4',
      name: 'Leo Vance',
      role: 'Frontend & DX',
      email: 'leo@acme.dev',
      avatarInitials: 'LV',
      status: 'Offline',
      focus: 'Off-shift (back at 09:00 UTC)',
    },
  ] as TeamMember[],
};

const simulatedAlerts = [
  {
    title: 'Checkout API 502 Spike on /v1/orders',
    severity: 'critical' as ProblemSeverity,
    service: 'checkout-service',
    affectedNodeIds: ['svc-checkout', 'svc-api-gateway', 'svc-inventory'],
    filePath: 'src/services/checkoutService.ts',
    metric: '502 rate: 9.6% (threshold: 1.0%)',
    summary:
      'checkoutService.ts is dropping upstream connections to inventorySync.ts due to event-loop lag.',
  },
  {
    title: 'Auth JWT Cache Miss Storm',
    severity: 'warning' as ProblemSeverity,
    service: 'api-gateway',
    affectedNodeIds: ['svc-auth', 'mod-redis-pool', 'svc-api-gateway'],
    filePath: 'src/services/authService.ts',
    metric: 'Cache hit ratio dropped to 34%',
    summary:
      'authService.ts is falling back to synchronous token verification, adding 180ms to gateway p95.',
  },
  {
    title: 'Postgres Connection Queue Warning',
    severity: 'warning' as ProblemSeverity,
    service: 'postgres-orders-db',
    affectedNodeIds: ['mod-pg-client', 'svc-checkout', 'svc-inventory'],
    filePath: 'src/db/postgresClient.ts',
    metric: '44 / 50 connections active',
    summary:
      'postgresClient.ts is nearing max pool capacity as retry storms flush through checkout.',
  },
];

let alertSeq = 404;

export function triggerSimulatedAlert() {
  const template = simulatedAlerts[alertSeq % simulatedAlerts.length];
  const newProblem: ServerProblem = {
    id: `INC-${alertSeq++}`,
    title: template.title,
    severity: template.severity,
    service: template.service,
    affectedNodeIds: template.affectedNodeIds,
    filePath: template.filePath,
    metric: template.metric,
    detectedAt: new Date().toISOString(),
    summary: template.summary,
    resolved: false,
  };

  store.problems.unshift(newProblem);
  store.condition.cpuPercent = Math.min(98, store.condition.cpuPercent + 6);
  store.condition.p95LatencyMs = Math.min(2800, store.condition.p95LatencyMs + 190);
  store.condition.errorRatePercent = Number(
    Math.min(18.5, store.condition.errorRatePercent + 1.8).toFixed(1)
  );
  store.condition.lastUpdated = new Date().toISOString();

  const targetService = store.condition.services.find((s) => s.name === template.service);
  if (targetService) {
    targetService.status = template.severity === 'critical' ? 'critical' : 'degraded';
    targetService.latencyMs += 240;
  }

  const spokenText = `Alert ${newProblem.id}: ${newProblem.title} in ${newProblem.filePath}. ${newProblem.summary}`;
  store.wisprFlowHistory.unshift({
    id: `wf-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: 'spoken_alert',
    speaker: 'PingPong Voice Alert',
    alertTitle: `${newProblem.id}: ${newProblem.title}`,
    transcript: '[Automated Alert Broadcast -> Wispr Flow]',
    agentSpokenResponse: spokenText,
    durationSec: 7,
    severity: newProblem.severity,
  });

  return newProblem;
}
