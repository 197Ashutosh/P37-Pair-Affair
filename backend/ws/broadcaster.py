"""API Gateway WebSocket message delivery for Pair Affair."""

import json
import os
from typing import Any

import boto3
from boto3.dynamodb.conditions import Attr, Key
from botocore.exceptions import ClientError


_DEFAULT_REGION = "ap-south-1"
_DEFAULT_PLAYERS_TABLE = "PairAffair_Players"
_CONNECTION_INDEX = "ws_conn_id-index"


def _management_client():
    endpoint = os.getenv("WS_MANAGEMENT_ENDPOINT")
    if not endpoint:
        raise ValueError("WS_MANAGEMENT_ENDPOINT must be configured")
    return boto3.client(
        "apigatewaymanagementapi",
        endpoint_url=endpoint,
        region_name=os.getenv("AWS_REGION", _DEFAULT_REGION),
    )


def _players_table():
    resource = boto3.resource(
        "dynamodb",
        region_name=os.getenv("AWS_REGION", _DEFAULT_REGION),
    )
    return resource.Table(os.getenv("PLAYERS_TABLE", _DEFAULT_PLAYERS_TABLE))


def _event_bytes(event_type: str, payload: dict) -> bytes:
    # This envelope matches the frontend WsEvent discriminated union.
    return json.dumps({"type": event_type, "payload": payload}).encode("utf-8")


def _is_gone(error: ClientError) -> bool:
    response = error.response
    code = response.get("Error", {}).get("Code")
    status = response.get("ResponseMetadata", {}).get("HTTPStatusCode")
    return code == "GoneException" or status == 410


def _find_players_by_connection(conn_id: str) -> list[dict[str, Any]]:
    table = _players_table()
    request: dict[str, Any] = {
        "IndexName": _CONNECTION_INDEX,
        "KeyConditionExpression": Key("ws_conn_id").eq(conn_id),
    }
    matches: list[dict[str, Any]] = []
    while True:
        response = table.query(**request)
        matches.extend(response.get("Items", []))
        if "LastEvaluatedKey" not in response:
            return matches
        request["ExclusiveStartKey"] = response["LastEvaluatedKey"]


def _remove_connection_id(conn_id: str) -> None:
    """Remove only matching stale IDs; never alter a player's game status."""
    table = _players_table()
    for player in _find_players_by_connection(conn_id):
        try:
            table.update_item(
                Key={
                    "room_code": player["room_code"],
                    "player_id": player["player_id"],
                },
                UpdateExpression="REMOVE ws_conn_id",
                ConditionExpression=Attr("ws_conn_id").eq(conn_id),
            )
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") != (
                "ConditionalCheckFailedException"
            ):
                raise


def _post_to_connection(conn_id: str, data: bytes) -> None:
    try:
        _management_client().post_to_connection(ConnectionId=conn_id, Data=data)
    except ClientError as error:
        if not _is_gone(error):
            raise
        _remove_connection_id(conn_id)


def broadcast_to_room(room_code: str, event_type: str, payload: dict) -> None:
    """Broadcast an event to all active, connected players in a room."""
    table = _players_table()
    request: dict[str, Any] = {
        "KeyConditionExpression": Key("room_code").eq(room_code),
    }
    data = _event_bytes(event_type, payload)

    while True:
        response = table.query(**request)
        for player in response.get("Items", []):
            if player.get("status") == "ACTIVE" and player.get("ws_conn_id"):
                _post_to_connection(player["ws_conn_id"], data)
        if "LastEvaluatedKey" not in response:
            return
        request["ExclusiveStartKey"] = response["LastEvaluatedKey"]


def send_to_player(conn_id: str, event_type: str, payload: dict) -> None:
    """Send an event directly to a connection ID."""
    _post_to_connection(conn_id, _event_bytes(event_type, payload))
