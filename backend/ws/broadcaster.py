"""API Gateway WebSocket broadcaster stub (owned by Bhavika on feat/aws-and-data)."""


def broadcast_to_room(room_code: str, event_type: str, payload: dict) -> None:
    """Broadcast a frozen WebSocket event to all active players in a room."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")


def send_to_player(conn_id: str, event_type: str, payload: dict) -> None:
    """Send a frozen WebSocket event to a single connection ID."""
    raise NotImplementedError("Implemented by Bhavika on feat/aws-and-data")
