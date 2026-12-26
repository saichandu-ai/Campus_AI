import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  GitBranch,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { generateMindMap } from '../../services/api';
import { generateId } from '../../services/storage';

function flattenTree(node, depth = 0, x = 420, y = 220, angleStart = 0, angleSpan = Math.PI * 2, collapsedIds = new Set()) {
  const nodes = [{ ...node, depth, x, y }];
  const edges = [];

  if (!collapsedIds.has(node.id) && node.children?.length) {
    const count = node.children.length;
    const radius = depth === 0 ? 185 : 135;
    node.children.forEach((child, idx) => {
      const angle =
        depth === 0
          ? (idx / count) * Math.PI * 2 - Math.PI / 2
          : angleStart - angleSpan / 2 + ((idx + 0.5) / count) * angleSpan;
      const cx = Math.round(x + Math.cos(angle) * radius);
      const cy = Math.round(y + Math.sin(angle) * radius);
      edges.push({ from: { x, y }, to: { x: cx, y: cy }, id: `${node.id}_${child.id}` });
      const sub = flattenTree(
        child,
        depth + 1,
        cx,
        cy,
        angle,
        Math.PI * 0.75,
        collapsedIds
      );
      nodes.push(...sub.nodes);
      edges.push(...sub.edges);
    });
  }

  return { nodes, edges };
}

function updateNodeInTree(node, targetId, updater) {
  if (node.id === targetId) return updater(node);
  if (!node.children?.length) return node;
  return {
    ...node,
    children: node.children.map((c) => updateNodeInTree(c, targetId, updater)),
  };
}

function deleteNodeInTree(node, targetId) {
  if (!node.children?.length) return node;
  return {
    ...node,
    children: node.children
      .filter((c) => c.id !== targetId)
      .map((c) => deleteNodeInTree(c, targetId)),
  };
}

export function MindMapSpace({ initialMapId = null }) {
  const { mindMaps, saveMindMap, deleteMindMap, notify } = useCampus();

  const [selectedMapId, setSelectedMapId] = useState(
    initialMapId || mindMaps[0]?.id || null
  );
  const [topic, setTopic] = useState('');
  const [mapError, setMapError] = useState('');
  const [loading, setLoading] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const [collapsedIds, setCollapsedIds] = useState(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState('root');
  const [editLabel, setEditLabel] = useState('');
  const [newChildLabel, setNewChildLabel] = useState('');

  const svgRef = useRef(null);

  const activeMap = mindMaps.find((m) => m.id === selectedMapId) || null;

  const graph = useMemo(() => {
    if (!activeMap?.root) return { nodes: [], edges: [] };
    return flattenTree(activeMap.root, 0, 420, 230, 0, Math.PI * 2, collapsedIds);
  }, [activeMap, collapsedIds]);

  const handleGenerate = async (e) => {
    e?.preventDefault();
    if (!topic.trim() || loading) return;
    setLoading(true);
    setMapError('');
    try {
      const res = await generateMindMap({ topic: topic.trim() });
      const created = saveMindMap({
        title: res.title,
        root: res.root,
        tags: [topic.trim()],
      });
      setSelectedMapId(created.id);
      setCollapsedIds(new Set());
      setSelectedNodeId('root');
      setTopic('');
      notify(`Mind map "${created.title}" generated.`);
    } catch (err) {
      const msg = err.message || 'Could not generate mind map.';
      setMapError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleCollapse = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddChild = (e) => {
    e.preventDefault();
    if (!activeMap || !newChildLabel.trim()) return;
    const updatedRoot = updateNodeInTree(activeMap.root, selectedNodeId, (node) => ({
      ...node,
      children: [
        ...(node.children || []),
        { id: generateId('node'), label: newChildLabel.trim(), summary: '', children: [] },
      ],
    }));
    saveMindMap({ ...activeMap, root: updatedRoot });
    setNewChildLabel('');
    notify('Node added.');
  };

  const handleRenameNode = (e) => {
    e.preventDefault();
    if (!activeMap || !editLabel.trim()) return;
    const updatedRoot = updateNodeInTree(activeMap.root, selectedNodeId, (node) => ({
      ...node,
      label: editLabel.trim(),
    }));
    saveMindMap({ ...activeMap, root: updatedRoot });
    setEditLabel('');
    notify('Node updated.');
  };

  const handleExportSVG = () => {
    if (!svgRef.current || !activeMap) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMap.title.replace(/\s+/g, '_').toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Mind map exported as SVG.');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
      {/* Left Controls */}
      <div className="space-y-4">
        <form onSubmit={handleGenerate} className="space-y-2 rounded-2xl bg-[#F7F5EF] p-4 border border-[#294635]/10">
          <p className="text-xs font-bold text-[#294635]">Generate AI Mind Map</p>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Machine Learning, React"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          />
          <button
            type="submit"
            disabled={loading || !topic.trim()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7966A9] px-3 py-2 text-xs font-semibold text-white hover:bg-[#675596] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Generate Mind Map
          </button>
          {mapError && (
            <div className="flex items-start justify-between gap-2 rounded-xl bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
              <span className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {mapError}
              </span>
              <button
                type="button"
                onClick={() => handleGenerate()}
                className="font-semibold underline shrink-0"
              >
                Retry
              </button>
            </div>
          )}
        </form>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B61]">
            Saved Mind Maps ({mindMaps.length})
          </p>
          <div className="max-h-48 space-y-1.5 overflow-y-auto">
            {mindMaps.map((m) => (
              <div
                key={m.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                  activeMap?.id === m.id
                    ? 'border-[#294635] bg-white font-semibold'
                    : 'border-[#294635]/10 bg-[#F7F5EF]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setSelectedNodeId('root');
                  }}
                  className="truncate text-left flex-1"
                >
                  {m.title}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteMindMap(m.id);
                    if (selectedMapId === m.id) setSelectedMapId(null);
                  }}
                  className="text-[#8A978E] hover:text-red-600"
                  aria-label="Delete mind map"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {activeMap && (
          <div className="space-y-2 rounded-2xl border border-[#294635]/10 bg-white p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B61]">
              Edit Selected Node
            </p>
            <form onSubmit={handleAddChild} className="flex gap-1.5">
              <input
                type="text"
                value={newChildLabel}
                onChange={(e) => setNewChildLabel(e.target.value)}
                placeholder="New child node..."
                className="flex-1 min-w-0 rounded-lg border border-[#294635]/15 px-2.5 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#294635] px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                +
              </button>
            </form>
            <form onSubmit={handleRenameNode} className="flex gap-1.5">
              <input
                type="text"
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                placeholder="Rename selected..."
                className="flex-1 min-w-0 rounded-lg border border-[#294635]/15 px-2.5 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#547D5C] px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                Save
              </button>
            </form>
            {selectedNodeId !== 'root' && (
              <button
                type="button"
                onClick={() => {
                  const updatedRoot = deleteNodeInTree(activeMap.root, selectedNodeId);
                  saveMindMap({ ...activeMap, root: updatedRoot });
                  setSelectedNodeId('root');
                }}
                className="w-full rounded-lg bg-red-50 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
              >
                Delete Selected Node
              </button>
            )}
          </div>
        )}
      </div>

      {/* Interactive SVG Canvas */}
      <div className="lg:col-span-3 space-y-3">
        {!activeMap ? (
          <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <GitBranch className="h-8 w-8 text-[#7966A9]" />
            <h3 className="mt-3 text-sm font-semibold text-[#1F2A24]">
              Generate an interactive AI mind map
            </h3>
            <p className="mt-1 text-xs text-[#66756B]">
              Zoom, pan, expand/collapse branches, edit nodes, and export as SVG.
            </p>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl border border-[#294635]/10 bg-[#FBF9F4]">
            {/* Canvas Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#294635]/10 bg-white/80 px-4 py-2.5">
              <span className="text-xs font-bold text-[#294635]">{activeMap.title}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  className="rounded-lg border border-[#294635]/15 bg-white p-1.5 text-[#294635]"
                  aria-label="Zoom out"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-semibold tabular-nums px-1">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                  className="rounded-lg border border-[#294635]/15 bg-white p-1.5 text-[#294635]"
                  aria-label="Zoom in"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="rounded-lg border border-[#294635]/15 bg-white p-1.5 text-[#294635]"
                  aria-label="Reset view"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleExportSVG}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#294635] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Export SVG
                </button>
              </div>
            </div>

            <svg
              ref={svgRef}
              viewBox="0 0 840 460"
              className="h-[420px] w-full cursor-grab active:cursor-grabbing select-none"
              onMouseDown={(e) => {
                setDragging(true);
                dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
              }}
              onMouseMove={(e) => {
                if (!dragging) return;
                setPan({
                  x: e.clientX - dragStart.current.x,
                  y: e.clientY - dragStart.current.y,
                });
              }}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {graph.edges.map((edge) => (
                  <line
                    key={edge.id}
                    x1={edge.from.x}
                    y1={edge.from.y}
                    x2={edge.to.x}
                    y2={edge.to.y}
                    stroke="#547D5C"
                    strokeOpacity="0.4"
                    strokeWidth="2"
                  />
                ))}

                {graph.nodes.map((node) => {
                  const isRoot = node.depth === 0;
                  const isSelected = selectedNodeId === node.id;
                  const fill = isRoot
                    ? '#294635'
                    : node.depth === 1
                      ? '#547D5C'
                      : '#E8E3F5';
                  const textColor = isRoot || node.depth === 1 ? '#F7F5EF' : '#1F2A24';

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(node.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        toggleCollapse(node.id);
                      }}
                    >
                      <rect
                        x={-68}
                        y={-20}
                        width={136}
                        height={40}
                        rx={14}
                        fill={fill}
                        stroke={isSelected ? '#7966A9' : '#FFFFFF'}
                        strokeWidth={isSelected ? 3 : 1.5}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={textColor}
                        fontSize="11"
                        fontWeight="600"
                      >
                        {node.label.length > 18 ? `${node.label.slice(0, 17)}…` : node.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
            <p className="border-t border-[#294635]/10 bg-white/75 px-4 py-1.5 text-[10px] text-[#66756B]">
              Tip: Drag background to pan • Click a node to edit • Double-click a node to expand/collapse branches
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
