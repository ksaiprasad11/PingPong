import { useState, ChangeEvent, InputHTMLAttributes } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import {
  buildGraphFromUploadedFiles,
  parseGraphJsonToUploadedRepo,
  saveUploadedRepoGraph,
  UploadedRepoGraph,
} from '@/lib/repoGraphBuilder';
import { Upload, FolderUp, Link2, CheckCircle2 } from 'lucide-react';

interface ConnectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnected: () => void;
}

const folderInputProps = {
  webkitdirectory: '',
  directory: '',
} as unknown as InputHTMLAttributes<HTMLInputElement>;

export function ConnectModal({ open, onOpenChange, onConnected }: ConnectModalProps) {
  const [repoName, setRepoName] = useState('acme-cloud/checkout-api');
  const [serverUrl, setServerUrl] = useState('wss://prod-us-east-1.acme.internal');
  const [branch, setBranch] = useState('main');
  const [graphJsonText, setGraphJsonText] = useState('');
  const [pendingRepoGraph, setPendingRepoGraph] = useState<UploadedRepoGraph | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setStatusMsg(null);
    try {
      const built = await buildGraphFromUploadedFiles(files);
      setPendingRepoGraph(built);
      setRepoName(built.repoName);
      setGraphJsonText(
        JSON.stringify({ nodes: built.nodes, links: built.links }, null, 2).slice(0, 8000)
      );
      setStatusMsg(
        `Built graph from ${files.length} file${files.length > 1 ? 's' : ''} (${built.nodes.length} nodes, ${built.links.length} edges)`
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to parse uploaded files');
    }
    e.target.value = '';
  };

  const handleConnect = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      let graphToSave: UploadedRepoGraph | null = pendingRepoGraph;

      if (!graphToSave && graphJsonText.trim()) {
        graphToSave = parseGraphJsonToUploadedRepo(graphJsonText, repoName);
      }

      if (graphToSave) {
        const finalGraph: UploadedRepoGraph = {
          ...graphToSave,
          repoName: repoName.trim() || graphToSave.repoName,
        };
        saveUploadedRepoGraph(finalGraph);

        // Best-effort sync to backend if running
        api
          .connectRepo({
            repoName: finalGraph.repoName,
            serverUrl,
            branch,
            wisprFlowLinked: true,
            graphJson: { nodes: finalGraph.nodes, links: finalGraph.links },
          })
          .catch(() => {});

        setStatusMsg(
          `Connected (${finalGraph.nodes.length} nodes, ${finalGraph.links.length} edges)`
        );
      } else {
        await api
          .connectRepo({
            repoName,
            serverUrl,
            branch,
            wisprFlowLinked: true,
          })
          .catch(() => {});
        setStatusMsg('Connected');
      }

      onConnected();
      setTimeout(() => onOpenChange(false), 600);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to connect');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-primary" />
            Connect Repository &amp; Server
          </DialogTitle>
          <DialogDescription>
            Upload your repo folder, source files, or a Graphify{' '}
            <code className="text-foreground">graph.json</code> to generate the structure graph.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Server Endpoint</label>
              <Input
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="wss://prod.internal"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Branch</label>
              <Input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="main" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-muted-foreground">
                Upload Repo Folder / Files or <code className="text-foreground">graph.json</code>
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-3 py-1 text-xs font-medium text-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md">
                  <FolderUp className="h-3.5 w-3.5" />
                  Repo Folder
                  <input
                    type="file"
                    multiple
                    {...folderInputProps}
                    className="hidden"
                    onChange={handleFilesSelected}
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-3 py-1 text-xs font-medium text-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md">
                  <Upload className="h-3.5 w-3.5" />
                  Choose File(s)
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFilesSelected}
                  />
                </label>
              </div>
            </div>
            <textarea
              rows={4}
              value={graphJsonText}
              onChange={(e) => {
                setPendingRepoGraph(null);
                setGraphJsonText(e.target.value);
              }}
              placeholder='Upload a repo folder/file above or paste {"nodes": [...], "links": [...]}'
              className="w-full rounded-xl border border-black/10 bg-white/75 p-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {statusMsg && (
            <div className="flex items-center gap-2 text-xs text-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleConnect} disabled={saving}>
              {saving ? 'Connecting...' : 'Save & Connect'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
