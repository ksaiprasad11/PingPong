import { GraphifyResponse } from '@/types';

export const fallbackGraphifyData: GraphifyResponse = {
  repo: {
    repoName: 'acme-cloud/checkout-api',
    serverUrl: 'wss://prod-us-east-1.acme.internal',
    branch: 'main',
    connectedAt: new Date().toISOString(),
    wisprFlowLinked: true,
  },
  fileTree: [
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
            { id: 'f1', name: 'apiRouter.ts', path: 'src/gateway/apiRouter.ts', type: 'file', status: 'degraded' },
            { id: 'f2', name: 'rateLimiter.ts', path: 'src/gateway/rateLimiter.ts', type: 'file', status: 'critical' },
          ],
        },
        {
          id: 'dir-cache',
          name: 'cache',
          path: 'src/cache',
          type: 'folder',
          children: [
            { id: 'f3', name: 'redisPool.ts', path: 'src/cache/redisPool.ts', type: 'file', status: 'critical' },
          ],
        },
      ],
    },
  ],
  nodes: [
    {
      id: 'svc-api-gateway',
      label: 'API Gateway',
      type: 'service',
      path: 'src/gateway/apiRouter.ts',
      group: 'gateway',
      summary: 'Ingress HTTP router handling TLS termination and checkout traffic.',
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
      id: 'mod-redis-pool',
      label: 'redisPool.ts',
      type: 'module',
      path: 'src/cache/redisPool.ts',
      group: 'cache',
      summary: 'Shared ioredis connection pool (max 64 connections).',
      x: 540,
      y: 120,
    },
  ],
  links: [
    { source: 'svc-api-gateway', target: 'mod-rate-limiter', relation: 'calls' },
    { source: 'mod-rate-limiter', target: 'mod-redis-pool', relation: 'depends_on' },
  ],
  impactedNodeIds: ['mod-redis-pool', 'mod-rate-limiter', 'svc-api-gateway'],
  incidentImpact: [
    {
      problemId: 'INC-402',
      title: 'Redis Connection Pool Exhaustion',
      severity: 'critical',
      affectedNodeIds: ['mod-redis-pool', 'mod-rate-limiter', 'svc-api-gateway'],
    },
  ],
};
