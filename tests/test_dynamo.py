from unittest.mock import MagicMock, patch

import pytest
from botocore.exceptions import ClientError

from backend.db import dynamo


def conditional_failure():
    return ClientError(
        {"Error": {"Code": "ConditionalCheckFailedException", "Message": "failed"}},
        "PutItem",
    )


@pytest.fixture
def resource():
    tables = {
        "rooms": MagicMock(),
        "players": MagicMock(),
        "edges": MagicMock(),
        "clues": MagicMock(),
        "votes": MagicMock(),
    }
    db_resource = MagicMock()

    def table(name):
        if name == "PairAffair_Rooms":
            return tables["rooms"]
        if name == "PairAffair_Players":
            return tables["players"]
        if name == "PairAffair_Edges":
            return tables["edges"]
        if name == "PairAffair_Clues":
            return tables["clues"]
        if name == "PairAffair_Votes":
            return tables["votes"]
        raise AssertionError(f"Unexpected table: {name}")

    db_resource.Table.side_effect = table
    with patch.object(dynamo.boto3, "resource", return_value=db_resource):
        yield tables


def test_create_room_uses_room_defaults_and_prevents_duplicate(resource):
    table = resource["rooms"]

    result = dynamo.create_room("AB12CD", "host-1", "Winter")

    assert result["status"] == "LOBBY"
    assert result["round_num"] == 0
    assert table.put_item.call_args.kwargs["Item"]["room_code"] == "AB12CD"
    assert "ConditionExpression" in table.put_item.call_args.kwargs


def test_create_room_duplicate_raises_clear_error(resource):
    resource["rooms"].put_item.side_effect = conditional_failure()

    with pytest.raises(ValueError, match="already exists"):
        dynamo.create_room("AB12CD", "host-1", "Winter")


def test_save_player_preserves_fields_and_sets_active(resource):
    data = {
        "player_id": "p1",
        "codename": "FrostFox",
        "real_name": "Demo One",
        "social_battery": 4,
    }

    result = dynamo.save_player("AB12CD", data)

    assert result["room_code"] == "AB12CD"
    assert result["status"] == "ACTIVE"
    assert result["codename"] == "FrostFox"
    resource["players"].put_item.assert_called_once()


def test_save_player_requires_player_id(resource):
    with pytest.raises(ValueError, match="player_id"):
        dynamo.save_player("AB12CD", {"codename": "FrostFox"})


def test_list_players_paginates(resource):
    table = resource["players"]
    table.query.side_effect = [
        {"Items": [{"player_id": "p1"}], "LastEvaluatedKey": {"player_id": "p1"}},
        {"Items": [{"player_id": "p2"}]},
    ]

    result = dynamo.list_players("AB12CD")

    assert [item["player_id"] for item in result] == ["p1", "p2"]
    assert table.query.call_count == 2
    assert "ExclusiveStartKey" in table.query.call_args.kwargs


def test_save_edges_batch_writes_and_preserves_fields(resource):
    batch = MagicMock()
    resource["edges"].batch_writer.return_value.__enter__.return_value = batch
    edges = [
        {
            "edge_key": "p1#p2",
            "player_a": "p1",
            "player_b": "p2",
            "status": "ASSIGNED",
        }
    ]

    result = dynamo.save_edges("AB12CD", edges)

    assert result[0]["room_code"] == "AB12CD"
    batch.put_item.assert_called_once_with(
        Item={"room_code": "AB12CD", **edges[0]}
    )


def test_save_edges_requires_edge_key(resource):
    resource["edges"].batch_writer.return_value.__enter__.return_value = MagicMock()

    with pytest.raises(ValueError, match="edge_key"):
        dynamo.save_edges("AB12CD", [{"player_a": "p1"}])


def test_atomic_handshake_lock_uses_contract_fields(resource):
    table = resource["edges"]
    table.update_item.return_value = {
        "Attributes": {
            "room_code": "AB12CD",
            "edge_key": "p1#p2",
            "status": "HANDSHAKED",
        }
    }

    result = dynamo.atomic_handshake_lock("AB12CD", "p1#p2", "p1")

    assert result["status"] == "HANDSHAKED"
    call = table.update_item.call_args.kwargs
    assert call["Key"] == {"room_code": "AB12CD", "edge_key": "p1#p2"}
    assert "ConditionExpression" in call


def test_atomic_handshake_lock_rejects_non_participant(resource):
    resource["edges"].update_item.side_effect = conditional_failure()

    with pytest.raises(ValueError, match="not assigned or player is not"):
        dynamo.atomic_handshake_lock("AB12CD", "p1#p2", "p3")


def test_save_clue(resource):
    data = {
        "clue_id": "c1",
        "holder_player_id": "p1",
        "clue_text": "A blue scarf",
        "is_poison": False,
    }

    result = dynamo.save_clue("AB12CD", data)

    assert result["room_code"] == "AB12CD"
    assert result["clue_text"] == "A blue scarf"


def test_save_vote_prevents_duplicate(resource):
    resource["votes"].put_item.side_effect = conditional_failure()

    with pytest.raises(ValueError, match="Vote already submitted"):
        dynamo.save_vote("AB12CD", "p1", ["p2", "p3"])


def test_save_vote_persists_one_vote(resource):
    result = dynamo.save_vote("AB12CD", "p1", ["p2"])

    assert result["room_code"] == "AB12CD"
    assert result["voter_id"] == "p1"
    assert result["accused_ids"] == ["p2"]
    assert isinstance(result["submitted_at"], int)
    assert "ConditionExpression" in resource["votes"].put_item.call_args.kwargs


def test_mark_player_dropped(resource):
    resource["players"].update_item.return_value = {
        "Attributes": {
            "room_code": "AB12CD",
            "player_id": "p1",
            "status": "DROPPED",
        }
    }

    result = dynamo.mark_player_dropped("AB12CD", "p1")

    assert result["status"] == "DROPPED"
    call = resource["players"].update_item.call_args.kwargs
    assert call["Key"] == {"room_code": "AB12CD", "player_id": "p1"}


def test_create_room_propagates_unexpected_client_error(resource):
    resource["rooms"].put_item.side_effect = ClientError(
        {"Error": {"Code": "InternalServerError", "Message": "service failure"}},
        "PutItem",
    )

    with pytest.raises(ClientError) as error:
        dynamo.create_room("AB12CD", "host-1", "Winter")

    assert error.value.response["Error"]["Code"] == "InternalServerError"
