import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Play, QrCode, Shield, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AudioControlPill } from '../components/audio/AudioControlPill';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { EVENT_CATEGORIES, inferThemeFromEventText } from '../data/events';
import { CityWorld3D } from '../game/CityWorld3D';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { EventCategoryId } from '../types/ui';

/**
 * PAIR AFFAIR 2.0 — FULL-SCREEN LIVE URBAN FESTIVAL CITY ENTRY.
 * Floating editorial typography, golden-hour moving city traffic, zero SaaS cards!
 */
export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { state, setEventSelection, setRoomMeta } = useGame();
  const { notify } = useToast();

  const [selectedCat, setSelectedCat] = useState<EventCategoryId>(state.eventCategory);
  const [roomCode, setRoomCode] = useState(state.roomCode || 'WINTER');
  const [panel, setPanel] = useState<'none' | 'join' | 'host'>('none');
  const [scannerOpen, setScannerOpen] = useState(false);

  const [hostName, setHostName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<{ room_code: string; qr_url: string } | null>(null);

  const activeCategory = EVENT_CATEGORIES.find((c) => c.id === selectedCat) || EVENT_CATEGORIES[1];

  const selectWorld = (catId: EventCategoryId) => {
    soundEngine.unlock();
    soundEngine.playTap();
    setSelectedCat(catId);
    const cat = EVENT_CATEGORIES.find((c) => c.id === catId)!;
    const first = cat.options[0];
    setEventSelection({
      eventCategory: catId,
      eventSubLabel: first.label,
      eventTheme: first.label,
      themeId: catId === 'custom' ? inferThemeFromEventText(first.label) : first.themeId,
    });
    soundEngine.startAmbient(catId === 'hackathon' ? 'hackathon' : catId === 'festival' ? 'christmas' : 'urban');
  };

  const enterGame = (codeOverride?: string) => {
    soundEngine.unlock();
    soundEngine.playScan();
    const clean = (codeOverride || roomCode).trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'WINTER';
    setRoomMeta(clean, state.eventSubLabel, selectedCat, state.themeId);
    navigate(`/join/${clean}`);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    setCreating(true);
    try {
      const res = await api.createRoom({
        host_name: hostName.trim() || 'Event Host',
        event_theme: state.eventSubLabel || activeCategory.title,
      });
      setCreatedRoom(res);
      setRoomMeta(res.room_code, state.eventSubLabel, selectedCat, state.themeId);
      soundEngine.playMatch();
      notify(`City Room ${res.room_code} live!`, { tone: 'info' });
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
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none">
      {/* LIVE GOLDEN-HOUR URBAN FESTIVAL CITY */}
      <CityWorld3D
        mode="title"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
      />

      {/* Minimal Top Floating Bar */}
      <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between">
        <span className="urban-pill rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
          Live City &bull; 6 Districts
        </span>
        <div className="flex items-center gap-2">
          <AudioControlPill />
          <button
            type="button"
            onClick={() => navigate(`/authority/${roomCode || 'WINTER'}`)}
            className="urban-pill rounded-full px-3.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider hover:border-[#E8B84B] inline-flex items-center gap-1.5"
          >
            <Shield className="w-3.5 h-3.5 text-[#E8B84B]" /> Authority
          </button>
        </div>
      </div>

      {/* Floating Editorial Title (no enclosing box!) */}
      <div className="fixed inset-x-0 top-[11vh] z-10 flex flex-col items-center text-center px-4 pointer-events-none">
        <motion.p
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-[#FAF3E8] drop-shadow mb-2"
        >
          Physical Social Deduction RPG
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55 }}
          className="urban-title text-5xl sm:text-7xl leading-none text-[#FAF3E8]"
        >
          PAIR <span className="text-[#E8B84B]">AFFAIR</span>
        </motion.h1>
        <p className="mt-2 font-display font-semibold text-sm sm:text-base text-[#FAF3E8]/95 drop-shadow">
          Where Unexpected Pairs Happen.
        </p>
      </div>

      {/* Bottom Floating Actions */}
      <div className="fixed inset-x-0 bottom-6 z-20 flex flex-col items-center gap-3 px-4">
        {/* Sleek District / Event Mode Pills */}
        <div className="flex flex-wrap justify-center gap-1.5 max-w-md">
          {EVENT_CATEGORIES.map((cat) => {
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectWorld(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-display font-bold transition-all border ${
                  active
                    ? 'bg-[#E8B84B] text-[#1D1816] border-[#FAF3E8]/60 shadow-lg'
                    : 'bg-[#1D1B19]/75 text-[#FAF3E8] border-white/20 hover:border-white/50 backdrop-blur-md'
                }`}
              >
                {cat.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Sleek Primary CTAs */}
        <div className="flex items-center gap-2.5 w-full max-w-sm">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playTap();
              soundEngine.startAmbient('urban');
              setPanel('join');
            }}
            className="urban-cta flex-1 py-3.5 rounded-2xl bg-[#E0534A] text-[#FAF3E8] text-base uppercase inline-flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-[#FAF3E8]" /> Enter City
          </button>

          <button
            type="button"
            onClick={() => { soundEngine.unlock(); soundEngine.playTap(); setPanel('host'); }}
            aria-label="Create Room"
            className="urban-pill h-[52px] w-[52px] rounded-2xl flex items-center justify-center hover:border-[#E8B84B]"
          >
            <Crown className="w-5 h-5 text-[#E8B84B]" />
          </button>

          <button
            type="button"
            onClick={() => { soundEngine.unlock(); soundEngine.playTap(); setScannerOpen(true); }}
            aria-label="Scan QR"
            className="urban-pill h-[52px] w-[52px] rounded-2xl flex items-center justify-center hover:border-[#2FA6A8]"
          >
            <QrCode className="w-5 h-5 text-[#FAF3E8]" />
          </button>
        </div>

        <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#FAF3E8]/85 drop-shadow">
          Room Ready: {roomCode} &bull; Real Players IRL
        </span>
      </div>

      {/* Minimal Join / Create Sheet */}
      <AnimatePresence>
        {panel !== 'none' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPanel('none')}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="urban-sheet rounded-3xl p-5 w-full max-w-sm space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-xl">
                  {panel === 'join' ? 'Enter Venue Room' : 'Host an Event Room'}
                </h2>
                <button type="button" onClick={() => setPanel('none')} className="p-1.5 rounded-full hover:bg-black/5">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {panel === 'join' ? (
                <form onSubmit={(e) => { e.preventDefault(); enterGame(); }} className="space-y-3">
                  <input
                    type="text"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="WINTER"
                    maxLength={10}
                    className="urban-input w-full rounded-2xl px-4 py-3 text-center font-mono font-bold text-xl uppercase tracking-[0.2em]"
                  />
                  <button type="submit" className="urban-cta w-full py-3.5 rounded-2xl bg-[#208B64] text-white text-sm uppercase">
                    Build My Avatar &rarr;
                  </button>
                </form>
              ) : createdRoom ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="bg-white p-2.5 rounded-2xl border border-black/15">
                    <QRCodeSVG value={createdRoom.qr_url} size={130} />
                  </div>
                  <p className="font-mono font-bold text-sm text-[#208B64]">ROOM {createdRoom.room_code}</p>
                  <div className="grid grid-cols-2 gap-2 w-full">
                    <button type="button" onClick={() => navigate(`/authority/${createdRoom.room_code}`)} className="urban-cta py-2.5 rounded-xl bg-[#E8B84B] text-[#1D1816] text-xs uppercase">
                      Authority
                    </button>
                    <button type="button" onClick={() => enterGame(createdRoom.room_code)} className="urban-cta py-2.5 rounded-xl bg-[#208B64] text-white text-xs uppercase">
                      Join
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateRoom} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder="Organizer Name"
                    className="urban-input w-full rounded-2xl px-4 py-3 text-sm"
                  />
                  <button type="submit" disabled={creating} className="urban-cta w-full py-3.5 rounded-2xl bg-[#EE7B30] text-white text-sm uppercase">
                    {creating ? 'Launching...' : 'Generate Room & Entrance QR'}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`${window.location.origin}/join/${roomCode || 'WINTER'}`}
        myPin="CITY"
        title="Scan Venue QR"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          const clean = val.includes('/join/') ? val.split('/join/')[1].split('/')[0] : val;
          enterGame(clean);
        }}
      />
    </div>
  );
};
