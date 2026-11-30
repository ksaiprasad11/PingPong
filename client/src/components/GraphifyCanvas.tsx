import { useEffect, useMemo, useRef, useState } from 'react';

export interface RawGraphNode {
  id: string;
  label: string;
  community?: number;
  community_name?: string;
  source_file?: string;
  path?: string;
  file_type?: string;
  type?: string;
  degree?: number;
  isRepoRoot?: boolean;
}

export interface RawGraphLink {
  source: string;
  target: string;
  relation?: string;
}

interface GraphifyCanvasProps {
  repoName: string;
  nodes: RawGraphNode[];
  links: RawGraphLink[];
  impactedNodeIds?: string[];
  selectedPath?: string;
}

interface SimNode extends RawGraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

const COMMUNITY_COLORS = [
  '#4E79A7',
  '#F28E2B',
  '#E15759',
  '#76B7B2',
  '#59A14F',
  '#EDC948',
  '#B07AA1',
  '#FF9DA7',
  '#9C755F',
  '#BAB0AC',
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Interactive HTML5 Canvas force-directed dot graph matching Graphify's HTML style,
 * with a central repo hub dot, community-colored node dots, drag-to-pan, and
 * isolated cursor-centered wheel/trackpad zoom.
 */
export function GraphifyCanvas({
  repoName,
  nodes,
  links,
  impactedNodeIds = [],
  selectedPath = '',
}: GraphifyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [size, setSize] = useState({ width: 800, height: 500 });
  const [hoveredNode, setHoveredNode] = useState<SimNode | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const dragRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const impactedSet = useMemo(() => new Set(impactedNodeIds), [impactedNodeIds]);

  // Build simulated positions covering the canvas area with a central Repo root dot
  const simData = useMemo(() => {
    const repoRootId = '__repo_root__';
    const degreeMap = new Map<string, number>();
    for (const l of links) {
      degreeMap.set(l.source, (degreeMap.get(l.source) || 0) + 1);
      degreeMap.set(l.target, (degreeMap.get(l.target) || 0) + 1);
    }

    const communities = Array.from(new Set(nodes.map((n) => n.community ?? 0)));
    const commIndexMap = new Map<number, number>();
    communities.forEach((c, idx) => commIndexMap.set(c, idx));

    const simNodes: SimNode[] = [
      {
        id: repoRootId,
        label: repoName || 'PingPong',
        community: -1,
        community_name: 'Repository Root',
        source_file: repoName,
        isRepoRoot: true,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 13,
        color: '#181A1F',
      },
    ];

    const commCount = Math.max(1, communities.length);
    const spreadRadius = Math.max(190, Math.min(340, nodes.length * 1.1));

    nodes.forEach((n) => {
      const c = n.community ?? 0;
      const cIdx = commIndexMap.get(c) ?? 0;
      const angleBase = (cIdx / commCount) * Math.PI * 2;
      const h = hashString(n.id);
      const jitterAngle = angleBase + ((h % 1000) / 1000 - 0.5) * 0.85;
      const jitterDist = spreadRadius * (0.38 + ((h >> 10) % 1000) / 1000 * 0.72);
      const deg = n.degree ?? degreeMap.get(n.id) ?? 1;
      const isImpacted = impactedSet.has(n.id);

      simNodes.push({
        ...n,
        x: Math.cos(jitterAngle) * jitterDist,
        y: Math.sin(jitterAngle) * jitterDist,
        vx: 0,
        vy: 0,
        radius: Math.min(11, Math.max(3.8, 3.5 + Math.sqrt(deg) * 1.35)),
        color: isImpacted
          ? '#F87171'
          : COMMUNITY_COLORS[Math.abs(c) % COMMUNITY_COLORS.length],
      });
    });

    const nodeById = new Map<string, SimNode>();
    simNodes.forEach((n) => nodeById.set(n.id, n));

    // Connect repo root to the highest-degree node in each community
    const communityReps = new Map<number, SimNode>();
    for (const n of simNodes) {
      if (n.isRepoRoot) continue;
      const c = n.community ?? 0;
      const prev = communityReps.get(c);
      if (!prev || n.radius > prev.radius) {
        communityReps.set(c, n);
      }
    }

    const allLinks: Array<{ source: SimNode; target: SimNode; isRootLink?: boolean }> = [];
    communityReps.forEach((rep) => {
      allLinks.push({ source: simNodes[0], target: rep, isRootLink: true });
    });

    for (const l of links) {
      const s = nodeById.get(l.source);
      const t = nodeById.get(l.target);
      if (s && t && s !== t) {
        allLinks.push({ source: s, target: t });
      }
    }

    // Run lightweight synchronous force-relaxation passes so clusters separate cleanly
    const iterations = nodes.length > 150 ? 45 : 90;
    for (let iter = 0; iter < iterations; iter++) {
      const alpha = 0.28 * (1 - iter / iterations);

      // Gentle pull toward center so graph stays cohesive
      for (let i = 1; i < simNodes.length; i++) {
        const n = simNodes[i];
        n.vx += -n.x * 0.012 * alpha;
        n.vy += -n.y * 0.012 * alpha;
      }

      // Spring attraction along links
      for (const link of allLinks) {
        const dx = link.target.x - link.source.x;
        const dy = link.target.y - link.source.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetDist = link.isRootLink ? 150 : 48;
        const force = ((dist - targetDist) / dist) * 0.14 * alpha;
        if (!link.source.isRepoRoot) {
          link.source.vx += dx * force;
          link.source.vy += dy * force;
        }
        if (!link.target.isRepoRoot) {
          link.target.vx -= dx * force;
          link.target.vy -= dy * force;
        }
      }

      // Repulsion between nearby nodes (spatial grid-free fast pass)
      for (let i = 0; i < simNodes.length; i++) {
        const a = simNodes[i];
        for (let j = i + 1; j < simNodes.length; j++) {
          const b = simNodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0 && distSq < 4200) {
            const dist = Math.sqrt(distSq);
            const rep = ((4200 - distSq) / 4200) * 1.35 * alpha;
            const rx = (dx / dist) * rep;
            const ry = (dy / dist) * rep;
            if (!a.isRepoRoot) {
              a.vx -= rx;
              a.vy -= ry;
            }
            if (!b.isRepoRoot) {
              b.vx += rx;
              b.vy += ry;
            }
          }
        }
      }

      for (let i = 1; i < simNodes.length; i++) {
        const n = simNodes[i];
        n.vx *= 0.78;
        n.vy *= 0.78;
        n.x += n.vx;
        n.y += n.vy;
      }
    }

    return { simNodes, allLinks };
  }, [repoName, nodes, links, impactedSet]);

  // Fit graph to cover the container area whenever size or data changes
  useEffect(() => {
    const { simNodes } = simData;
    if (simNodes.length === 0 || size.width === 0 || size.height === 0) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of simNodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const graphW = Math.max(120, maxX - minX);
    const graphH = Math.max(120, maxY - minY);
    const fitScale = Math.min((size.width * 0.86) / graphW, (size.height * 0.86) / graphH);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    transformRef.current = {
      scale: Math.max(0.45, Math.min(2.2, fitScale)),
      x: size.width / 2 - cx * Math.max(0.45, Math.min(2.2, fitScale)),
      y: size.height / 2 - cy * Math.max(0.45, Math.min(2.2, fitScale)),
    };
  }, [simData, size.width, size.height]);

  // Observe container dimensions so canvas always fills the panel
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Draw canvas
  const draw = useMemo(() => {
    return () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(size.width * dpr);
      canvas.height = Math.floor(size.height * dpr);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Frosted silver-alabaster background
      ctx.fillStyle = '#eef0f4';
      ctx.fillRect(0, 0, size.width, size.height);

      // Subtle dot grid covering the area
      ctx.fillStyle = 'rgba(24, 26, 31, 0.11)';
      const gridStep = 28;
      for (let gx = 14; gx < size.width; gx += gridStep) {
        for (let gy = 14; gy < size.height; gy += gridStep) {
          ctx.fillRect(gx, gy, 1.2, 1.2);
        }
      }

      const { x: tx, y: ty, scale } = transformRef.current;
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);

      const activeId = hoveredNode?.id || selectedNodeId;
      const connectedIds = new Set<string>();
      if (activeId) {
        connectedIds.add(activeId);
        for (const l of simData.allLinks) {
          if (l.source.id === activeId) connectedIds.add(l.target.id);
          if (l.target.id === activeId) connectedIds.add(l.source.id);
        }
      }

      // Draw edges
      for (const l of simData.allLinks) {
        const isHighlighted =
          activeId && (l.source.id === activeId || l.target.id === activeId);
        ctx.beginPath();
        ctx.moveTo(l.source.x, l.source.y);
        ctx.lineTo(l.target.x, l.target.y);
        if (isHighlighted) {
          ctx.strokeStyle = 'rgba(24, 26, 31, 0.72)';
          ctx.lineWidth = 1.6 / scale;
        } else if (l.isRootLink) {
          ctx.strokeStyle = 'rgba(24, 26, 31, 0.28)';
          ctx.lineWidth = 1.1 / scale;
        } else {
          ctx.strokeStyle = activeId
            ? 'rgba(24, 26, 31, 0.08)'
            : 'rgba(24, 26, 31, 0.18)';
          ctx.lineWidth = 0.85 / scale;
        }
        ctx.stroke();
      }

      // Draw node dots
      for (const n of simData.simNodes) {
        const matchesTree =
          selectedPath && (n.source_file || n.path || '').startsWith(selectedPath);
        const isDimmed = activeId && !connectedIds.has(n.id);
        const isFocused = n.id === activeId || matchesTree;

        if (n.isRepoRoot || isFocused || impactedSet.has(n.id)) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * (n.isRepoRoot ? 2.1 : 1.8), 0, Math.PI * 2);
          ctx.fillStyle = n.isRepoRoot
            ? 'rgba(24, 26, 31, 0.12)'
            : impactedSet.has(n.id)
              ? 'rgba(220, 38, 38, 0.18)'
              : 'rgba(24, 26, 31, 0.14)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, isFocused ? n.radius * 1.25 : n.radius, 0, Math.PI * 2);
        ctx.globalAlpha = isDimmed ? 0.22 : 1;
        ctx.fillStyle = n.color;
        ctx.fill();

        if (n.isRepoRoot || isFocused) {
          ctx.lineWidth = 1.8 / scale;
          ctx.strokeStyle = n.isRepoRoot ? '#FFFFFF' : '#181A1F';
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Labels for Repo Root, focused nodes, or high-degree nodes when zoomed in
        const showLabel =
          n.isRepoRoot ||
          isFocused ||
          matchesTree ||
          (scale > 1.15 && n.radius >= 6.5);
        if (showLabel) {
          ctx.font = `${n.isRepoRoot ? '600 ' : '500 '}${Math.max(10, 11 / Math.sqrt(scale))}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = n.isRepoRoot ? '#181A1F' : 'rgba(24, 26, 31, 0.85)';
          ctx.fillText(n.label, n.x, n.y + n.radius + 12 / Math.sqrt(scale));
        }
      }

      ctx.restore();
    };
  }, [simData, size, hoveredNode, selectedNodeId, selectedPath, impactedSet]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Non-passive wheel listener: zooms ONLY the graph canvas, never the whole website
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const prev = transformRef.current;
      const nextScale = Math.max(0.35, Math.min(4.5, prev.scale * zoomFactor));
      const ratio = nextScale / prev.scale;

      transformRef.current = {
        scale: nextScale,
        x: mouseX - (mouseX - prev.x) * ratio,
        y: mouseY - (mouseY - prev.y) * ratio,
      };
      draw();
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [draw]);

  const findNodeAt = (clientX: number, clientY: number): SimNode | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { x: tx, y: ty, scale } = transformRef.current;
    const gx = (sx - tx) / scale;
    const gy = (sy - ty) / scale;

    for (let i = simData.simNodes.length - 1; i >= 0; i--) {
      const n = simData.simNodes[i];
      const hitR = Math.max(n.radius + 4 / scale, 8 / scale);
      if (Math.hypot(n.x - gx, n.y - gy) <= hitR) {
        return n;
      }
    }
    return null;
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
      onPointerDown={(e) => {
        dragRef.current = {
          dragging: true,
          moved: false,
          startX: e.clientX,
          startY: e.clientY,
          originX: transformRef.current.x,
          originY: transformRef.current.y,
        };
      }}
      onPointerMove={(e) => {
        if (dragRef.current.dragging) {
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            dragRef.current.moved = true;
          }
          transformRef.current.x = dragRef.current.originX + dx;
          transformRef.current.y = dragRef.current.originY + dy;
          draw();
          return;
        }

        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const hit = findNodeAt(e.clientX, e.clientY);
        setHoveredNode(hit);
        if (hit) {
          setTooltipPos({
            x: Math.min(rect.width - 210, Math.max(12, e.clientX - rect.left + 12)),
            y: Math.min(rect.height - 64, Math.max(12, e.clientY - rect.top + 12)),
          });
        }
      }}
      onPointerUp={(e) => {
        const wasClick = !dragRef.current.moved;
        dragRef.current.dragging = false;
        if (wasClick) {
          const hit = findNodeAt(e.clientX, e.clientY);
          setSelectedNodeId((prev) => (hit ? (prev === hit.id ? null : hit.id) : null));
        }
      }}
      onPointerLeave={() => {
        dragRef.current.dragging = false;
        setHoveredNode(null);
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {hoveredNode && (
        <div
          className="pointer-events-none absolute z-10 max-w-[220px] rounded-xl border border-black/10 bg-white/90 px-3 py-2 text-xs shadow-lg backdrop-blur-md"
          style={{ left: tooltipPos.x, top: tooltipPos.y }}
        >
          <p className="font-semibold text-foreground truncate">{hoveredNode.label}</p>
          {(hoveredNode.source_file || hoveredNode.path) && (
            <p className="text-[11px] text-muted-foreground truncate">
              {hoveredNode.source_file || hoveredNode.path}
            </p>
          )}
          {hoveredNode.community_name && (
            <p className="text-[10px] text-foreground/75 font-medium mt-0.5 truncate">
              {hoveredNode.community_name}
            </p>
          )}
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-black/10 bg-white/80 px-2.5 py-1 text-[11px] text-muted-foreground shadow-xs backdrop-blur-sm">
        {simData.simNodes.length} dots &bull; {simData.allLinks.length} edges &bull; Scroll to zoom
      </div>
    </div>
  );
}
