import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Crown, QrCode, Sparkles, Ticket, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import {
  DiscoBallProp,
  GingerbreadProp,
  PosterDivider,
  ShootingStarSticker,
  SnowmanProp,
} from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';

const EVENT_THEMES = [
  'Christmas & NYE Winter Party',
  'NYE Dinner + Disco House Party',
  'Lohri & Makar Sankranti Bonfire',
  'Winter College Fest & Hackathon',
  'Winter Wedding Sangeet Night',
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { setRoomMeta } = useGame();

  const [roomCodeInput, setRoomCodeInput] = useState('WINTER');
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [scannerMsg, setScannerMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [showHostForm, setShowHostForm] = useState(false);
  const [hostName, setHostName] = useState('Divyanshi');
  const [eventTheme, setEventTheme] = useState(EVENT_THEMES[0]);
  const [creating, setCreating] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<{ room_code: string; qr_url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!showQrScanner) return;
    let stream: MediaStream | null = null;
    let active = true;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setScannerMsg('Camera preview unavailable on this browser — enter the room code below!');
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setScannerMsg('Point your camera at the party QR poster, or tap Demo Scan below.');
      } catch {
        setScannerMsg('Camera permission blocked — enter the 6-character room code or tap Demo Scan.');
      }
    };

    void startCamera();

    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [showQrScanner]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCodeInput.trim().toUpperCase() || 'WINTER';
    setRoomMeta(cleaned);
    navigate(`/join/${cleaned}`);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await api.createRoom({
        host_name: hostName.trim() || 'Party Host',
        event_theme: eventTheme,
      });
      setCreatedRoom(res);
      setRoomMeta(res.room_code, eventTheme);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create party room.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <FestiveShell scene="hall" showNav={false}>
      <div className="space-y-5 pt-2">
        {/* Retro Poster Top Pill Banner (Berry pink used strictly as a crisp accent strip like Ref 1) */}
        <motion.div
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-berry-pink text-ink border-[2.5px] border-ink shadow-poster-sm font-display font-extrabold text-xs sm:text-sm -rotate-1">
            <Sparkles className="w-4 h-4" />
            WINTER PARTY EDITION • CATCH THE HIDDEN IMPOSTORS
          </span>
        </motion.div>

        {/* Hero Poster Card */}
        <TiltCard3D maxTilt={5} className="relative">
          <div className="relative bg-white poster-outline-lg rounded-[28px] p-5 sm:p-7 overflow-visible">
            {/* Floating Interactive Disco Ball & Shooting Stars */}
            <div className="absolute -top-8 right-3 sm:right-6 z-20">
              <DiscoBallProp size={68} />
            </div>
            <ShootingStarSticker className="hidden sm:block absolute -left-8 -bottom-6 w-20 -rotate-12 z-20" />

            {/* Sticker Bubble (Sky Blue circle badge from Ref 1) */}
            <div className="inline-block mb-3 px-3 py-1 rounded-full bg-sky-blue border-2 border-ink shadow-poster-sm text-xs font-display font-extrabold rotate-1">
              20-Min Live Spy Social!
            </div>

            {/* Chunky 3D Extruded Typography */}
            <h1 className="poster-title text-christmas-green text-5xl sm:text-6xl leading-[0.92] tracking-tight">
              PAIR
              <br />
              AFFAIR
            </h1>

            <p className="mt-3 font-display font-bold text-sm sm:text-base text-ink leading-snug">
              An Agentic AI-Powered Autonomous Matchmaking &amp; Gamified Social Discovery Platform
            </p>

            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sunshine-yellow border-2 border-ink font-display font-extrabold text-xs sm:text-sm">
              &ldquo;Where Unexpected Pairs Happen.&rdquo;
            </div>

            {/* Mini Interactive Party Crew Strip */}
            <div className="mt-4 flex items-center justify-between gap-2 bg-cream border-2 border-ink rounded-2xl px-3 py-2">
              <div className="flex items-center gap-2">
                <GingerbreadProp size={44} />
                <div className="text-xs leading-tight">
                  <p className="font-display font-extrabold">Zero-Awkwardness IRL Hunt</p>
                  <p className="text-ink/75 font-medium">
                    AI matches your vibe &amp; skills, or turns outliers into Impostors!
                  </p>
                </div>
              </div>
              <SnowmanProp size={48} className="shrink-0" />
            </div>
          </div>
        </TiltCard3D>

        {/* Primary Action Card 1: JOIN MISSION */}
        <TiltCard3D maxTilt={4}>
          <section className="bg-sunshine-yellow poster-outline-lg rounded-[26px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5" />
                <h2 className="font-display font-extrabold text-xl">JOIN MISSION</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white border-2 border-ink text-[11px] font-mono font-bold">
                45-SEC SETUP
              </span>
            </div>

            <form onSubmit={handleJoinSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="ROOM CODE (e.g. WINTER)"
                aria-label="Room Code"
                maxLength={10}
                className="flex-1 min-w-0 bg-white border-[2.5px] border-ink rounded-2xl px-4 py-3 font-mono font-bold text-base uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-sky-blue"
              />
              <ChunkyButton type="submit" variant="green" size="lg" className="shrink-0">
                JOIN MISSION
              </ChunkyButton>
            </form>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <ChunkyButton
                type="button"
                variant="white"
                size="sm"
                onClick={() => setShowQrScanner((v) => !v)}
              >
                <QrCode className="w-4 h-4" />
                {showQrScanner ? 'Close QR Scanner' : 'Scan Party QR'}
              </ChunkyButton>
              <span className="text-xs font-semibold text-ink/80">
                Demo room ready: <code className="font-mono font-bold">WINTER</code>
              </span>
            </div>

            {showQrScanner && (
              <div className="mt-2 bg-white border-[2.5px] border-ink rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display font-extrabold text-xs flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-festive-red" /> QR CAMERA SCANNER
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQrScanner(false)}
                    className="p-1 rounded-lg hover:bg-cream"
                    aria-label="Close scanner"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="relative aspect-video bg-deep-burgundy rounded-xl overflow-hidden border-2 border-ink flex items-center justify-center">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute inset-6 border-2 border-dashed border-sunshine-yellow rounded-xl pointer-events-none" />
                </div>
                {scannerMsg && <p className="text-xs font-medium text-ink/80">{scannerMsg}</p>}
                <ChunkyButton
                  type="button"
                  variant="blue"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setRoomMeta('WINTER');
                    navigate('/join/WINTER');
                  }}
                >
                  Simulate Party QR Scan → WINTER
                </ChunkyButton>
              </div>
            )}
          </section>
        </TiltCard3D>

        <PosterDivider label="OR THROW THE PARTY" />

        {/* Primary Action Card 2: HOST A PARTY */}
        <section className="bg-white poster-outline-lg rounded-[26px] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-extrabold text-xl flex items-center gap-2">
                <Crown className="w-5 h-5 text-festive-red" /> HOST A PARTY
              </h2>
              <p className="text-xs font-medium text-ink/75">
                Launch the live 21-node Projector War-Room &amp; entrance QR code.
              </p>
            </div>
            <ChunkyButton
              type="button"
              variant={showHostForm ? 'white' : 'red'}
              size="sm"
              onClick={() => setShowHostForm((v) => !v)}
            >
              {showHostForm ? 'Hide' : 'HOST A PARTY'}
            </ChunkyButton>
          </div>

          {showHostForm && (
            <form onSubmit={handleCreateRoom} className="space-y-3 pt-2 border-t-2 border-dashed border-ink/20">
              <div>
                <label className="block text-xs font-display font-extrabold uppercase mb-1">
                  Host Name
                </label>
                <input
                  type="text"
                  required
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-christmas-green"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold uppercase mb-1">
                  Winter Event Theme
                </label>
                <select
                  value={eventTheme}
                  onChange={(e) => setEventTheme(e.target.value)}
                  className="w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-christmas-green"
                >
                  {EVENT_THEMES.map((theme) => (
                    <option key={theme} value={theme}>
                      {theme}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <p className="text-xs font-bold text-festive-red bg-festive-red/10 border border-festive-red rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <ChunkyButton type="submit" variant="red" className="w-full" disabled={creating}>
                {creating ? 'Creating Party Room...' : 'Generate Room & Entrance QR'}
              </ChunkyButton>
            </form>
          )}

          {createdRoom && (
            <div className="mt-3 bg-cream border-[2.5px] border-ink rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
              <div className="bg-white p-2.5 rounded-xl border-2 border-ink shadow-poster-sm">
                <QRCodeSVG value={createdRoom.qr_url} size={96} />
              </div>
              <div className="flex-1 text-center sm:text-left space-y-2">
                <span className="inline-block px-2.5 py-0.5 bg-christmas-green text-white border-2 border-ink rounded-full text-[11px] font-mono font-bold">
                  ROOM CREATED: {createdRoom.room_code}
                </span>
                <p className="text-xs font-semibold text-ink/80">
                  Guests scan this QR to join <span className="font-bold">{eventTheme}</span>.
                </p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <ChunkyButton
                    type="button"
                    variant="blue"
                    size="sm"
                    onClick={() => navigate(`/host/${createdRoom.room_code}`)}
                  >
                    Open Host War-Room
                  </ChunkyButton>
                  <ChunkyButton
                    type="button"
                    variant="yellow"
                    size="sm"
                    onClick={() => navigate(`/join/${createdRoom.room_code}`)}
                  >
                    Join as Player
                  </ChunkyButton>
                </div>
              </div>
            </div>
          )}

          <div className="pt-1 flex items-center justify-between text-xs font-semibold text-ink/70">
            <span>Jump straight to Projector Demo:</span>
            <button
              type="button"
              onClick={() => navigate('/host/WINTER')}
              className="font-display font-extrabold text-deep-burgundy underline hover:text-festive-red"
            >
              /host/WINTER →
            </button>
          </div>
        </section>
      </div>
    </FestiveShell>
  );
};
