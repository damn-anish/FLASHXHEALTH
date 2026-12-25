'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Radio, X, Smartphone, CheckCircle2, ShieldAlert, ArrowRight, Sparkles, ExternalLink } from 'lucide-react';
import { BloodGroup } from '@/lib/types';

interface TapSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  shortId?: string;
  userName?: string;
  patientName?: string;
  bloodGroup?: BloodGroup;
}

export default function TapSimulatorModal({
  isOpen,
  onClose,
  shortId = 'a8f9x2',
  userName,
  patientName = 'Alexander J. Vance',
  bloodGroup = 'O+',
}: TapSimulatorModalProps) {
  const router = useRouter();
  const cardholderName = userName || patientName;
  const [step, setStep] = useState<'tapping' | 'detected' | 'ready'>('tapping');

  useEffect(() => {
    if (isOpen) {
      setStep('tapping');
      const timer1 = setTimeout(() => setStep('detected'), 1200);
      const timer2 = setTimeout(() => setStep('ready'), 2400);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const targetUrl = `/p/${shortId}`;

  const handleOpenProfile = () => {
    onClose();
    router.push(targetUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-[340px] sm:max-w-md rounded-3xl bg-[#090e1b] border border-white/10 p-5 sm:p-6 shadow-2xl shadow-emerald-500/10 overflow-hidden text-center">
        
        {/* Ambient background glow */}
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Close button with 44px tap target */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
          aria-label="Close NFC Simulation"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300 mb-4">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          NFC Reader Simulation
        </div>

        {/* Animation Visual Area */}
        <div className="relative my-6 h-48 flex items-center justify-center">
          {/* Animated Wave Rings */}
          <div className="absolute w-32 h-32 rounded-full border border-emerald-500/20 animate-ping opacity-40" />
          <div className="absolute w-44 h-44 rounded-full border border-cyan-500/15 animate-ping opacity-20 [animation-delay:400ms]" />

          {/* Smartphone Simulator Mockup */}
          <div className="relative z-10 w-28 h-44 rounded-[28px] bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-white/20 p-2 flex flex-col justify-between shadow-2xl animate-float">
            {/* Phone Speaker & Camera Notch */}
            <div className="w-10 h-1.5 bg-black/60 rounded-full mx-auto" />

            {/* Phone Screen Notification */}
            <div className="my-auto">
              {step === 'tapping' && (
                <div className="flex flex-col items-center space-y-1">
                  <Radio className="w-8 h-8 text-cyan-400 animate-pulse" />
                  <span className="text-[9px] font-mono text-cyan-200">Scanning NFC...</span>
                </div>
              )}

              {step === 'detected' && (
                <div className="flex flex-col items-center space-y-1 animate-in zoom-in-50 duration-200">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  <span className="text-[9px] font-mono text-emerald-200 font-bold">NTAG213 Read!</span>
                </div>
              )}

              {step === 'ready' && (
                <div className="p-1.5 rounded-xl bg-slate-900/90 border border-emerald-500/40 text-left animate-in fade-in duration-300 shadow-lg">
                  <div className="flex items-center gap-1 text-[8px] font-bold text-rose-400">
                    <ShieldAlert className="w-2.5 h-2.5" />
                    <span>EMERGENCY ID</span>
                  </div>
                  <div className="text-[10px] font-bold text-white truncate">{cardholderName}</div>
                  <div className="text-[8px] text-emerald-400 font-mono">Blood: {bloodGroup}</div>
                </div>
              )}
            </div>

            {/* Phone Home Bar */}
            <div className="w-8 h-1 bg-white/30 rounded-full mx-auto" />
          </div>
        </div>

        {/* State Information */}
        <div className="space-y-2 mb-6">
          <h3 className="text-lg font-bold text-white">
            {step === 'tapping' && 'Hold phone near NFC tag...'}
            {step === 'detected' && 'Parsing 144-Byte NDEF Payload...'}
            {step === 'ready' && 'Emergency Profile Ready!'}
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed font-mono">
            {step === 'ready' ? (
              <span className="text-emerald-400">
                Payload: https://flashxhealth.com{targetUrl} (29 Bytes • Valid NTAG213)
              </span>
            ) : (
              'Simulating ISO 14443 Type A contactless read at 13.56 MHz frequency.'
            )}
          </p>
        </div>

        {/* Action Button */}
        <button
          onClick={handleOpenProfile}
          className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/25 hover:shadow-emerald-400/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 group"
        >
          <span>View Emergency Profile</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
