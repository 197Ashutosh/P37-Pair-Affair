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
import { IslandWorld3D } from '../game/IslandWorld3D';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { EventCategoryId } from '../types/ui';

/**
 * FULL-SCREEN LIVE 3D RPG TITLE SCREEN.
 * ZERO dark website/SaaS layout — just the sunlit colourful 3D island archipelago,
 * bold playful game title, quick event switcher, and chunky PLAY button!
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
        host_name: hostName.trim() || 'Festival Host',
        event_theme: state.eventSubLabel || activeCategory.title,
      });
      setCreatedRoom(res);
      setRoomMeta(res.room_code, state.eventSubLabel, selectedCat, state.themeId);
      soundEngine.playMatch();
      notify(`Island Room ${res.room_code} created!`, { tone: 'info' });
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
      {/* FULL-SCREEN LIVE 3D COLOURFUL WINTER FESTIVAL ISLAND WORLD */}
      <IslandWorld3D
        mode="title"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
      />

      {/* Minimal Top Bar: Audio + Authority */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <AudioControlPill />
        <button
          type="button"
          onClick={() => navigate(`/authority/${roomCode || 'WINTER'}`)}
          className="game-btn px-3 py-1.5 rounded-xl bg-[#FFD166] text-[#2D241E] text-xs uppercase inline-flex items-center gap-1.5"
        >
          <Shield className="w-3.5 h-3.5" /> Host
        </button>
      </div>

      {/* Center Floating Game Title */}
      <div className="fixed inset-x-0 top-[10vh] z-10 flex flex-col items-center text-center px-4 pointer-events-none">
        <motion.span
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="px-4 py-1 rounded-full bg-[#FFD166] border-[2.5px] border-[#4A2C18] text-[#2D241E] font-display font-bold text-xs uppercase tracking-wider shadow-toy-sm mb-2"
        >
          3D Multiplayer Social Mystery
        </motion.span>
        <motion.h1
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 210, damping: 16 }}
          className="game-title-stroke text-5xl sm:text-7xl leading-none tracking-tight text-[#FFF8E6]"
        >
          <span className="text-[#FFD166]">PAIR</span>{' '}
          <span className="text-[#FF6B5A]">AFFAIR</span>
        </motion.h1>
        <p className="mt-2 px-3 py-1 rounded-full bg-[#FFFCF4]/85 border-2 border-[#593822] text-[#2D241E] font-display font-bold text-xs sm:text-sm shadow-sm">
          Where Unexpected Pairs Happen.
        </p>
      </div>

      {/* Bottom Floating Game Controls */}
      <div className="fixed inset-x-0 bottom-6 z-20 flex flex-col items-center gap-3 px-4">
        {/* Live World Theme Selector Pills */}
        <div className="flex flex-wrap justify-center gap-1.5 max-w-md">
          {EVENT_CATEGORIES.map((cat) => {
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectWorld(cat.id)}
                className={`game-btn px-3 py-1.5 rounded-full text-xs ${
                  active ? 'bg-[#FFD166] text-[#2D241E]' : 'bg-[#FFFCF4]/92 text-[#593822]'
                }`}
              >
                {cat.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Big Playful Action Buttons */}
        <div className="flex items-center gap-3 w-full max-w-sm">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playTap();
              setPanel('join');
            }}
            className="game-btn flex-1 py-4 rounded-2xl bg-[#52C44D] text-white text-xl uppercase tracking-wide inline-flex items-center justify-center gap-2"
          >
            <Play className="w-6 h-6 fill-white" /> PLAY
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playTap();
              setPanel('host');
            }}
            aria-label="Host a Room"
            className="game-btn px-4 py-4 rounded-2xl bg-[#FF9A3C] text-[#2D241E] inline-flex items-center justify-center"
          >
            <Crown className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playTap();
              setScannerOpen(true);
            }}
            aria-label="Scan QR"
            className="game-btn px-4 py-4 rounded-2xl bg-[#FFFCF4] text-[#2D241E] inline-flex items-center justify-center"
          >
            <QrCode className="w-6 h-6 text-[#F04E5E]" />
          </button>
        </div>

        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2D241E] bg-[#FFFCF4]/80 px-3 py-0.5 rounded-full">
          Drag Sky Later To Orbit &bull; Room Ready: {roomCode}
        </p>
      </div>

      {/* Playful Slide-Up Join / Host Modals */}
      <AnimatePresence>
        {panel !== 'none' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPanel('none')}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
          >
            <motion.div
              initial={{ y: 50, scale: 0.94 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 50, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="game-panel rounded-3xl p-5 w-full max-w-sm space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-xl text-[#2D241E]">
                  {panel === 'join' ? 'Enter Island Room' : 'Create Festival Room'}
                </h2>
                <button
                  type="button"
                  onClick={() => setPanel('none')}
                  className="p-1.5 rounded-xl bg-[#FFF3D4] border-2 border-[#593822]"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {panel === 'join' ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    enterGame();
                  }}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="WINTER"
                    maxLength={10}
                    className="game-input w-full rounded-2xl px-4 py-3 text-center font-mono text-xl uppercase tracking-[0.2em]"
                  />
                  <button
                    type="submit"
                    className="game-btn w-full py-3.5 rounded-2xl bg-[#52C44D] text-white text-base uppercase"
                  >
                    Create My 3D Avatar &rarr;
                  </button>
                </form>
              ) : createdRoom ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="bg-white p-2.5 rounded-2xl border-[3px] border-[#593822]">
                    <QRCodeSVG value={createdRoom.qr_url} size={130} />
                  </div>
                  <p className="font-mono font-bold text-sm text-[#1FAF73]">
                    ROOM CODE: {createdRoom.room_code}
                  </p>
                  <div className="grid grid-cols-2 gap-2 w-full">
                    <button
                      type="button"
                      onClick={() => navigate(`/authority/${createdRoom.room_code}`)}
                      className="game-btn py-2.5 rounded-xl bg-[#FFD166] text-xs uppercase"
                    >
                      Host Map
                    </button>
                    <button
                      type="button"
                      onClick={() => enterGame(createdRoom.room_code)}
                      className="game-btn py-2.5 rounded-xl bg-[#52C44D] text-white text-xs uppercase"
                    >
                      Join Game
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
                    placeholder="Your Host Name"
                    className="game-input w-full rounded-2xl px-4 py-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="game-btn w-full py-3.5 rounded-2xl bg-[#FF9A3C] text-[#2D241E] text-base uppercase disabled:opacity-50"
                  >
                    {creating ? 'Building Island...' : 'Create Room & QR'}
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
        myPin="PLAY"
        title="Scan Entrance QR"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          const clean = val.includes('/join/') ? val.split('/join/')[1].split('/')[0] : val;
          enterGame(clean);
        }}
      />
    </div>
  );
};
