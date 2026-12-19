import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, KeyRound, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { soundEngine } from '../../services/soundEngine';

interface PersistentQRScannerProps {
  open: boolean;
  onClose: () => void;
  myQrPayload: string;
  myPin: string;
  onSubmitCode: (code: string) => void;
  title?: string;
}

/**
 * Reuses a single camera MediaStream safely while open and provides
 * instant switching between "Scan Partner" and "My Dynamic QR + PIN".
 */
export const PersistentQRScanner: React.FC<PersistentQRScannerProps> = ({
  open,
  onClose,
  myQrPayload,
  myPin,
  onSubmitCode,
  title = 'Scanning Station',
}) => {
  const [tab, setTab] = useState<'scan' | 'myqr'>('scan');
  const [pinInput, setPinInput] = useState('');
  const [camMsg, setCamMsg] = useState<string>('Align a player QR inside the frame or enter their 4-digit PIN.');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open || tab !== 'scan') {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCamMsg('Camera preview unavailable on this device — use the 4-digit PIN box below.');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCamMsg('Camera live. Point at a QR code or type the 4-digit PIN below.');
      } catch {
        setCamMsg('Camera permission blocked — enter the 4-digit PIN directly below.');
      }
    };
    void start();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, tab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim().toUpperCase();
    if (!cleaned) return;
    soundEngine.playScan();
    onSubmitCode(cleaned);
    setPinInput('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 330, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#161E2C] border border-[#F4A261]/35 p-4 space-y-3 shadow-2xl text-[#F8F1E5]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <Camera className="w-4 h-4 text-[#F4A261]" /> {title}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-white/5 border border-white/15 hover:bg-white/15"
                aria-label="Close scanner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-black/35 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setTab('scan')}
                className={`py-2 rounded-lg text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'scan' ? 'bg-[#4CC9D6] text-[#0E1726]' : 'text-[#C5BBA8]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" /> Scan QR
              </button>
              <button
                type="button"
                onClick={() => setTab('myqr')}
                className={`py-2 rounded-lg text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'myqr' ? 'bg-[#F4A261] text-[#0E1726]' : 'text-[#C5BBA8]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> My QR / PIN
              </button>
            </div>

            {tab === 'scan' ? (
              <div className="space-y-2.5">
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#0A0F18] border border-[#4CC9D6]/35">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-85" />
                  <div className="absolute inset-6 border-2 border-dashed border-[#F4A261]/75 rounded-xl pointer-events-none" />
                  <motion.div
                    animate={{ y: ['15%', '82%', '15%'] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-x-8 top-0 h-[2px] bg-[#4CC9D6] shadow-[0_0_12px_#4CC9D6] pointer-events-none"
                  />
                </div>
                <p className="text-[11px] font-mono text-[#C5BBA8] text-center">{camMsg}</p>

                <form onSubmit={handleSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.toUpperCase())}
                    placeholder="4-digit PIN or code"
                    className="flex-1 min-w-0 bg-black/40 border border-white/20 rounded-xl px-3 py-2.5 font-mono font-bold text-sm tracking-widest text-white placeholder:text-white/35 focus:outline-none focus:border-[#4CC9D6]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#4CC9D6] text-[#0E1726] font-display font-bold text-xs uppercase inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Verify
                  </button>
                </form>
              </div>
            ) : (
              <div className="bg-black/30 border border-white/10 rounded-2xl p-4 flex flex-col items-center gap-3">
                <div className="bg-white p-2.5 rounded-2xl shadow-lg">
                  <QRCodeSVG value={myQrPayload} size={140} />
                </div>
                <div className="text-center">
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#F4A261]">
                    4-Digit Signal PIN
                  </span>
                  <p className="font-mono font-extrabold text-3xl tracking-[0.22em] text-[#FFF8EB]">
                    {myPin}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
