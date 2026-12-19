import type { InfrastructureEdge, InfrastructureNode, Scenario } from "@/types/infrastructure";

const demoSource = "Illustrative demo dataset · not a live feed";
const demoModel = "Demo model v0.1 · not an ML prediction";
const demoLocation = "Illustrative · Northeast India";

function makeNode(
  id: string,
  name: string,
  shortName: string,
  category: InfrastructureNode["category"],
  depth: number,
  riskProbability: number,
  status: InfrastructureNode["status"],
): InfrastructureNode {
  return {
    id,
    name,
    shortName,
    category,
    depth,
    status,
    location: demoLocation,
    riskProbability,
    riskClassification: riskProbability >= 65 ? "High" : riskProbability >= 35 ? "Medium" : "Low",
    modelVersion: demoModel,
    dataSource: demoSource,
    severity: Math.min(100, Math.round(riskProbability * 0.82 + depth * 5)),
  };
}

export const demoInfrastructureNodes: InfrastructureNode[] = [
  makeNode("hazard-origin", "Flood event", "Flood event", "Hazard", 0, 100, "Critical"),

  makeNode("sector-power", "Power infrastructure", "Power", "Power", 1, 76, "Critical"),
  makeNode("sector-water", "Water infrastructure", "Water", "Water", 1, 61, "Elevated"),
  makeNode("sector-transport", "Transport infrastructure", "Transport", "Transport", 1, 48, "Elevated"),
  makeNode("sector-comms", "Communications infrastructure", "Communications", "Communications", 1, 54, "Elevated"),

  makeNode("power-north", "North grid substation", "North substation", "Power", 2, 78, "Critical"),
  makeNode("power-river", "Riverbend switching station", "Riverbend station", "Power", 2, 66, "Critical"),
  makeNode("water-central", "Central water treatment", "Water treatment", "Water", 2, 63, "Elevated"),
  makeNode("water-east", "East lift station", "Lift station", "Water", 2, 45, "Elevated"),
  makeNode("transport-bridge", "Eastern river bridge", "River bridge", "Transport", 2, 57, "Elevated"),
  makeNode("transport-junction", "Highway junction 04", "Highway junction", "Transport", 2, 39, "Elevated"),
  makeNode("comms-tower", "North relay tower", "Relay tower", "Communications", 2, 58, "Elevated"),
  makeNode("comms-exchange", "Central exchange", "Central exchange", "Communications", 2, 34, "Operational"),

  makeNode("health-regional", "Regional hospital", "Regional hospital", "Healthcare", 3, 29, "Operational"),
  makeNode("industry-corridor", "Industrial corridor", "Industrial corridor", "Industry", 3, 43, "Elevated"),
  makeNode("emergency-ops", "Emergency operations centre", "Emergency centre", "Emergency", 3, 37, "Elevated"),
  makeNode("community-river", "River district communities", "River communities", "Community", 3, 62, "Elevated"),
  makeNode("health-community", "Community health centre", "Health centre", "Healthcare", 3, 24, "Operational"),
  makeNode("community-water", "Municipal water zone", "Water zone", "Community", 3, 52, "Elevated"),
  makeNode("industry-cooling", "Industrial cooling plant", "Cooling plant", "Industry", 3, 31, "Operational"),
  makeNode("community-east", "Eastern settlement cluster", "East settlements", "Community", 3, 48, "Elevated"),
  makeNode("emergency-ambulance", "Ambulance dispatch hub", "Ambulance hub", "Emergency", 3, 34, "Operational"),
  makeNode("emergency-relief", "Relief distribution depot", "Relief depot", "Emergency", 3, 41, "Elevated"),
  makeNode("community-shelter", "Community shelter network", "Shelter network", "Community", 3, 46, "Elevated"),
  makeNode("industry-freight", "Freight and logistics zone", "Freight zone", "Industry", 3, 28, "Operational"),
  makeNode("emergency-dispatch", "Emergency dispatch network", "Dispatch network", "Emergency", 3, 32, "Operational"),
  makeNode("health-link", "District hospital link", "Hospital link", "Healthcare", 3, 22, "Operational"),
  makeNode("community-alerts", "Public alert network", "Alert network", "Community", 3, 26, "Operational"),
  makeNode("community-local", "Local community clusters", "Local communities", "Community", 3, 39, "Elevated"),
];

export const demoInfrastructureEdges: InfrastructureEdge[] = [
  { id: "hazard-power", source: "hazard-origin", target: "sector-power", kind: "dependency" },
  { id: "hazard-water", source: "hazard-origin", target: "sector-water", kind: "dependency" },
  { id: "hazard-transport", source: "hazard-origin", target: "sector-transport", kind: "dependency" },
  { id: "hazard-comms", source: "hazard-origin", target: "sector-comms", kind: "dependency" },

  { id: "power-north-edge", source: "sector-power", target: "power-north", kind: "dependency" },
  { id: "power-river-edge", source: "sector-power", target: "power-river", kind: "dependency" },
  { id: "water-central-edge", source: "sector-water", target: "water-central", kind: "dependency" },
  { id: "water-east-edge", source: "sector-water", target: "water-east", kind: "dependency" },
  { id: "transport-bridge-edge", source: "sector-transport", target: "transport-bridge", kind: "dependency" },
  { id: "transport-junction-edge", source: "sector-transport", target: "transport-junction", kind: "dependency" },
  { id: "comms-tower-edge", source: "sector-comms", target: "comms-tower", kind: "dependency" },
  { id: "comms-exchange-edge", source: "sector-comms", target: "comms-exchange", kind: "dependency" },

  { id: "power-hospital", source: "power-north", target: "health-regional", kind: "dependency" },
  { id: "power-industry", source: "power-north", target: "industry-corridor", kind: "dependency" },
  { id: "power-ops", source: "power-river", target: "emergency-ops", kind: "dependency" },
  { id: "power-community", source: "power-river", target: "community-river", kind: "dependency" },
  { id: "water-health", source: "water-central", target: "health-community", kind: "dependency" },
  { id: "water-zone", source: "water-central", target: "community-water", kind: "dependency" },
  { id: "water-cooling", source: "water-east", target: "industry-cooling", kind: "dependency" },
  { id: "water-east-settlement", source: "water-east", target: "community-east", kind: "dependency" },
  { id: "transport-ambulance", source: "transport-bridge", target: "emergency-ambulance", kind: "dependency" },
  { id: "transport-relief", source: "transport-bridge", target: "emergency-relief", kind: "dependency" },
  { id: "transport-shelter", source: "transport-junction", target: "community-shelter", kind: "dependency" },
  { id: "transport-freight", source: "transport-junction", target: "industry-freight", kind: "dependency" },
  { id: "comms-dispatch", source: "comms-tower", target: "emergency-dispatch", kind: "dependency" },
  { id: "comms-hospital", source: "comms-tower", target: "health-link", kind: "dependency" },
  { id: "comms-alert", source: "comms-exchange", target: "community-alerts", kind: "dependency" },
  { id: "comms-local", source: "comms-exchange", target: "community-local", kind: "dependency" },
];


export const scenarioLabels: Record<Scenario, string> = {
  Flood: "Flood event",
  Cyclone: "Cyclone event",
  Earthquake: "Earthquake event",
  Heatwave: "Heatwave event",
  "Extreme Rainfall": "Extreme rainfall event",
  Landslide: "Landslide event",
};


export const demoLocations = [
  "India · National scope",
  "Northeast · Illustrative region",
  "East · Illustrative region",
  "South · Illustrative region",
];

export const demoRiskTrend = [
  { period: "D−5", risk: 28 },
  { period: "D−4", risk: 34 },
  { period: "D−3", risk: 39 },
  { period: "D−2", risk: 51 },
  { period: "D−1", risk: 62 },
  { period: "Now", risk: 76 },
];

export const demoSeverityBreakdown = [
  { name: "Critical", count: 3, fill: "var(--risk-critical)" },
  { name: "Elevated", count: 5, fill: "var(--risk-elevated)" },
  { name: "Operational", count: 7, fill: "var(--risk-operational)" },
];


const scenarioRiskAdjustments: Record<
  Scenario,
  Partial<Record<InfrastructureNode["category"], number>>
> = {
  Flood: {
    Power: 12,
    Water: 15,
    Transport: 25,
    Communications: 8,
    Healthcare: 5,
    Community: 18,
    Industry: 10,
    Emergency: 8,
  },

  Cyclone: {
    Power: 25,
    Water: 8,
    Transport: 20,
    Communications: 25,
    Healthcare: 12,
    Community: 18,
    Industry: 15,
    Emergency: 12,
  },

  Earthquake: {
    Power: 20,
    Water: 22,
    Transport: 25,
    Communications: 15,
    Healthcare: 25,
    Community: 25,
    Industry: 20,
    Emergency: 15,
  },

  Heatwave: {
    Power: 25,
    Water: 25,
    Transport: 8,
    Communications: 5,
    Healthcare: 25,
    Community: 20,
    Industry: 12,
    Emergency: 10,
  },

  "Extreme Rainfall": {
    Power: 12,
    Water: 20,
    Transport: 25,
    Communications: 10,
    Healthcare: 8,
    Community: 20,
    Industry: 10,
    Emergency: 8,
  },

  Landslide: {
    Power: 12,
    Water: 15,
    Transport: 30,
    Communications: 18,
    Healthcare: 12,
    Community: 25,
    Industry: 10,
    Emergency: 15,
  },
};

export function getDemoNetwork(scenario: Scenario): {
  nodes: InfrastructureNode[];
  edges: InfrastructureEdge[];
} {
  const adjustments = scenarioRiskAdjustments[scenario];

  const nodes = demoInfrastructureNodes.map((node) => {
    if (node.id === "hazard-origin") {
      return {
        ...node,
        name: scenarioLabels[scenario],
        shortName: scenario,
      };
    }

    const adjustment = adjustments[node.category] ?? 0;

    const riskProbability = Math.max(
      0,
      Math.min(100, node.riskProbability + adjustment)
    );

    const status: InfrastructureNode["status"] =
      riskProbability >= 65
        ? "Critical"
        : riskProbability >= 35
          ? "Elevated"
          : "Operational";

    return {
      ...node,
      riskProbability,
      status,
      riskClassification:
        riskProbability >= 65
          ? "High"
          : riskProbability >= 35
            ? "Medium"
            : "Low",
      severity: Math.min(
        100,
        Math.round(riskProbability * 0.82 + node.depth * 5)
      ),
    };
  });

  return {
    nodes,
    edges: demoInfrastructureEdges,
  };
}
