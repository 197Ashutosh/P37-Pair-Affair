"""Bedrock Titan Text Embeddings V2 + Amazon S3 Vectors integration with offline fallback."""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)

EMBEDDING_DIM = 1024
DEFAULT_AWS_REGION = "ap-south-1"
DEFAULT_VECTOR_BUCKET = "pair-affair-vectors"
DEFAULT_VECTOR_INDEX = "player-vibes"
TITAN_EMBED_MODEL_ID = "amazon.titan-embed-text-v2:0"

# Lightweight semantic keyword groups so offline fallback preserves real vibe clustering.
_OFFLINE_CONCEPT_BUCKETS: dict[str, tuple[str, ...]] = {
    "anime": ("anime", "manga", "naruto", "one piece", "jjk", "ghibli", "cosplay", "otaku"),
    "music_indie": ("indie", "prateek", "kuhad", "acoustic", "lo-fi", "lofi", "folk", "guitar", "jam"),
    "music_hiphop": ("hip hop", "rap", "dhh", "seedhe maut", "krsna", "trap", "beats", "dj"),
    "music_edm": ("edm", "techno", "house", "synth", "electronic", "rave", "cyber"),
    "tech_ai": ("ai", "ml", "pytorch", "llm", "data", "agent", "python", "robotics"),
    "tech_web": ("react", "frontend", "ui", "ux", "figma", "design", "css", "web"),
    "tech_cloud": ("aws", "cloud", "backend", "docker", "api", "fastapi", "rust", "go"),
    "gaming": ("valorant", "chess", "board", "dnd", "fifa", "minecraft", "gaming", "esports"),
    "food_chai": ("chai", "coffee", "matcha", "maggi", "momo", "ramen", "baking", "cooking"),
    "outdoors": ("bonfire", "trek", "stargazing", "astro", "cycling", "travel", "photo", "camera"),
    "creative": ("film", "cinema", "poetry", "sketch", "origami", "thriller", "mystery", "theatre"),
}


def _is_offline_fallback() -> bool:
    """Return True only when OFFLINE_FALLBACK is explicitly enabled."""
    return os.getenv("OFFLINE_FALLBACK", "false").strip().lower() in {"1", "true", "yes", "on"}


def _get_aws_region() -> str:
    """Return the data/vector AWS region (ap-south-1 per team contract)."""
    return os.getenv("AWS_REGION", DEFAULT_AWS_REGION)


def _get_bedrock_runtime_client() -> Any:
    import boto3

    return boto3.client("bedrock-runtime", region_name=_get_aws_region())


def _get_s3_vectors_client() -> Any:
    import boto3

    return boto3.client("s3vectors", region_name=_get_aws_region())


def profile_to_vibe_text(player: dict[str, Any]) -> str:
    """Format a player profile dictionary into a rich vibe prompt for embedding."""
    has_skills = ", ".join(player.get("has_skills") or [])
    wants_skills = ", ".join(player.get("wants_skills") or [])
    return (
        f"Intent: {player.get('intent_mode', '')} | "
        f"Weird Hobby: {player.get('weird_hobby', '')} | "
        f"Music Vibe: {player.get('music_vibe', '')} | "
        f"Has Skills: {has_skills} | "
        f"Wants Skills: {wants_skills}"
    ).strip()


def _offline_local_embedding(text: str, dim: int = EMBEDDING_DIM) -> np.ndarray:
    """Deterministic 1024-dim L2-normalized float32 vector preserving semantic overlap."""
    vec = np.zeros(dim, dtype=np.float32)
    lowered = text.lower()
    tokens = re.findall(r"[a-z0-9]+", lowered)

    # Hash character n-grams + tokens into sparse signed projections.
    for tok in tokens:
        digest = hashlib.blake2b(tok.encode("utf-8"), digest_size=16).digest()
        idx_a = int.from_bytes(digest[:4], "little") % dim
        idx_b = int.from_bytes(digest[4:8], "little") % dim
        sign_a = 1.0 if (digest[8] & 1) == 0 else -1.0
        sign_b = 1.0 if (digest[9] & 1) == 0 else -1.0
        vec[idx_a] += 1.0 * sign_a
        vec[idx_b] += 0.65 * sign_b

    # Boost shared semantic concept buckets across first 256 dims.
    for bucket_idx, (_, keywords) in enumerate(_OFFLINE_CONCEPT_BUCKETS.items()):
        hits = sum(1 for kw in keywords if kw in lowered)
        if hits:
            for offset in range(6):
                slot = (bucket_idx * 17 + offset * 31) % dim
                vec[slot] += 1.8 * min(hits, 3)

    norm = float(np.linalg.norm(vec))
    if norm > 1e-8:
        vec /= norm
    else:
        vec[0] = 1.0
    return vec


def embed_player_vibe(player: dict[str, Any]) -> np.ndarray:
    """Generate a 1024-dim float32 embedding using Titan Text Embeddings V2 or offline fallback."""
    text = profile_to_vibe_text(player)
    if _is_offline_fallback():
        return _offline_local_embedding(text)

    try:
        client = _get_bedrock_runtime_client()
        body = json.dumps(
            {
                "inputText": text,
                "dimensions": EMBEDDING_DIM,
                "normalize": True,
            }
        )
        response = client.invoke_model(
            modelId=TITAN_EMBED_MODEL_ID,
            contentType="application/json",
            accept="application/json",
            body=body,
        )
        payload = json.loads(response["body"].read())
        vec = np.asarray(payload["embedding"], dtype=np.float32)
        norm = float(np.linalg.norm(vec))
        if norm > 1e-8:
            vec = vec / norm
        return vec
    except Exception as exc:
        logger.warning("Bedrock Titan embedding fallback (%s): %s", type(exc).__name__, exc)
        return _offline_local_embedding(text)


def upsert_player_vector(
    room_code: str,
    player_id: str,
    vector: np.ndarray,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Store a player's 1024-dim vibe vector into Amazon S3 Vectors (or skip in offline mode)."""
    vec_list = np.asarray(vector, dtype=np.float32).tolist()
    vector_key = f"{room_code}#{player_id}"
    meta = {"room_code": room_code, "player_id": player_id}
    if metadata:
        meta.update({k: str(v) for k, v in metadata.items() if v is not None})

    if _is_offline_fallback():
        return {"stored": True, "mode": "offline", "key": vector_key}

    try:
        client = _get_s3_vectors_client()
        bucket = os.getenv("S3_VECTOR_BUCKET", DEFAULT_VECTOR_BUCKET)
        index_name = os.getenv("S3_VECTOR_INDEX", DEFAULT_VECTOR_INDEX)
        client.put_vectors(
            vectorBucketName=bucket,
            indexName=index_name,
            vectors=[
                {
                    "key": vector_key,
                    "data": {"float32": vec_list},
                    "metadata": meta,
                }
            ],
        )
        return {"stored": True, "mode": "s3vectors", "key": vector_key}
    except Exception as exc:
        logger.warning("S3 Vectors put fallback for %s (%s): %s", vector_key, type(exc).__name__, exc)
        return {"stored": False, "mode": "local_cosine_fallback", "key": vector_key}


def query_similar_players(
    room_code: str,
    player_id: str,
    vector: np.ndarray,
    top_k: int = 25,
    local_vectors: dict[str, np.ndarray] | None = None,
) -> dict[str, float]:
    """Query S3 Vectors (or local cosine fallback) for cosine similarities in [0, 1]."""
    if _is_offline_fallback() or local_vectors is not None and _is_offline_fallback():
        sims: dict[str, float] = {}
        if local_vectors:
            for other_id, other_vec in local_vectors.items():
                if other_id == player_id:
                    continue
                cos = float(np.dot(vector, other_vec))
                sims[other_id] = float(np.clip((cos + 1.0) * 0.5, 0.0, 1.0))
        return sims

    client = _get_s3_vectors_client()
    bucket = os.getenv("S3_VECTOR_BUCKET", DEFAULT_VECTOR_BUCKET)
    index_name = os.getenv("S3_VECTOR_INDEX", DEFAULT_VECTOR_INDEX)
    response = client.query_vectors(
        vectorBucketName=bucket,
        indexName=index_name,
        queryVector={"float32": np.asarray(vector, dtype=np.float32).tolist()},
        topK=top_k,
        filter={"room_code": room_code},
        returnDistance=True,
        returnMetadata=True,
    )
    results: dict[str, float] = {}
    for item in response.get("vectors", []):
        other_id = item.get("metadata", {}).get("player_id")
        if not other_id or other_id == player_id:
            continue
        # S3 Vectors cosine distance = 1 - cosine_similarity in [0, 2].
        distance = float(item.get("distance", 1.0))
        cosine_sim = 1.0 - distance
        results[other_id] = float(np.clip((cosine_sim + 1.0) * 0.5, 0.0, 1.0))
    return results


def compute_vibe_matrix(room_code: str, players: list[dict[str, Any]]) -> np.ndarray:
    """Compute symmetric NxN vibe similarity matrix [0, 1] for all players in a room."""
    n = len(players)
    if n == 0:
        return np.zeros((0, 0), dtype=np.float32)

    vectors: list[np.ndarray] = []
    local_map: dict[str, np.ndarray] = {}
    for p in players:
        pid = str(p.get("player_id", ""))
        vec = embed_player_vibe(p)
        vectors.append(vec)
        local_map[pid] = vec
        upsert_player_vector(
            room_code=room_code,
            player_id=pid,
            vector=vec,
            metadata={"codename": p.get("codename", ""), "intent_mode": p.get("intent_mode", "")},
        )

    stacked = np.vstack(vectors)
    raw_cos = stacked @ stacked.T
    # Rescale cosine similarity [-1, 1] -> [0, 1] for downstream bandit fusion.
    matrix = np.clip((raw_cos + 1.0) * 0.5, 0.0, 1.0).astype(np.float32)

    # When live S3 Vectors is active, query S3 Vectors per player and refine known neighbors.
    if not _is_offline_fallback():
        id_to_idx = {str(p.get("player_id", "")): idx for idx, p in enumerate(players)}
        for i, p in enumerate(players):
            pid = str(p.get("player_id", ""))
            try:
                s3_scores = query_similar_players(room_code, pid, vectors[i], top_k=max(n, 10))
                for other_id, sim_val in s3_scores.items():
                    j = id_to_idx.get(other_id)
                    if j is not None and i != j:
                        matrix[i, j] = sim_val
                        matrix[j, i] = sim_val
            except Exception as exc:  # pragma: no cover - live AWS network guard
                logger.warning("S3 Vectors query fallback to local cosine for %s: %s", pid, exc)

    np.fill_diagonal(matrix, 0.0)
    return 0.5 * (matrix + matrix.T)
