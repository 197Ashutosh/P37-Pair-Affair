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
