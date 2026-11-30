import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import {
  store,
  triggerSimulatedAlert,
  GraphNode,
  GraphLink,
  TeamStatus,
} from '../data/mockStore.js';
import { askDiagnosticAgent } from '../services/gemini.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'pingpong-server', timestamp: new Date().toISOString() });
});

apiRouter.get('/repo/graphify', (_req: Request, res: Response) => {
  const activeProblems = store.problems.filter((p) => !p.resolved);
  const impactedNodeIds = Array.from(
    new Set(activeProblems.flatMap((p) => p.affectedNodeIds))
  );

  const incidentImpact = activeProblems.map((p) => ({
    problemId: p.id,
    title: p.title,
    severity: p.severity,
    affectedNodeIds: p.affectedNodeIds,
  }));

  res.json({
    repo: store.connectedRepo,
    fileTree: store.fileTree,
    nodes: store.graphNodes,
    links: store.graphLinks,
    edges: store.graphLinks,
    impactedNodeIds,
    incidentImpact,
  });
});

apiRouter.get('/repo/graphify-html', (_req: Request, res: Response) => {
  const candidates = [
    path.resolve(process.cwd(), 'graphify-out', 'graph.html'),
    path.resolve(process.cwd(), '..', 'graphify-out', 'graph.html'),
  ];
  const htmlPath = candidates.find((p) => fs.existsSync(p));
  if (!htmlPath) {
    res.status(404).send('graphify-out/graph.html not found');
    return;
  }
  res.type('html').send(fs.readFileSync(htmlPath, 'utf-8'));
});

apiRouter.post('/repo/connect', (req: Request, res: Response) => {
  const { repoName, serverUrl, branch, wisprFlowLinked, graphJson } = req.body as {
    repoName?: string;
    serverUrl?: string;
    branch?: string;
    wisprFlowLinked?: boolean;
    graphJson?: { nodes?: GraphNode[]; links?: GraphLink[]; edges?: GraphLink[] };
  };

  if (repoName?.trim()) {
    store.connectedRepo.repoName = repoName.trim();
    store.condition.repoName = repoName.trim();
  }
  if (serverUrl?.trim()) {
    store.connectedRepo.serverUrl = serverUrl.trim();
  }
  if (branch?.trim()) {
    store.connectedRepo.branch = branch.trim();
    store.condition.branch = branch.trim();
  }
  if (typeof wisprFlowLinked === 'boolean') {
    store.connectedRepo.wisprFlowLinked = wisprFlowLinked;
  }
  store.connectedRepo.connectedAt = new Date().toISOString();

  if (graphJson && Array.isArray(graphJson.nodes) && graphJson.nodes.length > 0) {
    const rawLinks = graphJson.links ?? graphJson.edges ?? [];
    store.graphNodes = graphJson.nodes.map((n, idx) => ({
      id: n.id || `node-${idx}`,
      label: n.label || n.id || `Node ${idx}`,
      type: n.type || 'file',
      path: n.path || n.label || `src/node-${idx}.ts`,
      group: n.group || 'imported',
      summary: n.summary || 'Imported via Graphify JSON',
      x: typeof n.x === 'number' ? n.x : 140 + (idx % 4) * 180,
      y: typeof n.y === 'number' ? n.y : 100 + Math.floor(idx / 4) * 140,
    }));
    store.graphLinks = rawLinks.map((l) => ({
      source: l.source,
      target: l.target,
      relation: l.relation || 'depends_on',
    }));
  }

  res.json({
    ok: true,
    repo: store.connectedRepo,
    nodeCount: store.graphNodes.length,
    linkCount: store.graphLinks.length,
  });
});

apiRouter.get('/status', (_req: Request, res: Response) => {
  const activeCount = store.problems.filter((p) => !p.resolved).length;
  res.json({
    connectedRepo: store.connectedRepo,
    condition: store.condition,
    problems: store.problems,
    activeCount,
    fileTree: store.fileTree,
  });
});

apiRouter.post('/alerts/trigger', (_req: Request, res: Response) => {
  const problem = triggerSimulatedAlert();
  const activeCount = store.problems.filter((p) => !p.resolved).length;
  res.status(201).json({
    ok: true,
    problem,
    activeCount,
    condition: store.condition,
  });
});

apiRouter.post('/alerts/resolve', (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  const target = store.problems.find((p) => p.id === id);
  if (!target) {
    res.status(404).json({ error: 'Problem not found' });
    return;
  }
  target.resolved = true;
  const activeCount = store.problems.filter((p) => !p.resolved).length;
  res.json({ ok: true, problem: target, activeCount });
});

apiRouter.post('/agent/ask', async (req: Request, res: Response) => {
  const { question, mode = 'text', speaker } = req.body as {
    question?: string;
    mode?: 'voice' | 'text';
    speaker?: string;
  };

  if (!question || !question.trim()) {
    res.status(400).json({ error: 'Question is required' });
    return;
  }

  const trimmed = question.trim();
  const result = await askDiagnosticAgent(trimmed);
  const now = new Date().toISOString();
  const currentUser = store.team.find((m) => m.isCurrentUser);
  const actor = speaker?.trim() || (currentUser ? `${currentUser.name} (${currentUser.role})` : 'Developer');

  if (mode === 'voice') {
    store.wisprFlowHistory.unshift({
      id: `wf-${Date.now()}`,
      timestamp: now,
      type: 'voice_qa',
      speaker: `${currentUser?.name || 'Developer'} (via Wispr Flow)`,
      transcript: trimmed,
      agentSpokenResponse: result.answer,
      durationSec: Math.max(4, Math.round(result.answer.split(' ').length / 2.5)),
    });
  } else {
    store.humanAgentHistory.unshift({
      id: `hh-${Date.now()}`,
      timestamp: now,
      developer: actor,
      question: trimmed,
      agentResponse: result.answer,
      decision: 'Logged during live incident triage',
      relatedNodes: result.referencedNodes,
      incidentId: store.problems.find((p) => !p.resolved)?.id,
    });
  }

  res.json({
    answer: result.answer,
    source: result.source,
    referencedNodes: result.referencedNodes,
    mode,
    timestamp: now,
  });
});

apiRouter.get('/history', (_req: Request, res: Response) => {
  res.json({
    humanAgentHistory: store.humanAgentHistory,
    wisprFlowHistory: store.wisprFlowHistory,
  });
});

apiRouter.get('/team', (_req: Request, res: Response) => {
  const currentUser = store.team.find((m) => m.isCurrentUser) ?? store.team[0];
  res.json({
    currentUser,
    members: store.team,
  });
});

apiRouter.patch('/team/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body as { status?: TeamStatus };
  const valid: TeamStatus[] = ['On-Call', 'Online', 'Investigating', 'Offline'];
  if (!status || !valid.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const member = store.team.find((m) => m.id === id);
  if (!member) {
    res.status(404).json({ error: 'Team member not found' });
    return;
  }
  member.status = status;
  res.json({ ok: true, member });
});
