import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CloudRain,
  Cpu,
  Database,
  GitBranch,
  Layers3,
  Network,
  Play,
  Radio,
  RotateCcw,
  RefreshCw,
  BrainCircuit,
  BarChart3,
  ShieldCheck,
  Lightbulb,
  FileDown,
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import InfrastructureGraph from "@/components/network/InfrastructureGraph";
import {
  getDemoNetwork,
  scenarioLabels,
} from "@/data/demoInfrastructure";

import {
  SCENARIOS,
  type Scenario,
} from "@/types/infrastructure";
import { calculateCascadeImpact } from "@/lib/impactSimulation";
import { analyzeInfrastructureImpact } from "@/lib/impactAnalysis";
import type {
  InfrastructureNode,
  OutageRecord,
  OutageSeverity,
} from "@/types/infrastructure";
export const Route = createFileRoute("/")({
  component: Index,
});

const API_URL = "http://127.0.0.1:8000";
const RESILIENCE_RECOMMENDATIONS = [
  {
    title: "Strengthen power backup systems",
    sector: "Power",
    priority: "Critical",
    action:
      "Review backup power capacity and identify alternative supply routes for critical facilities.",
    reason:
      "Power infrastructure can act as a dependency for healthcare, water and communication services.",
  },
  {
    title: "Protect critical water infrastructure",
    sector: "Water",
    priority: "High",
    action:
      "Review flood protection, drainage and backup pumping arrangements at water facilities.",
    reason:
      "Water treatment and pumping services may be disrupted by flooding and power interruptions.",
  },
  {
    title: "Review transport accessibility",
    sector: "Transport",
    priority: "High",
    action:
      "Identify alternative routes for emergency vehicles and essential supply movement.",
    reason:
      "Disruption to bridges and road links can affect emergency response and logistics.",
  },
  {
    title: "Improve emergency communication",
    sector: "Communications",
    priority: "Medium",
    action:
      "Review backup communication channels and emergency alert procedures.",
    reason:
      "Communication disruptions can delay coordination and public warnings.",
  },
];

interface BackendOutage {
  id: number;
  node_id: string;
  node_name: string;
  service: string;
  reason: string;
  severity: OutageSeverity;
  description: string;
  status: "Active" | "Resolved";
  registered_at: string;
}

interface MLResult {
  event_id: string;
  actual_class: string;
  prediction: string;
  confidence: number;
  class_probabilities: Record<string, number>;
  model_version: string;
  prediction_type: string;
  illustrative: boolean;
  feature_importance: {
  feature: string;
  importance: number;
}[];
}

interface ModelInfo {
  model_name: string;
  model_type: string;
  model_version: string;
  target: string;
  classes: string[];
  accuracy: number;
  training_records: number;
  testing_records: number;
  split_method: string;
  features: string[];
  limitation: string;
}

const formatFeatureName = (feature: string) => {
  return feature
    .replace(/^numeric__/, "")
    .replace(/^categorical__/, "")
    .replaceAll("_", " ");
};

export function Index() {
  type DashboardSection =
    | "overview"
    | "network"
    | "risk"
    | "model"
    | "simulation";

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const activeSection: DashboardSection =
    pathname === "/network"
      ? "network"
      : pathname === "/risk"
        ? "risk"
        : pathname === "/model"
          ? "model"
          : pathname === "/simulation"
            ? "simulation"
            : "overview";

  const [selectedScenario, setSelectedScenario] =
    useState<Scenario>("Flood");

  const { nodes, edges } = getDemoNetwork(selectedScenario);
  const [selectedNode, setSelectedNode] =
    useState<InfrastructureNode | null>(null);
  const handleScenarioChange = (scenario: Scenario) => {
  setSelectedScenario(scenario);

  // Clear previous simulation results
  setSimulationOrder([]);
  setSimulationStep(0);
  setSimulationRunning(false);

  // Clear selected infrastructure
  setSelectedNode(null);
};

  const [simulationOrder, setSimulationOrder] = useState<string[]>([]);
  const [simulationStep, setSimulationStep] = useState(0);
  const [simulationRunning, setSimulationRunning] = useState(false);

  const [mlResult, setMlResult] = useState<MLResult | null>(null);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlError, setMlError] = useState("");
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
const [modelInfoLoading, setModelInfoLoading] = useState(false);
const [modelInfoError, setModelInfoError] = useState("");

  // Outage registration states
const [outageLoading, setOutageLoading] = useState(false);
const [outageError, setOutageError] = useState("");
const [outages, setOutages] = useState<OutageRecord[]>([]);

const [outageNodeId, setOutageNodeId] = useState("");
const [outageReason, setOutageReason] = useState("Equipment failure");
const [outageSeverity, setOutageSeverity] =
  useState<OutageSeverity>("High");
const [outageDescription, setOutageDescription] = useState("");

  const impactAnalysis = analyzeInfrastructureImpact(
    nodes,
    simulationOrder.slice(0, simulationStep),
  );

  // Load an actual historical event prediction.
  const fetchMLPrediction = async () => {
    setMlLoading(true);
    setMlError("");

    try {
      const response = await fetch(`${API_URL}/api/predict/sample`);

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const result: MLResult = await response.json();
      setMlResult(result);
    } catch (error) {
      setMlError(
        error instanceof Error
          ? error.message
          : "Unable to connect to ML backend.",
      );
    } finally {
      setMlLoading(false);
    }
  };

// Outage summary calculations
const totalOutages = outages.length;

const activeOutages = outages.filter(
  (outage) => outage.status === "Active"
).length;

const resolvedOutages = outages.filter(
  (outage) => outage.status === "Resolved"
).length;

const criticalOutages = outages.filter(
  (outage) =>
    outage.status === "Active" &&
    outage.severity === "Critical"
).length;

const fetchModelInfo = async () => {
  setModelInfoLoading(true);
  setModelInfoError("");

  try {
    const response = await fetch(`${API_URL}/api/model-info`);

    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }

    const result: ModelInfo = await response.json();
    setModelInfo(result);
  } catch (error) {
    setModelInfoError(
      error instanceof Error
        ? error.message
        : "Unable to load model information."
    );
  } finally {
    setModelInfoLoading(false);
  }
};

const fetchOutages = async () => {
  setOutageLoading(true);
  setOutageError("");

  try {
    const response = await fetch(`${API_URL}/api/outages`);

    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }

    const data: BackendOutage[] = await response.json();

    const formattedOutages: OutageRecord[] = data.map((item) => ({
      id: String(item.id),
      nodeId: item.node_id,
      nodeName: item.node_name,
      service: item.service,
      reason: item.reason,
      severity: item.severity,
      description: item.description,
      status: item.status,
      registeredAt: new Date(item.registered_at).toLocaleString(),
    }));

    setOutages(formattedOutages);

  } catch (error) {
    setOutageError(
      error instanceof Error
        ? error.message
        : "Unable to load outages."
    );
  } finally {
    setOutageLoading(false);
  }
};


 useEffect(() => {
  void fetchMLPrediction();
  void fetchModelInfo();
  void fetchOutages();
}, []);

  // Reveal affected infrastructure nodes one by one.
  useEffect(() => {
    if (!simulationRunning) return;

    if (simulationStep >= simulationOrder.length) {
      setSimulationRunning(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setSimulationStep((current) => current + 1);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [simulationRunning, simulationStep, simulationOrder]);

  

const runSimulation = async () => {
  const activeOutagesList = outages.filter(
    (outage) => outage.status === "Active"
  );

  const latestOutage = activeOutagesList.at(-1);

  if (!latestOutage) {
    alert("Please register an outage before running the simulation.");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/api/outages/${latestOutage.id}/impact`
    );

    if (!response.ok) {
      throw new Error("Failed to analyse infrastructure impact.");
    }

    const result = await response.json();

    const affectedNodes: string[] =
      result.cascade_analysis.affected_node_ids;

    setSimulationOrder(affectedNodes);
    setSimulationStep(0);
    setSimulationRunning(affectedNodes.length > 0);

  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Cascade simulation failed."
    );
  }
};

const registerOutage = async () => {
  if (!outageNodeId) {
    alert("Please select an infrastructure node.");
    return;
  }

  const selectedInfrastructure = nodes.find(
    (node) => node.id === outageNodeId
  );

  if (!selectedInfrastructure) {
    alert("Selected infrastructure node not found.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/outages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        node_id: selectedInfrastructure.id,
        node_name: selectedInfrastructure.name,
        service: selectedInfrastructure.category,
        reason: outageReason,
        severity: outageSeverity,
        description: outageDescription,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to register outage.");
    }

    const created: BackendOutage = await response.json();

    const newOutage: OutageRecord = {
      id: String(created.id),
      nodeId: created.node_id,
      nodeName: created.node_name,
      service: created.service,
      reason: created.reason,
      severity: created.severity,
      description: created.description,
      status: created.status,
      registeredAt: new Date(created.registered_at).toLocaleString(),
    };

setOutages((previous: OutageRecord[]) => [...previous, newOutage]);
    setOutageNodeId("");
    setOutageReason("Equipment failure");
    setOutageSeverity("High");
    setOutageDescription("");

  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Unable to register outage."
    );
  }
};

const resolveOutage = async (outageId: string) => {
  try {
    const response = await fetch(
      `${API_URL}/api/outages/${outageId}/resolve`,
      {
        method: "PATCH",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to resolve outage.");
    }

    const updated: BackendOutage = await response.json();

    setOutages((previous: OutageRecord[]) =>
      previous.map((outage) =>
        outage.id === outageId
          ? {
              ...outage,
              status: updated.status,
            }
          : outage
      )
    );

  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Unable to resolve outage."
    );
  }
};

  const resetSimulation = () => {
    setSimulationOrder([]);
    setSimulationStep(0);
    setSimulationRunning(false);
  };

  const simulationComplete =
    simulationOrder.length > 0 &&
    simulationStep >= simulationOrder.length &&
    !simulationRunning;

  const progress =
    simulationOrder.length > 0
      ? (simulationStep / simulationOrder.length) * 100
      : 0;

  const exportImpactReport = () => {
    const doc = new jsPDF();

    const affectedNodes = nodes.filter((node) =>
      simulationOrder.slice(0, simulationStep).includes(node.id),
    );

    const generatedAt = new Date().toLocaleString();

    // Report heading
    doc.setFontSize(22);
    doc.setTextColor(8, 145, 178);
    doc.text("ResilienceIQ", 14, 20);

    doc.setFontSize(15);
    doc.setTextColor(30, 41, 59);
    doc.text("Disaster Impact Assessment Report", 14, 31);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated: ${generatedAt}`, 14, 39);
    doc.text(
  `Scenario: ${selectedScenario} | Region: Illustrative India demo`,
  14,
  45
);

    // ML prediction summary
    autoTable(doc, {
      startY: 53,
      head: [["ML Prediction", "Result"]],
      body: [
        ["Predicted severity", mlResult?.prediction ?? "Not available"],
        [
          "Model confidence",
          mlResult
            ? `${(mlResult.confidence * 100).toFixed(2)}%`
            : "Not available",
        ],
        ["Actual recorded class", mlResult?.actual_class ?? "Not available"],
        ["Model version", mlResult?.model_version ?? "Not available"],
        ["Prediction type", "Historical flood severity classification"],
      ],
      theme: "grid",
      headStyles: { fillColor: [8, 145, 178] },
      styles: { fontSize: 9, cellPadding: 3 },
    });

    // Simulation summary
    const summaryY =
      (doc as any).lastAutoTable.finalY + 10;

    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text("Infrastructure Impact Summary", 14, summaryY);

    autoTable(doc, {
      startY: summaryY + 5,
      head: [["Metric", "Value"]],
      body: [
        ["Total infrastructure nodes", String(nodes.length)],
        ["Dependency links", String(edges.length)],
        ["Affected nodes reached", String(affectedNodes.length)],
        [
          "Simulation status",
          simulationComplete ? "Completed" : "Not completed",
        ],
        ["Simulation method", "Breadth-First Search (BFS)"],
      ],
      theme: "grid",
      headStyles: { fillColor: [109, 40, 217] },
      styles: { fontSize: 9, cellPadding: 3 },
    });

    // Affected infrastructure
    let currentY = (doc as any).lastAutoTable.finalY + 10;

    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text("Affected Infrastructure Nodes", 14, currentY);

    autoTable(doc, {
      startY: currentY + 5,
      head: [["Infrastructure", "Sector", "Risk", "Severity"]],
      body: affectedNodes.length
        ? affectedNodes.map((node) => [
            node.name,
            node.category,
            node.riskClassification,
            `${node.severity}/100`,
          ])
        : [["No simulated nodes available", "-", "-", "-"]],
      theme: "striped",
      headStyles: { fillColor: [8, 145, 178] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    // Preparedness recommendations
    currentY = (doc as any).lastAutoTable.finalY + 10;

    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text("Resilience Recommendations", 14, currentY);

    autoTable(doc, {
      startY: currentY + 5,
      head: [["Priority", "Sector", "Suggested Action"]],
      body: [
        [
          "Critical",
          "Power",
          "Review backup power capacity and alternative supply routes.",
        ],
        [
          "High",
          "Water",
          "Review flood protection, drainage and backup pumping.",
        ],
        [
          "High",
          "Transport",
          "Identify alternative emergency and supply routes.",
        ],
        [
          "Medium",
          "Communications",
          "Review backup communication and alert procedures.",
        ],
      ],
      theme: "grid",
      headStyles: { fillColor: [180, 83, 9] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    // Disclaimer
    currentY = (doc as any).lastAutoTable.finalY + 12;

    if (currentY > 260) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text("Important Limitations", 14, currentY);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);

    const disclaimer = doc.splitTextToSize(
      "The ML model classifies the severity of documented historical flood events. It does not forecast flood occurrence or actual infrastructure failures. Infrastructure nodes, dependencies, risk values and cascade simulation are illustrative demo data, not verified live infrastructure assessments.",
      180,
    );

    doc.text(disclaimer, 14, currentY + 7);

    doc.save("ResilienceIQ_Disaster_Impact_Report.pdf");
  };

  const highRiskCount = nodes.filter(
    (node) => node.riskClassification === "High",
  ).length;

  const predictionColor =
    mlResult?.prediction === "Severe Flood"
      ? "text-red-400"
      : "text-cyan-400";

  return (
    <div className="min-h-screen bg-[#080d19] text-slate-100">

      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-20 hidden h-screen w-64 border-r border-slate-800 bg-[#0b1220] p-6 lg:block">
        <div className="mb-12 flex items-center gap-3">
          <div className="rounded-xl bg-cyan-500/15 p-2 text-cyan-400">
            <Network size={25} />
          </div>
          <div>
            <h1 className="text-lg font-bold">ResilienceIQ</h1>
            <p className="text-xs text-slate-500">
              Infrastructure Intelligence
            </p>
          </div>
        </div>

        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        
<nav className="space-y-2">
  {[
    { id: "overview", label: "Overview", icon: Activity, to: "/" },
    { id: "network", label: "Infrastructure Network", icon: GitBranch, to: "/network" },
    { id: "risk", label: "Risk Analysis", icon: AlertTriangle, to: "/risk" },
    { id: "model", label: "Model Insights", icon: BrainCircuit, to: "/model" },
    { id: "simulation", label: "Impact Simulation", icon: Layers3, to: "/simulation" },
  ].map((item) => {
    const Icon = item.icon;

    return (
      <Link
        key={item.id}
        to={item.to}
className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition ${
  activeSection === item.id
    ? "bg-cyan-500/10 text-cyan-400"
    : "text-slate-400 hover:bg-slate-800 hover:text-white"
}`}
      >
        <Icon size={18} />
        <span className="text-sm font-medium">
          {item.label}
        </span>
      </Link>
    );
  })}
</nav>


        <div className="absolute bottom-6 left-6 right-6 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            System initialized
          </div>
          <p className="mt-2 text-xs text-slate-500">
            ML backend integration available
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="lg:ml-64">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-5 md:px-10">
          <div>
            <p className="text-sm text-slate-500">
              Infrastructure Intelligence / India
            </p>
            <h2 className="mt-1 text-xl font-semibold">
              Resilience Dashboard
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
              <Database size={14} />
              Demo environment
            </span>
            <div className="rounded-full border border-slate-700 p-2 text-slate-400">
              <Radio size={18} />
            </div>
          </div>
        </header>

        <div className="space-y-8 p-6 md:p-10">

          {activeSection === "overview" && (
  <>

          {/* Welcome */}
          <section className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-medium text-cyan-400">
                DISASTER RESILIENCE MONITORING
              </p>
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                Understand the impact.
                <br />
                <span className="text-cyan-400">
                  Predict the disruption.
                </span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
                Analyse infrastructure dependencies, identify vulnerable
                systems and simulate cascading disaster impacts.
              </p>
            </div>

            
            <div className="flex flex-wrap gap-3">
              <a
                href="#network-section"
                className="flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Explore Network
                <ArrowUpRight size={17} />
              </a>

              <button
                onClick={exportImpactReport}
                className="flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-5 py-3 text-sm font-semibold text-violet-300 transition hover:bg-violet-500/20"
              >
                <FileDown size={17} />
                Export PDF Report
              </button>
            </div>

          </section>


{/* Disaster Scenario Selector */}
<section className="rounded-2xl border border-cyan-500/20 bg-[#0b1220] p-5">
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h3 className="text-lg font-semibold">
        Disaster Scenario Selection
      </h3>
      <p className="mt-1 text-xs text-slate-400">
        Select a disaster to explore its illustrative infrastructure risk profile.
      </p>
    </div>

    <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-400">
      {scenarioLabels[selectedScenario]}
    </span>
  </div>

  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
    {SCENARIOS.map((scenario) => (
      <button
        key={scenario}
        onClick={() => handleScenarioChange(scenario)}
        className={`rounded-xl border px-3 py-4 text-sm font-medium transition ${
          selectedScenario === scenario
            ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
            : "border-slate-700 bg-slate-900 text-slate-400 hover:border-cyan-500/50 hover:text-white"
        }`}
      >
        {scenario}
        {selectedScenario === scenario && (
          <span className="mt-2 block text-xs text-cyan-400">
            Selected
          </span>
        )}
      </button>
    ))}
  </div>

  <p className="mt-4 text-xs text-amber-400/80">
    Scenario risk values are illustrative demo adjustments, not live forecasts.
  </p>
</section>

          {/* Statistics */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Infrastructure Nodes"
              value={String(nodes.length)}
              description="Illustrative demo network"
              icon={<Network size={20} />}
              color="text-cyan-400"
            />
            <StatCard
              title="High Risk Nodes"
              value={String(highRiskCount).padStart(2, "0")}
              description="Illustrative risk classification"
              icon={<AlertTriangle size={20} />}
              color="text-red-400"
            />
            <StatCard
              title="Dependencies"
              value={String(edges.length)}
              description="Demo dependency links"
              icon={<GitBranch size={20} />}
              color="text-violet-400"
            />
            <StatCard
  title="Disaster Scenarios"
  value={String(SCENARIOS.length).padStart(2, "0")}
  description="Available demo scenarios"
  icon={<CloudRain size={20} />}
  color="text-amber-400"
/>
          </section>

          {/* ML Prediction Panel */}
          <section className="rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#102238] to-[#0b1220] p-5 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-cyan-500/15 p-3 text-cyan-400">
                  <BrainCircuit size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">
                    ML Flood Severity Analyzer
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Random Forest · INDOFLOODS historical dataset
                  </p>
                </div>
              </div>

              <button
                onClick={fetchMLPrediction}
                disabled={mlLoading}
                className="flex items-center gap-2 rounded-lg border border-cyan-500/30 px-4 py-2 text-sm text-cyan-300 transition hover:bg-cyan-500/10 disabled:opacity-50"
              >
                <RefreshCw size={15} className={mlLoading ? "animate-spin" : ""} />
                Refresh prediction
              </button>
            </div>

            {mlLoading && (
              <div className="mt-7 flex items-center gap-3 text-sm text-cyan-300">
                <Activity className="animate-pulse" size={18} />
                Requesting prediction from ML backend...
              </div>
            )}

            {mlError && (
              <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                <p className="text-sm font-medium text-red-400">
                  ML backend connection failed
                </p>
                <p className="mt-2 text-xs text-slate-400">{mlError}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Ensure FastAPI is running at {API_URL}.
                </p>
              </div>
            )}

            {mlResult && !mlLoading && (
              <div className="mt-7 grid gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-700 bg-[#0b1220]/80 p-5">
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Predicted flood severity
                  </p>
                  <h4 className={`mt-3 text-3xl font-bold ${predictionColor}`}>
                    {mlResult.prediction}
                  </h4>
                  <p className="mt-3 text-sm text-slate-400">
                    Model confidence:{" "}
                    <span className="font-semibold text-white">
                      {(mlResult.confidence * 100).toFixed(2)}%
                    </span>
                  </p>

                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-cyan-400"
                      style={{
                        width: `${mlResult.confidence * 100}%`,
                      }}
                    />
                  </div>

                  <p className="mt-4 text-xs text-slate-500">
                    Event: {mlResult.event_id}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-[#0b1220]/80 p-5">
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Class probabilities
                  </p>

                  {Object.entries(mlResult.class_probabilities).map(
                    ([label, probability]) => (
                      <div key={label} className="mt-5">
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="text-slate-300">{label}</span>
                          <span className="text-cyan-400">
                            {(probability * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-cyan-400"
                            style={{ width: `${probability * 100}%` }}
                          />
                        </div>
                      </div>
                    ),
                  )}

                  <p className="mt-5 text-xs text-slate-500">
                    Actual recorded class: {mlResult.actual_class}
                  </p>
                </div>
              </div>
            )}

            {mlResult && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/70 pt-4">
                <span className="flex items-center gap-2 text-xs text-emerald-400">
                  <CheckCircle2 size={15} />
                  ML API connected · Model v{mlResult.model_version}
                </span>
                <span className="text-xs text-slate-500">
                  Historical event severity classification
                </span>
              </div>
            )}

            <p className="mt-4 text-xs leading-5 text-amber-400/80">
              This model classifies documented flood-event severity. It does
              not forecast future flood occurrence or predict actual
              infrastructure failures.
            </p>
          </section>
         </>
)}
{activeSection === "model" && (
  <>

          {/* Explainable AI / Model Insights */}
          <section
            id="model-insights"
            className="scroll-mt-6 grid gap-5 lg:grid-cols-5"
          >
            {/* Feature Importance */}
            <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-5 lg:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-500/15 p-3 text-violet-400">
                    <BarChart3 size={21} />
                  </div>
                  <div>
                    <h3 className="font-semibold">
                      What the Model Learned
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Global feature importance · Random Forest
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-300">
                  Top 10 Features
                </span>
              </div>

              <p className="mt-5 text-xs leading-5 text-slate-400">
                These scores show the relative contribution of input
                features to the model's overall classification decisions.
                Higher importance indicates greater influence across
                the trained model.
              </p>

              <div className="mt-6 space-y-5">
                {mlResult?.feature_importance?.map((feature) => (
  <div key={feature.feature}>
    <div className="mb-2 flex items-center justify-between gap-3">
      <div>
        <span className="text-sm text-slate-300">
          {formatFeatureName(feature.feature)}
        </span>
      </div>

      <span className="text-sm font-semibold tabular-nums text-cyan-400">
        {(feature.importance * 100).toFixed(2)}%
      </span>
    </div>

    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
      <div
        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500"
        style={{
          width: `${(feature.importance / 0.08) * 100}%`,
        }}
      />
    </div>
  </div>
))}
              </div>

              <p className="mt-6 border-t border-slate-800 pt-4 text-xs leading-5 text-slate-500">
                Note: Global feature importance is not an explanation
                of an individual prediction. It describes patterns
                learned across the training process.
              </p>
            </div>

            {/* Model Performance */}
            <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-5 lg:col-span-2">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-cyan-500/15 p-3 text-cyan-400">
                  <BrainCircuit size={21} />
                </div>
                <div>
                  <h3 className="font-semibold">Model Performance</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Evaluation on held-out test data
                  </p>
                </div>
              </div>

              <div className="mt-7 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Test accuracy
                </p>
                <div className="mt-2 flex items-end gap-2">
                  <span className="text-4xl font-bold text-cyan-400">
  {modelInfoLoading
    ? "Loading..."
    : modelInfo
      ? `${(modelInfo.accuracy * 100).toFixed(2)}%`
      : "N/A"}
</span>
                  <span className="mb-1 text-xs text-slate-500">
                    Random Forest
                  </span>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-400"
                    style={{
  width: `${modelInfo ? modelInfo.accuracy * 100 : 0}%`,
}}
                  />
                </div>
              </div>

              
<div className="mt-5 grid grid-cols-2 gap-3">
  <div className="rounded-xl bg-slate-900 p-4">
    <p className="text-xs text-slate-500">
      Training records
    </p>
    <p className="mt-2 text-2xl font-bold text-white">
      {modelInfo ? modelInfo.training_records.toLocaleString() : "--"}
    </p>
  </div>

  <div className="rounded-xl bg-slate-900 p-4">
    <p className="text-xs text-slate-500">
      Testing records
    </p>
    <p className="mt-2 text-2xl font-bold text-white">
      {modelInfo ? modelInfo.testing_records.toLocaleString() : "--"}
    </p>
  </div>

  <div className="rounded-xl bg-slate-900 p-4">
    <p className="text-xs text-slate-500">
      Input features
    </p>
    <p className="mt-2 text-2xl font-bold text-white">
      {modelInfo ? modelInfo.features.length : "--"}
    </p>
  </div>

  <div className="rounded-xl bg-slate-900 p-4">
    <p className="text-xs text-slate-500">
      Model version
    </p>
    <p className="mt-2 text-2xl font-bold text-white">
      {modelInfo ? modelInfo.model_version : "--"}
    </p>
  </div>
</div>


              <div className="mt-5 rounded-xl border border-slate-800 p-4">
                <p className="mt-2 text-xs leading-5 text-slate-400">
  {modelInfo
    ? `${modelInfo.split_method}. Test gauges were kept separate from training gauges to evaluate generalisation across locations.`
    : "Loading validation methodology..."}
</p>

{modelInfoLoading && (
  <p className="mt-3 text-xs text-cyan-400">
    Loading model evaluation details...
  </p>
)}

{modelInfoError && (
  <p className="mt-3 text-xs text-red-400">
    Unable to load model information: {modelInfoError}
  </p>
)}
                <p className="mt-4 text-xs leading-5 text-amber-400/80">
  This is an experimental baseline model. Its test accuracy
  should be compared with simpler baseline classifiers before
  drawing conclusions about predictive performance. Predictions
  should not be treated as verified disaster forecasts.
</p>
              </div>
            </div>
          </section>
            </>
)}

          {/* Infrastructure Network */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
              <div>
                <h3 className="font-semibold">
                  Infrastructure Dependency Network
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Explore infrastructure relationships and dependencies
                </p>
              </div>
              <span className="rounded-md border border-slate-700 px-3 py-2 text-xs text-slate-400">
                INDIA / DEMO
              </span>
            </div>
{activeSection === "network" && (
  <>
          <section
            id="network-section"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1220]"
          >
            <InfrastructureGraph
              nodes={nodes}
              edges={edges}
              selectedNodeId={selectedNode?.id}
              onSelectNode={setSelectedNode}
              impactNodeIds={simulationOrder.slice(0, simulationStep)}
              simulationActive={simulationOrder.length > 0}
            />

{/* Outage Registration */}
<div className="border-t border-slate-800 bg-[#101b2d] p-5">
  <div className="flex items-center gap-3">
    <div className="rounded-xl bg-red-500/15 p-3 text-red-400">
      <AlertTriangle size={21} />
    </div>
    <div>
      <h3 className="font-semibold">Outage Registration</h3>
      <p className="mt-1 text-xs text-slate-400">
        Register an infrastructure service disruption to analyse its downstream impact.
      </p>
    </div>
  </div>

  <div className="mt-6 grid gap-4 md:grid-cols-2">

    {/* Infrastructure selection */}
    <div>
      <label className="mb-2 block text-xs font-medium text-slate-400">
        Infrastructure Node
      </label>
      <select
        value={outageNodeId}
        onChange={(event) => setOutageNodeId(event.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none focus:border-cyan-500"
      >
        <option value="">Select infrastructure</option>
        {nodes
          .filter((node) => node.category !== "Hazard")
          .map((node) => (
            <option key={node.id} value={node.id}>
              {node.name} ({node.category})
            </option>
          ))}
      </select>
    </div>

    {/* Outage reason */}
    <div>
      <label className="mb-2 block text-xs font-medium text-slate-400">
        Outage Reason
      </label>
      <select
        value={outageReason}
        onChange={(event) => setOutageReason(event.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none focus:border-cyan-500"
      >
        <option>Equipment failure</option>
        <option>Power disruption</option>
        <option>Flood damage</option>
        <option>Communication failure</option>
        <option>Transport blockage</option>
        <option>Water supply disruption</option>
        <option>Other</option>
      </select>
    </div>

    {/* Severity */}
    <div>
      <label className="mb-2 block text-xs font-medium text-slate-400">
        Outage Severity
      </label>
      <select
        value={outageSeverity}
        onChange={(event) =>
          setOutageSeverity(event.target.value as OutageSeverity)
        }
        className="w-full rounded-lg border border-slate-700 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none focus:border-cyan-500"
      >
        <option value="Low">Low</option>
        <option value="Medium">Medium</option>
        <option value="High">High</option>
        <option value="Critical">Critical</option>
      </select>
    </div>

    {/* Description */}
    <div>
      <label className="mb-2 block text-xs font-medium text-slate-400">
        Description
      </label>
      <input
        type="text"
        value={outageDescription}
        onChange={(event) => setOutageDescription(event.target.value)}
        placeholder="Describe the service disruption..."
        className="w-full rounded-lg border border-slate-700 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
      />
    </div>
  </div>

  <button
    onClick={registerOutage}
    className="mt-5 flex items-center gap-2 rounded-lg bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-400"
  >
    <AlertTriangle size={16} />
    Register Outage
  </button>

{/* Outage Summary Dashboard */}
<div className="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4">

  <div className="rounded-xl border border-slate-700 bg-[#0b1220] p-4">
    <p className="text-xs text-slate-400">Total Outages</p>
    <h3 className="mt-2 text-2xl font-bold text-white">
      {totalOutages}
    </h3>
    <p className="mt-1 text-xs text-slate-500">
      All registered incidents
    </p>
  </div>

  <div className="rounded-xl border border-amber-500/20 bg-[#0b1220] p-4">
    <p className="text-xs text-amber-400">Active Outages</p>
    <h3 className="mt-2 text-2xl font-bold text-amber-400">
      {activeOutages}
    </h3>
    <p className="mt-1 text-xs text-slate-500">
      Requiring attention
    </p>
  </div>

  <div className="rounded-xl border border-emerald-500/20 bg-[#0b1220] p-4">
    <p className="text-xs text-emerald-400">Resolved Outages</p>
    <h3 className="mt-2 text-2xl font-bold text-emerald-400">
      {resolvedOutages}
    </h3>
    <p className="mt-1 text-xs text-slate-500">
      Marked as resolved
    </p>
  </div>

  <div className="rounded-xl border border-red-500/20 bg-[#0b1220] p-4">
    <p className="text-xs text-red-400">Critical Outages</p>
    <h3 className="mt-2 text-2xl font-bold text-red-400">
      {criticalOutages}
    </h3>
    <p className="mt-1 text-xs text-slate-500">
      Active critical incidents
    </p>
  </div>

</div>

  {/* Registered Outages */}
  <div className="mt-7 border-t border-slate-800 pt-5">
    <div className="flex items-center justify-between">
      <h4 className="text-sm font-semibold text-slate-200">
        Registered Outages
      </h4>
      <span className="text-xs text-slate-500">
        {outages.filter((outage) => outage.status === "Active").length} Active
      </span>
    </div>

    {outages.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">
        No outages registered yet.
      </p>
    ) : (
      <div className="mt-4 space-y-3">
        {outages.map((outage) => (
          <div
            key={outage.id}
            className="rounded-xl border border-slate-800 bg-[#0b1220] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  {outage.nodeName}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {outage.service} · {outage.reason}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-xs text-red-400">
                  {outage.severity}
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs ${
                  outage.status === "Active"
                    ? "bg-amber-500/10 text-amber-400"
                    : "bg-emerald-500/10 text-emerald-400"
                }`}>
                  {outage.status}
                </span>
              </div>
            </div>

            {outage.description && (
              <p className="mt-3 text-xs leading-5 text-slate-400">
                {outage.description}
              </p>
            )}

            <p className="mt-3 text-xs text-slate-600">
              Registered: {outage.registeredAt}
            </p>
            {outage.status === "Active" && (
  <button
    onClick={() => resolveOutage(outage.id)}
    className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
  >
    Mark as Resolved
  </button>
)}
          </div>
        ))}
      </div>
    )}
  </div>
</div>
          </section>
  </>
)}

{activeSection === "simulation" && (
  <>
            {/* Simulation controls */}
            <div id="simulation-section" className="scroll-mt-6 border-t border-slate-800 bg-[#101b2d] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <GitBranch size={19} className="text-violet-400" />
                    <h3 className="font-semibold">
                      Cascading Impact Simulation
                    </h3>
                  </div>
                  <p className="mt-2 max-w-xl text-xs leading-5 text-slate-400">
                    The simulation starts from the latest active outage and traces its downstream infrastructure dependencies.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={runSimulation}
                    disabled={simulationRunning}
                    className="flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
                  >
                    <Play size={16} />
                    {simulationRunning ? "Simulating..." : "Run Simulation"}
                  </button>
                  <button
                    onClick={resetSimulation}
                    className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800"
                  >
                    <RotateCcw size={15} />
                    Reset
                  </button>
                </div>
              </div>

              {simulationOrder.length > 0 && (
                <div className="mt-6 rounded-xl border border-slate-700 bg-[#0b1220] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {simulationComplete ? (
                        <CheckCircle2 size={17} className="text-emerald-400" />
                      ) : (
                        <Activity size={17} className="animate-pulse text-cyan-400" />
                      )}
                      <span className="text-sm font-medium text-slate-200">
                        {simulationComplete
                          ? "Simulation completed"
                          : "Tracing dependency impact..."}
                      </span>
                    </div>
                    <span className="text-xs tabular-nums text-cyan-400">
                      {simulationStep} / {simulationOrder.length} nodes
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-cyan-400 transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    {simulationComplete
                      ? "All reachable downstream nodes have been traversed."
                      : "Nodes are being highlighted in breadth-first search order."}
                  </p>
                  <p className="mt-2 text-xs text-amber-400">
                    Illustrative dependency simulation — not a real-world failure prediction.
                  </p>
                </div>
              )}

              {simulationOrder.length === 0 && (
                <p className="mt-4 text-xs text-slate-500">
                  Start the simulation to visualise the downstream impact sequence.
                </p>
              )}
            </div>

            {/* Selected node */}
            {selectedNode && (
              <div className="border-t border-slate-800 bg-[#101b2d] p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cyan-400">
                      Selected infrastructure
                    </p>
                    <h3 className="mt-2 text-lg font-semibold">
                      {selectedNode.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      {selectedNode.category} · {selectedNode.location}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedNode(null)}
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    Clear selection
                  </button>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <DetailCard label="Risk probability" value={`${selectedNode.riskProbability}%`} color="text-cyan-400" />
                  <DetailCard label="Classification" value={selectedNode.riskClassification} color="text-amber-400" />
                  <DetailCard label="Severity" value={`${selectedNode.severity}/100`} color="text-red-400" />
                </div>

                <p className="mt-4 text-xs text-slate-500">
                  {selectedNode.dataSource} · {selectedNode.modelVersion}
                </p>
              </div>
            )}
          


          {/* Impact Analysis */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-5">
              <h3 className="font-semibold">Sector-wise Impact</h3>
              <p className="mt-1 text-xs text-slate-500">
                Distribution of reached infrastructure nodes
              </p>

              {impactAnalysis.totalAffected === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  Run the simulation to view impact analysis.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {impactAnalysis.sectorBreakdown.map((sector) => (
                    <div key={sector.category}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-300">{sector.category}</span>
                        <span className="text-cyan-400">
                          {sector.affectedCount} nodes · {sector.percentage}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-cyan-400 transition-all duration-500" style={{ width: `${sector.percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-5">
              <h3 className="font-semibold">Highest Severity Nodes</h3>
              <p className="mt-1 text-xs text-slate-500">
                Top five reached nodes by illustrative severity
              </p>

              {impactAnalysis.highestRiskNodes.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  No affected nodes yet.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {impactAnalysis.highestRiskNodes.map((node, index) => (
                    <div key={node.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-900 p-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">#{index + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-slate-200">{node.name}</p>
                          <p className="text-xs text-slate-500">{node.category}</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-red-400">
                        {node.severity}/100
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
)}

          {/* Smart Resilience Recommendations */}
          <section className="rounded-2xl border border-slate-800 bg-[#0b1220] p-5 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-amber-500/15 p-3 text-amber-400">
                  <Lightbulb size={23} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">
                    Smart Resilience Recommendations
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Suggested preparedness actions based on infrastructure dependencies
                  </p>
                </div>
              </div>

              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-400">
                Rule-based recommendations
              </span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {RESILIENCE_RECOMMENDATIONS.map((item, index) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-800 bg-[#101b2d] p-5 transition hover:border-cyan-500/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-slate-800 p-2 text-cyan-400">
                        <ShieldCheck size={19} />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">
                          Recommendation {String(index + 1).padStart(2, "0")}
                        </p>
                        <h4 className="mt-1 text-sm font-semibold text-slate-100">
                          {item.title}
                        </h4>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
                        item.priority === "Critical"
                          ? "bg-red-500/10 text-red-400"
                          : item.priority === "High"
                            ? "bg-amber-500/10 text-amber-400"
                            : "bg-cyan-500/10 text-cyan-400"
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>

                  <div className="mt-4">
                    <span className="rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-400">
                      {item.sector} sector
                    </span>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                      Suggested action
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {item.action}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-800 pt-4">
                    <p className="text-xs font-semibold text-slate-500">
                      Why it matters
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      {item.reason}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-5 text-xs leading-5 text-slate-500">
              Recommendations are illustrative preparedness suggestions.
              They are not verified engineering instructions or live
              infrastructure assessments.
            </p>
          </section>

          {/* Engine information */}
          <section id="risk-analysis" className="grid scroll-mt-6 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-5">
              <div className="mb-4 flex items-center gap-3">
                <Cpu className="text-cyan-400" size={20} />
                <h3 className="font-semibold">ML Prediction Engine</h3>
              </div>
              <p className="text-sm leading-6 text-slate-400">
                Random Forest classifier trained on documented flood events,
                rainfall features and catchment characteristics.
              </p>
              <span className="mt-4 inline-block text-xs text-emerald-400">
                {mlResult ? "Trained model connected" : "Waiting for backend"}
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-5">
              <div className="mb-4 flex items-center gap-3">
                <GitBranch className="text-violet-400" size={20} />
                <h3 className="font-semibold">Dependency Analysis Engine</h3>
              </div>
              <p className="text-sm leading-6 text-slate-400">
                A graph-based engine traces infrastructure dependencies
                and estimates potential cascading impacts.
              </p>
              <span className="mt-4 inline-block text-xs text-emerald-400">
                BFS simulation implemented
              </span>
            </div>
          </section>

          <p className="pb-4 text-center text-xs text-slate-600">
            ResilienceIQ · ML historical event classification · Illustrative infrastructure dependency network
          </p>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: string;
  description: string;
  icon: ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <span className={color}>{icon}</span>
      </div>
      <h3 className="text-3xl font-bold">{value}</h3>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function DetailCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-lg bg-slate-900 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
