
import type { InfrastructureNode } from "@/types/infrastructure";

export interface SectorImpact {
  category: string;
  affectedCount: number;
  percentage: number;
}

export interface ImpactAnalysis {
  totalAffected: number;
  sectorBreakdown: SectorImpact[];
  highestRiskNodes: InfrastructureNode[];
}

export function analyzeInfrastructureImpact(
  nodes: InfrastructureNode[],
  affectedNodeIds: string[],
): ImpactAnalysis {
  const affectedSet = new Set(affectedNodeIds);

  const affectedNodes = nodes.filter((node) =>
    affectedSet.has(node.id),
  );

  // Group affected infrastructure by sector.
  const sectorCounts = new Map<string, number>();

  for (const node of affectedNodes) {
    sectorCounts.set(
      node.category,
      (sectorCounts.get(node.category) ?? 0) + 1,
    );
  }

  const sectorBreakdown = Array.from(
    sectorCounts.entries(),
  )
    .map(([category, affectedCount]) => ({
      category,
      affectedCount,
      percentage: affectedNodes.length
        ? Math.round((affectedCount / affectedNodes.length) * 100)
        : 0,
    }))
    .sort((a, b) => b.affectedCount - a.affectedCount);

  // Rank affected nodes by their illustrative severity.
  const highestRiskNodes = [...affectedNodes]
    .sort((a, b) => b.severity - a.severity)
    .slice(0, 5);

  return {
    totalAffected: affectedNodes.length,
    sectorBreakdown,
    highestRiskNodes,
  };
}
