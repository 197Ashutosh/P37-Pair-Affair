import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';

export const AudioControlPill: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(Math.round(soundEngine.getVolume() * 100));

  const toggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
    if (!next) soundEngine.playTap();
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => {
          toggleMute();
          setOpen((v) => !v);
        }}
        title={muted ? 'Unmute audio' : 'Mute audio'}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className="game-btn inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFFCF4] text-[#2D241E]"
      >
        {muted ? <VolumeX className="w-3.5 h-3.5 text-[#7A4B2A]" /> : <Volume2 className="w-3.5 h-3.5 text-[#FF6B5A]" />}
      </button>

      {open && (
        <div
          className="game-panel absolute right-0 top-10 z-50 rounded-xl px-3 py-2 flex items-center gap-2 min-w-[138px]"
          onMouseLeave={() => setOpen(false)}
        >
          <span className="text-[10px] font-mono font-bold text-[#7A4B2A]">{volume}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            aria-label="Audio Volume"
            onChange={(e) => {
              const val = Number(e.target.value);
              setVolume(val);
              soundEngine.setVolume(val / 100);
              if (val > 0 && muted) {
                soundEngine.setMuted(false);
                setMuted(false);
              }
            }}
            className="w-20 accent-[#FF6B5A] cursor-pointer"
          />
        </div>
      )}
    </div>
  );
};
