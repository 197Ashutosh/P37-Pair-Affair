"""Deterministic Python guard for the Pair Affair privacy rule.

This function mirrors the Cedar policy but does not parse or evaluate Cedar
and does not claim enforcement by a Cedar engine.
"""

_POLICY_ID = "pair_affair_mutual_keep_after_game"


def verify_pii_access(context_dict: dict) -> dict:
    """Allow PII access only after the game and mutual Keep Signal consent."""
    deny = {"decision": "DENY", "policy_id": _POLICY_ID}
    if type(context_dict) is not dict:
        return {**deny, "reason": "Malformed privacy context"}

    game_status = context_dict.get("game_status")
    if type(game_status) is not str or game_status != "ENDED":
        return {**deny, "reason": "Game has not ended"}
    if context_dict.get("keep_a") is not True:
        return {**deny, "reason": "Player A has not kept the signal"}
    if context_dict.get("keep_b") is not True:
        return {**deny, "reason": "Player B has not kept the signal"}

    return {
        "decision": "ALLOW",
        "policy_id": _POLICY_ID,
        "reason": "Game ended and both players kept the signal",
    }
