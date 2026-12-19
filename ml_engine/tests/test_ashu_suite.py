"""Comprehensive pytest suite and latency benchmarks for Ashu's ML Engine, Graph Solver, and FastAPI."""

from __future__ import annotations

import os
import time

import numpy as np
import pytest
from fastapi.testclient import TestClient

os.environ["OFFLINE_FALLBACK"] = "true"
os.environ["LOCAL_IN_MEMORY"] = "true"

from backend.main import _get_demo_bots, app  # noqa: E402
from ml_engine.bandit_updater import (  # noqa: E402
    ContextualLinUCBBandit,
    compute_energy_matrix,
    compute_energy_score,
    fuse_edge_weights,
)
from ml_engine.complementarity_model import (  # noqa: E402
    compute_complementarity_matrix,
    score_complementarity,
    train_and_save_model,
)
from ml_engine.embeddings import EMBEDDING_DIM, compute_vibe_matrix, embed_player_vibe  # noqa: E402
from ml_engine.graph_solver import (  # noqa: E402
    assign_roles_with_outlier_impostors,
    generate_set_cover_clues,
    heal_dropped_player,
    heal_dropped_players_batch,
    solve_round_matching,
)
from ml_engine.strands_agents import (  # noqa: E402
    SaboteurHandlerAgent,
    SpymasterAgent,
    sanitize_no_pii,
)


def _make_21_players() -> list[dict]:
    bots = _get_demo_bots()
    humans = [
        {
            "player_id": "H-01",
            "codename": "CRIMSON-ASHU",
            "real_name": "Ashu",
            "social_handle": "@ashu_dev",
            "outfit_tag": "Black bomber jacket",
            "intent_mode": "Hackathon Teammate",
            "weird_hobby": "midnight modular synths",
            "music_vibe": "Seedhe Maut + DHH",
            "has_skills": ["AI/ML", "PyTorch", "FastAPI"],
            "wants_skills": ["React", "Figma"],
            "social_battery": 4,
            "status": "ACTIVE",
        },
        {
            "player_id": "H-02",
            "codename": "CYAN-DIV",
            "real_name": "Divyanshi",
            "social_handle": "@divyanshi_ui",
            "outfit_tag": "Warm beige jacket",
            "intent_mode": "Hackathon Teammate",
            "weird_hobby": "indie poster typography",
            "music_vibe": "Prateek Kuhad + indie",
            "has_skills": ["React", "TypeScript", "Figma"],
            "wants_skills": ["AI/ML", "AWS/Cloud"],
            "social_battery": 4,
            "status": "ACTIVE",
        },
        {
            "player_id": "H-03",
            "codename": "NOVA-BHAV",
            "real_name": "Bhavika",
            "social_handle": "@bhavika_cloud",
            "outfit_tag": "Green puffer jacket",
            "intent_mode": "Co-Founder",
            "weird_hobby": "cloud architecture trivia",
            "music_vibe": "Studio Ghibli lo-fi",
            "has_skills": ["AWS/Cloud", "Python"],
            "wants_skills": ["React", "UI/UX"],
            "social_battery": 3,
            "status": "ACTIVE",
        },
    ]
    return bots + humans


def test_pytorch_complementarity_model_size_and_latency() -> None:
    path = train_and_save_model()
    assert path.exists()
    size_mb = path.stat().st_size / (1024 * 1024)
    assert size_mb < 2.0, f"Model too large: {size_mb:.3f} MB"

    ai_coder = {"has_skills": ["AI/ML", "PyTorch"], "wants_skills": ["React", "Figma"], "intent_mode": "Hackathon Teammate"}
    ui_dev = {"has_skills": ["React", "Figma"], "wants_skills": ["AI/ML", "Python"], "intent_mode": "Hackathon Teammate"}
    clone_ai = {"has_skills": ["AI/ML", "PyTorch"], "wants_skills": ["React", "Figma"], "intent_mode": "Hackathon Teammate"}

    _ = score_complementarity(ai_coder, ui_dev)
    t0 = time.perf_counter()
    syn_comp = score_complementarity(ai_coder, ui_dev)
    infer_ms = (time.perf_counter() - t0) * 1000.0
    syn_clone = score_complementarity(ai_coder, clone_ai)

    print(f"\n[BENCH] comp_model.pt size={size_mb:.3f}MB | single inference={infer_ms:.2f}ms | comp={syn_comp:.3f} vs clone={syn_clone:.3f}")
    assert infer_ms < 15.0
    assert syn_comp > syn_clone


def test_embeddings_and_contextual_linucb_bandit() -> None:
    players = _make_21_players()
    vec = embed_player_vibe(players[0])
    assert vec.shape == (EMBEDDING_DIM,)
    vibe_mat = compute_vibe_matrix("TEST-ROOM", players)
    comp_mat = compute_complementarity_matrix(players)
    energy_mat = compute_energy_matrix(players)

    assert vibe_mat.shape == (21, 21)
    assert comp_mat.shape == (21, 21)
    assert energy_mat.shape == (21, 21)
    assert compute_energy_score(3, 3) == pytest.approx(1.0)
    assert compute_energy_score(1, 5) < 0.15

    # Verify LinUCB posterior updates meaningfully from Round 1 mutual Keep Signals.
    bandit = ContextualLinUCBBandit()
    theta_before = bandit.theta("Hackathon Teammate").copy()
    for _ in range(5):
        bandit.update("Hackathon Teammate", np.array([0.95, 0.25, 0.80]), reward=1.0)
    theta_after = bandit.theta("Hackathon Teammate")
    assert theta_after[0] > theta_before[0]

    fused = fuse_edge_weights(
        players,
        vibe_mat,
        comp_mat,
        energy_mat,
        round_feedback=[
            {"player_a": players[0]["player_id"], "player_b": players[1]["player_id"], "keep_a": True, "keep_b": True}
        ],
    )
    assert fused["weight_matrix"].shape == (21, 21)
    assert fused["bandit_telemetry"]["updates"] == 2


def test_graph_solver_blossom_outlier_setcover_and_augmenting_path_auto_heal() -> None:
    players = _make_21_players()
    vibe_mat = compute_vibe_matrix("TEST-BENCH", players)
    comp_mat = compute_complementarity_matrix(players)
    energy_mat = compute_energy_matrix(players)
    weight_mat = fuse_edge_weights(players, vibe_mat, comp_mat, energy_mat)["weight_matrix"]

    small_roles = assign_roles_with_outlier_impostors(players[:5], weight_mat[:5, :5], seed=7)
    assert len(small_roles["impostor_ids"]) == 1

    roles = assign_roles_with_outlier_impostors(players, weight_mat, seed=42)
    assert len(roles["impostor_ids"]) == 2
    assert len(roles["agent_ids"]) == 19

    player_ids = [p["player_id"] for p in players]
    r1 = solve_round_matching(
        agents=roles["agent_ids"],
        impostors=roles["impostor_ids"],
        weight_matrix=weight_mat,
        past_edges=None,
        round_num=1,
        player_ids=player_ids,
    )
    assert len(r1["edges"]) >= 10

    past_pairs = [(e["player_a"], e["player_b"]) for e in r1["edges"]]
    r2 = solve_round_matching(
        agents=roles["agent_ids"],
        impostors=roles["impostor_ids"],
        weight_matrix=weight_mat,
        past_edges=past_pairs,
        round_num=2,
        player_ids=player_ids,
    )
    r1_set = {tuple(sorted((e["player_a"], e["player_b"]))) for e in r1["edges"]}
    r2_set = {tuple(sorted((e["player_a"], e["player_b"]))) for e in r2["edges"]}
    assert len(r1_set & r2_set) == 0
    assert any(len(members) >= 4 for members in r2["squads"].values())

    clues = generate_set_cover_clues(players, roles["impostor_ids"])
    assert len(clues) >= 3

    # Test 2-player batch dropout Auto-Heal: must preserve degree-1 invariant, high optimality, and <80ms.
    non_wild = [e for e in r1["edges"] if not e["is_wildcard"]]
    drop_two = [non_wild[0]["player_a"], non_wild[1]["player_a"]]
    heal_res = heal_dropped_players_batch(
        dropped_ids=drop_two,
        active_edges=r1["edges"],
        players=players,
        weight_matrix=weight_mat,
        player_ids=player_ids,
    )
    print(
        f"\n[BENCH] Blossom R1={r1['solve_ms']:.2f}ms | R2={r2['solve_ms']:.2f}ms | "
        f"Auto-Heal({heal_res['augmenting_path_hops']}-hop)={heal_res['heal_ms']:.2f}ms | "
        f"preserved={heal_res['preserved_pairs_pct']}% | optimality={heal_res['optimality_ratio']}"
    )
    assert heal_res["healed"] is True
    assert heal_res["heal_ms"] < 80.0
    assert heal_res["max_primary_degree"] <= 1
    assert heal_res["preserved_pairs_pct"] >= 70.0
    assert heal_res["optimality_ratio"] >= 0.85

    # Single drop backward-compatibility check.
    single_res = heal_dropped_player(non_wild[2]["player_a"], r1["edges"], players, weight_mat, player_ids)
    assert single_res["healed"] is True and single_res["heal_ms"] < 80.0


def test_strands_agents_tools_and_pii_sanitizer() -> None:
    spymaster = SpymasterAgent()
    saboteur = SaboteurHandlerAgent()
    assert len(spymaster.TOOLS) >= 3
    assert len(saboteur.TOOLS) >= 2

    players = _make_21_players()
    hint = spymaster.generate_target_hint(players[-1], players[-2])
    puzzle = spymaster.generate_icebreaker_puzzle(players[-1], players[-2])
    bluff = saboteur.generate_bluff_tip(players[0], players[1])
    poison = saboteur.generate_poison_clue(players[0], players[1:5])

    assert len(hint) > 10 and len(puzzle) > 10 and len(bluff) > 10 and len(poison) > 10

    leaked = "Look for Divyanshi at @divyanshi_ui right now!"
    sanitized = sanitize_no_pii(leaked, players)
    assert "Divyanshi" not in sanitized
    assert "@divyanshi_ui" not in sanitized


def test_fastapi_end_to_end_contract_rounds_and_guards() -> None:
    client = TestClient(app)

    assert client.get("/health").json() == {"status": "ok"}

    room_res = client.post("/rooms", json={"host_name": "Ashu", "event_theme": "Winter Mixer"})
    assert room_res.status_code == 200
    code = room_res.json()["room_code"]

    joined_ids: list[str] = []
    for idx, (cname, rname, handle) in enumerate(
        [
            ("ASHU-01", "Ashu", "@ashu"),
            ("DIV-02", "Divyanshi", "@divyanshi"),
            ("BHAV-03", "Bhavika", "@bhavika"),
        ]
    ):
        jres = client.post(
            f"/rooms/{code}/join",
            json={
                "codename": cname,
                "real_name": rname,
                "social_handle": handle,
                "outfit_tag": f"Winter jacket {idx}",
                "intent_mode": "Hackathon Teammate",
                "weird_hobby": "late night coding",
                "music_vibe": "indie beats",
                "has_skills": ["Python", "AI/ML"] if idx == 0 else ["React", "Figma"],
                "wants_skills": ["React", "Figma"] if idx == 0 else ["Python", "AI/ML"],
                "social_battery": 4,
            },
        )
        assert jres.status_code == 200
        joined_ids.append(jres.json()["player_id"])

    seed_res = client.post(f"/rooms/{code}/seed-bots")
    assert seed_res.status_code == 200
    assert seed_res.json()["lobby_count"] == 21

    # Round 1 Launch (verify timer_end_ts is in milliseconds for JS Date.now() diff).
    launch_r1 = client.post(f"/rooms/{code}/launch", json={"round_num": 1})
    assert launch_r1.status_code == 200
    r1_data = launch_r1.json()
    assert len(r1_data["impostor_ids"]) == 2
    assert r1_data["missions"][0]["timer_end_ts"] > 1_700_000_000_000
    edges = r1_data["edges"]

    # Handshake via PAIR-AFFAIR QR string & Mutual Keep Signal on edge 0.
    e0 = edges[0]
    hs = client.post(
        f"/rooms/{code}/handshake",
        json={"player_id": e0["player_a"], "partner_pin_or_qr": f"PAIR-AFFAIR:{code}:{e0['player_b']}:{e0['pin_4digit']}"},
    )
    assert hs.status_code == 200
    assert hs.json()["timer_sec"] == 60

    pl_a = client.post(
        f"/rooms/{code}/puzzle-lock",
        json={"edge_id": e0["edge_key"], "player_id": e0["player_a"], "answer": "chai", "keep_signal": True, "plant_poison": False},
    )
    pl_b = client.post(
        f"/rooms/{code}/puzzle-lock",
        json={"edge_id": e0["edge_key"], "player_id": e0["player_b"], "answer": "chai", "keep_signal": True, "plant_poison": False},
    )
    assert pl_a.status_code == 200 and pl_a.json()["mutual_lock_hidden"] is True
    assert pl_b.status_code == 200

    # One-sided Keep Signal on edge 1 (must remain LOCKED by Cedar!).
    e1 = edges[1]
    client.post(f"/rooms/{code}/handshake", json={"player_id": e1["player_a"], "partner_pin_or_qr": e1["pin_4digit"]})
    client.post(
        f"/rooms/{code}/puzzle-lock",
        json={"edge_id": e1["edge_key"], "player_id": e1["player_a"], "answer": "x", "keep_signal": True, "plant_poison": False},
    )
    client.post(
        f"/rooms/{code}/puzzle-lock",
        json={"edge_id": e1["edge_key"], "player_id": e1["player_b"], "answer": "x", "keep_signal": False, "plant_poison": False},
    )

    # Round 2 Launch with LinUCB feedback + 4-person squads.
    launch_r2 = client.post(f"/rooms/{code}/launch", json={"round_num": 2})
    assert launch_r2.status_code == 200
    assert launch_r2.json()["bandit_telemetry"]["updates"] > 0

    # Signal Jam, Auto-Heal Drop 2 Players, Cedar Prompt-Injection Test.
    jam = client.post(f"/rooms/{code}/signal-jam")
    assert jam.status_code == 200 and jam.json()["active"] is True

    # HostWarRoomPage sends {} for [2. Trigger Auto-Heal].
    drop = client.post(f"/rooms/{code}/drop-player", json={})
    assert drop.status_code == 200
    drop_data = drop.json()
    assert len(drop_data["dropped_ids"]) == 2
    assert drop_data["heal_ms"] < 100.0
    assert drop_data["max_primary_degree"] <= 1

    cedar = client.post(f"/rooms/{code}/cedar-test")
    assert cedar.status_code == 200
    assert cedar.json()["decision"] == "DENY"

    # HostWarRoomPage triggers tribunal via HOST_TRIGGER, then real player votes.
    host_trig = client.post(f"/rooms/{code}/vote", json={"voter_id": "HOST_TRIGGER", "accused_ids": []})
    assert host_trig.status_code == 200 and host_trig.json()["tribunal_started"] is True

    vote = client.post(
        f"/rooms/{code}/vote",
        json={"voter_id": joined_ids[0], "accused_ids": r1_data["impostor_ids"]},
    )
    assert vote.status_code == 200 and vote.json()["agents_won"] is True

    dup_vote = client.post(
        f"/rooms/{code}/vote",
        json={"voter_id": joined_ids[0], "accused_ids": r1_data["impostor_ids"]},
    )
    assert dup_vote.status_code == 409

    dec_mutual = client.get(f"/rooms/{code}/declassified/{e0['player_a']}").json()
    assert any(m["player_id"] == e0["player_b"] for m in dec_mutual["my_mutual_matches"])

    dec_one_sided = client.get(f"/rooms/{code}/declassified/{e1['player_a']}").json()
    assert all(m["player_id"] != e1["player_b"] for m in dec_one_sided["my_mutual_matches"])

    graph = client.get(f"/rooms/{code}/host-graph").json()
    assert len(graph["nodes"]) == 21
    assert graph["metrics"]["heal_ms"] < 100.0
    assert any("AUTO-HEAL" in line for line in graph["logs"])
    assert any("AWS CEDAR" in line for line in graph["logs"])

    with client.websocket_connect(f"/ws?room={code}&player={joined_ids[0]}") as ws:
        assert ws is not None


@pytest.mark.parametrize("n_players,expected_impostors", [(2, 0), (3, 1), (6, 1)])
def test_small_room_edge_cases_and_impostor_sabotage(n_players: int, expected_impostors: int) -> None:
    """Ensure small lobbies (2, 3, 6 players) match cleanly and impostors get bluff tips + poison clues."""
    client = TestClient(app)
    code = client.post("/rooms", json={"host_name": "Ashu", "event_theme": "Tech & Build"}).json()["room_code"]
    pids: list[str] = []
    for i in range(n_players):
        j = client.post(
            f"/rooms/{code}/join",
            json={
                "codename": f"SMALL-{i}",
                "real_name": f"Real {i}",
                "social_handle": f"@small_{i}",
                "outfit_tag": f"Jacket {i}",
                "intent_mode": "Hackathon Teammate",
                "weird_hobby": "quantum chess" if i == 0 else "react ui",
                "music_vibe": "synthwave" if i == 0 else "indie",
                "has_skills": ["Rust"] if i == 0 else (["AI/ML"] if i % 2 == 1 else ["React", "Figma"]),
                "wants_skills": ["Figma"] if i == 0 else (["React"] if i % 2 == 1 else ["AI/ML"]),
                "social_battery": 2 if i == 0 else 4,
            },
        )
        assert j.status_code == 200
        pids.append(j.json()["player_id"])

    launch = client.post(f"/rooms/{code}/launch", json={"round_num": 1})
    assert launch.status_code == 200
    data = launch.json()
    assert len(data["impostor_ids"]) == expected_impostors
    assert data["edge_count"] >= 1

    if expected_impostors > 0:
        imp_id = data["impostor_ids"][0]
        imp_mission = next(m for m in data["missions"] if m["player_id"] == imp_id)
        assert "bluff_tip" in imp_mission and len(imp_mission["bluff_tip"]) > 10
        imp_edge = next(e for e in data["edges"] if imp_id in {e["player_a"], e["player_b"]})
        hs = client.post(f"/rooms/{code}/handshake", json={"player_id": imp_id, "partner_pin_or_qr": imp_edge["pin_4digit"]})
        assert hs.status_code == 200 and hs.json()["is_impostor_action_allowed"] is True
        poison = client.post(
            f"/rooms/{code}/puzzle-lock",
            json={
                "edge_id": imp_edge["edge_key"],
                "player_id": imp_id,
                "answer": "bluff",
                "keep_signal": False,
                "plant_poison": True,
            },
        )
        assert poison.status_code == 200 and "spoof" in poison.json()["unlocked_clue"].lower()
