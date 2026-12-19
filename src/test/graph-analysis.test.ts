import { describe, expect, it } from "vitest";
import { demoInfrastructureEdges, demoInfrastructureNodes } from "@/data/demoInfrastructure";
import { analyzeDependencies, buildImpactSequence } from "@/services/graphAnalysis";

describe("infrastructure dependency analysis", () => {
  it("separates direct and indirect impacts while preserving upstream links", () => {
    const result = analyzeDependencies("sector-power", demoInfrastructureNodes, demoInfrastructureEdges);

    expect(result.directlyAffected.map((node) => node.id)).toEqual(["power-north", "power-river"]);
    expect(result.indirectlyAffected.map((node) => node.id)).toEqual([
      "health-regional",
      "industry-corridor",
      "emergency-ops",
      "community-river",
    ]);
    expect(result.upstreamDependencies.map((node) => node.id)).toEqual(["hazard-origin"]);
  });

  it("orders demo simulation impacts by dependency depth without repeating nodes", () => {
    const sequence = buildImpactSequence("hazard-origin", demoInfrastructureEdges);

    expect(sequence.slice(0, 4)).toEqual([
      "sector-power",
      "sector-water",
      "sector-transport",
      "sector-comms",
    ]);
    expect(new Set(sequence).size).toBe(sequence.length);
    expect(sequence).toHaveLength(demoInfrastructureNodes.length - 1);
  });
});