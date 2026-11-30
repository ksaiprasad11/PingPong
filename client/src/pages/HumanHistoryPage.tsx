import { useEffect, useState } from 'react';
import { MessageSquareCode, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { HumanHistoryItem } from '@/types';

const FALLBACK_HUMAN_HISTORY: HumanHistoryItem[] = [
  {
    id: 'hh-1',
    developer: 'Maya Lin',
    timestamp: new Date(Date.now() - 18 * 60_000).toISOString(),
    incidentId: 'INC-402',
    question: 'Why are checkout requests timing out in us-east-1a right now?',
    agentResponse:
      'Redis connection pool in src/cache/redisPool.ts is saturated at 64/64 active connections, blocking rateLimiter.ts and causing P95 latency to spike to 640ms on API Gateway.',
    decision: 'Increase max pool size to 128 and enable idle connection eviction.',
    relatedNodes: ['redisPool.ts', 'rateLimiter.ts', 'API Gateway'],
  },
  {
    id: 'hh-2',
    developer: 'Devon Patel',
    timestamp: new Date(Date.now() - 52 * 60_000).toISOString(),
    incidentId: 'INC-401',
    question: 'Did the latest deploy to paymentWebhook.ts introduce any circular dependencies?',
    agentResponse:
      'No circular imports detected in Graphify. However, paymentWebhook.ts now calls stripeRetryQueue.ts synchronously without a circuit breaker, which explains the worker queue backlog.',
    decision: 'Wrap Stripe webhook dispatch in an async queue with exponential backoff.',
    relatedNodes: ['paymentWebhook.ts', 'stripeRetryQueue.ts'],
  },
  {
    id: 'hh-3',
    developer: 'Elena Vance',
    timestamp: new Date(Date.now() - 3 * 3600_000).toISOString(),
    incidentId: 'INC-398',
    question: 'Which services are affected if we restart the primary auth-token cache?',
    agentResponse:
      'Graphify shows sessionMiddleware.ts and apiRouter.ts depend directly on authCache.ts. A cold restart will force ~1,400 req/s to fall back to Postgres read replicas.',
    decision: 'Perform a rolling warm-cache failover instead of a full flush.',
    relatedNodes: ['authCache.ts', 'sessionMiddleware.ts', 'apiRouter.ts'],
  },
  {
    id: 'hh-4',
    developer: 'Leo Kim',
    timestamp: new Date(Date.now() - 7 * 3600_000).toISOString(),
    question: 'Memory usage on checkout-worker-02 climbed to 84%. Is there a leak?',
    agentResponse:
      'Heap snapshots point to unclosed WebSocket listeners in telemetryStream.ts when clients disconnect abruptly during rolling updates.',
    decision: 'Add cleanup handler on socket close and deploy patch v2.14.3.',
    relatedNodes: ['telemetryStream.ts', 'checkout-worker'],
  },
];

export function HumanHistoryPage() {
  const [items, setItems] = useState<HumanHistoryItem[]>(FALLBACK_HUMAN_HISTORY);
  const [query, setQuery] = useState('');

  useEffect(() => {
    api
      .getHistory()
      .then((res) => {
        if (res.humanAgentHistory?.length) {
          setItems(res.humanAgentHistory);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = items.filter((item) =>
    `${item.developer} ${item.question} ${item.agentResponse} ${item.decision}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel rounded-2xl px-5 py-3.5">
        <div>
          <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <MessageSquareCode className="h-5 w-5 text-primary" />
            1. History with Agent and Human
          </h1>
          <p className="text-xs text-muted-foreground">
            Past troubleshooting conversations and engineering decisions
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search decisions or incidents..."
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {filtered.map((item) => (
          <Card key={item.id}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm">{item.developer}</CardTitle>
                <div className="flex items-center gap-2">
                  {item.incidentId && <Badge variant="outline">{item.incidentId}</Badge>}
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
              <CardDescription className="text-foreground/90 pt-1">
                Q: {item.question}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="rounded-xl bg-white/60 p-3 border border-black/8">
                <span className="font-semibold text-foreground">PingPong Agent: </span>
                <span className="text-foreground/90">{item.agentResponse}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-emerald-700">
                  <strong>Decision:</strong> {item.decision}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {item.relatedNodes.map((node) => (
                    <Badge key={node} variant="secondary" className="text-[10px]">
                      {node}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
