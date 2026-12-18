# PAIR AFFAIR
#### An Agentic AI-Powered Autonomous Matchmaking & Gamified Social Discovery Platform
*"Where Unexpected Pairs Happen."*

## Team Ownership & Branches
- **`feat/frontend-ui` (Divyanshi):** `frontend/`
- **`feat/aws-and-data` (Bhavika):** `infra/`, `backend/db/`, `backend/ws/`, `backend/handlers/demo_bots.py`, `cedar_policies/`
- **`feat/ml-and-backend` (Ashu):** `ml_engine/`, `backend/main.py`, `README.md`

See [`AGENTS.md`](./AGENTS.md) and [`CONTRACTS.md`](./CONTRACTS.md) before modifying code.

---

## Architecture Highlights (Ashu AI/ML + Backend)
1. **3-Head Matchmaker (`ml_engine/`):**
   - **Vibe Head (`embeddings.py`):** Amazon Bedrock **Titan Text Embeddings V2** (`amazon.titan-embed-text-v2:0`, 1024-dim `float32`) stored & queried via **Amazon S3 Vectors** (`pair-affair-vectors` / `player-vibes`) in `ap-south-1` (with deterministic numpy fallback when `OFFLINE_FALLBACK=true`).
   - **Complementarity Head (`complementarity_model.py`):** Compact PyTorch Bilinear/MLP (`comp_model.pt`, `<2 MB`) trained on 500 synthetic Indian college profiles scoring bidirectional skill synergy in `<15ms` on CPU.
   - **Energy & Bandit Head (`bandit_updater.py`):** Gaussian social-battery similarity (`sigma=1.5`), intent-adaptive fusion `(alpha, beta, gamma)`, and Round 2 mutual Keep-Signal weight adaptation.
2. **Graph Math & `<80ms` Auto-Heal (`ml_engine/graph_solver.py`):**
   - **Outlier-to-Impostor:** Promotes lowest-compatibility outliers into Hidden Impostors (`K=1` for `N<=6`, `K=2` for `7<=N<=25`).
   - **Blossom Maximum-Weight Matching:** `networkx.max_weight_matching` avoiding repeated Round 1 edges and forming 4-person squads in Round 2.
   - **Greedy Set-Cover Clues:** Picks distinguishing traits so ~3 handshakes logically isolate Impostors.
   - **Local Augmenting-Path Auto-Heal:** Rewires orphaned partners in `<80ms` when players drop without resetting active pairs.
3. **Agentic Narration & FastAPI Glue (`ml_engine/strands_agents.py`, `backend/main.py`):**
   - **AWS Strands Agents SDK** (`SpymasterAgent` + `SaboteurHandlerAgent`) backed by **Amazon Nova Pro** (`us.amazon.nova-pro-v1:0`) using explicit `BEDROCK_REGION=us-east-1` while keeping `AWS_REGION=ap-south-1` for DynamoDB & S3 Vectors, plus `<6s` fallback safety net.
   - **FastAPI + Mangum** implementing all frozen REST routes in [`CONTRACTS.md`](./CONTRACTS.md).

---

## Local Setup & Verification

```bash
pip install -r ml_engine/requirements.txt

# Run ML, Graph Solver, Benchmark, and End-to-End FastAPI tests (offline mode)
pytest -s ml_engine/tests/test_ashu_suite.py

# Start local FastAPI server
uvicorn backend.main:app --reload --port 8000
```

Environment flags:
- `AWS_REGION=ap-south-1` (DynamoDB, S3 Vectors, API Gateway, Lambda)
- `BEDROCK_REGION=us-east-1` (Bedrock Nova Pro for Strands Agents)
- `OFFLINE_FALLBACK=true|false` (`true` for zero-cost local dev, `false` for live AWS Bedrock + S3 Vectors)
- `LOCAL_IN_MEMORY=true|false` (`true` for standalone local testing before merging Bhavika's DynamoDB module)

---

## AI Coding Tools Credit
In compliance with AWS Winter Hacks 2026 rules, AI coding assistants used during development:
- **Google Antigravity (Gemini)** — architecture planning, ML/graph/FastAPI implementation, testing, and integration
- **Visual Studio Code / GitHub** — IDE, version control, and team collaboration
