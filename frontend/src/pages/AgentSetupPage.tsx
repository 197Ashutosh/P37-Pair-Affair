import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Dices,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AVATAR_PRESETS, AgentAvatar, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import {
  COLLAB_TYPES,
  CREATIVE_STARTER_PROMPTS,
  FESTIVAL_INTERESTS,
  TECH_SKILLS,
} from '../data/events';
import { getTheme } from '../data/themes';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { AvatarConfig } from '../types/ui';

const FUN_CODENAMES = [
  'VelvetCompass',
  'ChaiCipher',
  'MidnightLantern',
  'FrostSpark',
  'RooftopFox',
  'MasalaMirage',
  'VinylValkyrie',
  'PixelPhantom',
];

export const AgentSetupPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setPlayerJoined } = useGame();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Common Identity
  const [codename, setCodename] = useState(state.codename || 'VelvetCompass');
  const [realName, setRealName] = useState('');
  const [socialHandle, setSocialHandle] = useState('');
  const [outfitTag, setOutfitTag] = useState('');
  const [avatar, setAvatar] = useState<AvatarConfig>(
    state.avatar || buildAvatarFromSeed('VelvetCompass', 'hoodie scarf')
  );

  // Conditional Hackathon fields
  const [hasSkills, setHasSkills] = useState<string[]>(['React', 'UI/UX']);
  const [wantsSkills, setWantsSkills] = useState<string[]>(['AI/ML', 'AWS']);
  const [collabType, setCollabType] = useState(COLLAB_TYPES[0]);

  // Conditional Festival / Entertainment fields
  const [interests, setInterests] = useState<string[]>(['Indie Pop', 'Mystery Thrillers']);
  const [favAnimeOrArtist, setFavAnimeOrArtist] = useState('');
  const [weirdHobby, setWeirdHobby] = useState('');

  // Creative free-text / Social / Custom prompts
  const [customNotes, setCustomNotes] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [socialBattery, setSocialBattery] = useState(4);

  const isHackathon = state.eventCategory === 'hackathon';
  const isFestival = state.eventCategory === 'festival';

  const toggleChip = (setFn: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    soundEngine.playTap();
    setFn((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
  };

  const addCustomTag = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!customNotes.includes(clean)) {
      setCustomNotes((prev) => [...prev, clean]);
    }
    setCustomInput('');
    soundEngine.playTap();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 2) {
      soundEngine.playTap();
      setStep(step + 1);
      return;
    }

    soundEngine.unlock();
    setSubmitting(true);
    try {
      const musicAndVibe = isHackathon
        ? `${collabType} • ${favAnimeOrArtist.trim() || 'Lo-fi focus beats'}`
        : `${favAnimeOrArtist.trim() || interests.slice(0, 3).join(', ')}`;

      const hobbySummary =
        [weirdHobby.trim(), ...customNotes, ...interests.slice(0, 3)]
          .filter(Boolean)
          .join(' | ') || 'Mystery buff with great playlists';

      const payload = {
        codename: codename.trim() || 'AgentX',
        real_name: realName.trim() || 'Guest Agent',
        social_handle: socialHandle.trim() || '@pair.guest',
        outfit_tag: outfitTag.trim() || 'Warm jacket + sneakers',
        intent_mode: isHackathon ? collabType : state.eventSubLabel || 'Chill Squad',
        weird_hobby: hobbySummary.slice(0, 220),
        music_vibe: musicAndVibe.slice(0, 180),
        has_skills: isHackathon
          ? hasSkills.length ? hasSkills : ['Storytelling']
          : interests.length ? interests.slice(0, 5) : ['Good Vibes'],
        wants_skills: isHackathon
          ? wantsSkills.length ? wantsSkills : ['AI/ML']
          : ['Shared Playlist', 'Mystery Partner'],
        social_battery: socialBattery,
      };

      const res = await api.joinRoom(roomCode, payload);
      setPlayerJoined({
        roomCode,
        playerId: res.player_id,
        token: res.token,
        codename: payload.codename,
        outfitTag: payload.outfit_tag,
        avatar,
        lobbyCount: res.lobby_count,
        customPrompts: customNotes,
      });
      // Proceed straight to Waiting Lobby — Bollywood cinematic intro triggers immediately!
      navigate(`/lobby/${roomCode}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not join room.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const batteryLabels = ['1 • Quiet Observer', '2 • Cozy Corner', '3 • Selective Mingler', '4 • High Energy', '5 • Main Character'];

  return (
    <FestiveShell scene="hall" showNav={false} scrollMode="page">
      <form onSubmit={handleSubmit} className="space-y-3.5 pb-6">
        {/* Progress Header */}
        <div className="flex items-center justify-between px-0.5">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.primary }}>
              {state.eventSubLabel} &bull; Room {roomCode}
            </span>
            <h1 className="font-display font-bold text-xl" style={{ color: theme.ink }}>
              Create Your Character
            </h1>
          </div>
          <span
            className="px-2.5 py-1 rounded-full font-mono text-[10px] font-bold"
            style={{ backgroundColor: `${theme.secondary}26`, color: theme.accent }}
          >
            {step + 1} / 3
          </span>
        </div>

        {/* 3 Step Bars */}
        <div className="grid grid-cols-3 gap-1.5">
          {['1. Identity & Look', isHackathon ? '2. Tech & Team' : isFestival ? '2. Vibes & Lore' : '2. About You', '3. Energy & Launch'].map(
            (label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(i)}
                className="py-2 rounded-xl text-[10px] font-display font-bold transition-all"
                style={{
                  backgroundColor: step === i ? theme.primary : i < step ? `${theme.success}25` : theme.surface,
                  color: step === i ? '#0E1726' : i < step ? '#A7F3D0' : theme.inkMuted,
                  border: `1px solid ${step === i ? theme.primary : 'rgba(255,255,255,0.12)'}`,
                }}
              >
                {label}
              </button>
            )
          )}
        </div>

        <section
          className="rounded-3xl p-4 space-y-4"
          style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
        >
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="s0"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-3.5"
              >
                {/* Live Customizable Mini-Me Avatar */}
                <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex items-center gap-3">
                  <AgentAvatar config={avatar} size={78} mood="happy" highlight />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.accent }}>
                        Mini-Me Avatar
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setAvatar(buildAvatarFromSeed(`${Date.now()}-${Math.random()}`, outfitTag));
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-mono font-bold hover:underline"
                        style={{ color: theme.primary }}
                      >
                        <Dices className="w-3 h-3" /> Shuffle Look
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {AVATAR_PRESETS.OUTFITS.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setAvatar((prev) => ({ ...prev, outfit: o }))}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono capitalize border ${
                            avatar.outfit === o
                              ? 'bg-[#4CC9D6]/25 border-[#4CC9D6] text-white'
                              : 'bg-black/30 border-white/10 text-white/60'
                          }`}
                        >
                          {o}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {AVATAR_PRESETS.ACCESSORIES.filter((acc) => acc !== 'glasses').map((acc) => (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => setAvatar((prev) => ({ ...prev, accessory: acc }))}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono capitalize border ${
                            avatar.accessory === acc
                              ? 'bg-[#F4A261]/25 border-[#F4A261] text-white'
                              : 'bg-black/30 border-white/10 text-white/60'
                          }`}
                        >
                          {acc}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, glasses: !prev.glasses }))}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono capitalize border ${
                          avatar.glasses
                            ? 'bg-[#E9C46A]/25 border-[#E9C46A] text-white'
                            : 'bg-black/30 border-white/10 text-white/60'
                        }`}
                      >
                        Glasses
                      </button>
                    </div>
                  </div>
                </div>

                {/* Public Codename */}
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-[#C5BBA8]">
                      Spy Codename (Public)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const pick = FUN_CODENAMES[Math.floor(Math.random() * FUN_CODENAMES.length)];
                        setCodename(pick);
                        setAvatar(buildAvatarFromSeed(pick, outfitTag));
                      }}
                      className="text-[10px] font-mono font-bold hover:underline"
                      style={{ color: theme.primary }}
                    >
                      Randomize
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={codename}
                    onChange={(e) => setCodename(e.target.value)}
                    className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2.5 font-display font-bold text-sm text-[#FFF8EB] focus:outline-none focus:border-[#4CC9D6]"
                  />
                </div>

                {/* Visual Outfit Tag */}
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-[#C5BBA8] mb-1">
                    What are you wearing? (Helps your match spot you!)
                  </label>
                  <input
                    type="text"
                    required
                    value={outfitTag}
                    onChange={(e) => setOutfitTag(e.target.value)}
                    placeholder="e.g. Emerald knit sweater + round glasses"
                    className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-xs text-[#FFF8EB] focus:outline-none focus:border-[#F4A261]"
                  />
                </div>

                {/* AWS Cedar Private Safe */}
                <div className="rounded-2xl bg-[#10211F]/75 border border-[#34D399]/35 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34D399]/15 text-[#A7F3D0] text-[9px] font-mono font-bold uppercase">
                      <Lock className="w-2.5 h-2.5" /> Protected by AWS Cedar
                    </span>
                    <span className="text-[9px] font-mono text-[#C5BBA8] inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-[#34D399]" /> Mutual Keep Signal Only
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    placeholder="Real Name (hidden during the game)"
                    aria-label="Real Name"
                    className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs text-[#FFF8EB]"
                  />
                  <input
                    type="text"
                    required
                    value={socialHandle}
                    onChange={(e) => setSocialHandle(e.target.value)}
                    placeholder="Instagram / LinkedIn handle"
                    aria-label="Social Handle"
                    className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs text-[#FFF8EB]"
                  />
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-3.5"
              >
                {isHackathon ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#C5BBA8] mb-1.5">
                        Collaboration Goal
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {COLLAB_TYPES.map((ct) => (
                          <button
                            key={ct}
                            type="button"
                            onClick={() => setCollabType(ct)}
                            className="p-2 rounded-xl text-[11px] font-display font-bold text-left border transition-all"
                            style={{
                              backgroundColor: collabType === ct ? `${theme.primary}26` : 'rgba(0,0,0,0.28)',
                              borderColor: collabType === ct ? theme.primary : 'rgba(255,255,255,0.12)',
                              color: collabType === ct ? theme.ink : theme.inkMuted,
                            }}
                          >
                            {ct}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#C5BBA8] mb-1.5">
                        Your Skills &amp; Stack
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {TECH_SKILLS.map((sk) => (
                          <button
                            key={sk}
                            type="button"
                            onClick={() => toggleChip(setHasSkills, sk)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                              hasSkills.includes(sk)
                                ? 'bg-[#34D399]/25 border-[#34D399] text-[#A7F3D0]'
                                : 'bg-black/30 border-white/15 text-[#C5BBA8]'
                            }`}
                          >
                            {sk}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#C5BBA8] mb-1.5">
                        Skills You Need in a Teammate
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {TECH_SKILLS.map((sk) => (
                          <button
                            key={`w-${sk}`}
                            type="button"
                            onClick={() => toggleChip(setWantsSkills, sk)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                              wantsSkills.includes(sk)
                                ? 'bg-[#4CC9D6]/25 border-[#4CC9D6] text-[#B8F2FA]'
                                : 'bg-black/30 border-white/15 text-[#C5BBA8]'
                            }`}
                          >
                            {sk}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#C5BBA8] mb-1.5">
                        Pick Your Vibe Tags
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {FESTIVAL_INTERESTS.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleChip(setInterests, item)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-display font-semibold border ${
                              interests.includes(item)
                                ? 'bg-[#F4A261]/25 border-[#F4A261] text-[#FFE8D1]'
                                : 'bg-black/30 border-white/15 text-[#C5BBA8]'
                            }`}
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={favAnimeOrArtist}
                      onChange={(e) => setFavAnimeOrArtist(e.target.value)}
                      placeholder="Fav anime, manga, artist, or comfort movie..."
                      className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-xs text-[#FFF8EB]"
                    />
                  </>
                )}

                {/* Flexible Creative Free-Text Builder */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <label className="block text-[10px] font-mono uppercase text-[#E9C46A]">
                    Drop Something Unhinged / Uniquely You
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomTag(customInput);
                        }
                      }}
                      placeholder="e.g. I can talk about anime for 6 hours"
                      className="flex-1 min-w-0 rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-xs text-[#FFF8EB]"
                    />
                    <button
                      type="button"
                      onClick={() => addCustomTag(customInput)}
                      className="px-3 rounded-xl bg-[#E9C46A] text-[#0E1726] font-bold"
                      aria-label="Add custom note"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CREATIVE_STARTER_PROMPTS.slice(0, 4).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => addCustomTag(p)}
                        className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-[#C5BBA8] border border-white/10 text-left"
                      >
                        + {p}
                      </button>
                    ))}
                  </div>
                  {customNotes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {customNotes.map((n) => (
                        <span
                          key={n}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4CC9D6]/20 border border-[#4CC9D6]/50 text-[10px] text-[#E0F7FA]"
                        >
                          {n}
                          <button
                            type="button"
                            onClick={() => setCustomNotes((prev) => prev.filter((x) => x !== n))}
                            aria-label="Remove note"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#C5BBA8] mb-1">
                    One Weird Hobby / Deadpan Fun Fact
                  </label>
                  <input
                    type="text"
                    value={weirdHobby}
                    onChange={(e) => setWeirdHobby(e.target.value)}
                    placeholder="e.g. Rating midnight kulhad chai stalls with spreadsheets"
                    className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2.5 text-xs text-[#FFF8EB]"
                  />
                </div>

                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-display font-bold inline-flex items-center gap-1.5">
                      <BatteryCharging className="w-4 h-4 text-[#4CC9D6]" /> Social Battery
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
                      style={{ backgroundColor: `${theme.accent}25`, color: theme.accent }}
                    >
                      {batteryLabels[socialBattery - 1]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={socialBattery}
                    onChange={(e) => setSocialBattery(Number(e.target.value))}
                    aria-label="Social Battery"
                    className="w-full accent-[#F4A261] cursor-pointer"
                  />
                </div>

                {/* Character Summary Preview */}
                <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex items-center gap-3">
                  <AgentAvatar config={avatar} size={60} mood="celebrate" highlight />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-base truncate">{codename || 'Agent'}</p>
                    <p className="text-[11px] font-mono text-[#C5BBA8] truncate">{outfitTag || 'Ready for entry'}</p>
                    <p className="text-[10px] font-mono text-[#34D399] mt-0.5">
                      Real name &amp; handle locked by AWS Cedar
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => (step > 0 ? setStep(step - 1) : navigate('/'))}
              className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 font-display font-bold text-xs inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> {step > 0 ? 'Back' : 'Events'}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
              style={{
                backgroundColor: step === 2 ? theme.secondary : theme.primary,
                color: '#0E1726',
              }}
            >
              {step === 2 ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> {submitting ? 'Entering...' : 'Enter Mystery HQ'}
                </>
              ) : (
                <>
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </FestiveShell>
  );
};
