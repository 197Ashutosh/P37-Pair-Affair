"""AWS Strands Agents SDK integration (SpymasterAgent + SaboteurHandlerAgent) using Nova Pro.

Follows AGENTS.md Region Rule: BEDROCK_REGION (default us-east-1) is passed explicitly to
BedrockModel so global AWS_REGION stays ap-south-1 for DynamoDB & S3 Vectors.
Includes <6s timeout / offline fallback safety net so live demos never stall.
"""

from __future__ import annotations

import concurrent.futures
import logging
import os
import random
from typing import Any

logger = logging.getLogger(__name__)

NOVA_PRO_MODEL_ID = "us.amazon.nova-pro-v1:0"
DEFAULT_BEDROCK_REGION = "us-east-1"
BEDROCK_TIMEOUT_SEC = 6.0


def _is_offline_fallback() -> bool:
    return os.getenv("OFFLINE_FALLBACK", "false").strip().lower() in {"1", "true", "yes", "on"}


def _get_bedrock_region() -> str:
    return os.getenv("BEDROCK_REGION", DEFAULT_BEDROCK_REGION)


def _run_strands_prompt(system_prompt: str, user_prompt: str, max_tokens: int = 160) -> str | None:
    """Invoke Strands Agent backed by Bedrock Nova Pro with a strict 6-second timeout."""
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
        agent = Agent(model=model, system_prompt=system_prompt, callback_handler=None)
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
    """Generates non-cringe outfit/vibe target hints and 60-second icebreaker puzzles."""

    SYSTEM_PROMPT = (
        "You are Spymaster, the sharp cyber-noir AI narrator for a college winter party game called PAIR AFFAIR. "
        "Keep every output under 2 punchy sentences, fun and Gen-Z natural (never corporate or cringey). "
        "CRITICAL PRIVACY RULE: Never reveal real names or Instagram/LinkedIn handles."
    )

    def generate_target_hint(self, seeker: dict[str, Any], partner: dict[str, Any]) -> str:
        """Create a playful outfit + vibe clue pointing `seeker` to `partner` across the room."""
        outfit = partner.get("outfit_tag") or "winter layers"
        music = partner.get("music_vibe") or "indie beats"
        hobby = partner.get("weird_hobby") or "midnight side quests"
        prompt = (
            f"Write a 1-sentence spy target clue helping {seeker.get('codename', 'Agent')} spot their partner "
            f"who is wearing '{outfit}', vibes to '{music}', and has hobby '{hobby}'. "
            f"Do NOT mention any real name or social handle."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, max_tokens=90)
        if live:
            return live

        templates = [
            f"Locate the agent rocking '{outfit}' who secretly loops '{music}' and obsesses over {hobby}.",
            f"Scan the room for '{outfit}'—they share your wavelength on '{music}' and brought '{hobby}' energy.",
            f"Target brief: spot '{outfit}' across the floor; ask them about '{hobby}' or '{music}' to verify the cipher.",
        ]
        seed = abs(hash(f"{seeker.get('player_id', '')}:{partner.get('player_id', '')}"))
        return templates[seed % len(templates)]

    def generate_icebreaker_puzzle(self, player_a: dict[str, Any], player_b: dict[str, Any]) -> str:
        """Create a 60-second shared-hobby/music icebreaker prompt for two handshaked players."""
        hobby_a = player_a.get("weird_hobby") or "chai"
        hobby_b = player_b.get("weird_hobby") or "memes"
        music_a = player_a.get("music_vibe") or "indie"
        music_b = player_b.get("music_vibe") or "lo-fi"
        skills_a = ", ".join(player_a.get("has_skills") or ["chaos"])
        skills_b = ", ".join(player_b.get("has_skills") or ["vibes"])
        prompt = (
            f"Create one fun 60-second IRL party micro-challenge for two strangers: "
            f"Player A likes '{hobby_a}', '{music_a}', skills ({skills_a}); "
            f"Player B likes '{hobby_b}', '{music_b}', skills ({skills_b}). "
            f"Under 35 words, interactive and zero cringe."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, max_tokens=110)
        if live:
            return live

        return (
            f"60-Second Sync: Combine '{hobby_a}' + '{hobby_b}' into a 10-second startup pitch, "
            f"and agree on one track bridging '{music_a}' & '{music_b}' before unlocking your clue!"
        )


class SaboteurHandlerAgent:
    """Coaches Hidden Impostors with realistic bluff tips and fake poison clues."""

    SYSTEM_PROMPT = (
        "You are Saboteur Handler, the cheeky undercover AI coach for Hidden Impostors in PAIR AFFAIR. "
        "Write crisp 1-sentence sabotage tips or plausible fake clues that blend in with real party clues. "
        "Never reveal real names or social handles."
    )

    def generate_bluff_tip(self, impostor: dict[str, Any], target: dict[str, Any] | None = None) -> str:
        """Generate an undercover bluffing tip for an Impostor."""
        target_outfit = (target or {}).get("outfit_tag", "the nearest hoodie")
        prompt = (
            f"Give {impostor.get('codename', 'Impostor')} (wearing '{impostor.get('outfit_tag', 'dark fit')}') "
            f"one clever 1-sentence tip to blend in while approaching '{target_outfit}'."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, max_tokens=90)
        if live:
            return live

        return (
            f"Act cool near '{target_outfit}': agree enthusiastically on '{impostor.get('music_vibe', 'indie')}', "
            f"solve the puzzle fast, then quietly plant a poison clue or drop a 60s Signal Jam."
        )

    def generate_poison_clue(
        self,
        impostor: dict[str, Any],
        innocent_candidates: list[dict[str, Any]],
    ) -> str:
        """Generate a deceptive fake clue subtly framing innocent traits."""
        decoy = random.choice(innocent_candidates) if innocent_candidates else {}
        decoy_outfit = decoy.get("outfit_tag", "denim jacket")
        decoy_intent = decoy.get("intent_mode", "Chill Squad")
        prompt = (
            f"Write a believable 1-sentence fake spy clue that subtly misdirects suspicion toward "
            f"someone wearing '{decoy_outfit}' in '{decoy_intent}', without naming anyone."
        )
        live = _run_strands_prompt(self.SYSTEM_PROMPT, prompt, max_tokens=90)
        if live:
            return live

        return (
            f"Intercepted spoof: Watch anyone wearing '{decoy_outfit}' who queued under '{decoy_intent}'—"
            f"their signal pattern flickered right before the jam."
        )
