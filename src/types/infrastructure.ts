export const SCENARIOS = [
  "Flood",
  "Cyclone",
  "Earthquake",
  "Heatwave",
  "Extreme Rainfall",
  "Landslide",
] as const;
export type Scenario = (typeof SCENARIOS)[number];

export type InfrastructureCategory =
  | "Hazard"
  | "Power"
  | "Water"
  | "Transport"
  | "Communications"
  | "Healthcare"
  | "Industry"
  | "Emergency"
  | "Community";

export type OperationalStatus = "Critical" | "Elevated" | "Operational";
export type RiskClassification = "High" | "Medium" | "Low";

export interface InfrastructureNode {
  id: string;
  name: string;
  shortName: string;
  category: InfrastructureCategory;
  status: OperationalStatus;
  location: string;
  riskProbability: number;
  riskClassification: RiskClassification;
  modelVersion: string;
  dataSource: string;
  severity: number;
  depth: number;
}

export interface InfrastructureEdge {
  id: string;
  source: string;
  target: string;
  kind: "dependency";
}

export interface RiskPrediction {
  nodeId: string;
  probability: number;
  classification: RiskClassification;
  modelVersion: string;
  illustrative: true;
}

export interface SimulationResult {
  scenario: Scenario;
  location: string;
  affectedNodeIds: string[];
  summary: string;
  illustrative: true;
}

export interface InfrastructureNodeView extends InfrastructureNode {
  isDimmed: boolean;
  isSelected: boolean;
  isImpactActive: boolean;
  showLabel: boolean;
}


export type OutageStatus = "Active" | "Resolved";

export type OutageSeverity = "Low" | "Medium" | "High" | "Critical";

export interface OutageRecord {
  id: string;
  nodeId: string;
  nodeName: string;
  service: InfrastructureCategory;
  reason: string;
  severity: OutageSeverity;
  description: string;
  status: OutageStatus;
  registeredAt: string;
}
