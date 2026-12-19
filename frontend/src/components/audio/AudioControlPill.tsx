import React, { useState } from 'react';
import { Music2, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';

export const AudioControlPill: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [open, setOpen] = useState(false);
  const [musicVol, setMusicVol] = useState(Math.round(soundEngine.getMusicVolume() * 100));
  const [sfxVol, setSfxVol] = useState(Math.round(soundEngine.getSfxVolume() * 100));

  const toggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
    if (!next) {
      soundEngine.playTap();
      soundEngine.startAmbient('urban');
    }
  };

  return (
    <div className={`relative inline-flex items-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => {
          soundEngine.unlock();
          setOpen((v) => !v);
        }}
        aria-label="Audio Mixer"
        title="Music & SFX Controls"
        className="urban-pill inline-flex h-8 w-8 items-center justify-center rounded-full hover:border-[#EE7B30] transition-colors"
      >
        {muted ? <VolumeX className="w-3.5 h-3.5 opacity-60" /> : <Volume2 className="w-3.5 h-3.5 text-[#E8B84B]" />}
      </button>

      {open && (
        <div
          className="urban-sheet fixed right-4 top-14 z-[95] rounded-2xl p-3.5 w-52 space-y-2.5"
          onMouseLeave={() => setOpen(false)}
        >
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-xs uppercase tracking-wider text-[#231D1A] inline-flex items-center gap-1">
              <Music2 className="w-3.5 h-3.5 text-[#EE7B30]" /> Audio Mix
            </span>
            <button
              type="button"
              onClick={toggleMute}
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                muted ? 'bg-[#E0534A] text-white' : 'bg-[#208B64] text-white'
              }`}
            >
              {muted ? 'MUTED' : 'ON'}
            </button>
          </div>

          <label className="block space-y-1 text-[10px] font-mono font-bold text-[#6B5E51]">
            <span className="flex justify-between"><span>Music</span><span>{musicVol}%</span></span>
            <input
              type="range"
              min={0}
              max={100}
              value={musicVol}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMusicVol(v);
                soundEngine.setMusicVolume(v / 100);
                if (v > 0 && muted) { soundEngine.setMuted(false); setMuted(false); }
              }}
              className="w-full accent-[#EE7B30]"
            />
          </label>

          <label className="block space-y-1 text-[10px] font-mono font-bold text-[#6B5E51]">
            <span className="flex justify-between"><span>SFX</span><span>{sfxVol}%</span></span>
            <input
              type="range"
              min={0}
              max={100}
              value={sfxVol}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSfxVol(v);
                soundEngine.setSfxVolume(v / 100);
                if (v > 0 && muted) { soundEngine.setMuted(false); setMuted(false); }
              }}
              className="w-full accent-[#2FA6A8]"
            />
          </label>
        </div>
      )}
    </div>
  );
};
