
import type { InfrastructureEdge } from "@/types/infrastructure";

/**
 * Calculates downstream infrastructure reachability
 * using Breadth-First Search (BFS).
 *
 * This is a dependency simulation, not a prediction
 * of actual infrastructure failure.
 */
export function calculateCascadeImpact(
  startNodeId: string,
  edges: InfrastructureEdge[],
): string[] {
  // Create adjacency list.
  const adjacency = new Map<string, string[]>();

  for (const edge of edges) {
    const neighbours = adjacency.get(edge.source) ?? [];
    neighbours.push(edge.target);
    adjacency.set(edge.source, neighbours);
  }

  // BFS initialization.
  const visited = new Set<string>([startNodeId]);
  const queue: string[] = [startNodeId];

  // Exclude the initial hazard from affected infrastructure.
  const impactOrder: string[] = [];

  let queueIndex = 0;

  while (queueIndex < queue.length) {
    const current = queue[queueIndex++];

    const neighbours = adjacency.get(current) ?? [];

    for (const neighbour of neighbours) {
      if (!visited.has(neighbour)) {
        visited.add(neighbour);
        queue.push(neighbour);
        impactOrder.push(neighbour);
      }
    }
  }

  return impactOrder;
}
