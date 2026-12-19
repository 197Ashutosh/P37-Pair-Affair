import pytest

from cedar_policies.cedar_guard import verify_pii_access


def test_allows_only_ended_game_with_both_keep_signals_true():
    result = verify_pii_access(
        {"game_status": "ENDED", "keep_a": True, "keep_b": True}
    )

    assert result == {
        "decision": "ALLOW",
        "policy_id": "pair_affair_mutual_keep_after_game",
        "reason": "Game ended and both players kept the signal",
    }


@pytest.mark.parametrize(
    "context",
    [
        {},
        {"keep_a": True, "keep_b": True},
        {"game_status": "ENDED", "keep_b": True},
        {"game_status": "ENDED", "keep_a": True},
    ],
)
def test_denies_missing_context_fields(context):
    assert verify_pii_access(context)["decision"] == "DENY"


@pytest.mark.parametrize(
    "context",
    [
        {"game_status": "LOBBY", "keep_a": True, "keep_b": True},
        {"game_status": "ENDED", "keep_a": False, "keep_b": True},
        {"game_status": "ENDED", "keep_a": True, "keep_b": False},
        {"game_status": "ENDED", "keep_a": False, "keep_b": False},
    ],
)
def test_denies_when_game_not_ended_or_either_signal_is_false(context):
    assert verify_pii_access(context)["decision"] == "DENY"


@pytest.mark.parametrize("context", [None, [], "ENDED", 42])
def test_denies_malformed_context(context):
    result = verify_pii_access(context)

    assert result["decision"] == "DENY"
    assert result["reason"] == "Malformed privacy context"


@pytest.mark.parametrize("invalid", [None, 1, "true", [], {}])
@pytest.mark.parametrize("signal", ["keep_a", "keep_b"])
def test_denies_non_boolean_keep_signal_values(signal, invalid):
    context = {"game_status": "ENDED", "keep_a": True, "keep_b": True}
    context[signal] = invalid

    assert verify_pii_access(context)["decision"] == "DENY"


@pytest.mark.parametrize("invalid_status", [None, True, 1, [], {}])
def test_denies_malformed_game_status(invalid_status):
    result = verify_pii_access(
        {"game_status": invalid_status, "keep_a": True, "keep_b": True}
    )

    assert result["decision"] == "DENY"
