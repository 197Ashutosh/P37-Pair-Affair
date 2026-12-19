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
  const [camMsg, setCamMsg] = useState<string>('Point at a player QR or enter their 4-digit PIN.');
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
          setCamMsg('Camera unavailable — enter the 4-digit PIN below!');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCamMsg('Camera live! Point at a QR or type the 4-digit PIN.');
      } catch {
        setCamMsg('Camera blocked — enter the 4-digit PIN below!');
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
          className="fixed inset-0 z-[60] bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 330, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="game-panel w-full max-w-md rounded-3xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-lg text-[#2D241E]">
                <Camera className="w-5 h-5 text-[#FF6B5A]" /> {title}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl bg-[#FFF3D4] border-2 border-[#4A2C18]"
                aria-label="Close scanner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTab('scan')}
                className={`game-btn py-2 rounded-xl text-xs uppercase inline-flex items-center justify-center gap-1.5 ${
                  tab === 'scan' ? 'bg-[#2EC4C6]' : 'bg-[#FFF3D4]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" /> Scan QR
              </button>
              <button
                type="button"
                onClick={() => setTab('myqr')}
                className={`game-btn py-2 rounded-xl text-xs uppercase inline-flex items-center justify-center gap-1.5 ${
                  tab === 'myqr' ? 'bg-[#FFD166]' : 'bg-[#FFF3D4]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> My QR / PIN
              </button>
            </div>

            {tab === 'scan' ? (
              <div className="space-y-2.5">
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#2D241E] border-[3px] border-[#4A2C18]">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute inset-6 border-2 border-dashed border-[#FFD166] rounded-xl pointer-events-none" />
                </div>
                <p className="text-[11px] font-bold text-[#6E5542] text-center">{camMsg}</p>

                <form onSubmit={handleSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.toUpperCase())}
                    placeholder="4-digit PIN"
                    className="game-input flex-1 min-w-0 rounded-xl px-3 py-2.5 font-mono text-sm tracking-widest text-center"
                  />
                  <button
                    type="submit"
                    className="game-btn px-4 py-2.5 rounded-xl bg-[#52C44D] text-white text-xs uppercase inline-flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Go
                  </button>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-4 flex flex-col items-center gap-3">
                <div className="bg-white p-2.5 rounded-2xl border-[3px] border-[#4A2C18]">
                  <QRCodeSVG value={myQrPayload} size={140} />
                </div>
                <div className="text-center">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#7A4B2A]">
                    Your 4-Digit Signal PIN
                  </span>
                  <p className="font-mono font-extrabold text-3xl tracking-[0.2em] text-[#2D241E]">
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
