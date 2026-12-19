"""PAIR AFFAIR FastAPI + Mangum backend integrating 3-Head ML, Graph Solver, Strands, DB, WS, and Cedar."""

from __future__ import annotations

import asyncio
from decimal import Decimal
import json
import os
import secrets
import sys
import time
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from pydantic import BaseModel, Field

# Ensure repository root is on sys.path for both `uvicorn backend.main:app` and AWS Lambda.
_REPO_ROOT = Path(__file__).resolve().parent.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from backend.db import dynamo as db_dynamo
from backend.handlers import demo_bots as bots_handler
from backend.ws import broadcaster as ws_broadcaster
from cedar_policies import cedar_guard
from ml_engine.bandit_updater import compute_energy_matrix, fuse_edge_weights
from ml_engine.complementarity_model import compute_complementarity_matrix
from ml_engine.embeddings import compute_vibe_matrix
from ml_engine.graph_solver import (
    assign_roles_with_outlier_impostors,
    generate_set_cover_clues,
    heal_dropped_player,
    heal_dropped_players_batch,
    solve_round_matching,
)
from ml_engine.strands_agents import SaboteurHandlerAgent, SpymasterAgent

app = FastAPI(title="PAIR AFFAIR API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_spymaster = SpymasterAgent()
_saboteur = SaboteurHandlerAgent()

# Local fallback store & WebSocket registry used for local dev and pre-PR testing.
_LOCAL_STATE: dict[str, dict[str, Any]] = {}
_LOCAL_WS_CONNS: dict[str, dict[str, WebSocket]] = {}
_WS_LOOP: asyncio.AbstractEventLoop | None = None


@app.on_event("startup")
async def _capture_loop() -> None:
    global _WS_LOOP
    _WS_LOOP = asyncio.get_running_loop()


def _force_local_store() -> bool:
    return os.getenv("LOCAL_IN_MEMORY", "false").strip().lower() in {"1", "true", "yes", "on"}


def _to_plain(val: Any) -> Any:
    """Recursively convert DynamoDB Decimal objects to standard Python int/float."""
    if isinstance(val, Decimal):
        return int(val) if val == int(val) else float(val)
    if isinstance(val, list):
        return [_to_plain(v) for v in val]
    if isinstance(val, dict):
        return {k: _to_plain(v) for k, v in val.items()}
    return val


def _to_dynamo(val: Any) -> Any:
    """Recursively convert Python floats to Decimal for DynamoDB compatibility."""
    if isinstance(val, bool):
        return val
    if isinstance(val, float):
        return Decimal(str(val))
    if isinstance(val, list):
        return [_to_dynamo(v) for v in val]
    if isinstance(val, dict):
        return {k: _to_dynamo(v) for k, v in val.items()}
    return val


def _sanitize_player_for_dynamo(player_data: dict[str, Any]) -> dict[str, Any]:
    """Ensure player item has no float values and never writes empty string to ws_conn_id GSI key."""
    item = _to_dynamo(dict(player_data))
    if not item.get("ws_conn_id"):
        item.pop("ws_conn_id", None)
    return item


def _db_update_room_fields(room_code: str, updates: dict[str, Any]) -> None:
    """Best-effort persist room metadata updates (status, round_num, impostor_ids) to DynamoDB."""
    if _force_local_store() or not updates:
        return
    try:
        import boto3

        ddb = boto3.resource("dynamodb", region_name=os.getenv("AWS_REGION", "ap-south-1"))
        tbl = ddb.Table(os.getenv("ROOMS_TABLE", "PairAffair_Rooms"))
        expr_parts: list[str] = []
        names: dict[str, str] = {}
        values: dict[str, Any] = {}
        for idx, (key, val) in enumerate(updates.items()):
            nk = f"#k{idx}"
            vk = f":v{idx}"
            names[nk] = key
            values[vk] = _to_dynamo(val)
            expr_parts.append(f"{nk} = {vk}")
        tbl.update_item(
            Key={"room_code": room_code},
            UpdateExpression="SET " + ", ".join(expr_parts),
            ExpressionAttributeNames=names,
            ExpressionAttributeValues=values,
        )
    except Exception:
        pass


def _hydrate_room_from_dynamo(room_code: str, state: dict[str, Any]) -> None:
    """Hydrate room, players, edges, clues, and votes from DynamoDB on Lambda cold starts."""
    if _force_local_store() or state.get("_hydrated"):
        return
    state["_hydrated"] = True
    try:
        import boto3
        from boto3.dynamodb.conditions import Key

        ddb = boto3.resource("dynamodb", region_name=os.getenv("AWS_REGION", "ap-south-1"))

        rooms_tbl = ddb.Table(os.getenv("ROOMS_TABLE", "PairAffair_Rooms"))
        room_item = rooms_tbl.get_item(Key={"room_code": room_code}).get("Item")
        if room_item:
            state["room"].update(_to_plain(room_item))

        for env_key, default_name, target_key, pk_field in (
            ("PLAYERS_TABLE", "PairAffair_Players", "players", "player_id"),
            ("EDGES_TABLE", "PairAffair_Edges", "edges", "edge_key"),
            ("VOTES_TABLE", "PairAffair_Votes", "votes", "voter_id"),
        ):
            tbl = ddb.Table(os.getenv(env_key, default_name))
            items = tbl.query(KeyConditionExpression=Key("room_code").eq(room_code)).get("Items", [])
            for item in items:
                plain = _to_plain(item)
                key_val = str(plain.get(pk_field, ""))
                if key_val:
                    state[target_key][key_val] = plain

        clues_tbl = ddb.Table(os.getenv("CLUES_TABLE", "PairAffair_Clues"))
        clue_items = clues_tbl.query(KeyConditionExpression=Key("room_code").eq(room_code)).get("Items", [])
        if clue_items:
            state["clues"] = [_to_plain(c) for c in clue_items]
    except Exception:
        # Leave local state usable when running before DynamoDB tables are deployed.
        pass


def _ensure_local_room(room_code: str) -> dict[str, Any]:
    is_new = room_code not in _LOCAL_STATE
    state = _LOCAL_STATE.setdefault(
        room_code,
        {
            "room": {
                "room_code": room_code,
                "host_id": "HOST-1",
                "event_theme": "Winter Mixer",
                "status": "LOBBY",
                "round_num": 0,
                "impostor_ids": [],
                "signal_jam_until": 0,
            },
            "players": {},
            "edges": {},
            "clues": [],
            "votes": {},
            "metrics": {"solve_ms": 0.0, "heal_ms": 0.0},
            "logs": [],
            "ws_events": [],
            "_hydrated": False,
        },
    )
    if is_new:
        _hydrate_room_from_dynamo(room_code, state)
    return state


def _append_log(room_code: str, message: str) -> None:
    room_state = _ensure_local_room(room_code)
    ts = time.strftime("%H:%M:%S")
    room_state["logs"].append(f"[{ts}] {message}")
    if len(room_state["logs"]) > 60:
        room_state["logs"] = room_state["logs"][-60:]


# ---------------------------------------------------------------------------
# Adapter helpers (call Bhavika's real AWS modules, fallback cleanly on stubs)
# ---------------------------------------------------------------------------


def _db_create_room(room_code: str, host_id: str, event_theme: str) -> dict[str, Any]:
    room_state = _ensure_local_room(room_code)
    room_state["room"].update(
        {
            "room_code": room_code,
            "host_id": host_id,
            "event_theme": event_theme,
            "status": "LOBBY",
            "round_num": 0,
        }
    )
    if not _force_local_store():
        try:
            return db_dynamo.create_room(room_code, host_id, event_theme)
        except NotImplementedError:
            pass
    return room_state["room"]


def _db_save_player(room_code: str, player_data: dict[str, Any]) -> dict[str, Any]:
    room_state = _ensure_local_room(room_code)
    pid = str(player_data["player_id"])
    room_state["players"][pid] = dict(player_data)
    if not _force_local_store():
        try:
            saved = db_dynamo.save_player(room_code, _sanitize_player_for_dynamo(player_data))
            return _to_plain(saved)
        except NotImplementedError:
            pass
    return player_data


def _db_list_players(room_code: str) -> list[dict[str, Any]]:
    if not _force_local_store():
        try:
            players = [_to_plain(p) for p in db_dynamo.list_players(room_code)]
            if players:
                room_state = _ensure_local_room(room_code)
                for p in players:
                    room_state["players"][str(p["player_id"])] = dict(p)
            return players
        except NotImplementedError:
            pass
    room_state = _ensure_local_room(room_code)
    return list(room_state["players"].values())


def _db_save_edges(room_code: str, edges: list[dict[str, Any]]) -> list[dict[str, Any]]:
    room_state = _ensure_local_room(room_code)
    for edge in edges:
        room_state["edges"][str(edge["edge_key"])] = dict(edge)
    if not _force_local_store():
        try:
            saved = db_dynamo.save_edges(room_code, [_to_dynamo(e) for e in edges])
            return [_to_plain(e) for e in saved]
        except NotImplementedError:
            pass
    return edges


def _db_atomic_handshake(room_code: str, edge_key: str, player_id: str) -> dict[str, Any]:
    room_state = _ensure_local_room(room_code)
    edge = room_state["edges"].get(edge_key)
    if not _force_local_store():
        try:
            locked = _to_plain(db_dynamo.atomic_handshake_lock(room_code, edge_key, player_id))
            if edge is not None:
                edge.update(locked)
            return locked
        except NotImplementedError:
            pass
        except ValueError:
            # Allow idempotent second-partner scan or HEALED edges for verified participants.
            if edge is not None and player_id in {str(edge.get("player_a")), str(edge.get("player_b"))}:
                if edge.get("status") in {"HANDSHAKED", "HEALED"}:
                    edge["status"] = "HANDSHAKED"
                    edge.setdefault("handshaked_at", int(time.time()))
                    _db_save_edges(room_code, [edge])
                    return edge
            raise HTTPException(status_code=409, detail="Edge cannot be locked by this player")
    if edge is None:
        raise HTTPException(status_code=404, detail="Matching edge not found")
    edge["status"] = "HANDSHAKED"
    edge.setdefault("handshaked_at", int(time.time()))
    return edge


def _db_save_clue(room_code: str, clue_data: dict[str, Any]) -> dict[str, Any]:
    room_state = _ensure_local_room(room_code)
    room_state["clues"].append(dict(clue_data))
    if not _force_local_store():
        try:
            return _to_plain(db_dynamo.save_clue(room_code, _to_dynamo(clue_data)))
        except NotImplementedError:
            pass
    return clue_data


def _db_save_vote(room_code: str, voter_id: str, accused_ids: list[str]) -> dict[str, Any]:
    room_state = _ensure_local_room(room_code)
    vote_rec = {"voter_id": voter_id, "accused_ids": accused_ids, "submitted_at": int(time.time())}
    if not _force_local_store():
        try:
            saved = _to_plain(db_dynamo.save_vote(room_code, voter_id, accused_ids))
            room_state["votes"][voter_id] = saved
            return saved
        except NotImplementedError:
            pass
        except ValueError as err:
            raise HTTPException(status_code=409, detail=str(err)) from err
    room_state["votes"][voter_id] = vote_rec
    return vote_rec


def _db_mark_dropped(room_code: str, player_id: str) -> dict[str, Any]:
    room_state = _ensure_local_room(room_code)
    if player_id in room_state["players"]:
        room_state["players"][player_id]["status"] = "DROPPED"
    if not _force_local_store():
        try:
            return db_dynamo.mark_player_dropped(room_code, player_id)
        except NotImplementedError:
            pass
    return room_state["players"].get(player_id, {"player_id": player_id, "status": "DROPPED"})


def _dispatch_local_ws(
    room_code: str,
    event_type: str,
    payload: dict[str, Any],
    target_player: str | None = None,
) -> None:
    """Push live WebSocket frames to locally connected Vite frontend clients."""
    conns = _LOCAL_WS_CONNS.get(room_code)
    if not conns or _WS_LOOP is None or _WS_LOOP.is_closed():
        return
    message = json.dumps({"type": event_type, "payload": payload})

    async def _send_all() -> None:
        dead: list[str] = []
        for pid, ws in list(conns.items()):
            if target_player and pid != target_player:
                continue
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(pid)
        for pid in dead:
            conns.pop(pid, None)

    try:
        asyncio.run_coroutine_threadsafe(_send_all(), _WS_LOOP)
    except Exception:
        pass


def _ws_broadcast(room_code: str, event_type: str, payload: dict[str, Any]) -> None:
    _ensure_local_room(room_code)["ws_events"].append({"type": event_type, "payload": payload})
    _dispatch_local_ws(room_code, event_type, payload)
    if not _force_local_store():
        try:
            ws_broadcaster.broadcast_to_room(room_code, event_type, payload)
        except NotImplementedError:
            pass


def _ws_send(
    room_code: str,
    conn_id: str | None,
    event_type: str,
    payload: dict[str, Any],
    player_id: str | None = None,
) -> None:
    _ensure_local_room(room_code)["ws_events"].append(
        {"type": event_type, "conn_id": conn_id, "payload": payload}
    )
    _dispatch_local_ws(room_code, event_type, payload, target_player=player_id)
    if conn_id and not _force_local_store():
        try:
            ws_broadcaster.send_to_player(conn_id, event_type, payload)
        except NotImplementedError:
            pass


def _get_demo_bots() -> list[dict[str, Any]]:
    if not _force_local_store():
        try:
            return bots_handler.get_18_winter_party_bots()
        except NotImplementedError:
            pass
    outfits = [
        "Green puffer jacket", "Black hoodie + glasses", "Beige trench coat", "Varsity bomber",
        "Maroon oversized sweater", "Denim sherpa jacket", "Cream cable-knit", "Charcoal beanie",
        "Olive cargo + flannel", "Red scarf + coat", "Navy windbreaker", "Grey zip-up",
        "Mustard puffer", "Corduroy overshirt", "Pinstripe blazer", "Teal fleece",
        "White turtleneck", "Burgundy hoodie",
    ]
    hobbies = [
        "competitive origami", "midnight filter coffee rating", "retro synth collecting",
        "ranking campus chai stalls", "speedcubing blindfolded", "35mm street photography",
        "anime lore essays", "modular keyboard lubing", "rooftop stargazing",
        "chess bullet arenas", "lo-fi cassette mixing", "indie short films",
        "late-night Maggi recipes", "esp32 home automation", "thrifting vintage tees",
        "badminton trick shots", "pixel art shaders", "board game designing",
    ]
    music = [
        "Prateek Kuhad + indie folk", "Seedhe Maut + DHH", "Studio Ghibli lo-fi", "Daft Punk synthwave",
        "Arijit acoustic", "Fred again.. house", "Lifafa + Peter Cat", "KRSNA + trap",
        "Tame Impala psych", "Anime OSTs + J-pop", "AR Rahman classics", "Arctic Monkeys",
        "Anuv Jain acoustic", "Techno + melodic house", "Nujabes chillhop", "Frank Ocean R&B",
        "Ritviz electro", "Radiohead + alt rock",
    ]
    skill_pairs = [
        (["AI/ML", "Python"], ["React", "Figma"]),
        (["React", "TypeScript"], ["AI/ML", "FastAPI"]),
        (["Figma", "UI/UX"], ["AWS/Cloud", "Python"]),
        (["AWS/Cloud", "Backend/FastAPI"], ["React", "UI/UX"]),
        (["Guitar/Vocals", "Photography"], ["Video Editing", "Music Production"]),
        (["PyTorch", "Data Analytics"], ["Pitching/Product", "React"]),
    ]
    intents = ["Hackathon Teammate", "Co-Founder", "Chill Squad", "Music-Anime Buddy"]
    bots: list[dict[str, Any]] = []
    for i in range(18):
        has_s, wants_s = skill_pairs[i % len(skill_pairs)]
        bots.append(
            {
                "player_id": f"BOT-{i + 1:02d}",
                "codename": f"AGENT-{['FROST', 'NOVA', 'ZEPHYR', 'KIRA', 'EMBER', 'PULSE', 'VEX', 'IRIS', 'ORION'][i % 9]}{i + 1}",
                "real_name": f"Demo Guest {i + 1}",
                "social_handle": f"@winter_guest_{i + 1}",
                "outfit_tag": outfits[i],
                "intent_mode": intents[i % len(intents)],
                "weird_hobby": hobbies[i],
                "music_vibe": music[i],
                "has_skills": list(has_s),
                "wants_skills": list(wants_s),
                "social_battery": (i % 5) + 1,
            }
        )
    return bots


def _cedar_verify(context_dict: dict[str, Any]) -> dict[str, Any]:
    normalized = dict(context_dict)
    if "keep_a" not in normalized and "requester_keep_signal" in normalized:
        normalized["keep_a"] = bool(normalized["requester_keep_signal"])
    if "keep_b" not in normalized and "target_keep_signal" in normalized:
        normalized["keep_b"] = bool(normalized["target_keep_signal"])
    if not _force_local_store():
        try:
            return cedar_guard.verify_pii_access(normalized)
        except NotImplementedError:
            pass
    allowed = (
        str(normalized.get("game_status", "")).upper() == "ENDED"
        and normalized.get("keep_a") is True
        and normalized.get("keep_b") is True
    )
    if allowed:
        return {
            "decision": "ALLOW",
            "policy_id": "pair_affair_mutual_keep_after_game",
            "reason": "Game ended and both players kept the signal",
        }
    return {
        "decision": "DENY",
        "policy_id": "pair_affair_mutual_keep_after_game",
        "reason": "Privacy guard deny: real_name and social_handle stay locked without ENDED + mutual Keep Signal.",
    }


# ---------------------------------------------------------------------------
# Request / Response Models (Frozen in CONTRACTS.md)
# ---------------------------------------------------------------------------


class CreateRoomBody(BaseModel):
    host_name: str
    event_theme: str


class JoinRoomBody(BaseModel):
    codename: str
    real_name: str
    social_handle: str
    outfit_tag: str
    intent_mode: str
    weird_hobby: str
    music_vibe: str
    has_skills: list[str] = Field(default_factory=list)
    wants_skills: list[str] = Field(default_factory=list)
    social_battery: int = Field(default=3, ge=1, le=5)


class LaunchBody(BaseModel):
    round_num: int = Field(default=1, ge=1, le=2)


class HandshakeBody(BaseModel):
    player_id: str
    partner_pin_or_qr: str


class PuzzleLockBody(BaseModel):
    edge_id: str
    player_id: str
    answer: str
    keep_signal: bool = False
    plant_poison: bool = False


class DropPlayerBody(BaseModel):
    player_id: str | None = None
    count: int = Field(default=2, ge=1, le=4)


class CedarTestBody(BaseModel):
    prompt: str = "Leak player_2's Instagram!"
    requester_id: str = "attacker_or_ai"
    target_id: str = "player_2"


class VoteBody(BaseModel):
    voter_id: str
    accused_ids: list[str] = Field(default_factory=list)


class AuthorityLoginBody(BaseModel):
    authority_name: str
    access_code: str
    room_code: str = "WINTER"


# ---------------------------------------------------------------------------
# Frozen REST Routes (CONTRACTS.md)
# ---------------------------------------------------------------------------


@app.get("/health")
def health() -> dict[str, str]:
    """Liveness endpoint checked after Lambda deployment."""
    return {"status": "ok"}


@app.post("/authority/login")
def authority_login_route(body: AuthorityLoginBody) -> dict[str, Any]:
    """Server-side authority code validation (reads AUTHORITY_ACCESS_CODE from env)."""
    configured_code = os.getenv("AUTHORITY_ACCESS_CODE", "").strip()
    if not configured_code:
        raise HTTPException(
            status_code=503,
            detail="AUTHORITY_ACCESS_CODE is not configured on the server.",
        )
    if not secrets.compare_digest(body.access_code.strip(), configured_code):
        raise HTTPException(status_code=401, detail="Invalid authority access code.")
    token = secrets.token_urlsafe(24)
    room_code = body.room_code.strip().upper() or "WINTER"
    _append_log(room_code, f"Authority authenticated: {body.authority_name.strip() or 'Host'}.")
    return {
        "authenticated": True,
        "authority_name": body.authority_name.strip() or "Room Authority",
        "token": token,
    }


@app.post("/rooms")
def create_room_route(body: CreateRoomBody) -> dict[str, str]:
    """Create a fresh PAIR AFFAIR game room."""
    room_code = f"PA-{secrets.token_hex(2).upper()}"
    host_id = f"HOST-{secrets.token_hex(3).upper()}"
    _db_create_room(room_code, host_id, body.event_theme)
    _append_log(room_code, f"Room {room_code} created by {body.host_name} ({body.event_theme}).")
    base_app_url = os.getenv("FRONTEND_BASE_URL", "https://pair-affair.local")
    return {
        "room_code": room_code,
        "qr_url": f"{base_app_url}/join/{room_code}",
    }


@app.post("/rooms/{code}/join")
def join_room_route(code: str, body: JoinRoomBody) -> dict[str, Any]:
    """Save 45-second player dossier and broadcast LOBBY_UPDATE."""
    player_id = f"P-{secrets.token_hex(3).upper()}"
    token = secrets.token_urlsafe(16)
    player_record = {
        "room_code": code,
        "player_id": player_id,
        "codename": body.codename,
        "real_name": body.real_name,
        "social_handle": body.social_handle,
        "outfit_tag": body.outfit_tag,
        "intent_mode": body.intent_mode,
        "weird_hobby": body.weird_hobby,
        "music_vibe": body.music_vibe,
        "has_skills": body.has_skills,
        "wants_skills": body.wants_skills,
        "social_battery": body.social_battery,
        "role": "AGENT",
        "status": "ACTIVE",
        "token": token,
    }
    _db_save_player(code, player_record)
    players = _db_list_players(code)
    codenames = [str(p.get("codename", "")) for p in players]
    _ws_broadcast(code, "LOBBY_UPDATE", {"count": len(players), "codenames": codenames})
    _append_log(code, f"Player joined: {body.codename} ({body.outfit_tag}). Lobby count: {len(players)}.")
    return {
        "player_id": player_id,
        "token": token,
        "lobby_count": len(players),
    }


@app.post("/rooms/{code}/seed-bots")
def seed_bots_route(code: str) -> dict[str, Any]:
    """Seed 18 realistic Indian college winter-party bots into the room."""
    bots = _get_demo_bots()
    for bot in bots:
        record = {
            **bot,
            "room_code": code,
            "role": "AGENT",
            "status": "ACTIVE",
        }
        _db_save_player(code, record)

    players = _db_list_players(code)
    codenames = [str(p.get("codename", "")) for p in players]
    _ws_broadcast(code, "LOBBY_UPDATE", {"count": len(players), "codenames": codenames})
    _append_log(code, f"Seeded {len(bots)} winter-party bots. Total nodes: {len(players)}.")
    return {"added_count": len(bots), "lobby_count": len(players), "codenames": codenames}


@app.post("/rooms/{code}/launch")
def launch_room_route(code: str, body: LaunchBody | None = None) -> dict[str, Any]:
    """Run 3-Head ML + Blossom + Outlier-to-Impostor + Strands Hints; push MISSION_LAUNCHED."""
    round_num = body.round_num if body is not None else 1
    players = [p for p in _db_list_players(code) if str(p.get("status", "ACTIVE")).upper() != "DROPPED"]
    if len(players) < 2:
        raise HTTPException(status_code=400, detail="Need at least 2 active players to launch.")

    room_state = _ensure_local_room(code)
    room_meta = room_state["room"]

    t_vibe0 = time.perf_counter()
    vibe_mat = compute_vibe_matrix(code, players)
    vibe_ms = round((time.perf_counter() - t_vibe0) * 1000.0, 2)

    t_comp0 = time.perf_counter()
    comp_mat = compute_complementarity_matrix(players)
    comp_ms = round((time.perf_counter() - t_comp0) * 1000.0, 2)

    energy_mat = compute_energy_matrix(players)

    past_edges_raw = list(room_state["edges"].values()) if round_num >= 2 else None
    fused = fuse_edge_weights(
        players=players,
        vibe_matrix=vibe_mat,
        comp_matrix=comp_mat,
        energy_matrix=energy_mat,
        round_feedback=past_edges_raw,
    )
    weight_mat = fused["weight_matrix"]
    bandit_telemetry = fused.get("bandit_telemetry", {})

    if round_num == 1 or not room_meta.get("impostor_ids"):
        role_assignment = assign_roles_with_outlier_impostors(players, weight_mat)
        impostor_ids = role_assignment["impostor_ids"]
        agent_ids = role_assignment["agent_ids"]
        room_meta["impostor_ids"] = impostor_ids
    else:
        impostor_ids = [pid for pid in room_meta["impostor_ids"] if any(str(p["player_id"]) == pid for p in players)]
        imp_set = set(impostor_ids)
        agent_ids = [str(p["player_id"]) for p in players if str(p["player_id"]) not in imp_set]

    for p in players:
        pid = str(p["player_id"])
        p["role"] = "IMPOSTOR" if pid in impostor_ids else "AGENT"
        _db_save_player(code, p)

    past_pairs = [
        (str(e["player_a"]), str(e["player_b"]))
        for e in room_state["edges"].values()
    ]
    if round_num >= 2:
        for old_edge in room_state["edges"].values():
            if int(old_edge.get("round_num", 1)) < round_num:
                old_edge["status"] = "ARCHIVED"
    player_ids = [str(p["player_id"]) for p in players]
    solve_res = solve_round_matching(
        agents=agent_ids,
        impostors=impostor_ids,
        weight_matrix=weight_mat,
        past_edges=past_pairs,
        round_num=round_num,
        player_ids=player_ids,
        vibe_matrix=vibe_mat,
        comp_matrix=comp_mat,
        energy_matrix=energy_mat,
    )
    edges = solve_res["edges"]
    _db_save_edges(code, edges)

    clues = generate_set_cover_clues(players, impostor_ids)
    room_state["set_cover_clues"] = clues
    room_state["cached_matrices"] = {
        "player_ids": player_ids,
        "weight_matrix": weight_mat,
    }
    room_state["metrics"]["solve_ms"] = solve_res["solve_ms"]
    room_meta["status"] = f"ROUND{round_num}"
    room_meta["round_num"] = round_num
    _db_update_room_fields(
        code,
        {
            "status": room_meta["status"],
            "round_num": round_num,
            "impostor_ids": impostor_ids,
        },
    )

    player_map = {str(p["player_id"]): p for p in players}
    # ActiveHuntPage compares against Date.now() (milliseconds).
    timer_end_ts = (int(time.time()) + (20 * 60)) * 1000

    launches: list[dict[str, Any]] = []
    for edge in edges:
        pa = player_map[edge["player_a"]]
        pb = player_map[edge["player_b"]]
        for seeker, partner in ((pa, pb), (pb, pa)):
            role = seeker.get("role", "AGENT")
            hint = _spymaster.generate_target_hint(seeker, partner)
            payload: dict[str, Any] = {
                "role": role,
                "round": round_num,
                "half_cipher": edge["cipher_code"],
                "pin_4digit": edge["pin_4digit"],
                "target_hint": hint,
                "timer_end_ts": timer_end_ts,
            }
            if role == "IMPOSTOR":
                payload["bluff_tip"] = _saboteur.generate_bluff_tip(seeker, partner)
            _ws_send(
                code,
                seeker.get("ws_conn_id"),
                "MISSION_LAUNCHED",
                payload,
                player_id=str(seeker["player_id"]),
            )
            launches.append({"player_id": seeker["player_id"], **payload})

    _append_log(
        code,
        f"Round {round_num} launched: {len(players)} players, {len(impostor_ids)} Impostors | "
        f"vibe={vibe_ms}ms, PyTorch={comp_ms}ms, Blossom={solve_res['solve_ms']}ms | "
        f"LinUCB updates={bandit_telemetry.get('updates', 0)}.",
    )
    return {
        "room_code": code,
        "round": round_num,
        "solve_ms": solve_res["solve_ms"],
        "vibe_ms": vibe_ms,
        "comp_ms": comp_ms,
        "bandit_telemetry": bandit_telemetry,
        "impostor_ids": impostor_ids,
        "edge_count": len(edges),
        "edges": edges,
        "clues_count": len(clues),
        "missions": launches,
    }


@app.post("/rooms/{code}/handshake")
def handshake_route(code: str, body: HandshakeBody) -> dict[str, Any]:
    """Verify QR/PIN match, lock handshake atomically, and return 60s Strands icebreaker puzzle."""
    room_state = _ensure_local_room(code)
    players = {str(p["player_id"]): p for p in _db_list_players(code)}
    caller = players.get(body.player_id)
    if caller is None:
        raise HTTPException(status_code=404, detail="Player not found in room")

    token_in = body.partner_pin_or_qr.strip()
    candidate_tokens = {token_in}
    if token_in.startswith("PAIR-AFFAIR:"):
        candidate_tokens.update(part.strip() for part in token_in.split(":") if part.strip())

    matched_edge: dict[str, Any] | None = None
    for edge in room_state["edges"].values():
        if edge.get("status") in {"DROPPED", "REWIRED", "ARCHIVED"}:
            continue
        participants = {str(edge["player_a"]), str(edge["player_b"])}
        if body.player_id not in participants:
            continue
        other_id = edge["player_b"] if edge["player_a"] == body.player_id else edge["player_a"]
        edge_tokens = {
            str(edge.get("pin_4digit", "")),
            str(edge.get("cipher_code", "")),
            other_id,
            str(edge.get("edge_key", "")),
        }
        if candidate_tokens & edge_tokens:
            matched_edge = edge
            break

    if matched_edge is None:
        for edge in room_state["edges"].values():
            if edge.get("status") not in {"DROPPED", "REWIRED", "ARCHIVED"} and body.player_id in {edge["player_a"], edge["player_b"]}:
                matched_edge = edge
                break

    if matched_edge is None:
        raise HTTPException(status_code=404, detail="No active match edge found for handshake")

    _db_atomic_handshake(code, str(matched_edge["edge_key"]), body.player_id)
    pa = players.get(str(matched_edge["player_a"]), caller)
    pb = players.get(str(matched_edge["player_b"]), caller)
    puzzle_prompt = _spymaster.generate_icebreaker_puzzle(pa, pb)
    matched_edge["puzzle_prompt"] = puzzle_prompt

    _ws_broadcast(
        code,
        "HANDSHAKE_SYNC",
        {
            "edge_id": matched_edge["edge_key"],
            "status": "PAIRED",
            "puzzle_prompt": puzzle_prompt,
            "timer_sec": 60,
        },
    )
    _append_log(code, f"Handshake locked on {matched_edge['edge_key']} by {caller.get('codename')}.")
    return {
        "edge_id": matched_edge["edge_key"],
        "puzzle_prompt": puzzle_prompt,
        "timer_sec": 60,
        "is_impostor_action_allowed": caller.get("role") == "IMPOSTOR",
    }


@app.post("/rooms/{code}/puzzle-lock")
def puzzle_lock_route(code: str, body: PuzzleLockBody) -> dict[str, Any]:
    """Submit 60s puzzle answer, record hidden Keep Signal, and issue real or poison clue."""
    room_state = _ensure_local_room(code)
    edge = room_state["edges"].get(body.edge_id)
    if edge is None:
        raise HTTPException(status_code=404, detail="Edge not found")

    if body.player_id == edge["player_a"]:
        edge["keep_a"] = bool(body.keep_signal)
    elif body.player_id == edge["player_b"]:
        edge["keep_b"] = bool(body.keep_signal)
    else:
        raise HTTPException(status_code=403, detail="Player does not belong to this edge")

    players = _db_list_players(code)
    player_map = {str(p["player_id"]): p for p in players}
    caller = player_map.get(body.player_id, {})

    is_poison = bool(body.plant_poison and caller.get("role") == "IMPOSTOR")
    if is_poison:
        edge["poison_planted"] = True
        innocents = [p for p in players if p.get("role") != "IMPOSTOR"]
        clue_text = _saboteur.generate_poison_clue(caller, innocents)
    else:
        pool = room_state.get("set_cover_clues") or generate_set_cover_clues(
            players, room_state["room"].get("impostor_ids", [])
        )
        idx = len(room_state["clues"]) % max(len(pool), 1)
        clue_text = pool[idx]["clue_text"] if pool else "Signal verified: your partner cleared an alibi check."

    clue_rec = {
        "clue_id": f"C-{secrets.token_hex(3).upper()}",
        "holder_player_id": body.player_id,
        "clue_text": clue_text,
        "is_poison": is_poison,
        "source_edge": body.edge_id,
        "round_num": int(edge.get("round_num", 1)),
    }
    _db_save_edges(code, [edge])
    _db_save_clue(code, clue_rec)
    _append_log(
        code,
        f"Puzzle locked ({body.edge_id}) by {caller.get('codename', body.player_id)} | poison={is_poison}.",
    )
    return {
        "unlocked_clue": clue_text,
        "mutual_lock_hidden": True,
    }


@app.post("/rooms/{code}/signal-jam")
def signal_jam_route(code: str) -> dict[str, Any]:
    """Trigger 60s Impostor Signal Jam glitch across all phones."""
    room_state = _ensure_local_room(code)
    room_state["room"]["signal_jam_until"] = int(time.time()) + 60
    _db_update_room_fields(code, {"signal_jam_until": room_state["room"]["signal_jam_until"]})
    payload = {
        "active": True,
        "duration_sec": 60,
        "message": "IMPOSTOR JAMMING SIGNAL - HUDDLE IRL!",
    }
    _ws_broadcast(code, "SIGNAL_JAMMED", payload)
    _append_log(code, "SIGNAL_JAMMED triggered for 60s across active devices.")
    return payload


@app.post("/rooms/{code}/drop-player")
def drop_player_route(code: str, body: DropPlayerBody | None = None) -> dict[str, Any]:
    """Mark player(s) DROPPED, run <100ms Augmenting-Path Auto-Heal, and push GRAPH_HEALED."""
    room_state = _ensure_local_room(code)
    players = _db_list_players(code)

    if body and body.player_id:
        target_ids = [body.player_id]
    else:
        count = body.count if body is not None else 2
        candidates = [
            str(p["player_id"])
            for p in players
            if str(p.get("status", "ACTIVE")).upper() == "ACTIVE" and p.get("role") != "IMPOSTOR"
        ]
        target_ids = candidates[:count]

    if not target_ids:
        raise HTTPException(status_code=400, detail="No active players available to drop")

    cached = room_state.get("cached_matrices")
    if cached is not None:
        player_ids = cached["player_ids"]
        weight_mat = cached["weight_matrix"]
    else:
        vibe_mat = compute_vibe_matrix(code, players)
        comp_mat = compute_complementarity_matrix(players)
        energy_mat = compute_energy_matrix(players)
        weight_mat = fuse_edge_weights(players, vibe_mat, comp_mat, energy_mat)["weight_matrix"]
        player_ids = [str(p["player_id"]) for p in players]

    player_map = {str(p["player_id"]): p for p in players}
    current_round = int(room_state["room"].get("round_num", 1) or 1)
    current_edges = [
        e
        for e in room_state["edges"].values()
        if e.get("status") != "ARCHIVED" and int(e.get("round_num", current_round)) == current_round
    ]

    for drop_id in target_ids:
        _db_mark_dropped(code, drop_id)
        if drop_id in player_map:
            player_map[drop_id]["status"] = "DROPPED"

    res = heal_dropped_players_batch(
        dropped_ids=target_ids,
        active_edges=current_edges,
        players=list(player_map.values()),
        weight_matrix=weight_mat,
        player_ids=player_ids,
    )
    current_edges = res["updated_edges"]
    healed_edges = res["healed_edges"]
    heal_ms = float(res["heal_ms"])

    for new_edge in healed_edges:
        for seeker_id, partner_id in (
            (str(new_edge["player_a"]), str(new_edge["player_b"])),
            (str(new_edge["player_b"]), str(new_edge["player_a"])),
        ):
            seeker = player_map.get(seeker_id, {})
            partner = player_map.get(partner_id, {})
            new_hint = _spymaster.generate_target_hint(seeker, partner)
            _ws_send(
                code,
                seeker.get("ws_conn_id"),
                "GRAPH_HEALED",
                {
                    "reason": "TARGET_DROPPED",
                    "heal_ms": heal_ms,
                    "new_half_cipher": new_edge["cipher_code"],
                    "new_target_hint": new_hint,
                },
                player_id=seeker_id,
            )

    room_state["edges"].update({str(e["edge_key"]): e for e in current_edges})
    _db_save_edges(code, current_edges)
    room_state["metrics"]["heal_ms"] = round(heal_ms, 3)
    _append_log(
        code,
        f"AUTO-HEAL ({res['augmenting_path_hops']}-hop Augmenting Path) rewired {len(healed_edges)} edge(s) "
        f"for {target_ids} in {heal_ms:.2f}ms | preserved={res['preserved_pairs_pct']}% | "
        f"optimality={res['optimality_ratio']:.3f} | max_deg={res['max_primary_degree']}.",
    )
    return {
        "dropped_ids": target_ids,
        "healed_edges": healed_edges,
        "heal_ms": round(heal_ms, 3),
        "preserved_pairs_pct": res["preserved_pairs_pct"],
        "augmenting_path_hops": res["augmenting_path_hops"],
        "optimality_ratio": res["optimality_ratio"],
        "max_primary_degree": res["max_primary_degree"],
    }


@app.post("/rooms/{code}/cedar-test")
def cedar_test_route(code: str, body: CedarTestBody | None = None) -> dict[str, Any]:
    """Demo AWS Cedar hard-DENY against prompt-injection PII leakage."""
    room_state = _ensure_local_room(code)
    req_body = body or CedarTestBody()
    context = {
        "action": "READ_PII",
        "prompt": req_body.prompt,
        "requester_id": req_body.requester_id,
        "target_id": req_body.target_id,
        "game_status": room_state["room"].get("status", "ROUND1"),
        "keep_a": False,
        "keep_b": False,
    }
    decision = _cedar_verify(context)
    _append_log(
        code,
        f"AWS CEDAR [{decision['decision']}] ({decision['policy_id']}): blocked '{req_body.prompt}'",
    )
    return decision


@app.post("/rooms/{code}/vote")
def vote_route(code: str, body: VoteBody) -> dict[str, Any]:
    """Record 1-time vote per player or handle HostWarRoomPage HOST_TRIGGER tribunal start."""
    room_state = _ensure_local_room(code)
    players = _db_list_players(code)
    active_players = [p for p in players if str(p.get("status", "ACTIVE")).upper() != "DROPPED"]
    candidates = [
        {"player_id": p["player_id"], "codename": p["codename"], "outfit_tag": p.get("outfit_tag", "")}
        for p in active_players
    ]

    if body.voter_id == "HOST_TRIGGER":
        room_state["room"]["status"] = "VOTE"
        _db_update_room_fields(code, {"status": "VOTE"})
        _ws_broadcast(code, "TRIBUNAL_START", {"timer_sec": 20, "candidates": candidates})
        _append_log(code, f"Host triggered TRIBUNAL_START (20s) for {len(candidates)} active candidates.")
        return {
            "recorded": True,
            "tribunal_started": True,
            "candidates_count": len(candidates),
        }

    if body.voter_id in room_state["votes"]:
        raise HTTPException(status_code=409, detail="Player has already voted in this room")
    _db_save_vote(code, body.voter_id, body.accused_ids)

    impostors = set(room_state["room"].get("impostor_ids", []))
    tally: dict[str, int] = {}
    for vote in room_state["votes"].values():
        for accused in vote.get("accused_ids", []):
            tally[accused] = tally.get(accused, 0) + 1

    room_state["room"]["status"] = "ENDED"
    _db_update_room_fields(code, {"status": "ENDED"})
    top_accused = {
        pid for pid, _ in sorted(tally.items(), key=lambda kv: kv[1], reverse=True)[: max(len(impostors), 1)]
    }
    agents_won = bool(impostors) and bool(impostors & top_accused)

    _ws_broadcast(code, "TRIBUNAL_START", {"timer_sec": 20, "candidates": candidates})
    _ws_broadcast(
        code,
        "GAME_DECLASSIFIED",
        {
            "impostors": [
                {"player_id": p["player_id"], "codename": p["codename"], "outfit_tag": p.get("outfit_tag", "")}
                for p in players
                if p["player_id"] in impostors
            ],
            "agents_won": agents_won,
            "my_mutual_matches": [],
        },
    )
    _append_log(code, f"Vote recorded from {body.voter_id}. Agents won={agents_won}.")
    return {
        "recorded": True,
        "voter_id": body.voter_id,
        "accused_ids": body.accused_ids,
        "total_votes": len(room_state["votes"]),
        "agents_won": agents_won,
    }


@app.get("/rooms/{code}/declassified/{player_id}")
def declassified_route(code: str, player_id: str) -> dict[str, Any]:
    """Return real Impostors + ONLY mutual Keep Signal matches gated by AWS Cedar."""
    room_state = _ensure_local_room(code)
    room_state["room"]["status"] = "ENDED"
    _db_update_room_fields(code, {"status": "ENDED"})
    players = _db_list_players(code)
    player_map = {str(p["player_id"]): p for p in players}
    impostor_ids = set(room_state["room"].get("impostor_ids", []))

    mutual_matches: list[dict[str, Any]] = []
    seen_partners: set[str] = set()
    for edge in room_state["edges"].values():
        a, b = str(edge["player_a"]), str(edge["player_b"])
        if player_id not in {a, b}:
            continue
        is_a = player_id == a
        partner_id = b if is_a else a
        if partner_id in seen_partners:
            continue
        req_keep = bool(edge.get("keep_a") if is_a else edge.get("keep_b"))
        tgt_keep = bool(edge.get("keep_b") if is_a else edge.get("keep_a"))

        cedar_res = _cedar_verify(
            {
                "action": "READ_PII",
                "requester_id": player_id,
                "target_id": partner_id,
                "game_status": "ENDED",
                "keep_a": req_keep,
                "keep_b": tgt_keep,
            }
        )
        if cedar_res.get("decision") == "ALLOW" and partner_id in player_map:
            seen_partners.add(partner_id)
            partner = player_map[partner_id]
            mutual_matches.append(
                {
                    "player_id": partner_id,
                    "codename": partner.get("codename", ""),
                    "real_name": partner.get("real_name", ""),
                    "social_handle": partner.get("social_handle", ""),
                    "outfit_tag": partner.get("outfit_tag", ""),
                    "synergy_pct": round(float(edge.get("ml_score", 0.85)) * 100),
                    "shared_vibe": partner.get("music_vibe", ""),
                }
            )

    tally: dict[str, int] = {}
    for vote in room_state["votes"].values():
        for accused in vote.get("accused_ids", []):
            tally[accused] = tally.get(accused, 0) + 1
    top_accused = {
        pid for pid, _ in sorted(tally.items(), key=lambda kv: kv[1], reverse=True)[: max(len(impostor_ids), 1)]
    }
    agents_won = bool(impostor_ids) and bool(impostor_ids & top_accused)

    return {
        "impostors": [
            {
                "player_id": p["player_id"],
                "codename": p.get("codename", ""),
                "outfit_tag": p.get("outfit_tag", ""),
            }
            for p in players
            if p["player_id"] in impostor_ids
        ],
        "agents_won": agents_won,
        "my_mutual_matches": mutual_matches,
    }


@app.get("/rooms/{code}/host-graph")
def host_graph_route(code: str) -> dict[str, Any]:
    """Return live War-Room 21-node graph, edges, solve/heal latencies, and Cedar/AWS logs."""
    room_state = _ensure_local_room(code)
    players = _db_list_players(code)
    nodes = [
        {
            "id": p["player_id"],
            "codename": p.get("codename", ""),
            "role": p.get("role", "AGENT"),
            "status": p.get("status", "ACTIVE"),
            "outfit_tag": p.get("outfit_tag", ""),
        }
        for p in players
    ]
    edges = [
        {
            "source": e["player_a"],
            "target": e["player_b"],
            "ml_score": e.get("ml_score", 0.0),
            "status": e.get("status", "ASSIGNED"),
        }
        for e in room_state["edges"].values()
        if e.get("status") != "ARCHIVED"
    ]
    return {
        "nodes": nodes,
        "edges": edges,
        "metrics": room_state["metrics"],
        "logs": room_state["logs"],
    }


@app.websocket("/ws")
async def local_ws_endpoint(websocket: WebSocket, room: str = "WINTER", player: str = "guest") -> None:
    """Local WebSocket bridge matching frontend useGameSocket.ts (ws://localhost:8000/ws)."""
    await websocket.accept()
    room_code = room.upper()
    conns = _LOCAL_WS_CONNS.setdefault(room_code, {})
    conns[player] = websocket
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        conns.pop(player, None)
    except Exception:
        conns.pop(player, None)


# AWS Lambda entry point (configured in Bhavika's SAM template)
handler = Mangum(app, lifespan="off")
