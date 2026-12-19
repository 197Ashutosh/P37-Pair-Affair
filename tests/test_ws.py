import json
from unittest.mock import MagicMock, patch

import boto3
import pytest
from botocore.exceptions import ClientError

from backend.ws import broadcaster, handler


@pytest.fixture
def aws_mocks(monkeypatch):
    table = MagicMock()
    resource = MagicMock()
    resource.Table.return_value = table
    api_client = MagicMock()
    monkeypatch.setenv("WS_MANAGEMENT_ENDPOINT", "https://example.test/prod")
    with patch.object(boto3, "resource", return_value=resource), patch.object(
        boto3, "client", return_value=api_client
    ):
        yield table, api_client


def gone_error():
    return ClientError(
        {
            "Error": {"Code": "GoneException", "Message": "connection is gone"},
            "ResponseMetadata": {"HTTPStatusCode": 410},
        },
        "PostToConnection",
    )


def test_send_to_player_posts_frontend_ws_event_envelope(aws_mocks):
    _, api_client = aws_mocks

    broadcaster.send_to_player("conn-1", "SIGNAL_JAMMED", {"active": True})

    call = api_client.post_to_connection.call_args.kwargs
    assert call["ConnectionId"] == "conn-1"
    assert json.loads(call["Data"]) == {
        "type": "SIGNAL_JAMMED",
        "payload": {"active": True},
    }


def test_broadcast_to_room_paginates_and_skips_dropped_players(aws_mocks):
    table, api_client = aws_mocks
    table.query.side_effect = [
        {
            "Items": [
                {"player_id": "p1", "status": "ACTIVE", "ws_conn_id": "c1"},
                {"player_id": "p2", "status": "DROPPED", "ws_conn_id": "c2"},
            ],
            "LastEvaluatedKey": {"room_code": "R1", "player_id": "p2"},
        },
        {"Items": [{"player_id": "p3", "status": "ACTIVE", "ws_conn_id": "c3"}]},
    ]

    broadcaster.broadcast_to_room("R1", "LOBBY_UPDATE", {"count": 2, "codenames": []})

    assert [call.kwargs["ConnectionId"] for call in api_client.post_to_connection.call_args_list] == [
        "c1",
        "c3",
    ]
    assert table.query.call_count == 2
    assert "ExclusiveStartKey" in table.query.call_args.kwargs


def test_direct_send_removes_stale_connection_id(aws_mocks):
    table, api_client = aws_mocks
    api_client.post_to_connection.side_effect = gone_error()
    table.query.return_value = {
        "Items": [{"room_code": "R1", "player_id": "p1", "ws_conn_id": "c1"}]
    }

    broadcaster.send_to_player("c1", "LOBBY_UPDATE", {"count": 1, "codenames": []})

    table.update_item.assert_called_once()
    update = table.update_item.call_args.kwargs
    assert update["Key"] == {"room_code": "R1", "player_id": "p1"}
    assert update["UpdateExpression"] == "REMOVE ws_conn_id"


def test_broadcast_gone_cleans_stale_connection(aws_mocks):
    table, api_client = aws_mocks
    api_client.post_to_connection.side_effect = gone_error()
    table.query.side_effect = [
        {"Items": [{"room_code": "R1", "player_id": "p1", "status": "ACTIVE", "ws_conn_id": "c1"}]},
        {"Items": [{"room_code": "R1", "player_id": "p1", "ws_conn_id": "c1"}]},
    ]

    broadcaster.broadcast_to_room("R1", "LOBBY_UPDATE", {"count": 1, "codenames": []})

    assert table.query.call_count == 2
    assert table.update_item.call_args.kwargs["UpdateExpression"] == "REMOVE ws_conn_id"


def test_connect_validates_player_and_stores_connection_without_status_change(aws_mocks):
    table, _ = aws_mocks
    table.get_item.return_value = {
        "Item": {"room_code": "R1", "player_id": "p1", "status": "ACTIVE"}
    }

    result = handler.lambda_handler(
        {
            "requestContext": {"routeKey": "$connect", "connectionId": "c1"},
            "queryStringParameters": {"room": "R1", "player": "p1"},
        },
        None,
    )

    assert result["statusCode"] == 200
    table.get_item.assert_called_once_with(
        Key={"room_code": "R1", "player_id": "p1"},
        ConsistentRead=True,
    )
    update = table.update_item.call_args.kwargs
    assert update["Key"] == {"room_code": "R1", "player_id": "p1"}
    assert update["UpdateExpression"] == "SET ws_conn_id = :conn"
    assert update["ExpressionAttributeValues"] == {":conn": "c1"}
    assert update["ConditionExpression"] is not None


def test_connect_rejects_dropped_player_without_reactivating(aws_mocks):
    table, _ = aws_mocks
    table.get_item.return_value = {
        "Item": {"room_code": "R1", "player_id": "p1", "status": "DROPPED"}
    }

    result = handler.lambda_handler(
        {
            "requestContext": {"routeKey": "$connect", "connectionId": "c1"},
            "queryStringParameters": {"room": "R1", "player": "p1"},
        },
        None,
    )

    assert result["statusCode"] == 403
    table.update_item.assert_not_called()


def test_connect_rejects_missing_room_player_or_connection_id(aws_mocks):
    table, _ = aws_mocks

    result = handler.lambda_handler(
        {
            "requestContext": {"routeKey": "$connect"},
            "queryStringParameters": {"room": "R1", "player": "p1"},
        },
        None,
    )

    assert result["statusCode"] == 400
    table.get_item.assert_not_called()


def test_connect_rejects_player_not_associated_with_room(aws_mocks):
    table, _ = aws_mocks
    table.get_item.return_value = {}

    result = handler.lambda_handler(
        {
            "requestContext": {"routeKey": "$connect", "connectionId": "c1"},
            "queryStringParameters": {"room": "R1", "player": "p1"},
        },
        None,
    )

    assert result["statusCode"] == 403
    table.update_item.assert_not_called()


def test_disconnect_paginates_and_removes_only_connection_ids(aws_mocks):
    table, _ = aws_mocks
    table.query.side_effect = [
        {
            "Items": [{"room_code": "R1", "player_id": "p1", "ws_conn_id": "c1"}],
            "LastEvaluatedKey": {"ws_conn_id": "c1", "room_code": "R1", "player_id": "p1"},
        },
        {"Items": [{"room_code": "R2", "player_id": "p2", "ws_conn_id": "c1"}]},
    ]

    result = handler.lambda_handler(
        {"requestContext": {"routeKey": "$disconnect", "connectionId": "c1"}},
        None,
    )

    assert result["statusCode"] == 200
    assert table.query.call_count == 2
    assert table.update_item.call_count == 2
    assert all(
        call.kwargs["UpdateExpression"] == "REMOVE ws_conn_id"
        for call in table.update_item.call_args_list
    )


def test_default_route_is_not_silently_accepted(aws_mocks):
    result = handler.lambda_handler(
        {"requestContext": {"routeKey": "$default"}},
        None,
    )

    assert result["statusCode"] == 400
