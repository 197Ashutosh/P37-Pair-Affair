# PAIR AFFAIR
#### An Agentic AI-Powered Autonomous Matchmaking & Gamified Social Discovery Platform
*"Where Unexpected Pairs Happen."*

Built for **WeMakeDevs × AWS Winter Hacks 2026**. PAIR AFFAIR eliminates cold-approach social awkwardness at winter college fests, mixers, and hackathons by wrapping a **3-Head AI Matchmaker + Graph Solver + AWS Strands Spy Narration** inside a live 20-minute multiplayer mystery thriller.

---

## System Architecture

```mermaid
flowchart LR
    Phones["Mobile Players + Host War-Room (AWS Amplify React)"] -->|REST + WSS| APIGW["Amazon API Gateway (ap-south-1)"]
    APIGW --> Lambda["AWS Lambda Python 3.12 (FastAPI + Mangum)"]

    subgraph AI_DSA["Ashu AI/ML & Graph Engine (ml_engine/)"]
        Titan["Bedrock Titan Embeddings V2 (1024-d)"] --> S3V["Amazon S3 Vectors (pair-affair-vectors)"]
        Torch["PyTorch Bilinear/MLP (comp_model.pt)"] --> Bandit["Contextual LinUCB Bandit"]
        S3V --> Bandit
        Bandit --> Graph["Blossom Matching + Outlier-to-Impostor + Set-Cover + Augmenting-Path Auto-Heal"]
        Strands["AWS Strands Agents (@tool Spymaster + Saboteur, Nova Pro us-east-1)"] --> Lambda
    end

    Lambda --> AI_DSA
    Lambda --> DDB["5 Amazon DynamoDB Tables (ap-south-1)"]
    Lambda --> Cedar["AWS Cedar Privacy Guard (PII Hard-Deny)"]
    Lambda -->|Live Alerts| APIGW
```

---

## Team Ownership & Branches
- **`feat/frontend-ui` (Divyanshi):** `frontend/` — 10 cyber-noir mobile & host War-Room screens
- **`feat/aws-and-data` (Bhavika):** `infra/`, `backend/db/`, `backend/ws/`, `backend/handlers/demo_bots.py`, `cedar_policies/`
- **`feat/ml-and-backend` (Ashu):** `ml_engine/`, `backend/main.py`, `README.md`

See [`AGENTS.md`](./AGENTS.md) and [`CONTRACTS.md`](./CONTRACTS.md) for frozen routes, WebSocket events, DynamoDB tables, and region rules.

---

## Core Algorithms & Complexity

| Component | Algorithm / Model | Complexity & Target |
|---|---|---|
| **Vibe Head (`embeddings.py`)** | Bedrock Titan V2 (`1024-d`) + S3 Vectors Cosine | $O(N \log N)$ ANN query (`ap-south-1`) |
| **Skill Synergy (`complementarity_model.py`)** | Symmetric PyTorch Bilinear + MLP (`0.059 MB`) | $O(1)$ per pair (`<15ms` CPU inference) |
| **Weight Fusion (`bandit_updater.py`)** | Contextual LinUCB Ridge Bandit + Gaussian Energy ($\sigma=1.5$) | Online $O(d^3)$ with $d=3$ per intent |
| **Role Assignment (`graph_solver.py`)** | Top-3 Compatibility Outlier-to-Impostor ($K=1$ or $2$) | $O(N^2)$ |
| **Round Matching (`graph_solver.py`)** | Edmonds' Blossom (`max_weight_matching`) + Round 2 4-Squad Merge | $O(V^3)$, `~3–5ms` for 21 nodes |
| **Clue Selection (`graph_solver.py`)** | Greedy Minimum Set Cover over distinguishing traits | $O(k \cdot \|U\|)$ (~3 handshakes isolate Impostors) |
| **Live Dropout Recovery (`graph_solver.py`)** | 1-hop / 3-hop Alternating Augmenting-Path Repair | Local subgraph, `<80ms`, strictly degree-1 primary invariant |
| **Agentic Narration (`strands_agents.py`)** | Tool-equipped Strands Agents (`@tool`) + Nova Pro + PII Sanitizer | `<6s` timeout safety fallback |

---

## Local Setup & Verification

```bash
pip install -r ml_engine/requirements.txt

# Run ML, Contextual LinUCB, Graph DSA benchmarks, and FastAPI end-to-end tests
pytest -v -s ml_engine/tests/test_ashu_suite.py

# Start local FastAPI server
uvicorn backend.main:app --reload --port 8000
```

Environment variables:
- `AWS_REGION=ap-south-1` (DynamoDB, S3 Vectors, API Gateway, Lambda)
- `BEDROCK_REGION=us-east-1` (Amazon Nova Pro for Strands Agents)
- `OFFLINE_FALLBACK=true|false` (`true` for zero-cost local dev, `false` for live AWS Bedrock + S3 Vectors)
- `LOCAL_IN_MEMORY=true|false` (`true` for standalone local testing; `false` hydrates from DynamoDB across Lambda cold starts)

---

## AI Coding Tools Credit
In compliance with AWS Winter Hacks 2026 guidelines, AI coding assistants used during development:
- **Google Antigravity (Gemini)** — architecture design, ML/graph/FastAPI implementation, testing, and documentation
- **Visual Studio Code / GitHub Desktop** — IDE, version control, and team collaboration
