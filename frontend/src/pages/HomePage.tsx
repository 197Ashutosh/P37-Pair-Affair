import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Crown,
  QrCode,
  Shield,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AgentAvatar, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { SpyArtifact3D } from '../components/fx/SpyArtifact3D';
import { FestiveShell } from '../components/layout/FestiveShell';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { EVENT_CATEGORIES, inferThemeFromEventText } from '../data/events';
import { getTheme } from '../data/themes';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { EventCategoryId } from '../types/ui';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { state, setEventSelection, setRoomMeta } = useGame();
  const { notify } = useToast();

  const [selectedCat, setSelectedCat] = useState<EventCategoryId>(state.eventCategory);
  const [selectedSubId, setSelectedSubId] = useState<string>('christmas');
  const [customEventDesc, setCustomEventDesc] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState(state.roomCode || 'WINTER');
  const [actionMode, setActionMode] = useState<'join' | 'create'>('join');
  const [scannerOpen, setScannerOpen] = useState(false);

  const [hostName, setHostName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<{ room_code: string; qr_url: string } | null>(null);

  const activeCategory = EVENT_CATEGORIES.find((c) => c.id === selectedCat) || EVENT_CATEGORIES[0];
  const theme = getTheme(state.themeId);

  const handleSelectCategory = (catId: EventCategoryId) => {
    soundEngine.unlock();
    soundEngine.playTap();
    setSelectedCat(catId);
    const cat = EVENT_CATEGORIES.find((c) => c.id === catId)!;
    const first = cat.options[0];
    setSelectedSubId(first.id);
    const label = catId === 'custom' ? customEventDesc.trim() || 'Custom Mystery Gathering' : first.label;
    const themeId = catId === 'custom' ? inferThemeFromEventText(customEventDesc) : first.themeId;
    setEventSelection({
      eventCategory: catId,
      eventSubLabel: label,
      eventTheme: label,
      themeId,
    });
  };

  const handleSelectSubOption = (subId: string) => {
    soundEngine.unlock();
    soundEngine.playTap();
    setSelectedSubId(subId);
    const sub = activeCategory.options.find((o) => o.id === subId);
    if (!sub) return;
    setEventSelection({
      eventCategory: selectedCat,
      eventSubLabel: sub.label,
      eventTheme: sub.label,
      themeId: sub.themeId,
    });
  };

  const handleJoin = (e?: React.FormEvent, codeOverride?: string) => {
    e?.preventDefault();
    soundEngine.unlock();
    soundEngine.playScan();
    const clean = (codeOverride || roomCodeInput).trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'WINTER';
    const label =
      selectedCat === 'custom'
        ? customEventDesc.trim() || 'Custom Mystery Gathering'
        : activeCategory.options.find((o) => o.id === selectedSubId)?.label || activeCategory.title;
    const themeId =
      selectedCat === 'custom'
        ? inferThemeFromEventText(customEventDesc)
        : activeCategory.options.find((o) => o.id === selectedSubId)?.themeId || activeCategory.defaultTheme;

    setEventSelection({
      eventCategory: selectedCat,
      eventSubLabel: label,
      eventTheme: label,
      themeId,
    });
    setRoomMeta(clean, label, selectedCat, themeId);
    navigate(`/join/${clean}`);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    setCreating(true);
    try {
      const eventName =
        selectedCat === 'custom'
          ? customEventDesc.trim() || 'Custom Mystery Gathering'
          : state.eventSubLabel || activeCategory.title;
      const res = await api.createRoom({
        host_name: hostName.trim() || 'Event Host',
        event_theme: eventName,
      });
      setCreatedRoom(res);
      setRoomMeta(res.room_code, eventName, selectedCat, state.themeId);
      soundEngine.playMatch();
      notify(`Room ${res.room_code} created!`, {
        subtext: 'Share the QR code at your entrance.',
        tone: 'info',
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create room.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <FestiveShell scene="hall" showNav={false} scrollMode="page">
      <div className="space-y-4 pb-4">
        {/* Hero Story Card */}
        <section
          className="rounded-[28px] p-5 text-center relative overflow-hidden"
          style={{
            background: `linear-gradient(155deg, ${theme.surface} 0%, ${theme.surfaceAlt} 100%)`,
            border: `1px solid ${theme.border}`,
            boxShadow: '0 20px 44px rgba(0,0,0,0.42)',
          }}
        >
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            style={{
              backgroundColor: `${theme.secondary}24`,
              color: theme.accent,
              border: `1px solid ${theme.secondary}66`,
            }}
          >
            <Sparkles className="w-3 h-3" /> {theme.label}
          </span>

          <div className="my-2 flex items-center justify-center relative">
            <SpyArtifact3D variant="dual" size={146} />
          </div>

          <h1
            className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight leading-none"
            style={{ color: theme.ink }}
          >
            PAIR <span style={{ color: theme.primary }}>AFFAIR</span>
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-medium max-w-xs mx-auto" style={{ color: theme.inkMuted }}>
            An AI-powered live social deduction game for real rooms, real strangers, and unforgettable pairs.
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: theme.secondary }}>
            &ldquo;Where Unexpected Pairs Happen.&rdquo;
          </p>

          {/* Mini-me cast strip */}
          <div className="mt-3 flex items-center justify-center gap-1">
            {['Meera', 'Rohan', 'Ananya', 'Kabir'].map((name, i) => (
              <AgentAvatar
                key={name}
                config={buildAvatarFromSeed(name, i === 1 ? 'headphones' : i === 2 ? 'scarf' : 'beanie')}
                size={36}
                isImpostor={i === 3}
              />
            ))}
          </div>
        </section>

        {/* Step 1: Choose Your Event World */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display font-bold text-base" style={{ color: theme.ink }}>
              What kind of event are you at?
            </h2>
            <span className="font-mono text-[10px] uppercase" style={{ color: theme.accent }}>
              Themes Live
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {EVENT_CATEGORIES.map((cat) => {
              const active = selectedCat === cat.id;
              return (
                <motion.button
                  key={cat.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleSelectCategory(cat.id)}
                  className="text-left rounded-2xl p-3 transition-all"
                  style={{
                    backgroundColor: active ? `${cat.accent}22` : theme.surface,
                    border: `1.5px solid ${active ? cat.accent : 'rgba(255,255,255,0.12)'}`,
                    boxShadow: active ? `0 8px 22px ${cat.accent}24` : 'none',
                  }}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full mb-1.5"
                    style={{ backgroundColor: cat.accent }}
                  />
                  <p className="font-display font-bold text-xs leading-tight" style={{ color: theme.ink }}>
                    {cat.shortTitle}
                  </p>
                  <p className="text-[10px] mt-0.5 line-clamp-2 leading-snug" style={{ color: theme.inkMuted }}>
                    {cat.description}
                  </p>
                </motion.button>
              );
            })}
          </div>

          {/* Sub-event chips or Custom Event text box */}
          <AnimatePresence mode="wait">
            {selectedCat === 'custom' ? (
              <motion.div
                key="custom-input"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <textarea
                  rows={2}
                  value={customEventDesc}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCustomEventDesc(v);
                    setEventSelection({
                      eventCategory: 'custom',
                      eventSubLabel: v.trim() || 'Custom Event',
                      eventTheme: v.trim() || 'Custom Event',
                      themeId: inferThemeFromEventText(v),
                    });
                  }}
                  placeholder="Describe your event in your own words (e.g., Rooftop acoustic night for design students...)"
                  className="w-full rounded-2xl px-3.5 py-2.5 text-xs bg-black/35 border border-white/20 text-[#FFF8EB] placeholder:text-white/40 focus:outline-none focus:border-[#E9C46A]"
                />
              </motion.div>
            ) : (
              <motion.div
                key={`subs-${selectedCat}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-wrap gap-1.5"
              >
                {activeCategory.options.map((opt) => {
                  const picked = selectedSubId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectSubOption(opt.id)}
                      className="px-2.5 py-1.5 rounded-full text-[11px] font-display font-bold transition-all inline-flex items-center gap-1"
                      style={{
                        backgroundColor: picked ? activeCategory.accent : 'rgba(255,255,255,0.06)',
                        color: picked ? '#10141E' : theme.ink,
                        border: `1px solid ${picked ? activeCategory.accent : 'rgba(255,255,255,0.14)'}`,
                      }}
                    >
                      <span>{opt.emoji}</span> {opt.label}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Step 2: Join Room OR Host Create Room */}
        <section
          className="rounded-3xl p-4 space-y-3"
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
          }}
        >
          <div className="grid grid-cols-2 gap-1.5 bg-black/35 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActionMode('join')}
              className="py-2 rounded-lg text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 transition-all"
              style={{
                backgroundColor: actionMode === 'join' ? theme.primary : 'transparent',
                color: actionMode === 'join' ? '#0E1726' : theme.inkMuted,
              }}
            >
              <Ticket className="w-3.5 h-3.5" /> Join Room
            </button>
            <button
              type="button"
              onClick={() => setActionMode('create')}
              className="py-2 rounded-lg text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 transition-all"
              style={{
                backgroundColor: actionMode === 'create' ? theme.secondary : 'transparent',
                color: actionMode === 'create' ? '#0E1726' : theme.inkMuted,
              }}
            >
              <Crown className="w-3.5 h-3.5" /> Create Room
            </button>
          </div>

          {actionMode === 'join' ? (
            <form onSubmit={(e) => handleJoin(e)} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  aria-label="Room Code"
                  maxLength={10}
                  className="flex-1 min-w-0 rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 font-mono font-bold text-base tracking-[0.2em] uppercase text-[#FFF8EB] focus:outline-none focus:border-[#4CC9D6]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-transform active:scale-95"
                  style={{ backgroundColor: theme.primary, color: '#0E1726' }}
                >
                  Build Identity <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="w-full py-2.5 rounded-xl bg-white/5 border border-white/15 hover:border-[#F4A261]/60 font-display font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                style={{ color: theme.ink }}
              >
                <QrCode className="w-4 h-4 text-[#F4A261]" /> Scan Entrance QR Code
              </button>
            </form>
          ) : createdRoom ? (
            <div className="rounded-2xl bg-black/35 border border-[#34D399]/40 p-3 flex items-center gap-3">
              <div className="bg-white p-1.5 rounded-xl shrink-0">
                <QRCodeSVG value={createdRoom.qr_url} size={76} />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="font-mono text-xs font-bold text-[#A7F3D0]">
                  ROOM {createdRoom.room_code} LIVE
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/authority/${createdRoom.room_code}`)}
                    className="flex-1 py-2 rounded-lg bg-[#F4A261] text-[#0E1726] font-display font-bold text-[11px]"
                  >
                    Authority Console
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJoin(undefined, createdRoom.room_code)}
                    className="px-3 py-2 rounded-lg bg-white/10 text-white font-display font-bold text-[11px]"
                  >
                    Join
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateRoom} className="space-y-2.5">
              <input
                type="text"
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Host / Organizer Name"
                className="w-full rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 text-xs font-medium text-[#FFF8EB] focus:outline-none focus:border-[#F4A261]"
              />
              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider disabled:opacity-50"
                style={{ backgroundColor: theme.secondary, color: '#0E1726' }}
              >
                {creating ? 'Creating Room...' : 'Generate Room & Entrance QR'}
              </button>
            </form>
          )}
        </section>

        {/* Subtle Authority Entry Footer */}
        <div className="flex items-center justify-between px-1 text-[11px] font-mono" style={{ color: theme.inkMuted }}>
          <span>20-min live hunt &bull; Real players</span>
          <button
            type="button"
            onClick={() => navigate(`/authority/${roomCodeInput || 'WINTER'}`)}
            className="inline-flex items-center gap-1 hover:underline"
            style={{ color: theme.accent }}
          >
            <Shield className="w-3 h-3" /> Authority Login
          </button>
        </div>
      </div>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`${window.location.origin}/join/${roomCodeInput || 'WINTER'}`}
        myPin="DEMO"
        title="Scan Entrance QR"
        onSubmitCode={(code) => {
          setScannerOpen(false);
          const extracted = code.includes('/join/') ? code.split('/join/')[1].split('/')[0] : code;
          handleJoin(undefined, extracted);
        }}
      />
    </FestiveShell>
  );
};
