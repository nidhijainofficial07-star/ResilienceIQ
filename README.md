# ResilienceIQ 🌐
### Smart Disaster Infrastructure Dependency Analyzer

**Understand Dependencies. Anticipate Impacts. Build Resilience.**

ResilienceIQ is an intelligent infrastructure resilience analysis platform designed to explore how disruptions in essential infrastructure can potentially affect interconnected services.

By combining Machine Learning, graph-based dependency analysis, and outage management, ResilienceIQ provides a unified interface to classify flood severity, visualize infrastructure relationships, simulate cascading impacts, and understand potential downstream disruptions.

---

## 🌟 Overview

Modern cities depend on interconnected infrastructure systems such as electricity, healthcare, water supply, transportation, and communication networks.

A disruption in one infrastructure component may affect other connected services. Understanding these dependencies is important for disaster preparedness and infrastructure resilience.

ResilienceIQ addresses this challenge through two complementary analytical approaches:

- **Machine Learning:** Classifies flood events based on historical environmental and flood-related features.
- **Graph-Based Analysis:** Models infrastructure dependencies and identifies potentially affected downstream nodes when an outage occurs.

The platform also provides outage registration, management, and impact analysis through an interactive dashboard.

---

## ✨ Key Features

### 1. Flood Severity Classification
- Uses a trained Scikit-learn machine learning model.
- Processes flood-related and environmental input features.
- Classifies events into Flood and Severe Flood categories.
- Returns predictions through a FastAPI backend.

### 2. Interactive Infrastructure Dependency Graph
- Visualizes interconnected infrastructure components.
- Represents infrastructure components as graph nodes.
- Represents dependencies through directed edges.
- Supports interactive exploration of the infrastructure network.

### 3. Cascade Impact Simulation
- Simulates the potential downstream impact of an infrastructure disruption.
- Uses NetworkX to analyze directed graph relationships.
- Identifies nodes reachable from an affected infrastructure component.
- Displays potentially affected infrastructure services.

### 4. Outage Management
- Register infrastructure outages.
- Store outage information in a SQLite database.
- View registered outages.
- Track outage status.
- Resolve existing outages.

### 5. Infrastructure Impact Analysis
- Examine the potential impact of a registered outage.
- Identify connected infrastructure components.
- Understand infrastructure dependencies through graph-based analysis.

### 6. Analytics Dashboard
- Provides a centralized interface for infrastructure analysis.
- Combines prediction, dependency visualization, and outage management.
- Presents results in an accessible visual format.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Framework | TanStack Start |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Graph Visualization | React Flow (@xyflow/react) |
| Charts | Recharts |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| Machine Learning | Scikit-learn, Joblib |
| Data Processing | Pandas, NumPy |
| Graph Analysis | NetworkX |

---

## 🏗️ System Architecture

```text
                   ┌──────────────────────┐
                   │        USER          │
                   └──────────┬───────────┘
                              │
                              ▼
                   ┌──────────────────────┐
                   │    REACT FRONTEND    │
                   │   TanStack Start     │
                   └──────────┬───────────┘
                              │
                         API Requests
                              │
                              ▼
                   ┌──────────────────────┐
                   │     FASTAPI API      │
                   └──────────┬───────────┘
                              │
              ┌───────────────┼────────────────┐
              │               │                │
              ▼               ▼                ▼
       ┌────────────┐  ┌─────────────┐  ┌─────────────┐
       │ ML ENGINE  │  │ GRAPH ENGINE│  │ OUTAGE      │
       │            │  │             │  │ MANAGEMENT  │
       └────────────┘  └─────────────┘  └──────┬──────┘
                                               │
                                               ▼
                                      ┌────────────────┐
                                      │ SQLITE DATABASE│
                                      └────────────────┘
```

### How It Works

**Flood Classification Workflow**

1. The user provides flood-related input features.
2. The frontend sends the information to the FastAPI backend.
3. The trained ML model processes the input.
4. The predicted flood severity is returned to the frontend.

**Infrastructure Cascade Workflow**

1. The user registers an infrastructure outage.
2. Outage details are stored in the database.
3. The user selects the affected infrastructure component.
4. The graph engine analyzes directed infrastructure dependencies.
5. Potentially affected downstream nodes are identified.
6. Results are presented through the dashboard.

---

## 📂 Project Structure

```text
ResilienceIQ/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── graph_engine.py
│   │   ├── preprocessing.py
│   │   ├── train.py
│   │   └── __init__.py
│   │
│   ├── data/
│   │   └── raw/
│   │
│   ├── models/
│   │   ├── flood_model.joblib
│   │   └── model_metadata.json
│   │
│   ├── requirements.txt
│   └── resilienceiq.db
│
├── src/
│   ├── components/
│   │   └── network/
│   │       └── InfrastructureGraph.tsx
│   └── routes/
│
├── public/
├── package.json
├── vite.config.ts
└── README.md
```

---

## 🚀 Getting Started

Follow these steps to run ResilienceIQ locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Python 3.10 or later
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ResilienceIQ
```

### 2. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Start the Backend Server

From the `backend` directory, run:

```bash
uvicorn app.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

Access the interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

Check backend health:

```text
http://127.0.0.1:8000/api/health
```

### 4. Set Up the Frontend

Open another terminal and navigate to the project root.

Install dependencies:

```bash
npm install
```

Configure the backend API URL using your frontend environment configuration.

For local development:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

---

## 🧠 Machine Learning Approach

ResilienceIQ includes a trained machine learning classification model built using Scikit-learn.

**Model Objective:** Flood severity classification.

**Classification Categories:**
- Flood
- Severe Flood

The model uses historical flood-event and environmental data to classify the severity category based on the supplied features.

The trained model is stored as a Joblib artifact and loaded by the FastAPI backend.

**Important:** The current ML component performs severity classification. It does not independently forecast future flood events or predict actual infrastructure failures.

---

## 🔗 Infrastructure Dependency Analysis

The infrastructure analysis engine uses NetworkX to represent infrastructure relationships as a directed graph.

- **Nodes:** Infrastructure components and services.
- **Edges:** Directed dependency relationships.
- **Source Node:** The infrastructure component where an outage originates.
- **Affected Nodes:** Downstream nodes reachable through the dependency graph.

The cascade simulation uses graph reachability to illustrate how an outage may affect connected infrastructure.

The current infrastructure network is illustrative demo data and should not be interpreted as a verified representation of real-world infrastructure.

---

## 🔌 API Endpoints

The FastAPI backend exposes endpoints for the main platform operations.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend health |
| GET | `/api/model-info` | Retrieve model information |
| POST | `/api/predict` | Classify flood severity |
| POST | `/api/simulate-cascade` | Run infrastructure cascade analysis |
| GET | `/api/outages` | Retrieve registered outages |
| POST | `/api/outages` | Register a new outage |
| GET | `/api/outages/{outage_id}/impact` | Analyze outage impact |
| PATCH | `/api/outages/{outage_id}/resolve` | Resolve an outage |

Interactive endpoint documentation is available at `/docs`.

---

## 🔮 Future Enhancements

Potential improvements planned for future development include:

- Integration of real-time weather and flood information.
- Verified real-world infrastructure dependency datasets.
- Improved machine learning performance and validation.
- Geospatial infrastructure mapping.
- Integration of live outage information.
- Advanced cascade-risk modelling.
- Role-based access and multi-user collaboration.
- More comprehensive disaster preparedness analytics.

---

## ⚠️ Limitations

- Flood classification performance requires further improvement and validation.
- Infrastructure dependencies currently use illustrative demo data.
- Cascade simulation represents graph-based reachability, not confirmed real-world failure propagation.
- Results should be treated as analytical demonstrations rather than operational emergency predictions.

---

## 🎯 Project Objective

ResilienceIQ aims to make complex infrastructure dependencies easier to visualize, explore, and analyze.

By bringing together machine learning, graph theory, and outage management, the project demonstrates how technology can support infrastructure resilience and disaster preparedness.

---

## 👩‍💻 Developer

**Nidhi Rakesh Jain**

Computer Engineering Student

---

## 🚀 Live Project

🌐 **Live Website:** [ResilienceIQ](https://resilienceiq.vercel.app/)

💻 **GitHub Repository:** [View Source Code](https://github.com/nidhijainofficial07-star/ResilienceIQ)

🎥 **Project Demo:** [Watch the Demonstration](https://drive.google.com/file/d/1M2AIJKnCGX9qi7uSzB96bUT9pu8IpGWM/view?usp=sharing)

Explore the project, review its implementation, and see how machine learning and graph-based infrastructure analysis work together to support disaster resilience.
