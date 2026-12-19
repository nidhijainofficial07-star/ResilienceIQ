
import { useEffect, useMemo, useState, useCallback } from "react";

import {
  Background,
  Controls,
  MiniMap,
  Position,
  ReactFlow,
  Handle,
  type Node,
  type Edge,
  type NodeProps,
  type NodeChangeset,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
  Activity,
  AlertTriangle,
  Building2,
  CloudRain,
  HeartPulse,
  Radio,
  Truck,
  Waves,
  Zap,
} from "lucide-react";

import type {
  InfrastructureNode,
  InfrastructureEdge,
  InfrastructureCategory,
} from "@/types/infrastructure";

// -----------------------------------------
// Types
// -----------------------------------------

interface FlowNodeData extends Record<string, unknown> {
  infrastructure: InfrastructureNode;
  dimmed: boolean;
  selected: boolean;
  connected: boolean;
  impactActive: boolean;
}

type FlowNode = Node<FlowNodeData, "infrastructure">;

interface InfrastructureGraphProps {
  nodes: InfrastructureNode[];
  edges: InfrastructureEdge[];
  selectedNodeId?: string | null;
  onSelectNode?: (node: InfrastructureNode) => void;
  impactNodeIds?: string[];
  simulationActive?: boolean;
}

// -----------------------------------------
// Category styles
// -----------------------------------------

const categoryStyles: Record<
  InfrastructureCategory,
  { color: string; background: string; icon: typeof Zap }
> = {
  Hazard: {
    color: "text-red-400",
    background: "border-red-500/50 bg-red-500/10",
    icon: CloudRain,
  },
  Power: {
    color: "text-amber-400",
    background: "border-amber-500/40 bg-amber-500/10",
    icon: Zap,
  },
  Water: {
    color: "text-cyan-400",
    background: "border-cyan-500/40 bg-cyan-500/10",
    icon: Waves,
  },
  Transport: {
    color: "text-orange-400",
    background: "border-orange-500/40 bg-orange-500/10",
    icon: Truck,
  },
  Communications: {
    color: "text-violet-400",
    background: "border-violet-500/40 bg-violet-500/10",
    icon: Radio,
  },
  Healthcare: {
    color: "text-emerald-400",
    background: "border-emerald-500/40 bg-emerald-500/10",
    icon: HeartPulse,
  },
  Industry: {
    color: "text-blue-400",
    background: "border-blue-500/40 bg-blue-500/10",
    icon: Building2,
  },
  Emergency: {
    color: "text-rose-400",
    background: "border-rose-500/40 bg-rose-500/10",
    icon: AlertTriangle,
  },
  Community: {
    color: "text-sky-400",
    background: "border-sky-500/40 bg-sky-500/10",
    icon: Activity,
  },
};

// -----------------------------------------
// Custom infrastructure node
// -----------------------------------------

function InfrastructureFlowNode({ data }: NodeProps<FlowNode>) {
  const item = data.infrastructure;
  const style = categoryStyles[item.category];
  const Icon = style.icon;

  const riskColor =
    item.riskClassification === "High"
      ? "bg-red-400"
      : item.riskClassification === "Medium"
        ? "bg-amber-400"
        : "bg-emerald-400";

  return (
    <div
      className={`
        relative flex min-w-[145px] items-center gap-3 rounded-xl
        border bg-[#101b2d] px-3 py-3 shadow-lg
        transition-all duration-300
        ${style.background}
        ${data.selected ? "scale-105 ring-2 ring-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.3)]" : ""}
        ${data.connected ? "border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]" : ""}
        ${data.impactActive ? "ring-2 ring-red-400 shadow-[0_0_24px_rgba(248,113,113,0.4)]" : ""}
        ${data.dimmed ? "opacity-20" : "opacity-100"}
      `}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-0 !bg-cyan-400"
      />

      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.background} ${style.color}`}
      >
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="max-w-[115px] truncate text-xs font-semibold text-slate-100">
          {item.shortName}
        </p>

        <div className="mt-1 flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${riskColor}`} />
          <span className="text-[10px] text-slate-400">
            {item.riskClassification} risk
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-0 !bg-cyan-400"
      />
    </div>
  );
}

const nodeTypes = {
  infrastructure: InfrastructureFlowNode,
};

// -----------------------------------------
// Radial graph layout
// -----------------------------------------

function calculateRadialPositions(nodes: InfrastructureNode[]) {
  const positions: Record<string, { x: number; y: number }> = {};

  const sectorAngles: Record<string, number> = {
    Power: -90,
    Water: 0,
    Transport: 90,
    Communications: 180,
  };

  const sectorNodes = nodes.filter((node) => node.depth === 1);

  sectorNodes.forEach((node) => {
    const radians =
      ((sectorAngles[node.category] ?? 0) * Math.PI) / 180;

    positions[node.id] = {
      x: Math.cos(radians) * 230,
      y: Math.sin(radians) * 230,
    };
  });

  const depthTwoNodes = nodes.filter((node) => node.depth === 2);

  depthTwoNodes.forEach((node) => {
    const angle = sectorAngles[node.category] ?? 0;

    const sameCategory = depthTwoNodes.filter(
      (other) => other.category === node.category,
    );

    const index = sameCategory.findIndex(
      (other) => other.id === node.id,
    );

    const offset = (index - (sameCategory.length - 1) / 2) * 28;
    const radians = ((angle + offset) * Math.PI) / 180;

    positions[node.id] = {
      x: Math.cos(radians) * 420,
      y: Math.sin(radians) * 420,
    };
  });

  const outerAngles: Record<string, number> = {
    Healthcare: -125,
    Industry: -55,
    Emergency: 125,
    Community: 55,
  };

  const depthThreeNodes = nodes.filter((node) => node.depth === 3);

  depthThreeNodes.forEach((node) => {
    const angle = outerAngles[node.category] ?? 0;

    const sameCategory = depthThreeNodes.filter(
      (other) => other.category === node.category,
    );

    const index = sameCategory.findIndex(
      (other) => other.id === node.id,
    );

    const offset = (index - (sameCategory.length - 1) / 2) * 14;
    const radians = ((angle + offset) * Math.PI) / 180;

    positions[node.id] = {
      x: Math.cos(radians) * 650,
      y: Math.sin(radians) * 650,
    };
  });

  positions["hazard-origin"] = { x: 0, y: 0 };

  return positions;
}

// -----------------------------------------
// Main infrastructure graph
// -----------------------------------------

export default function InfrastructureGraph({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  impactNodeIds = [],
  simulationActive = false,
}: InfrastructureGraphProps) {
  const [mounted, setMounted] = useState(false);
  console.log("InfrastructureGraph rendered");
console.log("Nodes received:", nodes.length);
console.log("Edges received:", edges.length);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const [manualPositions, setManualPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  // Mount React Flow only in the browser.
  useEffect(() => {
    setMounted(true);
  }, []);

  // Hovered node takes priority over selected node.
  const activeNodeId = hoveredNodeId ?? selectedNodeId ?? null;

  const impactSet = useMemo(
    () => new Set(impactNodeIds),
    [impactNodeIds],
  );

  // Find directly connected nodes.
  const connectedIds = useMemo(() => {
    const connected = new Set<string>();

    if (!activeNodeId) return connected;

    connected.add(activeNodeId);

    edges.forEach((edge) => {
      if (edge.source === activeNodeId) {
        connected.add(edge.target);
      }

      if (edge.target === activeNodeId) {
        connected.add(edge.source);
      }
    });

    return connected;
  }, [activeNodeId, edges]);

  // Calculate initial radial positions.
  const positions = useMemo(
    () => calculateRadialPositions(nodes),
    [nodes],
  );

  useEffect(() => {
  console.log("Graph nodes:", nodes.length);
  console.log("Graph edges:", edges.length);
  console.log("Node depths:", nodes.map((node) => ({
    id: node.id,
    depth: node.depth,
    position: positions[node.id],
  })));
}, [nodes, edges, positions]);

  // Prepare React Flow nodes.
  const flowNodes: FlowNode[] = useMemo(
    () =>
      nodes.map((node) => {
        const connected = connectedIds.has(node.id);

        return {
          id: node.id,
          type: "infrastructure",

          position:
            manualPositions[node.id] ??
            positions[node.id] ??
            { x: 0, y: 0 },

          data: {
            infrastructure: node,
            dimmed: Boolean(activeNodeId) && !connected,
            selected: selectedNodeId === node.id,
            connected: Boolean(activeNodeId) && connected,
            impactActive:
              simulationActive && impactSet.has(node.id),
          },
        };
      }),
    [
      nodes,
      positions,
      manualPositions,
      connectedIds,
      activeNodeId,
      selectedNodeId,
      simulationActive,
      impactSet,
    ],
  );

  // Prepare dependency edges.
  const flowEdges: Edge[] = useMemo(
    () =>
      edges.map((edge) => {
        const active =
          Boolean(activeNodeId) &&
          (edge.source === activeNodeId ||
            edge.target === activeNodeId);

        const impacted =
          simulationActive &&
          impactSet.has(edge.source) &&
          impactSet.has(edge.target);

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: "smoothstep",
          animated: active || impacted,

          style: {
            stroke: impacted
              ? "#f87171"
              : active
                ? "#22d3ee"
                : "#29445e",

            strokeWidth: impacted ? 3 : active ? 2.5 : 1.2,

            opacity: simulationActive
              ? impacted
                ? 1
                : 0.15
              : activeNodeId
                ? active
                  ? 1
                  : 0.12
                : 0.65,
          },
        };
      }),
    [edges, activeNodeId, simulationActive, impactSet],
  );

  // Handle node selection.
  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: FlowNode) => {
      onSelectNode?.(node.data.infrastructure);
    },
    [onSelectNode],
  );

  // Save manually dragged node positions.
 const handleNodesChange = useCallback(() => {}, []);

  return (
    <div className="relative h-[720px] w-full overflow-hidden rounded-b-2xl bg-[#08111f]">
      <div className="pointer-events-none absolute left-5 top-5 z-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Network topology
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Drag nodes · Drag background to pan · Scroll to zoom
        </p>
      </div>

      {mounted ? (
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}

          onNodeMouseEnter={(_, node) =>
            setHoveredNodeId(node.id)
          }

          onNodeMouseLeave={() =>
            setHoveredNodeId(null)
          }

          onNodeClick={handleNodeClick}
          onNodesChange={handleNodesChange}

          fitView
fitViewOptions={{
  padding: 0.12,
  minZoom: 0.2,
  maxZoom: 1,
}}

          minZoom={0.1}
          maxZoom={2}

          nodesDraggable
          nodesConnectable={false}
          elementsSelectable

          panOnDrag
          zoomOnScroll
          zoomOnPinch
          zoomOnDoubleClick

          proOptions={{ hideAttribution: true }}
        >
          <Background
            color="#26374c"
            gap={24}
            size={1}
          />

          <Controls
            showInteractive={false}
            className="!border !border-slate-700 !bg-[#111d30] !fill-slate-300"
          />

          <MiniMap
            nodeColor={(node) => {
              const item = (node.data as FlowNodeData).infrastructure;

              if (item.riskClassification === "High") {
                return "#f87171";
              }

              if (item.riskClassification === "Medium") {
                return "#fbbf24";
              }

              return "#34d399";
            }}
            maskColor="rgba(8,17,31,0.75)"
            className="!border !border-slate-700 !bg-[#111d30]"
          />
        </ReactFlow>
      ) : (
        <div className="flex h-full items-center justify-center">
          <div className="text-center">
            <Activity className="mx-auto mb-3 h-8 w-8 animate-pulse text-cyan-400" />

            <p className="text-sm text-slate-400">
              Initializing infrastructure network...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
