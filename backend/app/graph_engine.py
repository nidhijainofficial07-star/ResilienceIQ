
import networkx as nx


# --------------------------------------------------
# Illustrative infrastructure nodes
# IDs must match the React frontend exactly.
# --------------------------------------------------

INFRASTRUCTURE_NODES = {
    "hazard-origin": {
        "name": "Flood event",
        "category": "Hazard",
    },
    "sector-power": {
        "name": "Power infrastructure",
        "category": "Power",
    },
    "sector-water": {
        "name": "Water infrastructure",
        "category": "Water",
    },
    "sector-transport": {
        "name": "Transport infrastructure",
        "category": "Transport",
    },
    "sector-comms": {
        "name": "Communications infrastructure",
        "category": "Communications",
    },
    "power-north": {
        "name": "North grid substation",
        "category": "Power",
    },
    "power-river": {
        "name": "Riverbend switching station",
        "category": "Power",
    },
    "water-central": {
        "name": "Central water treatment",
        "category": "Water",
    },
    "water-east": {
        "name": "East lift station",
        "category": "Water",
    },
    "transport-bridge": {
        "name": "Eastern river bridge",
        "category": "Transport",
    },
    "transport-junction": {
        "name": "Highway junction 04",
        "category": "Transport",
    },
    "comms-tower": {
        "name": "North relay tower",
        "category": "Communications",
    },
    "comms-exchange": {
        "name": "Central exchange",
        "category": "Communications",
    },
    "health-regional": {
        "name": "Regional hospital",
        "category": "Healthcare",
    },
    "industry-corridor": {
        "name": "Industrial corridor",
        "category": "Industry",
    },
    "emergency-ops": {
        "name": "Emergency operations centre",
        "category": "Emergency",
    },
    "community-river": {
        "name": "River district communities",
        "category": "Community",
    },
    "health-community": {
        "name": "Community health centre",
        "category": "Healthcare",
    },
    "community-water": {
        "name": "Municipal water zone",
        "category": "Community",
    },
    "industry-cooling": {
        "name": "Industrial cooling plant",
        "category": "Industry",
    },
    "community-east": {
        "name": "Eastern settlement cluster",
        "category": "Community",
    },
    "emergency-ambulance": {
        "name": "Ambulance dispatch hub",
        "category": "Emergency",
    },
    "emergency-relief": {
        "name": "Relief distribution depot",
        "category": "Emergency",
    },
    "community-shelter": {
        "name": "Community shelter network",
        "category": "Community",
    },
    "industry-freight": {
        "name": "Freight and logistics zone",
        "category": "Industry",
    },
    "emergency-dispatch": {
        "name": "Emergency dispatch network",
        "category": "Emergency",
    },
    "health-link": {
        "name": "District hospital link",
        "category": "Healthcare",
    },
    "community-alerts": {
        "name": "Public alert network",
        "category": "Community",
    },
    "community-local": {
        "name": "Local community clusters",
        "category": "Community",
    },
}


# --------------------------------------------------
# Directed infrastructure dependencies
# Source -> Target
# --------------------------------------------------

INFRASTRUCTURE_EDGES = [
    ("hazard-origin", "sector-power"),
    ("hazard-origin", "sector-water"),
    ("hazard-origin", "sector-transport"),
    ("hazard-origin", "sector-comms"),

    ("sector-power", "power-north"),
    ("sector-power", "power-river"),
    ("sector-water", "water-central"),
    ("sector-water", "water-east"),
    ("sector-transport", "transport-bridge"),
    ("sector-transport", "transport-junction"),
    ("sector-comms", "comms-tower"),
    ("sector-comms", "comms-exchange"),

    ("power-north", "health-regional"),
    ("power-north", "industry-corridor"),
    ("power-river", "emergency-ops"),
    ("power-river", "community-river"),
    ("water-central", "health-community"),
    ("water-central", "community-water"),
    ("water-east", "industry-cooling"),
    ("water-east", "community-east"),
    ("transport-bridge", "emergency-ambulance"),
    ("transport-bridge", "emergency-relief"),
    ("transport-junction", "community-shelter"),
    ("transport-junction", "industry-freight"),
    ("comms-tower", "emergency-dispatch"),
    ("comms-tower", "health-link"),
    ("comms-exchange", "community-alerts"),
    ("comms-exchange", "community-local"),
]


# --------------------------------------------------
# Build the dependency graph
# --------------------------------------------------

def build_infrastructure_graph():
    graph = nx.DiGraph()

    for node_id, details in INFRASTRUCTURE_NODES.items():
        graph.add_node(node_id, **details)

    graph.add_edges_from(INFRASTRUCTURE_EDGES)

    return graph


# Create graph instance
infrastructure_graph = build_infrastructure_graph()


# --------------------------------------------------
# Analyze cascading impact
# --------------------------------------------------

def analyze_cascade(start_node_id: str):

    if start_node_id not in infrastructure_graph:
        raise ValueError(
            f"Infrastructure node '{start_node_id}' not found."
        )

    # Find all downstream dependent nodes
    affected_ids = list(
        nx.descendants(infrastructure_graph, start_node_id)
    )

    # Keep output order consistent with graph definition
    affected_ids = [
        node_id
        for node_id in infrastructure_graph.nodes
        if node_id in affected_ids
    ]

    affected_nodes = []

    for node_id in affected_ids:
        details = infrastructure_graph.nodes[node_id]

        affected_nodes.append({
            "node_id": node_id,
            "node_name": details["name"],
            "category": details["category"],
        })

    # Count affected nodes by category
    sector_breakdown = {}

    for node in affected_nodes:
        category = node["category"]

        sector_breakdown[category] = (
            sector_breakdown.get(category, 0) + 1
        )

    return {
        "start_node_id": start_node_id,
        "total_affected": len(affected_nodes),
        "affected_node_ids": affected_ids,
        "affected_nodes": affected_nodes,
        "sector_breakdown": sector_breakdown,
        "illustrative": True,
        "method": "NetworkX directed graph descendant analysis",
    }
