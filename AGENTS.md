# PAIR AFFAIR — Shared Agent & Team Rules

Every teammate's Antigravity / AI coding assistant reads this file automatically from the repository root. Follow these rules strictly so all 3 branches merge with zero conflicts.

## 1. Strict Folder Ownership (Do Not Touch Another Person's Folder)
- **Divyanshi (`feat/frontend-ui`):** Edit ONLY inside `frontend/`.
- **Bhavika (`feat/aws-and-data`):** Edit ONLY inside `infra/`, `backend/db/`, `backend/ws/`, `backend/handlers/demo_bots.py`, and `cedar_policies/`.
- **Ashu (`feat/ml-and-backend`):** Edit ONLY inside `ml_engine/`, `backend/main.py`, and `README.md`.
- Never edit `CONTRACTS.md`, `AGENTS.md`, or `frontend/src/types/game.ts` on a feature branch without team agreement first.

## 2. Frozen Shared Contracts
- All REST routes, request/response JSON shapes, WebSocket events, DynamoDB tables, and Python helper signatures are locked in `CONTRACTS.md` and `frontend/src/types/game.ts`.
- Do NOT rename any route, JSON field, WebSocket event name, table attribute, or stub function signature.
- Note on standardized name: use `mark_player_dropped` (not `mark_dropped`) in `backend/db/dynamo.py`.

## 3. AWS Region Rule (Critical)
- DynamoDB, S3 Vectors, API Gateway, and Lambda run in **`ap-south-1`** (`AWS_REGION=ap-south-1`).
- If Strands / Amazon Nova Pro (`us.amazon.nova-pro-v1:0`) requires `us-east-1`, pass `region_name` or use a separate `BEDROCK_REGION=us-east-1` env var explicitly inside Bedrock/Strands code—do NOT overwrite global `AWS_REGION` away from `ap-south-1` for DynamoDB/S3 Vectors.

## 4. Secrets & Mock Mode
- NEVER commit `.env`, `.env.aws`, or `.env.local`.
- Divyanshi develops UI using `VITE_MOCK_MODE=true` inside `frontend/.env.local`.
- Bhavika shares `.env.aws` privately via DM (never via Git).
