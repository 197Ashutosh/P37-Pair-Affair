"""PyTorch Bilinear/MLP complementarity model predicting bidirectional skill synergy (0..1)."""

from __future__ import annotations

import random
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torch.nn as nn

MODEL_PATH = Path(__file__).resolve().parent / "comp_model.pt"

# Canonical skill vocabulary for Indian college hackathon & social discovery profiles.
SKILL_VOCAB: tuple[str, ...] = (
    "ai/ml",
    "python",
    "pytorch",
    "react",
    "typescript",
    "figma",
    "ui/ux",
    "aws/cloud",
    "backend/fastapi",
    "node.js",
    "flutter/mobile",
    "cybersecurity",
    "video editing",
    "pitching/product",
    "guitar/vocals",
    "music production",
    "photography",
    "data analytics",
)

INTENT_VOCAB: tuple[str, ...] = (
    "hackathon teammate",
    "co-founder",
    "chill squad",
    "music-anime buddy",
)

_SKILL_ALIASES: dict[str, int] = {
    "ai": 0,
    "ml": 0,
    "ai/ml": 0,
    "genai": 0,
    "llm": 0,
    "python": 1,
    "pytorch": 2,
    "tensorflow": 2,
    "react": 3,
    "frontend": 3,
    "next.js": 3,
    "nextjs": 3,
    "typescript": 4,
    "javascript": 4,
    "js": 4,
    "ts": 4,
    "figma": 5,
    "design": 6,
    "ui": 6,
    "ux": 6,
    "ui/ux": 6,
    "aws": 7,
    "cloud": 7,
    "devops": 7,
    "aws/cloud": 7,
    "backend": 8,
    "fastapi": 8,
    "backend/fastapi": 8,
    "django": 8,
    "node": 9,
    "node.js": 9,
    "nodejs": 9,
    "flutter": 10,
    "mobile": 10,
    "android": 10,
    "flutter/mobile": 10,
    "security": 11,
    "cybersecurity": 11,
    "video": 12,
    "video editing": 12,
    "editing": 12,
    "pitch": 13,
    "product": 13,
    "pitching": 13,
    "pitching/product": 13,
    "marketing": 13,
    "guitar": 14,
    "vocals": 14,
    "singing": 14,
    "guitar/vocals": 14,
    "music": 15,
    "music production": 15,
    "dj": 15,
    "photography": 16,
    "camera": 16,
    "data": 17,
    "analytics": 17,
    "data analytics": 17,
}

# Complementary domain clusters used to generate realistic training supervision.
_HIGH_SYNERGY_PAIRS: tuple[tuple[str, str], ...] = (
    ("ai/ml", "react"),
    ("ai/ml", "figma"),
    ("ai/ml", "ui/ux"),
    ("pytorch", "react"),
    ("backend/fastapi", "react"),
    ("backend/fastapi", "figma"),
    ("aws/cloud", "react"),
    ("aws/cloud", "flutter/mobile"),
    ("python", "ui/ux"),
    ("ai/ml", "pitching/product"),
    ("guitar/vocals", "music production"),
    ("photography", "video editing"),
    ("data analytics", "pitching/product"),
    ("cybersecurity", "aws/cloud"),
)

NUM_SKILLS = len(SKILL_VOCAB)
NUM_INTENTS = len(INTENT_VOCAB)
FEATURE_DIM = NUM_SKILLS * 2 + NUM_INTENTS  # has_vec + wants_vec + intent_one_hot


class ComplementarityNet(nn.Module):
    """Compact symmetric Bilinear + MLP network (<2 MB) scoring mutual skill synergy in [0, 1]."""

    def __init__(self, input_dim: int = FEATURE_DIM, hidden_dim: int = 48) -> None:
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, hidden_dim),
            nn.GELU(),
            nn.Linear(hidden_dim, 24),
            nn.GELU(),
        )
        self.bilinear = nn.Bilinear(24, 24, 16)
        self.head = nn.Sequential(
            nn.Linear(24 + 24 + 16, 32),
            nn.GELU(),
            nn.Linear(32, 1),
            nn.Sigmoid(),
        )

    def forward(self, x1: torch.Tensor, x2: torch.Tensor) -> torch.Tensor:
        """Compute order-invariant complementarity score for (x1, x2)."""
        h1 = self.encoder(x1)
        h2 = self.encoder(x2)
        bi = 0.5 * (self.bilinear(h1, h2) + self.bilinear(h2, h1))
        sym_sum = h1 + h2
        sym_diff = torch.abs(h1 - h2)
        combined = torch.cat([sym_sum, sym_diff, bi], dim=-1)
        return self.head(combined).squeeze(-1)


def _encode_skills(skills: list[str] | tuple[str, ...] | None) -> np.ndarray:
    vec = np.zeros(NUM_SKILLS, dtype=np.float32)
    if not skills:
        return vec
    for raw in skills:
        token = str(raw).strip().lower()
        if not token:
            continue
        if token in _SKILL_ALIASES:
            vec[_SKILL_ALIASES[token]] = 1.0
            continue
        for alias, idx in _SKILL_ALIASES.items():
            if alias in token:
                vec[idx] = 1.0
    return vec


def _encode_intent(intent_mode: str | None) -> np.ndarray:
    vec = np.zeros(NUM_INTENTS, dtype=np.float32)
    text = (intent_mode or "").strip().lower()
    for idx, label in enumerate(INTENT_VOCAB):
        if label in text or any(part in text for part in label.split()):
            vec[idx] = 1.0
            break
    if float(vec.sum()) == 0.0:
        vec[0] = 1.0
    return vec


def encode_player_features(player: dict[str, Any]) -> np.ndarray:
    """Encode a player's has_skills, wants_skills, and intent_mode into a fixed float32 vector."""
    has_vec = _encode_skills(player.get("has_skills"))
    wants_vec = _encode_skills(player.get("wants_skills"))
    intent_vec = _encode_intent(player.get("intent_mode"))
    return np.concatenate([has_vec, wants_vec, intent_vec]).astype(np.float32)


def _oracle_synergy(p1: dict[str, Any], p2: dict[str, Any]) -> float:
    """Ground-truth bidirectional synergy generator for synthetic Indian college dataset."""
    h1 = _encode_skills(p1.get("has_skills"))
    w1 = _encode_skills(p1.get("wants_skills"))
    h2 = _encode_skills(p2.get("has_skills"))
    w2 = _encode_skills(p2.get("wants_skills"))

    # Bidirectional supply-demand match: 1 gives what 2 wants AND 2 gives what 1 wants.
    match_12 = float(np.dot(h1, w2)) / max(float(w2.sum()), 1.0)
    match_21 = float(np.dot(h2, w1)) / max(float(w1.sum()), 1.0)
    bidirectional = 0.5 * (match_12 + match_21)
    mutual_bonus = 0.18 if (match_12 > 0 and match_21 > 0) else 0.0

    # Domain complementarity bonus (e.g., AI/ML + React/Figma).
    pair_bonus = 0.0
    s1_names = {SKILL_VOCAB[i] for i in np.where(h1 > 0.5)[0]}
    s2_names = {SKILL_VOCAB[i] for i in np.where(h2 > 0.5)[0]}
    for a, b in _HIGH_SYNERGY_PAIRS:
        if (a in s1_names and b in s2_names) or (b in s1_names and a in s2_names):
            pair_bonus += 0.14

    # Penalty when both have identical skills with zero complementary wants (e.g., two clones).
    overlap = float(np.dot(h1, h2)) / max(float(np.maximum(h1, h2).sum()), 1.0)
    clone_penalty = 0.22 * overlap if (match_12 == 0 and match_21 == 0) else 0.05 * overlap

    score = 0.18 + 0.58 * bidirectional + mutual_bonus + min(pair_bonus, 0.28) - clone_penalty
    return float(np.clip(score, 0.05, 0.98))


def generate_synthetic_profiles(num_samples: int = 500, seed: int = 42) -> list[dict[str, Any]]:
    """Generate 500 realistic synthetic Indian college student profiles."""
    rng = random.Random(seed)
    archetypes = [
        (["ai/ml", "python", "pytorch"], ["react", "figma", "ui/ux"], "Hackathon Teammate"),
        (["react", "typescript", "figma"], ["ai/ml", "backend/fastapi", "aws/cloud"], "Hackathon Teammate"),
        (["aws/cloud", "backend/fastapi", "python"], ["react", "flutter/mobile", "ui/ux"], "Co-Founder"),
        (["ui/ux", "figma", "pitching/product"], ["ai/ml", "aws/cloud", "flutter/mobile"], "Co-Founder"),
        (["guitar/vocals", "photography"], ["music production", "video editing"], "Music-Anime Buddy"),
        (["music production", "video editing"], ["guitar/vocals", "photography"], "Chill Squad"),
        (["cybersecurity", "python"], ["aws/cloud", "react"], "Hackathon Teammate"),
        (["data analytics", "python"], ["pitching/product", "ui/ux"], "Co-Founder"),
    ]
    profiles: list[dict[str, Any]] = []
    for idx in range(num_samples):
        base_has, base_wants, base_intent = archetypes[idx % len(archetypes)]
        has_skills = list(base_has)
        wants_skills = list(base_wants)
        if rng.random() < 0.45:
            has_skills.append(rng.choice(SKILL_VOCAB))
        if rng.random() < 0.45:
            wants_skills.append(rng.choice(SKILL_VOCAB))
        profiles.append(
            {
                "player_id": f"syn_{idx:03d}",
                "has_skills": list(dict.fromkeys(has_skills)),
                "wants_skills": list(dict.fromkeys(wants_skills)),
                "intent_mode": base_intent if rng.random() < 0.8 else rng.choice(INTENT_VOCAB),
            }
        )
    return profiles


def train_and_save_model(
    output_path: Path = MODEL_PATH,
    num_samples: int = 500,
    num_pairs: int = 2400,
    epochs: int = 28,
    seed: int = 42,
) -> Path:
    """Train the compact PyTorch ComplementarityNet on 500 synthetic profiles and save <2 MB weights."""
    torch.manual_seed(seed)
    rng = random.Random(seed)

    profiles = generate_synthetic_profiles(num_samples=num_samples, seed=seed)
    encoded = [encode_player_features(p) for p in profiles]

    x1_list: list[np.ndarray] = []
    x2_list: list[np.ndarray] = []
    y_list: list[float] = []
    for _ in range(num_pairs):
        i, j = rng.sample(range(len(profiles)), 2)
        x1_list.append(encoded[i])
        x2_list.append(encoded[j])
        y_list.append(_oracle_synergy(profiles[i], profiles[j]))

    x1_tensor = torch.from_numpy(np.vstack(x1_list))
    x2_tensor = torch.from_numpy(np.vstack(x2_list))
    y_tensor = torch.tensor(y_list, dtype=torch.float32)

    model = ComplementarityNet()
    optimizer = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=1e-4)
    criterion = nn.MSELoss()

    model.train()
    batch_size = 128
    for _ in range(epochs):
        perm = torch.randperm(x1_tensor.size(0))
        for start in range(0, x1_tensor.size(0), batch_size):
            batch_idx = perm[start : start + batch_size]
            optimizer.zero_grad()
            preds = model(x1_tensor[batch_idx], x2_tensor[batch_idx])
            loss = criterion(preds, y_tensor[batch_idx])
            loss.backward()
            optimizer.step()

    model.eval()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"state_dict": model.state_dict(), "input_dim": FEATURE_DIM}, output_path)
    return output_path


_CACHED_MODEL: ComplementarityNet | None = None


def load_complementarity_model(model_path: Path = MODEL_PATH) -> ComplementarityNet:
    """Load the cached ComplementarityNet, training comp_model.pt automatically if absent."""
    global _CACHED_MODEL
    if _CACHED_MODEL is not None:
        return _CACHED_MODEL

    if not model_path.exists():
        train_and_save_model(output_path=model_path)

    checkpoint = torch.load(model_path, map_location="cpu", weights_only=True)
    model = ComplementarityNet(input_dim=int(checkpoint.get("input_dim", FEATURE_DIM)))
    model.load_state_dict(checkpoint["state_dict"])
    model.eval()
    _CACHED_MODEL = model
    return _CACHED_MODEL


def score_complementarity(p1: dict[str, Any], p2: dict[str, Any]) -> float:
    """Predict 0..1 bidirectional skill synergy between two players in <15ms on CPU."""
    model = load_complementarity_model()
    f1 = torch.from_numpy(encode_player_features(p1)).unsqueeze(0)
    f2 = torch.from_numpy(encode_player_features(p2)).unsqueeze(0)
    with torch.inference_mode():
        score = float(model(f1, f2).item())
    return float(np.clip(score, 0.0, 1.0))


def compute_complementarity_matrix(players: list[dict[str, Any]]) -> np.ndarray:
    """Batch-score all N*(N-1)/2 pairs on CPU in a single vectorized PyTorch pass."""
    n = len(players)
    if n < 2:
        return np.zeros((n, n), dtype=np.float32)

    model = load_complementarity_model()
    feats = torch.from_numpy(np.vstack([encode_player_features(p) for p in players]))

    idx_i, idx_j = np.triu_indices(n, k=1)
    with torch.inference_mode():
        scores = model(feats[idx_i], feats[idx_j]).cpu().numpy().astype(np.float32)

    matrix = np.zeros((n, n), dtype=np.float32)
    matrix[idx_i, idx_j] = scores
    matrix[idx_j, idx_i] = scores
    return matrix
