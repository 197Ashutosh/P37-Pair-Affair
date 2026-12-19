"""API Gateway WebSocket connection lifecycle handler.

The current contract supplies room and player identifiers but no token or
session verification mechanism. This handler validates the DynamoDB association
and active status; cryptographic client authentication remains an integration
dependency and must be added before treating connections as authenticated.
"""

import os
from typing import Any

import boto3
from boto3.dynamodb.conditions import Attr, Key
from botocore.exceptions import ClientError


_DEFAULT_REGION = "ap-south-1"
_DEFAULT_PLAYERS_TABLE = "PairAffair_Players"
_CONNECTION_INDEX = "ws_conn_id-index"


def _players_table():
    resource = boto3.resource(
        "dynamodb",
        region_name=os.getenv("AWS_REGION", _DEFAULT_REGION),
    )
    return resource.Table(os.getenv("PLAYERS_TABLE", _DEFAULT_PLAYERS_TABLE))


def _response(status_code: int, message: str = "") -> dict[str, Any]:
    result: dict[str, Any] = {"statusCode": status_code}
    if message:
        result["body"] = message
    return result


def _find_players_by_connection(conn_id: str) -> list[dict[str, Any]]:
    table = _players_table()
    request: dict[str, Any] = {
        "IndexName": _CONNECTION_INDEX,
        "KeyConditionExpression": Key("ws_conn_id").eq(conn_id),
    }
    players: list[dict[str, Any]] = []
    while True:
        response = table.query(**request)
        players.extend(response.get("Items", []))
        if "LastEvaluatedKey" not in response:
            return players
        request["ExclusiveStartKey"] = response["LastEvaluatedKey"]


def _connect(event: dict[str, Any]) -> dict[str, Any]:
    params = event.get("queryStringParameters") or {}
    room_code = params.get("room")
    player_id = params.get("player")
    conn_id = (event.get("requestContext") or {}).get("connectionId")
    if not room_code or not player_id or not conn_id:
        return _response(400, "room, player, and connectionId are required")

    table = _players_table()
    player = table.get_item(
        Key={"room_code": room_code, "player_id": player_id},
        ConsistentRead=True,
    ).get("Item")
    if not player or player.get("status") != "ACTIVE":
        return _response(403, "Player is not active in this room")

    # This proves the room/player record exists, not that the caller owns it.
    # Add token/session validation when the authentication contract is defined.
    try:
        table.update_item(
            Key={"room_code": room_code, "player_id": player_id},
            UpdateExpression="SET ws_conn_id = :conn",
            ConditionExpression=Attr("status").eq("ACTIVE"),
            ExpressionAttributeValues={":conn": conn_id},
        )
    except ClientError as error:
        if error.response.get("Error", {}).get("Code") == (
            "ConditionalCheckFailedException"
        ):
            return _response(403, "Player is not active in this room")
        raise
    return _response(200)


def _disconnect(event: dict[str, Any]) -> dict[str, Any]:
    conn_id = (event.get("requestContext") or {}).get("connectionId")
    if not conn_id:
        return _response(400, "connectionId is required")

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
    return _response(200)


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Handle API Gateway `$connect`, `$disconnect`, and unsupported messages."""
    route_key = (event.get("requestContext") or {}).get("routeKey")
    if route_key == "$connect":
        return _connect(event)
    if route_key == "$disconnect":
        return _disconnect(event)
    if route_key == "$default":
        return _response(400, "No WebSocket message routes are defined")
    return _response(400, "Unsupported WebSocket route")
