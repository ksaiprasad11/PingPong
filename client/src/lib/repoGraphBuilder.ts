import { FileTreeItem } from '@/types';
import { RawGraphLink, RawGraphNode } from '@/components/GraphifyCanvas';

export interface UploadedRepoGraph {
  repoName: string;
  fileTree: FileTreeItem[];
  nodes: RawGraphNode[];
  links: RawGraphLink[];
  updatedAt: string;
}

export const UPLOADED_REPO_STORAGE_KEY = 'pingpong_uploaded_repo_graph';
export const REPO_UPDATED_EVENT = 'pingpong:repo-updated';

export function saveUploadedRepoGraph(data: UploadedRepoGraph): void {
  try {
    localStorage.setItem(UPLOADED_REPO_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(REPO_UPDATED_EVENT, { detail: data }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUploadedRepoGraph(): UploadedRepoGraph | null {
  try {
    const raw = localStorage.getItem(UPLOADED_REPO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UploadedRepoGraph;
    if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildFileTreeFromPaths(paths: string[]): FileTreeItem[] {
  const root: FileTreeItem[] = [];

  for (const rawPath of paths) {
    const cleanPath = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!cleanPath) continue;
    const parts = cleanPath.split('/').filter(Boolean);
    let currentLevel = root;
    let accumPath = '';

    parts.forEach((part, idx) => {
      accumPath = accumPath ? `${accumPath}/${part}` : part;
      const isFile = idx === parts.length - 1;
      let existing = currentLevel.find((item) => item.name === part);
      if (!existing) {
        existing = {
          id: `tree-${accumPath}`,
          name: part,
          path: accumPath,
          type: isFile ? 'file' : 'folder',
          ...(isFile ? { status: 'healthy' as const } : { children: [] }),
        };
        currentLevel.push(existing);
      }
      if (!isFile) {
        if (!existing.children) existing.children = [];
        currentLevel = existing.children;
      }
    });
  }

  const sortItems = (items: FileTreeItem[]) => {
    items.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const item of items) {
      if (item.children) sortItems(item.children);
    }
  };
  sortItems(root);
  return root;
}

export function parseGraphJsonToUploadedRepo(
  jsonText: string,
  fallbackRepoName = 'uploaded-repo'
): UploadedRepoGraph {
  const parsed = JSON.parse(jsonText) as {
    repoName?: string;
    nodes?: RawGraphNode[];
    links?: RawGraphLink[];
    edges?: RawGraphLink[];
  };

  if (!Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
    throw new Error('JSON must contain a non-empty "nodes" array');
  }

  const nodes: RawGraphNode[] = parsed.nodes.map((n, idx) => ({
    id: n.id || `node-${idx}`,
    label: n.label || n.id || `Node ${idx}`,
    community: n.community ?? 0,
    community_name: n.community_name || n.type || 'module',
    source_file: n.source_file || n.path || n.label || `src/node-${idx}`,
    path: n.path || n.source_file || n.label || `src/node-${idx}`,
    type: n.type || 'file',
    degree: n.degree,
  }));

  const links: RawGraphLink[] = (parsed.links || parsed.edges || []).map((l) => ({
    source: l.source,
    target: l.target,
    relation: l.relation || 'depends_on',
  }));

  const filePaths = Array.from(
    new Set(nodes.map((n) => n.source_file || n.path || '').filter(Boolean))
  );

  return {
    repoName: parsed.repoName || fallbackRepoName,
    fileTree: buildFileTreeFromPaths(filePaths),
    nodes,
    links,
    updatedAt: new Date().toISOString(),
  };
}

function extractImports(content: string): string[] {
  const imports: string[] = [];
  const patterns = [
    /import\s+[^'"]*?\s+from\s+['"]([^'"]+)['"]/g,
    /import\s+['"]([^'"]+)['"]/g,
    /require\(\s*['"]([^'"]+)['"]\s*\)/g,
    /from\s+([a-zA-Z0-9_.]+)\s+import\s+/g,
    /^import\s+([a-zA-Z0-9_.]+)/gm,
  ];
  for (const re of patterns) {
    let match: RegExpExecArray | null;
    while ((match = re.exec(content)) !== null) {
      if (match[1]) imports.push(match[1]);
    }
  }
  return Array.from(new Set(imports));
}

function extractSymbols(content: string): string[] {
  const symbols: string[] = [];
  const patterns = [
    /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /(?:export\s+)?class\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /(?:export\s+)?(?:interface|type)\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /export\s+const\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/g,
    /^\s*def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/gm,
  ];
  for (const re of patterns) {
    let match: RegExpExecArray | null;
    while ((match = re.exec(content)) !== null) {
      if (match[1]) symbols.push(match[1]);
    }
  }
  return Array.from(new Set(symbols)).slice(0, 24);
}

function resolveImportPath(fromPath: string, spec: string, allPaths: Set<string>): string | null {
  const cleanSpec = spec.replace(/^@\//, 'src/');
  const candidates: string[] = [];

  if (spec.startsWith('.')) {
    const dirParts = fromPath.split('/').slice(0, -1);
    const specParts = spec.split('/');
    const resolved = [...dirParts];
    for (const p of specParts) {
      if (p === '.' || p === '') continue;
      if (p === '..') resolved.pop();
      else resolved.push(p);
    }
    const base = resolved.join('/');
    candidates.push(
      base,
      `${base}.ts`,
      `${base}.tsx`,
      `${base}.js`,
      `${base}.jsx`,
      `${base}.py`,
      `${base}/index.ts`,
      `${base}/index.tsx`,
      `${base}/index.js`
    );
  } else {
    candidates.push(
      cleanSpec,
      `${cleanSpec}.ts`,
      `${cleanSpec}.tsx`,
      `${cleanSpec}.js`,
      `${cleanSpec}.jsx`,
      `client/${cleanSpec}.ts`,
      `client/${cleanSpec}.tsx`
    );
  }

  for (const c of candidates) {
    if (allPaths.has(c)) return c;
  }

  const tail = cleanSpec.split('/').pop();
  if (tail) {
    for (const p of allPaths) {
      const fileName = p.split('/').pop()?.replace(/\.(ts|tsx|js|jsx|py)$/, '');
      if (fileName === tail && p !== fromPath) {
        return p;
      }
    }
  }
  return null;
}

const SKIP_DIRS = ['node_modules/', '.git/', 'dist/', 'build/', '.next/', '__pycache__/'];

export async function buildGraphFromUploadedFiles(
  fileList: FileList | File[],
  repoNameOverride?: string
): Promise<UploadedRepoGraph> {
  const files = Array.from(fileList).filter((f) => {
    const rel = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
    return !SKIP_DIRS.some((d) => rel.includes(d));
  });

  if (files.length === 0) {
    throw new Error('No valid source files found in selection');
  }

  // If a single graph.json is uploaded, parse it directly as Graphify JSON
  if (files.length === 1 && files[0].name.toLowerCase().endsWith('.json')) {
    const text = await files[0].text();
    try {
      const parsed = JSON.parse(text) as { nodes?: unknown };
      if (Array.isArray(parsed.nodes)) {
        return parseGraphJsonToUploadedRepo(
          text,
          repoNameOverride || files[0].name.replace(/\.json$/i, '')
        );
      }
    } catch {
      // Fall through to normal file parsing if not Graphify JSON
    }
  }

  const firstRel = (files[0].webkitRelativePath || '').replace(/\\/g, '/');
  const inferredRootFolder = firstRel.includes('/') ? firstRel.split('/')[0] : '';
  const repoName =
    repoNameOverride?.trim() ||
    inferredRootFolder ||
    files[0].name.replace(/\.[^.]+$/, '') ||
    'uploaded-repo';

  const normalizedFiles = await Promise.all(
    files.slice(0, 350).map(async (file) => {
      let rel = (file.webkitRelativePath || file.name).replace(/\\/g, '/');
      if (inferredRootFolder && rel.startsWith(`${inferredRootFolder}/`)) {
        rel = rel.slice(inferredRootFolder.length + 1);
      }
      const isText =
        file.size < 250_000 &&
        /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|json|md|yml|yaml|css|html|sql|sh)$/i.test(
          file.name
        );
      const content = isText ? await file.text() : '';
      return { path: rel, name: file.name, content };
    })
  );

  const pathSet = new Set(normalizedFiles.map((f) => f.path));
  const folderCommunities = new Map<string, number>();
  let nextCommId = 0;

  const getCommunity = (filePath: string) => {
    const parts = filePath.split('/');
    const groupName = parts.length > 1 ? parts.slice(0, Math.min(2, parts.length - 1)).join('/') : 'root';
    if (!folderCommunities.has(groupName)) {
      folderCommunities.set(groupName, nextCommId++);
    }
    return { id: folderCommunities.get(groupName)!, name: groupName };
  };

  const nodes: RawGraphNode[] = [];
  const links: RawGraphLink[] = [];
  const seenEdges = new Set<string>();

  const addLink = (source: string, target: string, relation: string) => {
    if (source === target) return;
    const key = `${source}->${target}`;
    if (seenEdges.has(key)) return;
    seenEdges.add(key);
    links.push({ source, target, relation });
  };

  for (const f of normalizedFiles) {
    const comm = getCommunity(f.path);
    const fileNodeId = `file:${f.path}`;
    nodes.push({
      id: fileNodeId,
      label: f.name,
      community: comm.id,
      community_name: comm.name,
      source_file: f.path,
      path: f.path,
      type: 'file',
    });

    if (f.content) {
      const symbols = extractSymbols(f.content);
      // Add symbol dots for single-file uploads or key files
      const maxSyms = normalizedFiles.length <= 5 ? 20 : 4;
      for (const sym of symbols.slice(0, maxSyms)) {
        const symId = `sym:${f.path}:${sym}`;
        nodes.push({
          id: symId,
          label: sym,
          community: comm.id,
          community_name: f.path,
          source_file: f.path,
          path: f.path,
          type: 'function',
        });
        addLink(fileNodeId, symId, 'defines');
      }
    }
  }

  for (const f of normalizedFiles) {
    if (!f.content) continue;
    const fileNodeId = `file:${f.path}`;
    const imports = extractImports(f.content);
    for (const spec of imports) {
      const targetPath = resolveImportPath(f.path, spec, pathSet);
      if (targetPath) {
        addLink(fileNodeId, `file:${targetPath}`, 'imports');
      } else if (normalizedFiles.length <= 5) {
        const extId = `ext:${spec}`;
        if (!nodes.some((n) => n.id === extId)) {
          nodes.push({
            id: extId,
            label: spec,
            community: 9,
            community_name: 'External Imports',
            source_file: spec,
            path: spec,
            type: 'module',
          });
        }
        addLink(fileNodeId, extId, 'imports');
      }
    }
  }

  return {
    repoName,
    fileTree: buildFileTreeFromPaths(normalizedFiles.map((f) => f.path)),
    nodes,
    links,
    updatedAt: new Date().toISOString(),
  };
}
