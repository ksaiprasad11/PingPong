import {
  GraphifyResponse,
  HumanHistoryItem,
  ServerProblem,
  StatusResponse,
  TeamMember,
  TeamStatus,
  WisprFlowHistoryItem,
} from '@/types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `API error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getStatus: () => request<StatusResponse>('/status'),
  triggerAlert: () =>
    request<{ ok: boolean; problem: ServerProblem; activeCount: number }>('/alerts/trigger', {
      method: 'POST',
    }),
  resolveAlert: (id: string) =>
    request<{ ok: boolean; activeCount: number }>('/alerts/resolve', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
  getGraphify: () => request<GraphifyResponse>('/repo/graphify'),
  connectRepo: (payload: {
    repoName?: string;
    serverUrl?: string;
    branch?: string;
    wisprFlowLinked?: boolean;
    graphJson?: unknown;
  }) =>
    request<{ ok: boolean; nodeCount: number; linkCount: number }>('/repo/connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  askAgent: (question: string, mode: 'voice' | 'text') =>
    request<{
      answer: string;
      source: 'gemini' | 'fallback';
      referencedNodes: string[];
      mode: 'voice' | 'text';
      timestamp: string;
    }>('/agent/ask', {
      method: 'POST',
      body: JSON.stringify({ question, mode }),
    }),
  getHistory: () =>
    request<{
      humanAgentHistory: HumanHistoryItem[];
      wisprFlowHistory: WisprFlowHistoryItem[];
    }>('/history'),
  getTeam: () =>
    request<{
      currentUser: TeamMember;
      members: TeamMember[];
    }>('/team'),
  updateTeamStatus: (id: string, status: TeamStatus) =>
    request<{ ok: boolean; member: TeamMember }>(`/team/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
