import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BatteryCharging, Dices, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { WrappedPresentProp } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';

const FUN_CODENAMES = [
  'DiscoSnowflake',
  'GingerSpy',
  'VelvetMitten',
  'ChaiCipher',
  'FrostyFox',
  'CocoaComet',
  'TinselTiger',
];

const INTENT_OPTIONS = [
  'Chill Squad',
  'Hackathon Teammate',
  'Co-Founder',
  'Music-Anime Buddy',
];

const SKILL_SUGGESTIONS = [
  'React',
  'AI/ML',
  'Figma',
  'AWS',
  'Python',
  'Video Edit',
  'Storytelling',
  'Product Pitch',
  'Sound Design',
];

export const AgentSetupPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { setPlayerJoined } = useGame();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Card 1 fields
  const [codename, setCodename] = useState('WinterSpark');
  const [realName, setRealName] = useState('');
  const [socialHandle, setSocialHandle] = useState('');
  const [outfitTag, setOutfitTag] = useState('');

  // Card 2 fields
  const [intentMode, setIntentMode] = useState('Hackathon Teammate');
  const [weirdHobby, setWeirdHobby] = useState('');
  const [musicVibe, setMusicVibe] = useState('');

  // Card 3 fields
  const [hasSkills, setHasSkills] = useState<string[]>(['React', 'Storytelling']);
  const [wantsSkills, setWantsSkills] = useState<string[]>(['AI/ML', 'AWS']);
  const [customSkill, setCustomSkill] = useState('');
  const [socialBattery, setSocialBattery] = useState(4);

  const toggleSkill = (setList: React.Dispatch<React.SetStateAction<string[]>>, skill: string) => {
    setList((prev) => (prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]));
  };

  const goStep = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 2) {
      goStep(step + 1);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        codename: codename.trim() || 'WinterSpark',
        real_name: realName.trim() || 'Party Guest',
        social_handle: socialHandle.trim() || '@winter.guest',
        outfit_tag: outfitTag.trim() || 'Warm hoodie + sneakers',
        intent_mode: intentMode,
        weird_hobby: weirdHobby.trim() || 'Rating midnight chai stalls',
        music_vibe: musicVibe.trim() || 'Indie Pop & NYE Disco',
        has_skills: hasSkills.length ? hasSkills : ['Storytelling'],
        wants_skills: wantsSkills.length ? wantsSkills : ['AI/ML'],
        social_battery: socialBattery,
      };
      const res = await api.joinRoom(roomCode, payload);
      setPlayerJoined({
        roomCode,
        playerId: res.player_id,
        token: res.token,
        codename: payload.codename,
        lobbyCount: res.lobby_count,
      });
      navigate(`/lobby/${roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join party.');
    } finally {
      setSubmitting(false);
    }
  };

  const batteryLabels = ['1 • Chill Observer', '2 • Cozy Corner', '3 • Warm Mingler', '4 • Party Ready', '5 • Dancefloor Dynamo'];

  return (
    <FestiveShell scene="hall" showNav={false}>
      <div className="space-y-4 pt-1">
        {/* Header Badge */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-sky-blue border-2 border-ink font-mono font-bold text-xs shadow-poster-sm">
              45-SEC AGENT SETUP • {roomCode}
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl mt-1.5">
              Check Into the Party!
            </h1>
          </div>
          <WrappedPresentProp size={52} boxColor="#26A653" ribbonColor="#FFD447" />
        </div>

        {/* Step Indicator Pills */}
        <div className="grid grid-cols-3 gap-2">
          {['1. Identity', '2. Party Vibe', '3. Skills'].map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => goStep(idx)}
              className={`py-2 px-2 rounded-xl border-2 border-ink font-display font-extrabold text-xs transition-all ${
                step === idx
                  ? 'bg-sunshine-yellow shadow-poster-sm -translate-y-0.5'
                  : idx < step
                  ? 'bg-christmas-green text-white'
                  : 'bg-white text-ink/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 3 Swipeable / Animated Cards */}
        <form onSubmit={handleSubmit}>
          <TiltCard3D maxTilt={4}>
            <div className="bg-white poster-outline-lg rounded-[26px] p-5 overflow-hidden">
              <AnimatePresence mode="wait" custom={direction}>
                {step === 0 && (
                  <motion.div
                    key="step-0"
                    custom={direction}
                    initial={{ x: direction * 40, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: direction * -40, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-display font-extrabold uppercase">
                          Spy Codename (Public in Game)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCodename(
                              FUN_CODENAMES[Math.floor(Math.random() * FUN_CODENAMES.length)]
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-deep-burgundy hover:underline"
                        >
                          <Dices className="w-3.5 h-3.5" /> Randomize
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={codename}
                        onChange={(e) => setCodename(e.target.value)}
                        placeholder="e.g. FrostByte"
                        className="w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-2.5 font-display font-bold text-base focus:outline-none focus:ring-2 focus:ring-sky-blue"
                      />
                    </div>

                    {/* Locked by AWS Cedar Vault Box */}
                    <div className="bg-cream border-2 border-ink rounded-2xl p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-christmas-green text-white border-2 border-ink text-[11px] font-display font-extrabold">
                          <Lock className="w-3 h-3" /> Locked by AWS Cedar
                        </span>
                        <span className="text-[11px] font-semibold text-ink/70 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-christmas-green" /> Hidden until mutual Keep Signal
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-display font-extrabold uppercase mb-1">
                          Real Name
                        </label>
                        <input
                          type="text"
                          required
                          value={realName}
                          onChange={(e) => setRealName(e.target.value)}
                          placeholder="Your real name (private)"
                          className="w-full bg-white border-2 border-ink rounded-xl px-3 py-2 text-sm font-semibold focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-display font-extrabold uppercase mb-1">
                          Instagram / LinkedIn Handle
                        </label>
                        <input
                          type="text"
                          required
                          value={socialHandle}
                          onChange={(e) => setSocialHandle(e.target.value)}
                          placeholder="@your.handle or linkedin.com/in/..."
                          className="w-full bg-white border-2 border-ink rounded-xl px-3 py-2 text-sm font-semibold focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-display font-extrabold uppercase mb-1">
                        Outfit Tag (Helps your match spot you!)
                      </label>
                      <input
                        type="text"
                        required
                        value={outfitTag}
                        onChange={(e) => setOutfitTag(e.target.value)}
                        placeholder="e.g. Black hoodie + red beanie"
                        className="w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sunshine-yellow"
                      />
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="step-1"
                    custom={direction}
                    initial={{ x: direction * 40, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: direction * -40, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-display font-extrabold uppercase mb-2">
                        Party Intent Mode
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {INTENT_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setIntentMode(opt)}
                            className={`p-3 rounded-xl border-2 border-ink text-left font-display font-extrabold text-xs transition-all ${
                              intentMode === opt
                                ? 'bg-sunshine-yellow shadow-poster-sm -translate-y-0.5'
                                : 'bg-cream hover:bg-white'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-display font-extrabold uppercase mb-1">
                        One Weird Hobby or Fun Fact
                      </label>
                      <input
                        type="text"
                        required
                        value={weirdHobby}
                        onChange={(e) => setWeirdHobby(e.target.value)}
                        placeholder="e.g. Rating midnight kulhad chai stalls"
                        className="w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-display font-extrabold uppercase mb-1">
                        Music Vibe / Favorite Artists
                      </label>
                      <input
                        type="text"
                        required
                        value={musicVibe}
                        onChange={(e) => setMusicVibe(e.target.value)}
                        placeholder="e.g. Prateek Kuhad, Ritviz & NYE Disco"
                        className="w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                      />
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    custom={direction}
                    initial={{ x: direction * 40, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: direction * -40, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-display font-extrabold uppercase mb-2">
                        Skills You Have
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(new Set([...SKILL_SUGGESTIONS, ...hasSkills])).map((skill) => {
                          const selected = hasSkills.includes(skill);
                          return (
                            <button
                              key={`has-${skill}`}
                              type="button"
                              onClick={() => toggleSkill(setHasSkills, skill)}
                              className={`px-3 py-1.5 rounded-full border-2 border-ink text-xs font-display font-bold transition-all ${
                                selected ? 'bg-christmas-green text-white shadow-poster-sm' : 'bg-cream'
                              }`}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-display font-extrabold uppercase mb-2">
                        Skills You Want in a Partner
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(new Set([...SKILL_SUGGESTIONS, ...wantsSkills])).map((skill) => {
                          const selected = wantsSkills.includes(skill);
                          return (
                            <button
                              key={`wants-${skill}`}
                              type="button"
                              onClick={() => toggleSkill(setWantsSkills, skill)}
                              className={`px-3 py-1.5 rounded-full border-2 border-ink text-xs font-display font-bold transition-all ${
                                selected ? 'bg-sky-blue text-ink shadow-poster-sm' : 'bg-cream'
                              }`}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customSkill}
                        onChange={(e) => setCustomSkill(e.target.value)}
                        placeholder="Add custom skill..."
                        className="flex-1 min-w-0 bg-cream border-2 border-ink rounded-xl px-3 py-1.5 text-xs font-semibold"
                      />
                      <ChunkyButton
                        type="button"
                        variant="white"
                        size="sm"
                        onClick={() => {
                          const clean = customSkill.trim();
                          if (clean && !hasSkills.includes(clean)) {
                            setHasSkills((prev) => [...prev, clean]);
                            setCustomSkill('');
                          }
                        }}
                      >
                        + Add
                      </ChunkyButton>
                    </div>

                    {/* Social Battery Slider 1-5 */}
                    <div className="bg-cream border-2 border-ink rounded-2xl p-3.5">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-display font-extrabold uppercase flex items-center gap-1.5">
                          <BatteryCharging className="w-4 h-4 text-christmas-green" /> Social Battery
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-sunshine-yellow border-2 border-ink text-xs font-mono font-bold">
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
                        className="w-full accent-festive-red cursor-pointer"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <p className="mt-3 text-xs font-bold text-festive-red bg-festive-red/10 border border-festive-red rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              {/* Card Navigation Controls */}
              <div className="mt-5 pt-4 border-t-2 border-ink/15 flex items-center justify-between gap-3">
                {step > 0 ? (
                  <ChunkyButton type="button" variant="white" size="md" onClick={() => goStep(step - 1)}>
                    <ArrowLeft className="w-4 h-4" /> Back
                  </ChunkyButton>
                ) : (
                  <ChunkyButton type="button" variant="white" size="md" onClick={() => navigate('/')}>
                    <ArrowLeft className="w-4 h-4" /> Home
                  </ChunkyButton>
                )}

                {step < 2 ? (
                  <ChunkyButton
                    key="next-card-btn"
                    type="button"
                    variant="yellow"
                    size="md"
                    onClick={() => goStep(step + 1)}
                  >
                    Next Card <ArrowRight className="w-4 h-4" />
                  </ChunkyButton>
                ) : (
                  <ChunkyButton
                    key="submit-setup-btn"
                    type="submit"
                    variant="green"
                    size="md"
                    disabled={submitting}
                  >
                    <Sparkles className="w-4 h-4" />
                    {submitting ? 'Joining...' : 'ENTER PARTY LOBBY'}
                  </ChunkyButton>
                )}
              </div>
            </div>
          </TiltCard3D>
        </form>
      </div>
    </FestiveShell>
  );
};
