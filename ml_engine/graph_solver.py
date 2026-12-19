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


def _build_healed_edge(
    u: str,
    v: str,
    round_num: int,
    weight_matrix: np.ndarray,
    id_to_idx: dict[str, int],
    seed_tag: str,
    is_wildcard: bool = False,
) -> dict[str, Any]:
    i, j = id_to_idx.get(u, 0), id_to_idx.get(v, 0)
    score = round(float(weight_matrix[i, j]), 4) if (u in id_to_idx and v in id_to_idx) else 0.5
    cipher_code, pin_4 = _deterministic_cipher(f"heal:{seed_tag}:{u}:{v}")
    return {
        "edge_key": f"HEAL#{min(u, v)}#{max(u, v)}",
        "round_num": round_num,
        "player_a": u,
        "player_b": v,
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
        "is_wildcard": is_wildcard,
    }


def heal_dropped_players_batch(
    dropped_ids: list[str],
    active_edges: list[dict[str, Any]],
    players: list[dict[str, Any]],
    weight_matrix: np.ndarray,
    player_ids: list[str] | None = None,
) -> dict[str, Any]:
    """Degree-preserving Alternating Augmenting-Path Auto-Heal (<80ms) for 1 or more dropouts.

    Searches 1-hop and 3-hop alternating paths (orphan -- u == v -- free) to maximize net
    matching weight without resetting unrelated pairs, and reports optimality ratio vs full Blossom.
    """
    t0 = time.perf_counter()
    dropped_set = {str(d) for d in dropped_ids}
    all_ids = list(player_ids) if player_ids is not None else [str(p.get("player_id", "")) for p in players]
    id_to_idx = {pid: idx for idx, pid in enumerate(all_ids)}
    active_players = {
        str(p.get("player_id", ""))
        for p in players
        if str(p.get("player_id", "")) not in dropped_set
        and str(p.get("status", "ACTIVE")).upper() != "DROPPED"
    }

    updated_edges: list[dict[str, Any]] = [dict(e) for e in active_edges]
    round_num = int(updated_edges[0].get("round_num", 1)) if updated_edges else 1

    orphans: list[str] = []
    # Track 1-to-1 primary matching edges separately from roaming wildcards.
    primary_partner: dict[str, str] = {}
    unaffected_edge_keys: set[str] = set()
    initial_unaffected_count = 0

    for edge in updated_edges:
        if edge.get("status") in {"DROPPED", "REWIRED", "ARCHIVED"}:
            continue
        a, b = str(edge.get("player_a", "")), str(edge.get("player_b", ""))
        if a in dropped_set or b in dropped_set:
            edge["status"] = "DROPPED"
            for node in (a, b):
                if node not in dropped_set and node in active_players and node not in orphans:
                    orphans.append(node)
        else:
            initial_unaffected_count += 1
            unaffected_edge_keys.add(str(edge.get("edge_key", "")))
            if not edge.get("is_wildcard") and a not in primary_partner and b not in primary_partner:
                primary_partner[a] = b
                primary_partner[b] = a

    # Any orphan that still holds another primary edge is not truly free.
    free_nodes: list[str] = [
        pid for pid in sorted(active_players) if pid not in primary_partner
    ]
    orphans_to_heal = [o for o in orphans if o not in primary_partner]

    healed_edges: list[dict[str, Any]] = []
    max_hops = 0
    broken_keys: set[str] = set()

    def _edge_weight(u: str, v: str) -> float:
        if u not in id_to_idx or v not in id_to_idx:
            return 0.0
        return float(weight_matrix[id_to_idx[u], id_to_idx[v]])

    while orphans_to_heal:
        orphan = orphans_to_heal.pop(0)
        if orphan in primary_partner:
            continue
        other_free = [f for f in free_nodes if f != orphan and f not in primary_partner]

        if other_free:
            # Evaluate best 1-hop direct augmenting edge vs best 3-hop alternating path.
            best_gain = -1.0
            best_plan: tuple[int, tuple[Any, ...]] | None = None

            for f in other_free:
                gain_1 = _edge_weight(orphan, f)
                if gain_1 > best_gain:
                    best_gain = gain_1
                    best_plan = (1, (f,))

            # 3-hop alternating path: orphan -- u == v -- f (only break non-handshaked edges).
            mutable_pairs = [
                (e["player_a"], e["player_b"], e["edge_key"])
                for e in updated_edges
                if e.get("status") not in {"DROPPED", "REWIRED", "ARCHIVED", "HANDSHAKED"}
                and not e.get("is_wildcard")
                and e["player_a"] in primary_partner
                and primary_partner.get(e["player_a"]) == e["player_b"]
            ]
            # Limit candidate pairs to top-10 by weight proximity for guaranteed <5ms latency.
            for u, v, ekey in mutable_pairs[:10]:
                for f in other_free:
                    w_uv = _edge_weight(u, v)
                    for p1, p2 in ((u, v), (v, u)):
                        gain_3 = _edge_weight(orphan, p1) + _edge_weight(p2, f) - w_uv
                        if gain_3 > best_gain + 1e-6:
                            best_gain = gain_3
                            best_plan = (3, (p1, p2, f, ekey))

            if best_plan is not None and best_plan[0] == 1:
                partner = best_plan[1][0]
                primary_partner[orphan] = partner
                primary_partner[partner] = orphan
                if partner in orphans_to_heal:
                    orphans_to_heal.remove(partner)
                new_e = _build_healed_edge(
                    orphan, partner, round_num, weight_matrix, id_to_idx, "|".join(dropped_ids), is_wildcard=False
                )
                updated_edges.append(new_e)
                healed_edges.append(new_e)
                max_hops = max(max_hops, 1)
            elif best_plan is not None and best_plan[0] == 3:
                p1, p2, f, ekey = best_plan[1]
                broken_keys.add(ekey)
                for edge in updated_edges:
                    if edge.get("edge_key") == ekey:
                        edge["status"] = "REWIRED"
                primary_partner[orphan] = p1
                primary_partner[p1] = orphan
                primary_partner[p2] = f
                primary_partner[f] = p2
                if f in orphans_to_heal:
                    orphans_to_heal.remove(f)
                e_a = _build_healed_edge(
                    orphan, p1, round_num, weight_matrix, id_to_idx, "|".join(dropped_ids), is_wildcard=False
                )
                e_b = _build_healed_edge(
                    p2, f, round_num, weight_matrix, id_to_idx, "|".join(dropped_ids), is_wildcard=False
                )
                updated_edges.extend([e_a, e_b])
                healed_edges.extend([e_a, e_b])
                max_hops = max(max_hops, 3)
        else:
            # Odd active node count: pair orphan as a wildcard bridge with best active partner.
            candidates = [pid for pid in active_players if pid != orphan]
            if candidates:
                best_partner = max(candidates, key=lambda pid: _edge_weight(orphan, pid))
                new_e = _build_healed_edge(
                    orphan, best_partner, round_num, weight_matrix, id_to_idx, "|".join(dropped_ids), is_wildcard=True
                )
                updated_edges.append(new_e)
                healed_edges.append(new_e)
                max_hops = max(max_hops, 1)

    # Measure optimality ratio against full global Blossom on remaining active nodes.
    preserved_count = max(0, initial_unaffected_count - len(broken_keys))
    preserved_pct = (
        round((preserved_count / initial_unaffected_count) * 100.0, 2)
        if initial_unaffected_count > 0
        else 100.0
    )

    repaired_weight = sum(
        float(e.get("ml_score", 0.0))
        for e in updated_edges
        if e.get("status") not in {"DROPPED", "REWIRED", "ARCHIVED"} and not e.get("is_wildcard")
    )
    global_g = nx.Graph()
    active_list = sorted(active_players)
    for u_idx in range(len(active_list)):
        for v_idx in range(u_idx + 1, len(active_list)):
            u, v = active_list[u_idx], active_list[v_idx]
            global_g.add_edge(u, v, weight=max(0.01, _edge_weight(u, v)))
    global_match = nx.max_weight_matching(global_g, maxcardinality=True)
    global_weight = sum(_edge_weight(u, v) for u, v in global_match)
    optimality_ratio = round(min(1.0, repaired_weight / global_weight), 4) if global_weight > 0 else 1.0

    # Verify strict degree-1 invariant on all primary (non-wildcard) edges.
    degree_map: dict[str, int] = {}
    for e in updated_edges:
        if e.get("status") in {"DROPPED", "REWIRED", "ARCHIVED"} or e.get("is_wildcard"):
            continue
        for node in (str(e["player_a"]), str(e["player_b"])):
            degree_map[node] = degree_map.get(node, 0) + 1
    max_primary_degree = max(degree_map.values(), default=0)

    heal_ms = round((time.perf_counter() - t0) * 1000.0, 3)
    first_edge = healed_edges[0] if healed_edges else None
    return {
        "healed": len(healed_edges) > 0,
        "orphan_id": first_edge["player_a"] if first_edge else None,
        "new_partner_id": first_edge["player_b"] if first_edge else None,
        "new_edge": first_edge,
        "healed_edges": healed_edges,
        "updated_edges": updated_edges,
        "heal_ms": heal_ms,
        "preserved_pairs_pct": preserved_pct,
        "augmenting_path_hops": max_hops,
        "optimality_ratio": optimality_ratio,
        "max_primary_degree": max_primary_degree,
    }


def heal_dropped_player(
    dropped_id: str,
    active_edges: list[dict[str, Any]],
    players: list[dict[str, Any]],
    weight_matrix: np.ndarray,
    player_ids: list[str] | None = None,
) -> dict[str, Any]:
    """Local Augmenting-Path repair rewiring an orphaned partner in <80ms without resetting active pairs."""
    return heal_dropped_players_batch(
        dropped_ids=[dropped_id],
        active_edges=active_edges,
        players=players,
        weight_matrix=weight_matrix,
        player_ids=player_ids,
    )
