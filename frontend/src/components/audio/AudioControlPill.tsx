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
    <div className={`relative inline-flex items-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => {
          toggleMute();
          setOpen((v) => !v);
        }}
        title={muted ? 'Unmute game audio' : 'Mute game audio'}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-black/35 border border-white/15 text-[#F8F1E5] hover:border-[#F4A261]/70 transition-colors"
      >
        {muted ? <VolumeX className="w-3.5 h-3.5 opacity-70" /> : <Volume2 className="w-3.5 h-3.5 text-[#F4A261]" />}
      </button>

      {open && (
        <div
          className="absolute right-0 top-10 z-50 rounded-xl bg-[#161B28]/95 border border-white/15 px-3 py-2 shadow-xl flex items-center gap-2 min-w-[140px]"
          onMouseLeave={() => setOpen(false)}
        >
          <span className="text-[10px] font-mono text-[#C5BBA8]">{volume}%</span>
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
            className="w-20 accent-[#F4A261] cursor-pointer"
          />
        </div>
      )}
    </div>
  );
};
