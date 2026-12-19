from backend.handlers.demo_bots import get_18_winter_party_bots


REQUIRED_FIELDS = {
    "codename",
    "real_name",
    "social_handle",
    "outfit_tag",
    "intent_mode",
    "weird_hobby",
    "music_vibe",
    "has_skills",
    "wants_skills",
    "social_battery",
}


def test_returns_exactly_18_personas_with_required_fields():
    bots = get_18_winter_party_bots()

    assert len(bots) == 18
    assert all(REQUIRED_FIELDS <= set(bot) for bot in bots)


def test_codenames_and_social_handles_are_unique():
    bots = get_18_winter_party_bots()

    assert len({bot["codename"] for bot in bots}) == 18
    assert len({bot["social_handle"] for bot in bots}) == 18


def test_skills_are_lists_of_strings_and_battery_is_in_range():
    bots = get_18_winter_party_bots()

    for bot in bots:
        assert isinstance(bot["has_skills"], list)
        assert all(isinstance(skill, str) for skill in bot["has_skills"])
        assert isinstance(bot["wants_skills"], list)
        assert all(isinstance(skill, str) for skill in bot["wants_skills"])
        assert type(bot["social_battery"]) is int
        assert 1 <= bot["social_battery"] <= 5


def test_calls_return_fresh_personas_and_nested_skill_lists():
    first = get_18_winter_party_bots()
    first[0]["codename"] = "Changed"
    first[0]["has_skills"].append("Injected")
    first.append({"extra": True})

    second = get_18_winter_party_bots()

    assert len(second) == 18
    assert second[0]["codename"] == "ChaiComet"
    assert "Injected" not in second[0]["has_skills"]
