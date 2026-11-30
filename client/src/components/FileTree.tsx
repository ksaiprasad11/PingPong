import { useState } from 'react';
import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen } from 'lucide-react';
import { FileTreeItem } from '@/types';
import { cn } from '@/lib/utils';

interface FileTreeProps {
  items: FileTreeItem[];
  onSelectFile?: (item: FileTreeItem) => void;
  selectedPath?: string;
}

function TreeNode({
  item,
  depth,
  onSelectFile,
  selectedPath,
}: {
  item: FileTreeItem;
  depth: number;
  onSelectFile?: (item: FileTreeItem) => void;
  selectedPath?: string;
}) {
  const [open, setOpen] = useState(true);
  const isFolder = item.type === 'folder';
  const isSelected = selectedPath === item.path;

  const statusDot =
    item.status === 'critical'
      ? 'bg-red-400'
      : item.status === 'degraded'
        ? 'bg-amber-400'
        : item.status === 'healthy'
          ? 'bg-emerald-400'
          : null;

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (isFolder) setOpen((prev) => !prev);
          else onSelectFile?.(item);
        }}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={cn(
          'flex w-full items-center justify-between rounded-lg py-1.5 pr-2.5 text-left text-xs transition-all duration-200',
          isSelected
            ? 'bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md'
            : 'text-muted-foreground hover:-translate-y-0.5 hover:bg-white/90 hover:text-foreground hover:shadow-sm'
        )}
      >
        <span className="flex items-center gap-2 truncate">
          {isFolder ? (
            <>
              {open ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              )}
              {open ? (
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-primary" />
              ) : (
                <Folder className="h-3.5 w-3.5 shrink-0 text-primary" />
              )}
            </>
          ) : (
            <>
              <span className="w-3.5 shrink-0" />
              <FileCode2 className="h-3.5 w-3.5 shrink-0 text-foreground/80" />
            </>
          )}
          <span className="truncate">{item.name}</span>
        </span>
        {statusDot && <span className={cn('h-2 w-2 shrink-0 rounded-full', statusDot)} />}
      </button>

      {isFolder && open && item.children && (
        <div>
          {item.children.map((child) => (
            <TreeNode
              key={child.id}
              item={child}
              depth={depth + 1}
              onSelectFile={onSelectFile}
              selectedPath={selectedPath}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree({ items, onSelectFile, selectedPath }: FileTreeProps) {
  return (
    <div className="space-y-0.5">
      {items.map((item) => (
        <TreeNode
          key={item.id}
          item={item}
          depth={0}
          onSelectFile={onSelectFile}
          selectedPath={selectedPath}
        />
      ))}
    </div>
  );
}
