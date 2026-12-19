import os
import time
from typing import Optional

import boto3
from boto3.dynamodb.conditions import Attr, Key
from botocore.exceptions import ClientError


AWS_REGION = "ap-south-1"


def _get_resource(region_name: Optional[str] = None):

    return boto3.resource(
        "dynamodb",
        region_name=region_name or os.getenv("AWS_REGION", AWS_REGION),
    )


def _table_name(env_name: str, default: str) -> str:
    return os.getenv(env_name, default)


def _rooms_table():
    return _get_resource().Table(_table_name("ROOMS_TABLE", "PairAffair_Rooms"))


def _players_table():
    return _get_resource().Table(_table_name("PLAYERS_TABLE", "PairAffair_Players"))


def _edges_table():
    return _get_resource().Table(_table_name("EDGES_TABLE", "PairAffair_Edges"))


def _clues_table():
    return _get_resource().Table(_table_name("CLUES_TABLE", "PairAffair_Clues"))


def _votes_table():
    return _get_resource().Table(_table_name("VOTES_TABLE", "PairAffair_Votes"))


def _is_condition_failure(error: ClientError) -> bool:
    return error.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException"


def create_room(room_code: str, host_id: str, event_theme: str) -> dict:

    item = {
        "room_code": room_code,
        "host_id": host_id,
        "event_theme": event_theme,
        "status": "LOBBY",
        "round_num": 0,
        "impostor_ids": [],
        "signal_jam_until": 0,
    }
    try:
        _rooms_table().put_item(
            Item=item,
            ConditionExpression=Attr("room_code").not_exists(),
        )
    except ClientError as error:
        if _is_condition_failure(error):
            raise ValueError(f"Room {room_code} already exists") from error
        raise
    return item


def save_player(room_code: str, player_data: dict) -> dict:

    if "player_id" not in player_data:
        raise ValueError("player_id is required")

    item = dict(player_data)
    item["room_code"] = room_code
    item.setdefault("status", "ACTIVE")
    _players_table().put_item(Item=item)
    return item


def list_players(room_code: str) -> list[dict]:

    table = _players_table()
    players: list[dict] = []
    request = {"KeyConditionExpression": Key("room_code").eq(room_code)}

    while True:
        response = table.query(**request)
        players.extend(response.get("Items", []))
        if "LastEvaluatedKey" not in response:
            break
        request["ExclusiveStartKey"] = response["LastEvaluatedKey"]

    return players


def save_edges(room_code: str, edges: list[dict]) -> list[dict]:

    items = []
    table = _edges_table()
    with table.batch_writer() as batch:
        for edge in edges:
            if "edge_key" not in edge:
                raise ValueError("edge_key is required for every edge")
            item = dict(edge)
            item["room_code"] = room_code
            batch.put_item(Item=item)
            items.append(item)
    return items


def atomic_handshake_lock(room_code: str, edge_key: str, player_id: str) -> dict:

    try:
        response = _edges_table().update_item(
            Key={"room_code": room_code, "edge_key": edge_key},
            UpdateExpression="SET #status = :handshaked",
            ConditionExpression=(
                Attr("status").eq("ASSIGNED")
                & (Attr("player_a").eq(player_id) | Attr("player_b").eq(player_id))
            ),
            ExpressionAttributeNames={"#status": "status"},
            ExpressionAttributeValues={
                ":handshaked": "HANDSHAKED",
            },
            ReturnValues="ALL_NEW",
        )
    except ClientError as error:
        if _is_condition_failure(error):
            raise ValueError(
                "Edge is not assigned or player is not a participant"
            ) from error
        raise
    return response.get("Attributes", {})


def save_clue(room_code: str, clue_data: dict) -> dict:

    if "clue_id" not in clue_data:
        raise ValueError("clue_id is required")
    item = dict(clue_data)
    item["room_code"] = room_code
    _clues_table().put_item(Item=item)
    return item


def save_vote(room_code: str, voter_id: str, accused_ids: list[str]) -> dict:

    item = {
        "room_code": room_code,
        "voter_id": voter_id,
        "accused_ids": accused_ids,
        "submitted_at": int(time.time()),
    }
    try:
        _votes_table().put_item(
            Item=item,
            ConditionExpression=Attr("voter_id").not_exists(),
        )
    except ClientError as error:
        if _is_condition_failure(error):
            raise ValueError(
                f"Vote already submitted for player {voter_id} in room {room_code}"
            ) from error
        raise
    return item


def mark_player_dropped(room_code: str, player_id: str) -> dict:

    response = _players_table().update_item(
        Key={"room_code": room_code, "player_id": player_id},
        UpdateExpression="SET #status = :dropped",
        ConditionExpression=Attr("status").ne("DROPPED"),
        ExpressionAttributeNames={"#status": "status"},
        ExpressionAttributeValues={":dropped": "DROPPED"},
        ReturnValues="ALL_NEW",
    )
    return response.get("Attributes", {})
