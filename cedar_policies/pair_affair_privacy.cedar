// This policy declares the privacy rule. cedar_guard.py mirrors it in Python
// and does not invoke a Cedar policy engine.
@id("pair_affair_mutual_keep_after_game")
permit (
    principal,
    action,
    resource
)
when {
    context.game_status == "ENDED" &&
    context.keep_a == true &&
    context.keep_b == true
};
