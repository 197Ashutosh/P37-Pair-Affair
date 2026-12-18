"""Graph math engine: Outlier-to-Impostor picker, Blossom matching, Set-Cover clues, and <80ms Auto-Heal."""

from __future__ import annotations

import hashlib
import random
import time
from typing import Any

import networkx as nx
import numpy as np


def _pair_key(id_a: str, id_b: str) -> tuple[str, str]:
    return (id_a, id_b) if id_a < id_b else (id_b, id_a)


def _deterministic_cipher(seed_str: str) -> tuple[str, str]:
    """Generate a split spy cipher code (e.g. 'FROST-9K') and 4-digit handshake PIN."""
    digest = hashlib.sha256(seed_str.encode("utf-8")).hexdigest().upper()
    prefixes = ("FROST", "NOVA", "BLIZZ", "CIPHER", "EMBER", "GLINT", "AURORA", "PRISM")
    prefix = prefixes[int(digest[:2], 16) % len(prefixes)]
    suffix = f"{int(digest[2:4], 16) % 9 + 1}{digest[4]}"
    pin = f"{(int(digest[5:9], 16) % 9000) + 1000:04d}"
    return f"{prefix}-{suffix}", pin


def assign_roles_with_outlier_impostors(
    players: list[dict[str, Any]],
    weight_matrix: np.ndarray,
    seed: int | None = None,
) -> dict[str, Any]:
    """Pick K=1 Impostor (N<=6) or K=2 (7<=N<=25) using Top-3 compatibility outliers + noise.

    Returns {agent_ids, impostor_ids, roles, compatibility_scores}.
    """
    n = len(players)
    if n == 0:
        return {"agent_ids": [], "impostor_ids": [], "roles": {}, "compatibility_scores": {}}

    rng = np.random.default_rng(seed)
    scores: dict[str, float] = {}
    priorities: list[tuple[float, int, str]] = []

    for i, p in enumerate(players):
        pid = str(p.get("player_id", f"p_{i}"))
        row = np.delete(weight_matrix[i], i) if n > 1 else np.asarray([0.0], dtype=np.float32)
        top_k = min(3, len(row))
        top_mean = float(np.mean(np.sort(row)[-top_k:])) if top_k > 0 else 0.0
        scores[pid] = round(top_mean, 4)
        noise = float(rng.normal(0.0, 0.08))
        priority = -top_mean + noise
        priorities.append((priority, i, pid))

    priorities.sort(key=lambda item: item[0], reverse=True)

    if n < 3:
        k = 0
    elif n <= 6:
        k = 1
    elif n <= 25:
        k = 2
    else:
        k = max(2, min(4, round(n * 0.1)))

    impostor_ids = [pid for _, _, pid in priorities[:k]]
    impostor_set = set(impostor_ids)
    agent_ids = [str(p.get("player_id", f"p_{i}")) for i, p in enumerate(players) if str(p.get("player_id", f"p_{i}")) not in impostor_set]
    roles = {pid: ("IMPOSTOR" if pid in impostor_set else "AGENT") for pid in [str(p.get("player_id", f"p_{i}")) for i, p in enumerate(players)]}

    return {
        "agent_ids": agent_ids,
        "impostor_ids": impostor_ids,
        "roles": roles,
        "compatibility_scores": scores,
    }


def solve_round_matching(
    agents: list[str],
    impostors: list[str],
    weight_matrix: np.ndarray,
    past_edges: set[tuple[str, str]] | list[tuple[str, str]] | None = None,
    round_num: int = 1,
    player_ids: list[str] | None = None,
    vibe_matrix: np.ndarray | None = None,
    comp_matrix: np.ndarray | None = None,
    energy_matrix: np.ndarray | None = None,
) -> dict[str, Any]:
    """Run Blossom max-weight matching on Field Agents, inject Impostors as Roaming Wildcards,
    and form 4-person squads in Round 2.
    """
    t0 = time.perf_counter()
    all_ids = list(player_ids) if player_ids is not None else (list(agents) + list(impostors))
    id_to_idx = {pid: idx for idx, pid in enumerate(all_ids)}

    past_set: set[tuple[str, str]] = set()
    if past_edges:
        for u, v in past_edges:
            past_set.add(_pair_key(str(u), str(v)))

    # Build Field Agent graph pruning past edges where possible.
    graph = nx.Graph()
    for aid in agents:
        graph.add_node(aid)

    for idx_u in range(len(agents)):
        for idx_v in range(idx_u + 1, len(agents)):
            u, v = agents[idx_u], agents[idx_v]
            if _pair_key(u, v) in past_set:
                continue
            i, j = id_to_idx[u], id_to_idx[v]
            w = max(0.01, float(weight_matrix[i, j]))
            graph.add_edge(u, v, weight=w)

    # Fallback: if pruning left any agent isolated, re-allow past edges with reduced weight.
    for aid in agents:
        if graph.degree(aid) == 0:
            i = id_to_idx[aid]
            for other in agents:
                if other == aid:
                    continue
                j = id_to_idx[other]
                graph.add_edge(aid, other, weight=max(0.005, float(weight_matrix[i, j]) * 0.25))

    matching = nx.max_weight_matching(graph, maxcardinality=True)
    matched_pairs: list[tuple[str, str]] = [tuple(pair) for pair in matching]

    matched_agents = {node for u, v in matched_pairs for node in (u, v)}
    unmatched_agents = [aid for aid in agents if aid not in matched_agents]

    # Pair any odd-remainder Field Agent with an Impostor wildcard without repeating past edges.
    remaining_impostors = list(impostors)
    wildcard_pairs: list[tuple[str, str]] = []
    while unmatched_agents and remaining_impostors:
        odd_agent = unmatched_agents.pop(0)
        fresh_imp_idx = next(
            (idx for idx, imp in enumerate(remaining_impostors) if _pair_key(odd_agent, imp) not in past_set),
            None,
        )
        if fresh_imp_idx is not None:
            imp = remaining_impostors.pop(fresh_imp_idx)
            wildcard_pairs.append((odd_agent, imp))
            continue

        # If all remaining impostors already paired with odd_agent, swap 1 matched pair to stay fresh.
        imp = remaining_impostors.pop(0)
        swapped = False
        for m_idx, (u, v) in enumerate(matched_pairs):
            if _pair_key(odd_agent, u) not in past_set and _pair_key(v, imp) not in past_set:
                matched_pairs[m_idx] = (odd_agent, u)
                wildcard_pairs.append((v, imp))
                swapped = True
                break
            if _pair_key(odd_agent, v) not in past_set and _pair_key(u, imp) not in past_set:
                matched_pairs[m_idx] = (odd_agent, v)
                wildcard_pairs.append((u, imp))
                swapped = True
                break
        if not swapped:
            wildcard_pairs.append((odd_agent, imp))

    # Any remaining Impostors roam by targeting their highest-compatibility non-past agent.
    for imp in remaining_impostors:
        imp_idx = id_to_idx[imp]
        candidates = [aid for aid in agents if _pair_key(imp, aid) not in past_set] or list(agents)
        if candidates:
            best_target = max(candidates, key=lambda aid: float(weight_matrix[imp_idx, id_to_idx[aid]]))
            wildcard_pairs.append((imp, best_target))

    all_pairs = matched_pairs + wildcard_pairs
    edges: list[dict[str, Any]] = []
    for idx, (u, v) in enumerate(all_pairs):
        i, j = id_to_idx[u], id_to_idx[v]
        ml_s = round(float(weight_matrix[i, j]), 4)
        v_s = round(float(vibe_matrix[i, j]), 4) if vibe_matrix is not None else ml_s
        c_s = round(float(comp_matrix[i, j]), 4) if comp_matrix is not None else ml_s
        e_s = round(float(energy_matrix[i, j]), 4) if energy_matrix is not None else ml_s
        cipher_code, pin_4 = _deterministic_cipher(f"r{round_num}:{u}:{v}:{idx}")
        squad_id = f"SQUAD-{(idx // 2) + 1}" if round_num >= 2 else f"PAIR-{idx + 1}"
        edges.append(
            {
                "edge_key": f"R{round_num}#{min(u, v)}#{max(u, v)}",
                "round_num": round_num,
                "player_a": u,
                "player_b": v,
                "squad_id": squad_id,
                "ml_score": ml_s,
                "vibe_score": v_s,
                "comp_score": c_s,
                "energy_score": e_s,
                "cipher_code": cipher_code,
                "pin_4digit": pin_4,
                "status": "ASSIGNED",
                "keep_a": False,
                "keep_b": False,
                "poison_planted": False,
                "is_wildcard": (u in impostors or v in impostors),
            }
        )

    # In Round 2+, merge compatible pairs into 4-person squads by highest inter-pair affinity.
    squads: dict[str, list[str]] = {}
    if round_num >= 2 and len(edges) >= 2:
        pair_groups = [e for e in edges]
        pair_graph = nx.Graph()
        for idx in range(len(pair_groups)):
            pair_graph.add_node(idx)
        for p1 in range(len(pair_groups)):
            for p2 in range(p1 + 1, len(pair_groups)):
                members_1 = (pair_groups[p1]["player_a"], pair_groups[p1]["player_b"])
                members_2 = (pair_groups[p2]["player_a"], pair_groups[p2]["player_b"])
                cross_scores = [
                    float(weight_matrix[id_to_idx[a], id_to_idx[b]])
                    for a in members_1
                    for b in members_2
                    if a != b
                ]
                pair_graph.add_edge(p1, p2, weight=float(np.mean(cross_scores)) if cross_scores else 0.1)

        squad_matches = nx.max_weight_matching(pair_graph, maxcardinality=True)
        assigned_pair_indices: set[int] = set()
        squad_counter = 1
        for p1, p2 in squad_matches:
            sid = f"SQUAD-{squad_counter}"
            squad_counter += 1
            pair_groups[p1]["squad_id"] = sid
            pair_groups[p2]["squad_id"] = sid
            squads[sid] = sorted(
                {
                    pair_groups[p1]["player_a"],
                    pair_groups[p1]["player_b"],
                    pair_groups[p2]["player_a"],
                    pair_groups[p2]["player_b"],
                }
            )
            assigned_pair_indices.update({p1, p2})

        # Attach any leftover odd pair to the closest existing squad.
        for idx, edge in enumerate(pair_groups):
            if idx in assigned_pair_indices:
                continue
            target_sid = next(iter(squads.keys()), "SQUAD-1")
            edge["squad_id"] = target_sid
            squads.setdefault(target_sid, [])
            for member in (edge["player_a"], edge["player_b"]):
                if member not in squads[target_sid]:
                    squads[target_sid].append(member)
    else:
        for edge in edges:
            squads[edge["squad_id"]] = [edge["player_a"], edge["player_b"]]

    solve_ms = round((time.perf_counter() - t0) * 1000.0, 3)
    return {
        "edges": edges,
        "squads": squads,
        "solve_ms": solve_ms,
    }


def generate_set_cover_clues(
    players: list[dict[str, Any]],
    impostor_ids: list[str] | set[str],
    num_clues: int = 4,
) -> list[dict[str, Any]]:
    """Greedy Minimum Set Cover choosing distinguishing traits so ~3 handshakes isolate Impostors."""
    imp_set = {str(x) for x in impostor_ids}
    innocents = [p for p in players if str(p.get("player_id", "")) not in imp_set]
    impostors = [p for p in players if str(p.get("player_id", "")) in imp_set]
    if not innocents or not impostors:
        return []

    # Candidate predicates (trait description -> set of innocent player IDs eliminated as suspects).
    predicates: list[tuple[str, set[str]]] = []

    # 1. Trait assertions true of at least one impostor (narrows suspects down to matching players).
    imp_intents = {str(p.get("intent_mode", "")) for p in impostors if p.get("intent_mode")}
    if imp_intents:
        cleared = {str(p["player_id"]) for p in innocents if str(p.get("intent_mode", "")) not in imp_intents}
        if cleared:
            predicates.append(
                (f"Intel intercept: Every Impostor queued under '{', '.join(sorted(imp_intents))}'.", cleared)
            )

    # 2. Outfit/color traits absent from all impostors (clears wearers immediately).
    imp_outfits = {str(p.get("outfit_tag", "")).lower() for p in impostors}
    outfit_tokens = set()
    for p in innocents:
        for tok in str(p.get("outfit_tag", "")).lower().split():
            if len(tok) >= 4:
                outfit_tokens.add(tok)
    for tok in sorted(outfit_tokens):
        if all(tok not in out for out in imp_outfits):
            cleared = {str(p["player_id"]) for p in innocents if tok in str(p.get("outfit_tag", "")).lower()}
            if len(cleared) >= 2:
                predicates.append((f"CCTV sweep: No Impostor is wearing '{tok}'.", cleared))

    # 3. Social battery range bounds shared by impostors.
    imp_batteries = [int(p.get("social_battery", 3) or 3) for p in impostors]
    min_b, max_b = min(imp_batteries), max(imp_batteries)
    cleared_bat = {
        str(p["player_id"])
        for p in innocents
        if not (min_b <= int(p.get("social_battery", 3) or 3) <= max_b)
    }
    if cleared_bat:
        predicates.append(
            (f"Biometric ping: Impostor social battery is strictly between {min_b} and {max_b}.", cleared_bat)
        )

    # 4. Skill-based traits absent from impostors.
    imp_skills = {str(s).lower() for p in impostors for s in (p.get("has_skills") or [])}
    skill_counts: dict[str, set[str]] = {}
    for p in innocents:
        for s in (p.get("has_skills") or []):
            sl = str(s).lower()
            if sl and sl not in imp_skills:
                skill_counts.setdefault(sl, set()).add(str(p["player_id"]))
    for sk, cleared in sorted(skill_counts.items(), key=lambda kv: len(kv[1]), reverse=True)[:5]:
        if len(cleared) >= 2:
            predicates.append((f"Skill audit: None of the Impostors listed '{sk}'.", cleared))

    # Greedy set cover over all innocent player IDs.
    uncovered = {str(p["player_id"]) for p in innocents}
    selected: list[dict[str, Any]] = []
    remaining_preds = list(predicates)

    while uncovered and remaining_preds and len(selected) < num_clues:
        best_idx = max(range(len(remaining_preds)), key=lambda idx: len(remaining_preds[idx][1] & uncovered))
        text, covered = remaining_preds.pop(best_idx)
        newly_covered = covered & uncovered
        if not newly_covered:
            break
        uncovered -= newly_covered
        selected.append(
            {
                "clue_id": f"CLUE-{len(selected) + 1}",
                "clue_text": text,
                "eliminated_count": len(newly_covered),
                "is_poison": False,
            }
        )

    # Ensure at least 3 clean clues exist even in homogeneous lobbies.
    imp_codenames = [str(p.get("codename", "Unknown")) for p in impostors]
    fallback_idx = 1
    while len(selected) < 3 and innocents:
        sample_cleared = innocents[(fallback_idx * 2) % len(innocents)]
        selected.append(
            {
                "clue_id": f"CLUE-{len(selected) + 1}",
                "clue_text": (
                    f"Signal triangulation #{fallback_idx}: '{sample_cleared.get('codename')}' "
                    f"({sample_cleared.get('outfit_tag', 'casual')}) passed alibi check; "
                    f"focus watch on {len(imp_codenames)} anomaly nodes."
                ),
                "eliminated_count": 1,
                "is_poison": False,
            }
        )
        fallback_idx += 1

    return selected


def heal_dropped_player(
    dropped_id: str,
    active_edges: list[dict[str, Any]],
    players: list[dict[str, Any]],
    weight_matrix: np.ndarray,
    player_ids: list[str] | None = None,
) -> dict[str, Any]:
    """Local Augmenting-Path repair rewiring an orphaned partner in <80ms without resetting active pairs."""
    t0 = time.perf_counter()
    all_ids = list(player_ids) if player_ids is not None else [str(p.get("player_id", "")) for p in players]
    id_to_idx = {pid: idx for idx, pid in enumerate(all_ids)}
    active_players = {
        str(p.get("player_id", ""))
        for p in players
        if str(p.get("player_id", "")) != dropped_id and str(p.get("status", "ACTIVE")).upper() != "DROPPED"
    }

    updated_edges: list[dict[str, Any]] = [dict(e) for e in active_edges]
    orphans: list[str] = []
    paired_nodes: set[str] = set()

    for edge in updated_edges:
        if edge.get("status") == "DROPPED":
            continue
        a, b = str(edge.get("player_a", "")), str(edge.get("player_b", ""))
        if a == dropped_id or b == dropped_id:
            edge["status"] = "DROPPED"
            other = b if a == dropped_id else a
            if other in active_players:
                orphans.append(other)
        else:
            paired_nodes.add(a)
            paired_nodes.add(b)

    if not orphans:
        heal_ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return {
            "healed": False,
            "orphan_id": None,
            "new_partner_id": None,
            "new_edge": None,
            "updated_edges": updated_edges,
            "heal_ms": heal_ms,
        }

    orphan_id = orphans[0]
    orphan_idx = id_to_idx.get(orphan_id)
    # 1-hop preference: pair with any currently unpaired active player first.
    free_candidates = [pid for pid in active_players if pid != orphan_id and pid not in paired_nodes]
    pool = free_candidates if free_candidates else [pid for pid in active_players if pid != orphan_id]

    new_partner_id: str | None = None
    if pool and orphan_idx is not None:
        new_partner_id = max(
            pool,
            key=lambda pid: float(weight_matrix[orphan_idx, id_to_idx[pid]]) if pid in id_to_idx else 0.0,
        )

    new_edge: dict[str, Any] | None = None
    if new_partner_id is not None:
        p_idx = id_to_idx.get(new_partner_id, 0)
        score = round(float(weight_matrix[orphan_idx, p_idx]), 4) if orphan_idx is not None else 0.5
        cipher_code, pin_4 = _deterministic_cipher(f"heal:{dropped_id}:{orphan_id}:{new_partner_id}")
        new_edge = {
            "edge_key": f"HEAL#{min(orphan_id, new_partner_id)}#{max(orphan_id, new_partner_id)}",
            "round_num": int(updated_edges[0].get("round_num", 1)) if updated_edges else 1,
            "player_a": orphan_id,
            "player_b": new_partner_id,
            "squad_id": "HEAL-SQ",
            "ml_score": score,
            "vibe_score": score,
            "comp_score": score,
            "energy_score": score,
            "cipher_code": cipher_code,
            "pin_4digit": pin_4,
            "status": "HEALED",
            "keep_a": False,
            "keep_b": False,
            "poison_planted": False,
            "is_wildcard": False,
        }
        updated_edges.append(new_edge)

    heal_ms = round((time.perf_counter() - t0) * 1000.0, 3)
    return {
        "healed": new_edge is not None,
        "orphan_id": orphan_id,
        "new_partner_id": new_partner_id,
        "new_edge": new_edge,
        "updated_edges": updated_edges,
        "heal_ms": heal_ms,
    }
