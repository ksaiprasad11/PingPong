import { ChangeEvent, useEffect, useState } from 'react';
import { Network, Upload } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileTree } from '@/components/FileTree';
import { GraphifyCanvas, RawGraphLink, RawGraphNode } from '@/components/GraphifyCanvas';
import { api } from '@/lib/api';
import { fallbackGraphifyData } from '@/lib/fallbackGraphify';
import {
  buildGraphFromUploadedFiles,
  loadUploadedRepoGraph,
  REPO_UPDATED_EVENT,
  saveUploadedRepoGraph,
  UploadedRepoGraph,
} from '@/lib/repoGraphBuilder';
import { FileTreeItem, GraphifyResponse } from '@/types';

interface StaticGraphJson {
  nodes?: RawGraphNode[];
  links?: RawGraphLink[];
  edges?: RawGraphLink[];
}

export function RepoStructurePage() {
  const [graph, setGraph] = useState<GraphifyResponse>(fallbackGraphifyData);
  const [repoName, setRepoName] = useState<string>(fallbackGraphifyData.repo.repoName);
  const [fileTree, setFileTree] = useState<FileTreeItem[]>(fallbackGraphifyData.fileTree);
  const [rawNodes, setRawNodes] = useState<RawGraphNode[]>(fallbackGraphifyData.nodes);
  const [rawLinks, setRawLinks] = useState<RawGraphLink[]>(fallbackGraphifyData.links);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const applyUploadedRepo = (uploaded: UploadedRepoGraph) => {
    setRepoName(uploaded.repoName);
    setFileTree(uploaded.fileTree);
    setRawNodes(uploaded.nodes);
    setRawLinks(uploaded.links);
    setSelectedPath('');
  };

  useEffect(() => {
    const uploaded = loadUploadedRepoGraph();
    if (uploaded) {
      applyUploadedRepo(uploaded);
    } else {
      fetch('/graphify.json')
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((data: StaticGraphJson) => {
          if (Array.isArray(data.nodes) && data.nodes.length > 0) {
            setRawNodes(data.nodes);
            setRawLinks(data.links || data.edges || []);
          }
        })
        .catch(() => {});
    }

    api
      .getGraphify()
      .then((res) => {
        setGraph(res);
        if (!loadUploadedRepoGraph()) {
          setRepoName(res.repo.repoName);
          setFileTree(res.fileTree);
        }
      })
      .catch(() => {
        setGraph(fallbackGraphifyData);
      });

    const handleRepoUpdated = (e: Event) => {
      const detail = (e as CustomEvent<UploadedRepoGraph>).detail;
      if (detail) {
        applyUploadedRepo(detail);
      }
    };
    window.addEventListener(REPO_UPDATED_EVENT, handleRepoUpdated);
    return () => window.removeEventListener(REPO_UPDATED_EVENT, handleRepoUpdated);
  }, []);

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    try {
      const built = await buildGraphFromUploadedFiles(files);
      saveUploadedRepoGraph(built);
      applyUploadedRepo(built);

      // Best-effort sync with backend if available
      api
        .connectRepo({
          repoName: built.repoName,
          graphJson: { nodes: built.nodes, links: built.links },
        })
        .catch(() => {});
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not build graph from file(s)');
    }
    e.target.value = '';
  };

  const problemCount = graph.incidentImpact?.length ?? 0;

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel rounded-2xl px-5 py-3.5">
        <div>
          <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Network className="h-5 w-5 text-primary" />
            Files Structure
          </h1>
          <p className="text-xs text-muted-foreground">
            {repoName} &bull; {rawNodes.length} nodes &bull; {rawLinks.length} edges
            {uploadError && <span className="ml-2 text-red-400">&bull; {uploadError}</span>}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md">
            <Upload className="h-3.5 w-3.5 text-primary" />
            Upload File(s)
            <input type="file" multiple className="hidden" onChange={handleUploadFiles} />
          </label>
          <Badge variant="destructive">{problemCount}</Badge>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 gap-4">
        {/* Left Glass Panel: Directory Tree */}
        <Card className="w-72 shrink-0 flex flex-col overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle>Directory Tree</CardTitle>
            <CardDescription>Browse repository files</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto">
            <FileTree
              items={fileTree}
              selectedPath={selectedPath}
              onSelectFile={(item) => {
                setSelectedPath(item.path);
              }}
            />
          </CardContent>
        </Card>

        {/* Right Glass Panel: Graphify Dot Network */}
        <div className="flex min-h-0 flex-1 flex-col">
          <Card className="relative flex-1 overflow-hidden">
            <GraphifyCanvas
              repoName={repoName}
              nodes={rawNodes}
              links={rawLinks}
              impactedNodeIds={graph.impactedNodeIds}
              selectedPath={selectedPath}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
