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
  Sparkles,
  X,
} from 'lucide-react';
import { AVATAR_PRESETS, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import {
  COLLAB_TYPES,
  CREATIVE_STARTER_PROMPTS,
  FESTIVAL_INTERESTS,
  TECH_SKILLS,
} from '../data/events';
import { AvatarPreview3D } from '../game/AvatarPreview3D';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { AvatarConfig } from '../types/ui';

const FUN_CODENAMES = [
  'SunnyFox',
  'MangoSpark',
  'ChaiWizard',
  'CocoScout',
  'PebbleKid',
  'BerryDash',
  'Starling',
  'CloudPop',
];

export const AgentSetupPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setPlayerJoined } = useGame();
  const { notify } = useToast();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [codename, setCodename] = useState(state.codename || 'SunnyFox');
  const [realName, setRealName] = useState('');
  const [socialHandle, setSocialHandle] = useState('');
  const [outfitTag, setOutfitTag] = useState('');
  const [avatar, setAvatar] = useState<AvatarConfig>(
    state.avatar || buildAvatarFromSeed('SunnyFox', 'beanie sweater')
  );

  const [hasSkills, setHasSkills] = useState<string[]>(['React', 'UI/UX']);
  const [wantsSkills, setWantsSkills] = useState<string[]>(['AI/ML', 'AWS']);
  const [collabType, setCollabType] = useState(COLLAB_TYPES[0]);

  const [interests, setInterests] = useState<string[]>(['Indie Pop', 'Mystery Thrillers']);
  const [favAnimeOrArtist, setFavAnimeOrArtist] = useState('');
  const [weirdHobby, setWeirdHobby] = useState('');
  const [customNotes, setCustomNotes] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [socialBattery, setSocialBattery] = useState(4);

  const isHackathon = state.eventCategory === 'hackathon';

  const toggleChip = (setFn: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    soundEngine.playTap();
    setFn((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
  };

  const addCustomTag = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!customNotes.includes(clean)) setCustomNotes((prev) => [...prev, clean]);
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
      const payload = {
        codename: codename.trim() || 'SunnyFox',
        real_name: realName.trim() || 'Festival Guest',
        social_handle: socialHandle.trim() || '@pair.guest',
        outfit_tag: outfitTag.trim() || 'Colourful hoodie + sneakers',
        intent_mode: isHackathon ? collabType : state.eventSubLabel || 'Chill Squad',
        weird_hobby:
          [weirdHobby.trim(), ...customNotes, ...interests.slice(0, 3)].filter(Boolean).join(' | ').slice(0, 220) ||
          'Loves exploring islands',
        music_vibe: isHackathon
          ? `${collabType} • ${favAnimeOrArtist.trim() || 'Focus beats'}`
          : favAnimeOrArtist.trim() || interests.slice(0, 3).join(', '),
        has_skills: isHackathon ? (hasSkills.length ? hasSkills : ['Storytelling']) : interests.slice(0, 5),
        wants_skills: isHackathon ? (wantsSkills.length ? wantsSkills : ['AI/ML']) : ['Shared Vibe'],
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
      navigate(`/lobby/${roomCode}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not enter island.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const batteryLabels = ['1 • Chill', '2 • Cozy', '3 • Friendly', '4 • Hype', '5 • Dynamo'];

  return (
    <FestiveShell scene="hall" showNav={false} scrollMode="page">
      <form onSubmit={handleSubmit} className="space-y-3 pb-4">
        {/* Live 3D Avatar Pedestal Header */}
        <div className="game-panel rounded-3xl p-4 flex flex-col items-center text-center">
          <div className="flex items-center justify-between w-full mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFD166] border-2 border-[#4A2C18] text-[10px] font-mono font-bold">
              ROOM {roomCode}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#2EC4C6] border-2 border-[#4A2C18] text-[10px] font-mono font-bold text-[#2D241E]">
              STEP {step + 1} / 3
            </span>
          </div>

          <AvatarPreview3D config={avatar} size={138} anim={step === 2 ? 'celebrate' : 'wave'} />

          <h1 className="font-display font-bold text-xl text-[#2D241E]">
            Customize Your 3D Mini-Me
          </h1>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              const nextName = FUN_CODENAMES[Math.floor(Math.random() * FUN_CODENAMES.length)];
              setCodename(nextName);
              setAvatar(buildAvatarFromSeed(`${nextName}-${Date.now()}`, outfitTag));
            }}
            className="game-btn mt-1.5 px-3 py-1 rounded-full bg-[#FF9A3C] text-[11px] inline-flex items-center gap-1"
          >
            <Dices className="w-3.5 h-3.5" /> Shuffle 3D Look
          </button>
        </div>

        {/* Form Card */}
        <section className="game-panel rounded-3xl p-4 space-y-3.5">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="s0"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                className="space-y-3"
              >
                {/* Outfit colour swatches */}
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-[#7A4B2A] block mb-1">
                    Outfit Colour
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_PRESETS.OUTFIT_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`Color ${col}`}
                        onClick={() => {
                          soundEngine.playTap();
                          setAvatar((prev) => ({ ...prev, outfitColor: col }));
                        }}
                        style={{ backgroundColor: col }}
                        className={`w-7 h-7 rounded-full border-[2.5px] transition-transform ${
                          avatar.outfitColor === col ? 'border-[#4A2C18] scale-115 shadow-toy-sm' : 'border-white'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Accessories */}
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_PRESETS.ACCESSORIES.filter((a) => a !== 'glasses').map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setAvatar((prev) => ({ ...prev, accessory: acc }))}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-display font-bold capitalize border-2 ${
                        avatar.accessory === acc
                          ? 'bg-[#FFD166] border-[#4A2C18]'
                          : 'bg-[#FFF3D4] border-[#C9A87C]'
                      }`}
                    >
                      {acc}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, glasses: !prev.glasses }))}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-display font-bold border-2 ${
                      avatar.glasses ? 'bg-[#5EC8D8] border-[#4A2C18]' : 'bg-[#FFF3D4] border-[#C9A87C]'
                    }`}
                  >
                    Glasses
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={codename}
                  onChange={(e) => setCodename(e.target.value)}
                  placeholder="Player Codename"
                  className="game-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  required
                  value={outfitTag}
                  onChange={(e) => setOutfitTag(e.target.value)}
                  placeholder="Real-life outfit clue (e.g. Coral hoodie + cap)"
                  className="game-input w-full rounded-2xl px-3.5 py-2.5 text-xs"
                />

                {/* Private AWS Cedar Safe */}
                <div className="rounded-2xl bg-[#E8FAF2] border-2 border-[#1FAF73] p-3 space-y-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#157850] uppercase">
                    <Lock className="w-3 h-3" /> Private Safe (AWS Cedar Locked)
                  </span>
                  <input
                    type="text"
                    required
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    placeholder="Real Name (revealed only on mutual match)"
                    className="game-input w-full rounded-xl px-3 py-2 text-xs bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={socialHandle}
                    onChange={(e) => setSocialHandle(e.target.value)}
                    placeholder="Instagram / LinkedIn handle"
                    className="game-input w-full rounded-xl px-3 py-2 text-xs bg-white"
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
                className="space-y-3"
              >
                {isHackathon ? (
                  <>
                    <div className="grid grid-cols-2 gap-1.5">
                      {COLLAB_TYPES.map((ct) => (
                        <button
                          key={ct}
                          type="button"
                          onClick={() => setCollabType(ct)}
                          className={`p-2 rounded-xl text-[11px] font-display font-bold border-2 ${
                            collabType === ct
                              ? 'bg-[#2EC4C6] border-[#4A2C18] text-[#2D241E]'
                              : 'bg-[#FFF6E0] border-[#D4B48C]'
                          }`}
                        >
                          {ct}
                        </button>
                      ))}
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-[#7A4B2A] block mb-1">
                        Your Skills
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {TECH_SKILLS.slice(0, 12).map((sk) => (
                          <button
                            key={sk}
                            type="button"
                            onClick={() => toggleChip(setHasSkills, sk)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border-2 ${
                              hasSkills.includes(sk) ? 'bg-[#52C44D] border-[#4A2C18] text-white' : 'bg-white border-[#D4B48C]'
                            }`}
                          >
                            {sk}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-[#7A4B2A] block mb-1">
                        Teammate Skills Wanted
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {TECH_SKILLS.slice(0, 12).map((sk) => (
                          <button
                            key={`w-${sk}`}
                            type="button"
                            onClick={() => toggleChip(setWantsSkills, sk)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border-2 ${
                              wantsSkills.includes(sk) ? 'bg-[#FFD166] border-[#4A2C18]' : 'bg-white border-[#D4B48C]'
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
                    <div className="flex flex-wrap gap-1.5">
                      {FESTIVAL_INTERESTS.slice(0, 14).map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleChip(setInterests, item)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border-2 ${
                            interests.includes(item)
                              ? 'bg-[#FF9A3C] border-[#4A2C18] text-[#2D241E]'
                              : 'bg-white border-[#D4B48C]'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={favAnimeOrArtist}
                      onChange={(e) => setFavAnimeOrArtist(e.target.value)}
                      placeholder="Fav anime, singer, or comfort movie..."
                      className="game-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </>
                )}

                <div className="space-y-1.5 pt-2 border-t-2 border-dashed border-[#D4B48C]">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#F04E5E]">
                    Add Weird / Fun Tags About You
                  </span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="e.g. Will debate anime endings for hours"
                      className="game-input flex-1 min-w-0 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => addCustomTag(customInput)}
                      className="game-btn px-3 rounded-xl bg-[#FFD166]"
                      aria-label="Add tag"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {CREATIVE_STARTER_PROMPTS.slice(0, 3).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => addCustomTag(p)}
                        className="px-2 py-0.5 rounded-lg bg-[#FFF3D4] border border-[#C9A87C] text-[10px] font-bold text-[#6E5542]"
                      >
                        + {p}
                      </button>
                    ))}
                  </div>
                  {customNotes.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {customNotes.map((n) => (
                        <span
                          key={n}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2EC4C6] border-2 border-[#4A2C18] text-[10px] font-bold"
                        >
                          {n}
                          <button type="button" onClick={() => setCustomNotes((prev) => prev.filter((x) => x !== n))}>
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
                className="space-y-3"
              >
                <input
                  type="text"
                  value={weirdHobby}
                  onChange={(e) => setWeirdHobby(e.target.value)}
                  placeholder="One weird hobby or fun fact!"
                  className="game-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
                <div className="rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-display font-bold">
                    <span className="inline-flex items-center gap-1">
                      <BatteryCharging className="w-4 h-4 text-[#1FAF73]" /> Social Energy
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FFD166] border border-[#4A2C18] text-[10px] font-mono">
                      {batteryLabels[socialBattery - 1]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={socialBattery}
                    onChange={(e) => setSocialBattery(Number(e.target.value))}
                    className="w-full accent-[#FF6B5A] cursor-pointer"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-[#F0E2C4]">
            <button
              type="button"
              onClick={() => (step > 0 ? setStep(step - 1) : navigate('/'))}
              className="game-btn px-4 py-2.5 rounded-2xl bg-[#FFF3D4] text-xs inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="game-btn flex-1 py-2.5 rounded-2xl bg-[#52C44D] text-white text-sm uppercase inline-flex items-center justify-center gap-1.5"
            >
              {step === 2 ? (
                <>
                  <Sparkles className="w-4 h-4" /> {submitting ? 'Entering...' : 'Enter Island World!'}
                </>
              ) : (
                <>
                  Next <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </FestiveShell>
  );
};
