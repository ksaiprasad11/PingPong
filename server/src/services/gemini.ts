import { store } from '../data/mockStore.js';

interface GeminiAskResult {
  answer: string;
  source: 'gemini' | 'fallback';
  referencedNodes: string[];
}

function buildSystemContext(): string {
  const activeProblems = store.problems.filter((p) => !p.resolved);
  const problemLines = activeProblems
    .map(
      (p) =>
        `- [${p.severity.toUpperCase()}] ${p.id} ${p.title} (${p.filePath}): ${p.summary} | Metric: ${p.metric}`
    )
    .join('\n');

  const graphSummary = store.graphNodes
    .map((n) => `${n.id} (${n.type}, ${n.path}): ${n.summary}`)
    .join('\n');

  const edgeSummary = store.graphLinks
    .map((l) => `${l.source} --${l.relation}--> ${l.target}`)
    .join('\n');

  return `You are PingPong, a concise voice-first production server incident copilot for a lean startup team using Wispr Flow.
Answer in 2 to 4 short, clear sentences suitable for spoken audio output (no markdown bullets or code blocks).
Reference exact file paths or Graphify node names when helpful.

Connected Repo: ${store.connectedRepo.repoName} (${store.connectedRepo.branch})
Server Condition: CPU ${store.condition.cpuPercent}%, Memory ${store.condition.memoryPercent}%, P95 Latency ${store.condition.p95LatencyMs}ms, Error Rate ${store.condition.errorRatePercent}%

Active Server Problems:
${problemLines || 'None — all systems nominal.'}

Graphify Repository Nodes:
${graphSummary}

Graphify Dependency Edges:
${edgeSummary}`;
}

function findReferencedNodes(question: string, answer: string): string[] {
  const combined = `${question} ${answer}`.toLowerCase();
  return store.graphNodes
    .filter(
      (n) =>
        combined.includes(n.label.toLowerCase()) ||
        combined.includes(n.path.toLowerCase()) ||
        combined.includes(n.group.toLowerCase())
    )
    .map((n) => n.id)
    .slice(0, 5);
}

function buildFallbackAnswer(question: string): string {
  const q = question.toLowerCase();
  const active = store.problems.filter((p) => !p.resolved);

  if (active.length === 0) {
    return `All systems in ${store.connectedRepo.repoName} are healthy right now. CPU is at ${store.condition.cpuPercent}% with ${store.condition.p95LatencyMs} millisecond p95 latency.`;
  }

  const top = active[0];

  if (q.includes('depend') || q.includes('graph') || q.includes('impact') || q.includes('affect')) {
    const impacted = top.affectedNodeIds
      .map((id) => store.graphNodes.find((n) => n.id === id)?.label ?? id)
      .join(', ');
    return `Based on the Graphify dependency graph, ${top.id} in ${top.filePath} impacts ${impacted}. ${top.summary}`;
  }

  if (q.includes('fix') || q.includes('mitigat') || q.includes('solve') || q.includes('do')) {
    return `For ${top.id} in ${top.filePath}, fail open on rateLimiter.ts for authenticated traffic and recycle saturated connections in redisPool.ts. Postgres remains healthy at 18 milliseconds.`;
  }

  if (q.includes('status') || q.includes('health') || q.includes('wrong') || q.includes('problem')) {
    return `There ${active.length === 1 ? 'is 1 active problem' : `are ${active.length} active problems`}. Top issue is ${top.id}, ${top.title} in ${top.filePath}, with ${top.metric}.`;
  }

  return `${top.id} is active in ${top.filePath}: ${top.summary} Current error rate is ${store.condition.errorRatePercent}% with ${store.condition.p95LatencyMs} millisecond p95 latency.`;
}

export async function askDiagnosticAgent(question: string): Promise<GeminiAskResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    const answer = buildFallbackAnswer(question);
    return {
      answer,
      source: 'fallback',
      referencedNodes: findReferencedNodes(question, answer),
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemContext() }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: question }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 220,
        },
      }),
    });

    if (!response.ok) {
      const answer = buildFallbackAnswer(question);
      return {
        answer,
        source: 'fallback',
        referencedNodes: findReferencedNodes(question, answer),
      };
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    const answer = text || buildFallbackAnswer(question);

    return {
      answer,
      source: text ? 'gemini' : 'fallback',
      referencedNodes: findReferencedNodes(question, answer),
    };
  } catch {
    const answer = buildFallbackAnswer(question);
    return {
      answer,
      source: 'fallback',
      referencedNodes: findReferencedNodes(question, answer),
    };
  }
}
