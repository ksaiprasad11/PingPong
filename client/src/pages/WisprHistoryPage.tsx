import { useEffect, useState } from 'react';
import { AudioLines, Mic, Volume2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { WisprFlowHistoryItem } from '@/types';

const FALLBACK_WISPR_HISTORY: WisprFlowHistoryItem[] = [
  {
    id: 'wf-1',
    type: 'spoken_alert',
    speaker: 'PingPong Voice Alert',
    timestamp: new Date(Date.now() - 10 * 60_000).toISOString(),
    alertTitle: 'CRITICAL: INC-402 Redis Connection Pool Exhaustion',
    severity: 'critical',
    transcript:
      'Automated telemetry trigger: redis-pool hit 64 of 64 connections in us-east-1a.',
    agentSpokenResponse:
      'Heads up Maya, Redis pool exhaustion detected in redisPool.ts. Rate limiter requests are queuing and P95 latency is up to 640 milliseconds.',
    durationSec: 8,
  },
  {
    id: 'wf-2',
    type: 'voice_qa',
    speaker: 'Maya Lin (via Wispr Flow)',
    timestamp: new Date(Date.now() - 8 * 60_000).toISOString(),
    transcript:
      'Hey PingPong, what is the fastest mitigation for INC-402 without dropping checkout traffic?',
    agentSpokenResponse:
      'Scale the Redis pool limit from 64 to 128 in redisPool.ts and enable connection timeout at 250 milliseconds. That clears the rateLimiter backlog immediately.',
    durationSec: 11,
  },
  {
    id: 'wf-3',
    type: 'voice_qa',
    speaker: 'Devon Patel (via Wispr Flow)',
    timestamp: new Date(Date.now() - 45 * 60_000).toISOString(),
    transcript:
      'Which downstream endpoints are impacted if rateLimiter throws a 503?',
    agentSpokenResponse:
      'Only POST /api/checkout and POST /api/payment-intent are gated by rateLimiter.ts. Health checks and read-only catalog routes remain unaffected.',
    durationSec: 9,
  },
  {
    id: 'wf-4',
    type: 'spoken_alert',
    speaker: 'PingPong Voice Alert',
    timestamp: new Date(Date.now() - 2 * 3600_000).toISOString(),
    alertTitle: 'WARNING: INC-403 API Gateway P95 Latency Spike',
    severity: 'warning',
    transcript:
      'P95 response time crossed 300ms threshold on apiRouter.ts for 3 consecutive minutes.',
    agentSpokenResponse:
      'Latency warning on API Gateway. P95 is currently 640 milliseconds, correlated with upstream Redis lock contention.',
    durationSec: 7,
  },
];

export function WisprHistoryPage() {
  const [items, setItems] = useState<WisprFlowHistoryItem[]>(FALLBACK_WISPR_HISTORY);

  useEffect(() => {
    api
      .getHistory()
      .then((res) => {
        if (res.wisprFlowHistory?.length) {
          setItems(res.wisprFlowHistory);
        }
      })
      .catch(() => {});
  }, []);

  const replaySpeech = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel rounded-2xl px-5 py-3.5">
        <div>
          <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <AudioLines className="h-5 w-5 text-primary" />
            2. Agent with Wispr Flow
          </h1>
          <p className="text-xs text-muted-foreground">
            Log of spoken server alerts and two-way voice Q&amp;A loops with Wispr Flow
          </p>
        </div>
        <Badge variant="success">Wispr Flow Voice Stream Active</Badge>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {items.map((item) => (
          <Card key={item.id}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={item.type === 'spoken_alert' ? 'destructive' : 'default'}>
                    {item.type === 'spoken_alert' ? 'Spoken Alert' : 'Voice Q&A'}
                  </Badge>
                  <CardTitle className="text-sm">{item.speaker}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {item.durationSec}s audio
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
              {item.alertTitle && (
                <CardDescription className="text-red-600 pt-1">{item.alertTitle}</CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2 rounded-xl bg-white/60 p-3 border border-black/8">
                <Mic className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <p className="text-foreground/90">{item.transcript}</p>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-black/5 p-3 border border-black/10">
                <p className="text-foreground">
                  <strong className="text-foreground">Spoken Response: </strong>
                  {item.agentSpokenResponse}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => replaySpeech(item.agentSpokenResponse)}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Replay
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
