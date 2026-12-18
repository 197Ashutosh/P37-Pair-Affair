"""3-Head fusion weights, Gaussian social-battery scoring, and Round-2 Keep-Signal bandit updater."""

from __future__ import annotations

import math
from typing import Any

import numpy as np

ENERGY_SIGMA = 1.5

# Intent-adaptive fusion weights (alpha=vibe, beta=skill complementarity, gamma=energy).
INTENT_WEIGHT_TABLE: dict[str, tuple[float, float, float]] = {
    "hackathon teammate": (0.25, 0.55, 0.20),
    "co-founder": (0.25, 0.55, 0.20),
    "chill squad": (0.50, 0.20, 0.30),
    "music-anime buddy": (0.55, 0.15, 0.30),
}
DEFAULT_WEIGHTS: tuple[float, float, float] = (0.40, 0.38, 0.22)


def get_intent_weights(intent_mode: str | None) -> tuple[float, float, float]:
    """Return (alpha, beta, gamma) adapted to the player's intent_mode."""
    key = (intent_mode or "").strip().lower()
    if key in INTENT_WEIGHT_TABLE:
        return INTENT_WEIGHT_TABLE[key]
    for pattern, weights in INTENT_WEIGHT_TABLE.items():
        if pattern in key:
            return weights
    return DEFAULT_WEIGHTS


def compute_energy_score(e1: float | int, e2: float | int, sigma: float = ENERGY_SIGMA) -> float:
    """Gaussian RBF similarity for social_battery (1..5) with sigma=1.5."""
    diff = float(e1) - float(e2)
    return float(math.exp(-(diff * diff) / (2.0 * sigma * sigma)))


def compute_energy_matrix(players: list[dict[str, Any]], sigma: float = ENERGY_SIGMA) -> np.ndarray:
    """Compute symmetric NxN energy compatibility matrix."""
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


def fuse_edge_weights(
    players: list[dict[str, Any]],
    vibe_matrix: np.ndarray,
    comp_matrix: np.ndarray,
    energy_matrix: np.ndarray,
    round_feedback: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Compute final edge weight matrix W(i,j) and component matrices with optional Round 2 bandit update.

    W(i,j) = alpha * S_vibe + beta * S_comp + gamma * S_energy (+ bandit reward delta).
    """
    n = len(players)
    weight_matrix = np.zeros((n, n), dtype=np.float32)
    if n < 2:
        return {
            "weight_matrix": weight_matrix,
            "vibe_matrix": vibe_matrix,
            "comp_matrix": comp_matrix,
            "energy_matrix": energy_matrix,
        }

    # Base per-player adaptive weights averaged symmetrically across each pair.
    player_weights = [get_intent_weights(p.get("intent_mode")) for p in players]

    # Track per-player bandit adjustments from Round 1 mutual Keep Signal feedback.
    alpha_adj = np.zeros(n, dtype=np.float32)
    beta_adj = np.zeros(n, dtype=np.float32)
    gamma_adj = np.zeros(n, dtype=np.float32)
    id_to_idx = {str(p.get("player_id", "")): idx for idx, p in enumerate(players)}

    if round_feedback:
        for edge in round_feedback:
            i = id_to_idx.get(str(edge.get("player_a", "")))
            j = id_to_idx.get(str(edge.get("player_b", "")))
            if i is None or j is None or i == j:
                continue
            mutual_keep = bool(edge.get("keep_a")) and bool(edge.get("keep_b"))
            v_score = float(vibe_matrix[i, j])
            c_score = float(comp_matrix[i, j])
            e_score = float(energy_matrix[i, j])
            reward = 0.08 if mutual_keep else -0.04

            # Reinforce whichever head contributed most on successful handshakes.
            dominant = max((v_score, "v"), (c_score, "c"), (e_score, "e"))[1]
            for idx in (i, j):
                if dominant == "v":
                    alpha_adj[idx] += reward
                elif dominant == "c":
                    beta_adj[idx] += reward
                else:
                    gamma_adj[idx] += reward

    for i in range(n):
        for j in range(i + 1, n):
            a_i, b_i, g_i = player_weights[i]
            a_j, b_j, g_j = player_weights[j]

            a = max(0.05, 0.5 * (a_i + a_j) + 0.5 * float(alpha_adj[i] + alpha_adj[j]))
            b = max(0.05, 0.5 * (b_i + b_j) + 0.5 * float(beta_adj[i] + beta_adj[j]))
            g = max(0.05, 0.5 * (g_i + g_j) + 0.5 * float(gamma_adj[i] + gamma_adj[j]))
            total = a + b + g
            a, b, g = a / total, b / total, g / total

            score = (
                a * float(vibe_matrix[i, j])
                + b * float(comp_matrix[i, j])
                + g * float(energy_matrix[i, j])
            )
            weight_matrix[i, j] = score
            weight_matrix[j, i] = score

    return {
        "weight_matrix": weight_matrix,
        "vibe_matrix": vibe_matrix,
        "comp_matrix": comp_matrix,
        "energy_matrix": energy_matrix,
    }
