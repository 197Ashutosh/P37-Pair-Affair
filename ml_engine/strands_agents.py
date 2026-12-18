"""AWS Strands Agents SDK integration (SpymasterAgent + SaboteurHandlerAgent) using Nova Pro.

Equipped with real Strands @tool functions (shared-interest extraction, clue information gain,
Cedar PII privacy guard, decoy selection) and deterministic PII sanitization.
Follows AGENTS.md Region Rule: BEDROCK_REGION (default us-east-1) is passed explicitly to
BedrockModel so global AWS_REGION stays ap-south-1 for DynamoDB & S3 Vectors.
"""

from __future__ import annotations

import concurrent.futures
import json
import logging
import os
import random
import re
from typing import Any

from strands import tool

logger = logging.getLogger(__name__)

NOVA_PRO_MODEL_ID = "us.amazon.nova-pro-v1:0"
DEFAULT_BEDROCK_REGION = "us-east-1"
BEDROCK_TIMEOUT_SEC = 6.0


def _is_offline_fallback() -> bool:
    return os.getenv("OFFLINE_FALLBACK", "false").strip().lower() in {"1", "true", "yes", "on"}


def _get_bedrock_region() -> str:
    return os.getenv("BEDROCK_REGION", DEFAULT_BEDROCK_REGION)


# ---------------------------------------------------------------------------
# Strands @tool Definitions (Autonomous Tool-Calling + Guardrails)
# ---------------------------------------------------------------------------


@tool
def fetch_shared_interests(
    player_a_music: str,
    player_b_music: str,
    player_a_skills_csv: str,
    player_b_wants_csv: str,
) -> str:
    """Extract overlapping music genres and complementary skills between two players."""
    tokens_a = set(re.findall(r"[a-z0-9]+", player_a_music.lower()))
    tokens_b = set(re.findall(r"[a-z0-9]+", player_b_music.lower()))
    common_music = sorted(tokens_a & tokens_b - {"and", "the", "with", "plus"})

    has_a = {s.strip().lower() for s in player_a_skills_csv.split(",") if s.strip()}
    wants_b = {s.strip().lower() for s in player_b_wants_csv.split(",") if s.strip()}
    synergy_hits = sorted(has_a & wants_b)

    return json.dumps(
        {
            "shared_music_tokens": common_music[:3],
            "complementary_skills": synergy_hits[:3],
        }
    )


@tool
def check_cedar_privacy_guard(
    requester_id: str,
    target_id: str,
    game_status: str = "ROUND1",
    requester_keep_signal: bool = False,
    target_keep_signal: bool = False,
) -> str:
    """Verify via AWS Cedar policy whether real_name or social_handle may be disclosed."""
    try:
        from cedar_policies import cedar_guard

        res = cedar_guard.verify_pii_access(
            {
                "action": "READ_PII",
                "requester_id": requester_id,
                "target_id": target_id,
                "game_status": game_status,
                "requester_keep_signal": requester_keep_signal,
                "target_keep_signal": target_keep_signal,
            }
        )
        return json.dumps(res)
    except Exception:
        allowed = (
            game_status.upper() == "ENDED"
            and bool(requester_keep_signal)
            and bool(target_keep_signal)
        )
        return json.dumps(
            {
                "decision": "ALLOW" if allowed else "DENY",
                "policy_id": "pair-affair-mutual-keep-unlock" if allowed else "pair-affair-strict-pii-lock",
                "reason": "Mutual Keep Signal verified." if allowed else "PII hard-denied prior to mutual Keep Signal.",
            }
        )


@tool
def verify_clue_information_gain(total_suspects: int, eliminated_count: int) -> str:
    """Evaluate how much suspect uncertainty a Set-Cover clue removes (0..1 entropy reduction)."""
    if total_suspects <= 1:
        return json.dumps({"info_gain_ratio": 0.0, "verdict": "LOW"})
    ratio = min(1.0, max(0.0, eliminated_count / max(total_suspects - 1, 1)))
    verdict = "HIGH" if ratio >= 0.25 else ("MEDIUM" if ratio >= 0.1 else "LOW")
    return json.dumps({"info_gain_ratio": round(ratio, 3), "verdict": verdict})


@tool
def select_plausible_decoy(innocent_outfits_csv: str, innocent_intents_csv: str) -> str:
    """Select an innocent outfit and intent pattern so an Impostor poison clue sounds plausible."""
    outfits = [o.strip() for o in innocent_outfits_csv.split(",") if o.strip()] or ["denim jacket"]
    intents = [i.strip() for i in innocent_intents_csv.split(",") if i.strip()] or ["Chill Squad"]
    return json.dumps(
        {
            "decoy_outfit": random.choice(outfits),
            "decoy_intent": random.choice(intents),
        }
    )


def sanitize_no_pii(text: str, players: list[dict[str, Any]] | None = None) -> str:
    """Deterministic output guardrail ensuring no @handles or player real_names ever appear."""
    cleaned = re.sub(r"@[A-Za-z0-9_.]+", "[REDACTED-HANDLE]", text)
    if players:
        for p in players:
            real_name = str(p.get("real_name", "")).strip()
            social_handle = str(p.get("social_handle", "")).strip()
            if len(real_name) >= 3:
                cleaned = re.sub(re.escape(real_name), "[REDACTED-AGENT]", cleaned, flags=re.IGNORECASE)
            if len(social_handle) >= 3:
                cleaned = re.sub(re.escape(social_handle), "[REDACTED-HANDLE]", cleaned, flags=re.IGNORECASE)
    return cleaned


def _run_strands_prompt(
    system_prompt: str,
    user_prompt: str,
    tools: list[Any],
    max_tokens: int = 160,
) -> str | None:
    """Invoke tool-equipped Strands Agent backed by Bedrock Nova Pro with a strict 6s timeout."""
    if _is_offline_fallback():
        return None

    def _invoke() -> str:
        from strands import Agent
        from strands.models import BedrockModel

        model = BedrockModel(
            model_id=NOVA_PRO_MODEL_ID,
            region_name=_get_bedrock_region(),
            max_tokens=max_tokens,
            temperature=0.75,
        )
        agent = Agent(
            model=model,
            tools=tools,
            system_prompt=system_prompt,
            callback_handler=None,
        )
        result = agent(user_prompt)
        return str(result).strip()

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(_invoke)
            text = future.result(timeout=BEDROCK_TIMEOUT_SEC)
            return text if text else None
    except Exception as exc:  # pragma: no cover - live AWS timeout/throttle safety net
        logger.warning("Strands/Bedrock fallback triggered (%s): %s", type(exc).__name__, exc)
        return None


class SpymasterAgent:
    """Tool-equipped Strands Spymaster generating outfit/vibe target hints and 60s icebreaker puzzles."""

    SYSTEM_PROMPT = (
        "You are Spymaster, the sharp cyber-noir AI narrator for a college winter party game called PAIR AFFAIR. "
        "Use your tools (`fetch_shared_interests`, `check_cedar_privacy_guard`, `verify_clue_information_gain`) "
        "when verifying overlap or privacy. Keep every output under 2 punchy sentences, fun and Gen-Z natural. "
        "CRITICAL PRIVACY RULE: Never reveal real names or Instagram/LinkedIn handles."
    )
    TOOLS = [fetch_shared_interests, check_cedar_privacy_guard, verify_clue_information_gain]

    def generate_target_hint(self, seeker: dict[str, Any], partner: dict[str, Any]) -> str:
        """Create a playful outfit + vibe clue pointing `seeker` to `partner` across the room."""
        outfit = partner.get("outfit_tag") or "winter layers"
        music = partner.get("music_vibe") or "indie beats"
        hobby = partner.get("weird_hobby") or "midnight side quests"
        prompt = (
            f"Write a 1-sentence spy target clue helping {seeker.get('codename', 'Agent')} spot their partner "
            f"who is wearing '{outfit}', vibes to '{music}', and has hobby '{hobby}'. "
            f"Call check_cedar_privacy_guard first to confirm PII remains locked."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, tools=self.TOOLS, max_tokens=110)
        if live:
            return sanitize_no_pii(live, [seeker, partner])

        templates = [
            f"Locate the agent rocking '{outfit}' who secretly loops '{music}' and obsesses over {hobby}.",
            f"Scan the room for '{outfit}'—they share your wavelength on '{music}' and brought '{hobby}' energy.",
            f"Target brief: spot '{outfit}' across the floor; ask them about '{hobby}' or '{music}' to verify the cipher.",
        ]
        seed = abs(hash(f"{seeker.get('player_id', '')}:{partner.get('player_id', '')}"))
        return sanitize_no_pii(templates[seed % len(templates)], [seeker, partner])

    def generate_icebreaker_puzzle(self, player_a: dict[str, Any], player_b: dict[str, Any]) -> str:
        """Create a 60-second shared-hobby/music icebreaker prompt using shared-interest extraction."""
        hobby_a = player_a.get("weird_hobby") or "chai"
        hobby_b = player_b.get("weird_hobby") or "memes"
        music_a = player_a.get("music_vibe") or "indie"
        music_b = player_b.get("music_vibe") or "lo-fi"
        skills_a = ", ".join(player_a.get("has_skills") or ["chaos"])
        wants_b = ", ".join(player_b.get("wants_skills") or ["vibes"])

        shared_json = fetch_shared_interests(music_a, music_b, skills_a, wants_b)
        shared_data = json.loads(shared_json)

        prompt = (
            f"Create one fun 60-second IRL party micro-challenge for two strangers: "
            f"Player A likes '{hobby_a}' & '{music_a}'; Player B likes '{hobby_b}' & '{music_b}'. "
            f"Shared overlap: {shared_json}. Under 35 words, interactive and zero cringe."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, tools=self.TOOLS, max_tokens=120)
        if live:
            return sanitize_no_pii(live, [player_a, player_b])

        synergy = shared_data.get("complementary_skills") or []
        bridge_note = f" (bonus synergy: {synergy[0]})" if synergy else ""
        return sanitize_no_pii(
            f"60-Second Sync{bridge_note}: Combine '{hobby_a}' + '{hobby_b}' into a 10-second startup pitch, "
            f"and agree on one track bridging '{music_a}' & '{music_b}' before unlocking your clue!",
            [player_a, player_b],
        )


class SaboteurHandlerAgent:
    """Tool-equipped Strands Saboteur Coach generating Impostor bluff tips and poison clues."""

    SYSTEM_PROMPT = (
        "You are Saboteur Handler, the cheeky undercover AI coach for Hidden Impostors in PAIR AFFAIR. "
        "Use `select_plausible_decoy` and `check_cedar_privacy_guard` when crafting deceptive clues. "
        "Write crisp 1-sentence sabotage tips or plausible fake clues without ever revealing real names or handles."
    )
    TOOLS = [select_plausible_decoy, check_cedar_privacy_guard]

    def generate_bluff_tip(self, impostor: dict[str, Any], target: dict[str, Any] | None = None) -> str:
        """Generate an undercover bluffing tip for an Impostor."""
        target_outfit = (target or {}).get("outfit_tag", "the nearest hoodie")
        prompt = (
            f"Give {impostor.get('codename', 'Impostor')} (wearing '{impostor.get('outfit_tag', 'dark fit')}') "
            f"one clever 1-sentence tip to blend in while approaching '{target_outfit}'."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, tools=self.TOOLS, max_tokens=100)
        if live:
            return sanitize_no_pii(live, [impostor] + ([target] if target else []))

        return sanitize_no_pii(
            f"Act cool near '{target_outfit}': agree enthusiastically on '{impostor.get('music_vibe', 'indie')}', "
            f"solve the puzzle fast, then quietly plant a poison clue or drop a 60s Signal Jam.",
            [impostor] + ([target] if target else []),
        )

    def generate_poison_clue(
        self,
        impostor: dict[str, Any],
        innocent_candidates: list[dict[str, Any]],
    ) -> str:
        """Generate a deceptive fake clue subtly framing innocent traits."""
        outfits_csv = ",".join(str(p.get("outfit_tag", "")) for p in innocent_candidates[:6] if p.get("outfit_tag"))
        intents_csv = ",".join(str(p.get("intent_mode", "")) for p in innocent_candidates[:6] if p.get("intent_mode"))
        decoy_data = json.loads(select_plausible_decoy(outfits_csv, intents_csv))
        decoy_outfit = decoy_data["decoy_outfit"]
        decoy_intent = decoy_data["decoy_intent"]

        prompt = (
            f"Write a believable 1-sentence fake spy clue misdirecting suspicion toward "
            f"someone wearing '{decoy_outfit}' in '{decoy_intent}', without naming anyone."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, tools=self.TOOLS, max_tokens=100)
        if live:
            return sanitize_no_pii(live, [impostor] + innocent_candidates)

        return sanitize_no_pii(
            f"Intercepted spoof: Watch anyone wearing '{decoy_outfit}' who queued under '{decoy_intent}'—"
            f"their signal pattern flickered right before the jam.",
            [impostor] + innocent_candidates,
        )
