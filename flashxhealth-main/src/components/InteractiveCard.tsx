'use client';

import React, { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { RefreshCw, Smartphone, PhoneCall } from 'lucide-react';
import { CardFinish, BloodGroup } from '@/lib/types';
import { formatCardUniqueId, getCardEmergencyUrl } from '@/lib/nfcUtils';

// Finish theme accents matching the brand logo palette (Red Cross #E52538 / Blue Bolt & Waves #1665C1)
export const FINISH_ACCENTS = {
  obsidian: {
    headerBg: 'bg-[#0f172a]',
    redBox: 'bg-gradient-to-br from-[#E52538] to-[#C01526]',
    badgeColor: 'text-[#1E75D8]',
    backPill: 'bg-[#E52538]',
  },
  ruby: {
    headerBg: 'bg-[#18181b]',
    redBox: 'bg-gradient-to-br from-[#E52538] to-[#990D1C]',
    badgeColor: 'text-[#38BDF8]',
    backPill: 'bg-[#E52538]',
  },
  frost: {
    headerBg: 'bg-[#0e273c]',
    redBox: 'bg-gradient-to-br from-[#E52538] to-[#C01526]',
    badgeColor: 'text-[#38BDF8]',
    backPill: 'bg-[#E52538]',
  },
  gold: {
    headerBg: 'bg-[#1a2538]',
    redBox: 'bg-gradient-to-br from-[#E52538] to-[#990D1C]',
    badgeColor: 'text-amber-300',
    backPill: 'bg-[#E52538]',
  },
};

export interface CardFaceProps {
  cardholderName?: string;
  bloodGroup?: BloodGroup;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyPhone?: string;
  cardUid?: string;
  shortId?: string;
  cardId?: string;
  shortUrl?: string;
  finish?: CardFinish;
  className?: string;
  style?: React.CSSProperties;
  isPrint?: boolean;
}

/**
 * Exact Front Face of the FlashXHealth Card
 */
export function CardFront({
  cardholderName = 'Rahul Kumar',
  bloodGroup = 'O+',
  finish = 'obsidian',
  shortId,
  cardId,
  cardUid,
  shortUrl,
  className = '',
  style,
  isPrint = false,
}: CardFaceProps) {
  const accents = FINISH_ACCENTS[finish] || FINISH_ACCENTS.obsidian;
  const displayId = cardId || shortId || cardUid || 'a8pi14d7b5qs1cyzx3niacil';
  const finalShortUrl = shortUrl || getCardEmergencyUrl(displayId);

  return (
    <div
      className={`border border-slate-300/90 bg-white text-slate-900 flex flex-col justify-between overflow-hidden shadow-xl ${className}`}
      style={{ fontFamily: "var(--font-plus-jakarta), 'Plus Jakarta Sans', sans-serif", ...style }}
    >
      {/* Top Bar: Brand Logo + Capsule Header with Bold NFC Indicator */}
      <div className="flex items-center gap-2 sm:gap-2.5 w-full">
        {/* Brand Logo */}
        <div className="w-8 h-8 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src="/logo.png" 
            alt="FlashXHealth Brand Logo" 
            className="w-full h-full object-contain filter drop-shadow-xs" 
          />
        </div>

        {/* Capsule Header with Bold NFC Contactless Indicator */}
        <div className={`flex-1 min-w-0 ${accents.headerBg} text-white px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl flex items-center justify-between shadow-xs`}>
          <div className="flex items-center gap-1 sm:gap-1.5 truncate">
            <span className="font-extrabold text-[11px] sm:text-xs tracking-tight text-white leading-none">
              Flash<span className="text-[#E52538]">X</span>Health
            </span>
            <span className="text-[9px] sm:text-[10px] text-slate-300 font-medium hidden xs:inline truncate">
              Emergency ID
            </span>
          </div>

          {/* Contactless NFC Badge */}
          <div className="flex items-center gap-1 bg-white/15 hover:bg-white/20 px-1.5 sm:px-2 py-0.5 rounded-full border border-white/20 text-white shrink-0">
            <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#38BDF8] animate-pulse shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M8.5 10a4 4 0 0 1 0 4" />
              <path d="M12 7a8 8 0 0 1 0 10" />
              <path d="M15.5 4a12 12 0 0 1 0 16" />
            </svg>
            <span className="text-[8px] sm:text-[9.5px] font-black tracking-wider text-white">
              TAP PHONE
            </span>
          </div>
        </div>
      </div>

      {/* Main Body: Left Emergency Red Vitals Box + Right Scannable QR Code */}
      <div className="flex items-stretch gap-2 sm:gap-2.5 flex-1 mt-2 sm:mt-2.5 min-h-0 w-full">
        {/* Left Section: Vibrant Emergency Red Box */}
        <div className={`flex-1 min-w-0 ${accents.redBox} rounded-xl p-2.5 sm:p-3 text-white flex flex-col justify-between shadow-md relative overflow-hidden`}>
          <div>
            {/* Cardholder Name */}
            <div className="font-extrabold text-xs sm:text-base leading-tight tracking-tight text-white drop-shadow-xs truncate uppercase">
              {cardholderName}
            </div>

            {/* Blood Group Section */}
            <div className="mt-1 sm:mt-1.5">
              <div className="text-[8px] sm:text-[9.5px] font-bold text-white/90 uppercase tracking-widest leading-none">
                BLOOD GROUP:
              </div>
              <div className="text-2xl sm:text-4xl font-black text-white leading-none tracking-tight my-0.5 sm:my-1 drop-shadow-sm">
                {bloodGroup}
              </div>
            </div>
          </div>

          {/* NFC Tap Banner inside vitals */}
          <div className="pt-1 border-t border-white/30 flex items-center justify-between gap-1 text-[7.5px] sm:text-[9px] font-bold text-white/95 truncate">
            <span className="flex items-center gap-1 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
              <span className="truncate">NFC TOUCH ACTIVATED</span>
            </span>
          </div>
        </div>

        {/* Right Section: Scannable QR Code */}
        <div className={`flex flex-col items-center justify-between text-center py-0.5 shrink-0 ${isPrint ? 'w-[145px]' : 'w-[115px] sm:w-[145px]'}`}>
          {/* Header Instruction */}
          <div className="text-[8.5px] sm:text-[10px] font-black text-[#E52538] uppercase tracking-wider leading-tight">
            SCAN CAMERA
          </div>

          {/* Scannable Vector QR Code linking directly to live emergency page */}
          <a
            href={`/p/${displayId}`}
            onClick={(e) => e.stopPropagation()}
            title="Scan QR code with phone camera or click to open live emergency profile"
            className="p-1 sm:p-1.5 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center justify-center hover:border-[#E52538] hover:ring-2 hover:ring-[#E52538]/20 transition-all cursor-pointer group/qr"
          >
            <QRCodeSVG
              value={finalShortUrl}
              size={isPrint ? 120 : 108}
              className={isPrint ? 'w-[116px] h-[116px]' : 'w-[92px] h-[92px] sm:w-[116px] sm:h-[116px] transition-transform duration-200 group-hover/qr:scale-105'}
              level="H"
              includeMargin={false}
            />
          </a>

          {/* Tap / Scan prompt */}
          <div className="flex items-center justify-center gap-0.5 text-[7.5px] sm:text-[8.5px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-full w-full truncate">
            <svg className="w-2.5 h-2.5 text-[#1665C1] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M8.5 10a4 4 0 0 1 0 4" />
              <path d="M12 7a8 8 0 0 1 0 10" />
            </svg>
            <span className="truncate">OR TAP PHONE</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Exact Back Face of the FlashXHealth Card
 */
export function CardBack({
  emergencyContactName = 'Ramesh Kumar',
  emergencyContactRelation = 'Father',
  emergencyPhone = '+91 98588 35789',
  finish = 'obsidian',
  shortId,
  cardId,
  cardUid,
  className = '',
  style,
  isPrint = false,
}: CardFaceProps) {
  const accents = FINISH_ACCENTS[finish] || FINISH_ACCENTS.obsidian;
  const cleanRelation = emergencyContactRelation && emergencyContactRelation.toLowerCase() !== 'next of kin' ? emergencyContactRelation : '';

  return (
    <div
      className={`border border-slate-300/90 bg-white text-slate-900 flex flex-col justify-between overflow-hidden shadow-xl ${className}`}
      style={{ fontFamily: "var(--font-plus-jakarta), 'Plus Jakarta Sans', sans-serif", ...style }}
    >
      {/* Back Top Header: Red Pill Banner + FlashXHealth Logo */}
      <div className="flex items-center justify-between gap-2 w-full">
        {/* Red Pill Banner */}
        <div className={`${accents.backPill} text-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg shadow-xs inline-flex items-center gap-1`}>
          <span className="font-black text-[10px] sm:text-xs tracking-wide uppercase">
            EMERGENCY
          </span>
          <span className="font-medium text-[10px] sm:text-xs hidden xs:inline">
            Contact Card
          </span>
        </div>

        {/* FlashXHealth Brand Logo (Significantly Enlarged) */}
        <div className={`shrink-0 flex items-center justify-center p-0.5 ${isPrint ? 'w-20 h-20' : 'w-14 h-14 sm:w-20 sm:h-20'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src="/logo.png" 
            alt="FlashXHealth Logo" 
            className="w-full h-full object-contain filter drop-shadow-sm hover:scale-105 transition-transform" 
          />
        </div>
      </div>

      {/* Back Main Content: Emergency Contact Details */}
      <div className="space-y-1 sm:space-y-1.5 my-auto px-0.5 w-full">
        {/* Emergency Contact Name */}
        <div>
          <div className="text-[7.5px] sm:text-[9px] font-black text-[#E52538] uppercase tracking-wider">
            EMERGENCY CONTACT:
          </div>
          <div className="text-xs sm:text-base font-extrabold text-slate-900 leading-snug tracking-tight truncate uppercase">
            {emergencyContactName} {cleanRelation ? `(${cleanRelation})` : ''}
          </div>
        </div>

        {/* Emergency Contact Phone */}
        <div>
          <div className="text-[7.5px] sm:text-[9px] font-black text-[#E52538] uppercase tracking-wider">
            EMERGENCY PHONE NUMBER:
          </div>
          <div className="text-base sm:text-2xl font-black text-slate-900 tracking-wider leading-none my-0.5 truncate font-mono">
            {emergencyPhone}
          </div>
        </div>

        {/* Divider Line */}
        <div className="w-full border-t border-[#E52538]/25 pt-0.5" />
      </div>

      {/* Back Footer: Helplines + ID & NFC Badge */}
      <div className="flex items-end justify-between gap-1.5 border-t border-slate-100 pt-1 w-full">
        {/* Left Side: Ambulance 108 & Emergency 112 */}
        <div className="space-y-0.5">
          <div className="text-[7px] sm:text-[8px] text-slate-500 font-bold hidden xs:block">
            In emergency: call number above or national SOS
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs font-black text-slate-900">
            <div className="flex items-center gap-0.5">
              <PhoneCall className="w-3 h-3 text-[#E52538]" />
              <span className="font-extrabold">108</span>
              <span className="text-[7.5px] sm:text-[9px] text-[#E52538] font-bold hidden xs:inline">Ambulance</span>
            </div>
            <div className="flex items-center gap-0.5">
              <PhoneCall className="w-3 h-3 text-[#E52538]" />
              <span className="font-extrabold">112</span>
              <span className="text-[7.5px] sm:text-[9px] text-[#E52538] font-bold hidden xs:inline">Emergency</span>
            </div>
          </div>
        </div>

        {/* Right Side: NFC Badge + Brand Domain */}
        <div className="text-right flex flex-col items-end justify-center">
          <div className="inline-flex items-center gap-0.5 bg-blue-50 border border-blue-200 text-[#1665C1] px-1.5 py-0.5 rounded-full font-bold text-[7.5px] sm:text-[8.5px]">
            <svg className="w-2.5 h-2.5 text-[#1665C1] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M8.5 10a4 4 0 0 1 0 4" />
              <path d="M12 7a8 8 0 0 1 0 10" />
            </svg>
            <span>NFC ENABLED</span>
          </div>
          <div className="text-[7.5px] sm:text-[8.5px] font-extrabold text-slate-600 leading-tight mt-1">
            flashxhealth.com
          </div>
        </div>
      </div>
    </div>
  );
}

export interface InteractiveCardProps extends CardFaceProps {
  interactive?: boolean;
  onTapPhone?: () => void;
  scale?: number;
}

export default function InteractiveCard({
  interactive = true,
  onTapPhone,
  scale = 1,
  ...cardProps
}: InteractiveCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    if (e.pointerType === 'touch') return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotX = -((y - centerY) / centerY) * 8;
    const rotY = ((x - centerX) / centerX) * 10;
    setRotateX(rotX);
    setRotateY(rotY);
  };

  const handlePointerLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-full px-2 sm:px-0">
      {/* 3D Card Container - Mobile-first responsive ID-1 CR80 credit card proportions */}
      <div
        className="perspective-1000 select-none cursor-pointer w-full flex justify-center"
        style={{ transform: `scale(${scale})`, transformOrigin: 'center center', fontFamily: "var(--font-plus-jakarta), 'Plus Jakarta Sans', sans-serif" }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div
          ref={cardRef}
          className="relative w-full max-w-[325px] sm:max-w-[445px] aspect-[1.59/1] rounded-2xl sm:rounded-3xl transition-transform duration-500 transform-style-3d shadow-[0_16px_36px_rgba(0,0,0,0.14),0_4px_12px_rgba(0,0,0,0.06)]"
          style={{
            aspectRatio: '1.59 / 1',
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY + (isFlipped ? 180 : 0)}deg)`,
            transition: interactive ? 'transform 0.15s ease-out' : 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
            fontFamily: "var(--font-plus-jakarta), 'Plus Jakarta Sans', sans-serif",
          }}
        >
          {/* FRONT SIDE */}
          <CardFront
            {...cardProps}
            className="absolute inset-0 w-full h-full rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 backface-hidden"
          />

          {/* BACK SIDE */}
          <CardBack
            {...cardProps}
            className="absolute inset-0 w-full h-full rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 rotate-y-180 backface-hidden"
          />
        </div>
      </div>

      {/* Action Controls below card */}
      {interactive && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-3.5 sm:mt-4 w-full max-w-[325px] sm:max-w-[430px]">
          <button
            onClick={() => setIsFlipped(!isFlipped)}
            className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-800 hover:border-[#1665c1] shadow-xs active:scale-95 transition-all cursor-pointer min-h-[40px]"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#1665c1]" />
            <span>Flip Card ({isFlipped ? 'Front' : 'Back'})</span>
          </button>

          {onTapPhone && (
            <button
              onClick={onTapPhone}
              className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#E52538] hover:bg-[#C01526] text-white text-xs font-bold shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer min-h-[40px]"
            >
              <Smartphone className="w-3.5 h-3.5 animate-pulse" />
              <span>Simulate NFC Tap</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
