"""DynamoDB repository stub (owned by Bhavika on feat/aws-and-data).

Keep these exact function names and signatures so Ashu's backend/main.py snaps in cleanly.
"""


def create_room(room_code: str, host_id: str, event_theme: str) -> dict:
    """Create a new PAIR AFFAIR room in PairAffair_Rooms."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def save_player(room_code: str, player_data: dict) -> dict:
    """Persist a player profile in PairAffair_Players."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def list_players(room_code: str) -> list[dict]:
    """List all players in a room from PairAffair_Players."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def save_edges(room_code: str, edges: list[dict]) -> list[dict]:
    """Batch-save matched pair edges into PairAffair_Edges."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def atomic_handshake_lock(room_code: str, edge_key: str, player_id: str) -> dict:
    """Atomically lock a handshake using DynamoDB ConditionExpression."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def save_clue(room_code: str, clue_data: dict) -> dict:
    """Save a real or poison clue in PairAffair_Clues."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def save_vote(room_code: str, voter_id: str, accused_ids: list[str]) -> dict:
    """Save a player's 1-time vote in PairAffair_Votes."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def mark_player_dropped(room_code: str, player_id: str) -> dict:
    """Mark a player status as DROPPED in PairAffair_Players."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")
