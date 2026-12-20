# PAIR AFFAIR
#### An Agentic AI-Powered Autonomous Matchmaking & Gamified Social Discovery Platform
*"Where Unexpected Pairs Happen."*

Built for **WeMakeDevs × AWS Winter Hacks 2026**. PAIR AFFAIR eliminates cold-approach social awkwardness at winter college fests, mixers, and hackathons by wrapping a **3-Head AI Matchmaker + Graph Solver + AWS Strands Spy Narration** inside a live 20-minute multiplayer social-deduction game paired with the **PAIR AFFAIR 2.0 Urban 3D City RPG** companion world.

## Live Deployment (`ap-south-1`)
- **Frontend (AWS Amplify Hosting):** https://main.d3ker6uwfmtz54.amplifyapp.com
- **Backend REST API (API Gateway + Lambda):** https://6b2p49rdai.execute-api.ap-south-1.amazonaws.com
- **WebSocket API (API Gateway + Lambda):** `wss://g9sq6g7mqc.execute-api.ap-south-1.amazonaws.com/prod`
- **Health Check:** https://6b2p49rdai.execute-api.ap-south-1.amazonaws.com/health
- **Runtime Mode:** `OFFLINE_FALLBACK=true` (zero Bedrock calls), `LOCAL_IN_MEMORY=false` (persisted to 5 Amazon DynamoDB tables in `ap-south-1`), NumPy-accelerated `comp_model.npz` inference.

---

## System Architecture

```mermaid
flowchart LR
    Phones["Mobile Players + Host War-Room (AWS Amplify React + Three.js Urban City RPG)"] -->|REST + WSS| APIGW["Amazon API Gateway (ap-south-1)"]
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
    Lambda --> Cedar["Cedar Privacy Policy + Deterministic Guard (cedar_policies/)"]
    Lambda -->|Live Alerts| APIGW
```

---

## Team Ownership & Branches
- **`feat/frontend-ui` (Divyanshi):** `frontend/` — PAIR AFFAIR 2.0 6-district Urban Gen-Z 3D City RPG (`CityWorld3D`), customizable avatars, Bollywood-style intro, QR handshake + Signal Heist mini-game, procedural soundtrack, Authority gate & live War-Room
- **`feat/aws-and-data` (Bhavika):** `infra/`, `backend/db/`, `backend/ws/`, `backend/handlers/demo_bots.py`, `cedar_policies/`, `tests/`
- **`feat/ml-and-backend` (Ashu):** `ml_engine/`, `backend/main.py`, `README.md`

See [`AGENTS.md`](./AGENTS.md) and [`CONTRACTS.md`](./CONTRACTS.md) for frozen routes, WebSocket events, DynamoDB tables, and region rules.

> **Privacy enforcement honesty note:** `cedar_policies/pair_affair_privacy.cedar` defines the Cedar policy rule (`game_status == "ENDED"` AND `keep_a == true` AND `keep_b == true`). At runtime, `cedar_policies/cedar_guard.py` enforces this exact rule via a strict deterministic Python mirror (not an external Cedar/AVP engine call).

---

## Core Algorithms & Complexity

| Component | Algorithm / Model | Complexity & Target |
|---|---|---|
| **Vibe Head (`embeddings.py`)** | Bedrock Titan V2 (`1024-d`) + S3 Vectors Cosine | O(N log N) ANN query (`ap-south-1`) |
| **Skill Synergy (`complementarity_model.py`)** | Symmetric PyTorch Bilinear + MLP (`0.059 MB`) | O(1) per pair (`<15ms` CPU inference) |
| **Weight Fusion (`bandit_updater.py`)** | Contextual LinUCB Ridge Bandit + Gaussian Energy (sigma=1.5) | Online O(d^3) with d=3 per intent |
| **Role Assignment (`graph_solver.py`)** | Top-3 Compatibility Outlier-to-Impostor (K=1 or 2) | O(N^2) |
| **Round Matching (`graph_solver.py`)** | Edmonds' Blossom (`max_weight_matching`) + Round 2 4-Squad Merge | O(V^3), `~3–5ms` for 21 nodes |
| **Clue Selection (`graph_solver.py`)** | Greedy Minimum Set Cover over distinguishing traits | O(k * \|U\|) (~3 handshakes isolate Impostors) |
| **Live Dropout Recovery (`graph_solver.py`)** | 1-hop / 3-hop Alternating Augmenting-Path Repair | Local subgraph, `<80ms`, strictly degree-1 primary invariant |
| **Agentic Narration (`strands_agents.py`)** | Tool-equipped Strands Agents (`@tool`) + Nova Pro + PII Sanitizer | `<6s` timeout safety fallback |

---

## Local Setup & Verification

### Backend + AI/ML Engine
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r ml_engine/requirements.txt uvicorn

# Run ALL test suites (ML + Graph DSA + FastAPI + DynamoDB + WS + Cedar + Bots + S3 Vectors)
pytest -v -s ml_engine/tests/test_ashu_suite.py
pytest -v tests/

# Start local FastAPI server (zero-cost offline mode)
# PowerShell: $env:LOCAL_IN_MEMORY="true"; $env:OFFLINE_FALLBACK="true"; $env:AUTHORITY_ACCESS_CODE="your-code"; uvicorn backend.main:app --reload --port 8000
uvicorn backend.main:app --reload --port 8000
```

### Frontend (React + Vite + Three.js)
```bash
cd frontend
npm install
npm run typecheck
npm run build
npm run dev
```

Frontend env vars (`frontend/.env.local`, never commit):
- `VITE_MOCK_MODE=false` (set `true` for standalone UI preview without backend)
- `VITE_API_URL=http://127.0.0.1:8000` (or deployed API Gateway HTTP URL)
- `VITE_WS_URL=ws://127.0.0.1:8000/ws` (or deployed `wss://.../prod`)

Backend environment variables:
- `AWS_REGION=ap-south-1` (DynamoDB, S3 Vectors, API Gateway, Lambda)
- `BEDROCK_REGION=us-east-1` (Amazon Nova Pro for Strands Agents)
- `AUTHORITY_ACCESS_CODE=<server-secret>` (required for `POST /authority/login`; never put in frontend code)
- `OFFLINE_FALLBACK=true|false` (`true` for zero-cost local dev, `false` for live AWS Bedrock + S3 Vectors)
- `LOCAL_IN_MEMORY=true|false` (`true` for standalone local testing; `false` persists/hydrates from DynamoDB across Lambda cold starts)
- `WS_MANAGEMENT_ENDPOINT=https://<ws-api-id>.execute-api.ap-south-1.amazonaws.com/prod` (live WebSocket push)
- `S3_VECTOR_BUCKET=pair-affair-vectors` / `S3_VECTOR_INDEX=player-vibes`

---

## AI Coding Tools Credit
In compliance with AWS Winter Hacks 2026 guidelines, AI coding assistants used during development:
- **Google Antigravity (Gemini)** — architecture design, frontend 3D RPG engineering, ML/graph/FastAPI integration, testing, and documentation
- **Visual Studio Code / GitHub Desktop** — IDE, version control, and team collaboration
