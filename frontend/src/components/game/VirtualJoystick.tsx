import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  inputRef: React.MutableRefObject<{ x: number; y: number }>;
  size?: number;
}

/** Smooth touch & pointer virtual thumbstick writing straight to a ref (zero React re-renders per frame!). */
export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ inputRef, size = 104 }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeIdRef = useRef<number | null>(null);
  const maxR = size * 0.36;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    inputRef.current = { x: dx / maxR, y: dy / maxR };
  };

  const reset = () => {
    activeIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    inputRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        activeIdRef.current = e.pointerId;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activeIdRef.current === e.pointerId) reset();
      }}
      onPointerCancel={reset}
      style={{ width: size, height: size }}
      aria-label="Movement Joystick"
      className="relative rounded-full bg-[#FFFCF4]/65 border-[3px] border-[#593822]/75 shadow-toy flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <div className="w-2/3 h-2/3 rounded-full border-2 border-dashed border-[#7A4B2A]/35 pointer-events-none" />
      <div
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
        className="absolute w-11 h-11 rounded-full bg-[#FF9A3C] border-[3px] border-[#4A2C18] shadow-[0_3px_0_#4A2C18] pointer-events-none"
      />
    </div>
  );
};
