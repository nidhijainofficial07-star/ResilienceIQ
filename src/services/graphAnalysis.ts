import type { InfrastructureEdge, InfrastructureNode } from "@/types/infrastructure";

export interface DependencyAnalysis {
  directlyAffected: InfrastructureNode[];
  indirectlyAffected: InfrastructureNode[];
  upstreamDependencies: InfrastructureNode[];
  downstreamDependencies: InfrastructureNode[];
}

function traverse(
  startId: string,
  edges: InfrastructureEdge[],
  nodesById: Map<string, InfrastructureNode>,
  direction: "downstream" | "upstream",
): InfrastructureNode[] {
  const visited = new Set<string>([startId]);
  const ordered: InfrastructureNode[] = [];
  const queue: string[] = [startId];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const currentId = queue[cursor];
    if (!currentId) continue;

    for (const edge of edges) {
      const nextId = direction === "downstream"
        ? edge.source === currentId ? edge.target : undefined
        : edge.target === currentId ? edge.source : undefined;
      if (!nextId || visited.has(nextId)) continue;
      visited.add(nextId);
      queue.push(nextId);
      const node = nodesById.get(nextId);
      if (node) ordered.push(node);
    }
  }

  return ordered;
}

export function analyzeDependencies(
  nodeId: string,
  nodes: InfrastructureNode[],
  edges: InfrastructureEdge[],
): DependencyAnalysis {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const downstream = traverse(nodeId, edges, nodesById, "downstream");
  const upstreamDependencies = traverse(nodeId, edges, nodesById, "upstream");
  const directlyAffectedIds = new Set(
    edges.filter((edge) => edge.source === nodeId).map((edge) => edge.target),
  );

  return {
    directlyAffected: downstream.filter((node) => directlyAffectedIds.has(node.id)),
    indirectlyAffected: downstream.filter((node) => !directlyAffectedIds.has(node.id)),
    upstreamDependencies,
    downstreamDependencies: downstream,
  };
}

export function getDirectlyConnectedIds(nodeId: string, edges: InfrastructureEdge[]): Set<string> {
  const connected = new Set<string>();
  for (const edge of edges) {
    if (edge.source === nodeId) connected.add(edge.target);
    if (edge.target === nodeId) connected.add(edge.source);
  }
  return connected;
}

export function buildImpactSequence(rootId: string, edges: InfrastructureEdge[]): string[] {
  const visited = new Set<string>([rootId]);
  const sequence: string[] = [];
  const queue: string[] = [rootId];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const currentId = queue[cursor];
    if (!currentId) continue;
    for (const edge of edges) {
      if (edge.source !== currentId || visited.has(edge.target)) continue;
      visited.add(edge.target);
      sequence.push(edge.target);
      queue.push(edge.target);
    }
  }

  return sequence;
}