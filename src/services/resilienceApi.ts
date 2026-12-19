import type {
  InfrastructureEdge,
  InfrastructureNode,
  RiskPrediction,
  Scenario,
  SimulationResult,
} from "@/types/infrastructure";

interface NetworkResponse {
  nodes: InfrastructureNode[];
  edges: InfrastructureEdge[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = import.meta.env.VITE_API_URL;
  if (!baseUrl) {
    throw new Error("FastAPI is not connected. Set VITE_API_URL to enable live infrastructure data.");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!response.ok) throw new Error(`Resilience service returned ${response.status}.`);
  return (await response.json()) as T;
}

export const resilienceApi = {
  getNetwork: () => request<NetworkResponse>("/api/network"),
  predict: (nodeId: string) => request<RiskPrediction>("/api/predict", {
    method: "POST",
    body: JSON.stringify({ node_id: nodeId }),
  }),
  simulate: (scenario: Scenario, location: string) => request<SimulationResult>("/api/simulate", {
    method: "POST",
    body: JSON.stringify({ scenario, location }),
  }),
  getNode: (nodeId: string) => request<InfrastructureNode>(`/api/nodes/${encodeURIComponent(nodeId)}`),
};