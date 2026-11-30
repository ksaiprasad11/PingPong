export type NodeType = 'service' | 'module' | 'file' | 'function';
export type EdgeRelation = 'imports' | 'calls' | 'depends_on';
export type ProblemSeverity = 'critical' | 'warning' | 'info';
export type TeamStatus = 'On-Call' | 'Online' | 'Investigating' | 'Offline';
export type AgentState = 'idle' | 'listening' | 'thinking' | 'speaking';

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

export interface ConnectedRepo {
  repoName: string;
  serverUrl: string;
  branch: string;
  connectedAt: string;
  wisprFlowLinked: boolean;
}

export interface GraphifyResponse {
  repo: ConnectedRepo;
  fileTree: FileTreeItem[];
  nodes: GraphNode[];
  links: GraphLink[];
  edges?: GraphLink[];
  impactedNodeIds: string[];
  incidentImpact: Array<{
    problemId: string;
    title: string;
    severity: ProblemSeverity;
    affectedNodeIds: string[];
  }>;
}

export interface StatusResponse {
  connectedRepo: ConnectedRepo;
  condition: ServerCondition;
  problems: ServerProblem[];
  activeCount: number;
  fileTree: FileTreeItem[];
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
