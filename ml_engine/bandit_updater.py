from __future__ import annotations

import math
from typing import Any

import numpy as np

ENERGY_SIGMA = 1.5


INTENT_WEIGHT_TABLE: dict[str, tuple[float, float, float]] = {
    "hackathon teammate": (0.25, 0.55, 0.20),
    "co-founder": (0.25, 0.55, 0.20),
    "chill squad": (0.50, 0.20, 0.30),
    "music-anime buddy": (0.55, 0.15, 0.30),
}
DEFAULT_WEIGHTS: tuple[float, float, float] = (0.40, 0.38, 0.22)


def _canonical_intent(intent_mode: str | None) -> str:
    key = (intent_mode or "").strip().lower()
    if key in INTENT_WEIGHT_TABLE:
        return key
    for pattern in INTENT_WEIGHT_TABLE:
        if pattern in key:
            return pattern
    return "default"


def get_intent_weights(intent_mode: str | None) -> tuple[float, float, float]:

    canon = _canonical_intent(intent_mode)
    return INTENT_WEIGHT_TABLE.get(canon, DEFAULT_WEIGHTS)


def compute_energy_score(e1: float | int, e2: float | int, sigma: float = ENERGY_SIGMA) -> float:

    diff = float(e1) - float(e2)
    return float(math.exp(-(diff * diff) / (2.0 * sigma * sigma)))


def compute_energy_matrix(players: list[dict[str, Any]], sigma: float = ENERGY_SIGMA) -> np.ndarray:

    n = len(players)
    if n == 0:
        return np.zeros((0, 0), dtype=np.float32)

    energies = np.asarray(
        [float(p.get("social_battery", 3) or 3) for p in players], dtype=np.float32
    )
    diffs = energies[:, None] - energies[None, :]
    matrix = np.exp(-(diffs * diffs) / (2.0 * sigma * sigma)).astype(np.float32)
    np.fill_diagonal(matrix, 0.0)
    return matrix


class ContextualLinUCBBandit:


    def __init__(self, reg_lambda: float = 2.0, ucb_alpha: float = 0.08) -> None:
        self.reg_lambda = reg_lambda
        self.ucb_alpha = ucb_alpha
        self.A: dict[str, np.ndarray] = {}
        self.b: dict[str, np.ndarray] = {}
        self.updates: int = 0

    def _ensure_arm(self, intent_key: str) -> None:
        if intent_key not in self.A:
            prior = np.asarray(get_intent_weights(intent_key), dtype=np.float64)
            self.A[intent_key] = self.reg_lambda * np.eye(3, dtype=np.float64)
            self.b[intent_key] = self.reg_lambda * prior

    def update(self, intent_mode: str | None, feature_vec: np.ndarray, reward: float) -> None:

        canon = _canonical_intent(intent_mode)
        self._ensure_arm(canon)
        x = np.asarray(feature_vec, dtype=np.float64).reshape(3)
        self.A[canon] += np.outer(x, x)
        self.b[canon] += float(reward) * x
        self.updates += 1

    def theta(self, intent_mode: str | None) -> np.ndarray:

        canon = _canonical_intent(intent_mode)
        self._ensure_arm(canon)
        raw_theta = np.linalg.solve(self.A[canon], self.b[canon])
        clipped = np.clip(raw_theta, 0.05, None)
        return clipped / float(np.sum(clipped))

    def score_pair(self, intent_a: str | None, intent_b: str | None, feature_vec: np.ndarray) -> float:

        x = np.asarray(feature_vec, dtype=np.float64).reshape(3)
        scores: list[float] = []
        for intent in (intent_a, intent_b):
            canon = _canonical_intent(intent)
            self._ensure_arm(canon)
            a_inv = np.linalg.inv(self.A[canon])
            theta_norm = self.theta(canon)
            exploit = float(np.dot(theta_norm, x))
            explore = self.ucb_alpha * float(math.sqrt(max(0.0, float(x @ a_inv @ x))))
            scores.append(exploit + explore)
        return float(np.clip(0.5 * sum(scores), 0.0, 1.0))

    def telemetry(self) -> dict[str, Any]:

        return {
            "updates": self.updates,
            "learned_thetas": {
                k: [round(float(val), 3) for val in self.theta(k)]
                for k in sorted(self.A.keys())
            },
        }


def fuse_edge_weights(
    players: list[dict[str, Any]],
    vibe_matrix: np.ndarray,
    comp_matrix: np.ndarray,
    energy_matrix: np.ndarray,
    round_feedback: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:

    n = len(players)
    weight_matrix = np.zeros((n, n), dtype=np.float32)
    bandit = ContextualLinUCBBandit()

    if n < 2:
        return {
            "weight_matrix": weight_matrix,
            "vibe_matrix": vibe_matrix,
            "comp_matrix": comp_matrix,
            "energy_matrix": energy_matrix,
            "bandit_telemetry": bandit.telemetry(),
        }

    id_to_idx = {str(p.get("player_id", "")): idx for idx, p in enumerate(players)}

    if round_feedback:
        for edge in round_feedback:
            i = id_to_idx.get(str(edge.get("player_a", "")))
            j = id_to_idx.get(str(edge.get("player_b", "")))
            if i is None or j is None or i == j:
                continue
            keep_a = bool(edge.get("keep_a"))
            keep_b = bool(edge.get("keep_b"))
            if keep_a and keep_b:
                reward = 1.0
            elif keep_a or keep_b:
                reward = 0.35
            else:
                reward = 0.0
            feat = np.asarray(
                [float(vibe_matrix[i, j]), float(comp_matrix[i, j]), float(energy_matrix[i, j])],
                dtype=np.float64,
            )
            bandit.update(players[i].get("intent_mode"), feat, reward)
            bandit.update(players[j].get("intent_mode"), feat, reward)

    for i in range(n):
        intent_i = players[i].get("intent_mode")
        for j in range(i + 1, n):
            feat = np.asarray(
                [float(vibe_matrix[i, j]), float(comp_matrix[i, j]), float(energy_matrix[i, j])],
                dtype=np.float64,
            )
            score = bandit.score_pair(intent_i, players[j].get("intent_mode"), feat)
            weight_matrix[i, j] = score
            weight_matrix[j, i] = score

    return {
        "weight_matrix": weight_matrix,
        "vibe_matrix": vibe_matrix,
        "comp_matrix": comp_matrix,
        "energy_matrix": energy_matrix,
        "bandit_telemetry": bandit.telemetry(),
    }
