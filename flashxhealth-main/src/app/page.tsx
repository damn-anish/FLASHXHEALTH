'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  HeartPulse, 
  ShieldAlert, 
  Smartphone, 
  QrCode, 
  Zap, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  Phone, 
  MapPin, 
  Users, 
  Bike, 
  AlertCircle, 
  Heart, 
  Activity, 
  Clock, 
  Lock, 
  Globe, 
  Award,
  ChevronRight,
  Radio,
  FileText,
  Key,
  FolderLock,
  BatteryCharging,
  Droplet,
  PlayCircle,
  Folder,
  CreditCard
} from 'lucide-react';
import InteractiveCard from '@/components/InteractiveCard';
import TapSimulatorModal from '@/components/TapSimulatorModal';
import { CardFinish, BloodGroup } from '@/lib/types';
import { CARD_PRODUCTS } from '@/lib/mockData';

export default function HomePage() {
  const [selectedFinish, setSelectedFinish] = useState<CardFinish>('obsidian');
  const [customName, setCustomName] = useState('RAHUL KUMAR');
  const [customBlood, setCustomBlood] = useState<BloodGroup>('O+');
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);

  return (
    <div className="flex flex-col w-full bg-[#f7f9fb] pt-20">
      

      {/* ================= HERO SECTION ================= */}
      <section className="w-full bg-[#f7f9fb] pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-10 lg:pb-24 relative overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Hero Copy */}
            <div className="lg:col-span-7 flex flex-col items-start gap-5 sm:gap-6">
              <div className="inline-flex items-center gap-2 bg-[#ffdad6] text-[#93000a] px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide">
                <ShieldAlert className="w-4 h-4 text-[#E52538]" />
                <span>Critical Emergency Identity</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#191c1e] tracking-tight leading-[1.12] sm:leading-[1.08] font-heading">
                When You Cannot Speak, <br className="hidden sm:inline" />
                <span className="text-[#E52538]">This Card Speaks For You.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#45464d] max-w-xl leading-relaxed">
                In a sudden highway crash, cardiac collapse, or severe reaction, first responders have <strong>zero verified information</strong> about your blood group, lethal drug allergies, or who to call. FlashXHealth unlocks your vital clinical profile in under 2 seconds with a single phone tap.
              </p>

              {/* CTA Controls */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto pt-2">
                <Link
                  href="/store"
                  className="inline-flex items-center justify-center gap-3 bg-[#000000] text-white px-6 sm:px-7 py-3.5 sm:py-4 rounded-xl text-sm font-bold shadow-xl hover:bg-[#333333] transition-all min-h-[48px]"
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E52538] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E52538]"></span>
                  </span>
                  <span>Protect Yourself &amp; Family — Get Card</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  onClick={() => window.location.href = 'https://flashxhealth.com/p/a8pi14d7b5qs1cyzx3niacil'}
                  className="inline-flex items-center justify-center gap-2 bg-[#f2f4f6] text-[#191c1e] px-5 sm:px-6 py-3.5 sm:py-4 rounded-xl text-sm font-bold hover:bg-[#e6e8ea] transition-all min-h-[48px]"
                >
                  <PlayCircle className="w-5 h-5 text-[#006591]" />
                  <span>See Contactless Tap Simulation</span>
                </button>
              </div>

              {/* Verified Technical Standards */}
              <div className="w-full pt-5 sm:pt-6 mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 border-t border-[#e0e3e5]">
                <div className="flex flex-col">
                  <span className="text-lg sm:text-2xl font-bold text-[#191c1e] font-heading">ISO 14443A</span>
                  <span className="text-[11px] sm:text-xs text-[#45464d] font-medium">Standard NFC Protocol</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg sm:text-2xl font-bold text-[#E52538] font-heading">&lt; 2 Sec</span>
                  <span className="text-[11px] sm:text-xs text-[#45464d] font-medium">Rapid Emergency Access</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg sm:text-2xl font-bold text-[#006591] font-heading">Zero Apps</span>
                  <span className="text-[11px] sm:text-xs text-[#45464d] font-medium">Required for Responders</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg sm:text-2xl font-bold text-[#191c1e] font-heading">Encrypted</span>
                  <span className="text-[11px] sm:text-xs text-[#45464d] font-medium">PIN-Guarded Health Vault</span>
                </div>
              </div>
            </div>

            {/* Right Hero Visual: 3D Interactive Card + Overlaid Paramedic Triage HUD */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center w-full mt-6 lg:mt-0">
              <div className="w-full max-w-[340px] xs:max-w-[360px] sm:max-w-[440px] space-y-4">
                
                {/* 3D Physical Card */}
                <div className="flex justify-center w-full">
                  <InteractiveCard
                    cardholderName={customName}
                    bloodGroup={customBlood}
                    finish={selectedFinish}
                    shortId="a8pi14d7b5qs1cyzx3niacil"
                    onTapPhone={() => window.location.href = 'https://flashxhealth.com/p/a8pi14d7b5qs1cyzx3niacil'}
                  />
                </div>

                {/* Overlaid Real-Time Paramedic Triage UI */}
                <div className="bg-[#ffffff] text-[#191c1e] rounded-2xl p-4 sm:p-5 shadow-xl border border-[#e0e3e5] space-y-3 sm:space-y-4 w-full">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex p-1.5 rounded-md bg-[#E52538] text-white">
                        <HeartPulse className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-[9px] sm:text-[10px] font-bold text-[#E52538] uppercase tracking-wider font-mono">CRITICAL TRIAGE HUD</div>
                        <div className="text-sm sm:text-base font-extrabold text-[#191c1e] leading-none font-heading">{customName}</div>
                      </div>
                    </div>
                    <div className="bg-[#000000] text-white px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold font-mono">
                      O POSITIVE (O+)
                    </div>
                  </div>

                  {/* Severe Allergy Alert */}
                  <div className="flex items-center gap-2.5 sm:gap-3 bg-[#ffdad6] text-[#93000a] p-2.5 sm:p-3 rounded-xl text-xs">
                    <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-[#E52538] shrink-0" />
                    <div>
                      <div className="font-bold uppercase text-[#E52538] text-[9px] sm:text-[10px]">LETHAL DRUG ALLERGY</div>
                      <div className="font-bold text-xs sm:text-sm">PENICILLIN • CEPHALOSPORINS</div>
                    </div>
                  </div>

                  {/* Vitals Telemetry */}
                  <div className="space-y-1.5 sm:space-y-2 bg-[#f2f4f6] p-2.5 sm:p-3 rounded-xl text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#45464d] font-medium">Critical Condition</span>
                      <span className="text-[#191c1e] font-bold">Type 1 Diabetes Mellitus</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#45464d] font-medium">Active Prescription</span>
                      <span className="text-[#191c1e] font-bold">Insulin Glargine (Lantus)</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#45464d] font-medium">Organ Donor</span>
                      <span className="text-[#006591] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Yes (Registered)
                      </span>
                    </div>
                  </div>

                  {/* 1-Click ICE Call Button */}
                  <a
                    href="tel:112"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#006591] hover:bg-[#004666] text-white py-3 px-3 sm:px-4 rounded-xl font-bold text-xs shadow-sm transition-all min-h-[44px] active:scale-95"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Dial ICE Contact: Primary Next-of-Kin</span>
                  </a>

                  <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-[#45464d] pt-0.5">
                    <span>Contactless Handshake: Active</span>
                    <span className="text-[#E52538] font-bold">NTAG213 • 144 Bytes</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 1: THE REALITY (PROBLEM BREAKDOWN) ================= */}
      <section className="w-full bg-[#f2f4f6] py-12 sm:py-16 lg:py-24" id="why-it-counts">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 space-y-10 sm:space-y-16">
          
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#E52538] font-bold mb-3">
              <Clock className="w-4 h-4" />
              <span>The Reality of Clinical Trauma</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#191c1e] tracking-tight font-heading">
              In Those Terrifying First Minutes, You Cannot Afford A Diagnostic Guess.
            </h2>
            <p className="text-lg text-[#45464d] mt-4 leading-relaxed">
              Imagine a sudden highway impact, a blackout on a solo morning run, or severe anaphylaxis while dining alone. You or your family member might be unconscious, disoriented, or physically unable to utter a single word. Paramedics arrive to find a blank slate.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            
            {/* Blindspot 1 */}
            <div className="bg-[#ffffff] rounded-2xl p-5 sm:p-8 shadow-sm flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-lg bg-[#ffdad6] text-[#E52538] flex items-center justify-center">
                  <HeartPulse className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">The Blood &amp; Allergy Void</h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Without known allergies, administering standard emergency antibiotics (like penicillin) or contraindicated pain relief triggers lethal anaphylactic shock within minutes.
                </p>
              </div>
              <div className="bg-[#eceef0] p-4 rounded-lg">
                <span className="text-[11px] text-[#E52538] font-bold block uppercase tracking-wider">Clinical Trauma Risk</span>
                <span className="text-xs text-[#191c1e] font-medium">Unidentified drug allergies severely elevate mortality risk during immediate resuscitation.</span>
              </div>
            </div>

            {/* Blindspot 2 */}
            <div className="bg-[#ffffff] rounded-2xl p-5 sm:p-8 shadow-sm flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-lg bg-[#c9e6ff] text-[#004666] flex items-center justify-center">
                  <Lock className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">The Locked Phone Barrier</h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Responders pick up modern biometric smartphones only to hit encrypted lock screens. Family contact numbers remain inaccessible while hospital admissions stall.
                </p>
              </div>
              <div className="bg-[#eceef0] p-4 rounded-lg">
                <span className="text-[11px] text-[#006591] font-bold block uppercase tracking-wider">First Responder Barrier</span>
                <span className="text-xs text-[#191c1e] font-medium">Passcode locks, biometric lockouts, dead batteries, or broken screens block phone access.</span>
              </div>
            </div>

            {/* Blindspot 3 */}
            <div className="bg-[#ffffff] rounded-2xl p-5 sm:p-8 shadow-sm flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-lg bg-[#e6e8ea] text-[#191c1e] flex items-center justify-center">
                  <FileText className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">Isolated Paper History</h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Prior cardiac stents, pacemaker calibrations, and daily anti-coagulant dosages sit in a drawer at home. Trauma surgeons operate completely blind.
                </p>
              </div>
              <div className="bg-[#eceef0] p-4 rounded-lg">
                <span className="text-[11px] text-[#191c1e] font-bold block uppercase tracking-wider">Hospital Delay</span>
                <span className="text-xs text-[#191c1e] font-medium">Emergency teams lose critical time searching for baseline clinical history and next-of-kin.</span>
              </div>
            </div>
          </div>

          {/* Comparative Benchmark Banner */}
          <div className="bg-[#000000] text-white rounded-2xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-6 sm:space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-[#39b8fd] uppercase tracking-wider">Protocol Difference</span>
                <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1 font-heading">The Golden Hour vs. Instant Access</h3>
              </div>
              <span className="text-xs bg-[#e0e3e5] text-[#191c1e] px-3.5 py-1.5 rounded-md font-bold self-start md:self-auto">
                Triage Protocol Comparison
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              {/* Without FlashXHealth */}
              <div className="bg-[#131a33] p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-[#E52538]">Without FlashXHealth</span>
                  <span className="text-xs bg-[#E52538] text-white px-2.5 py-1 rounded font-bold">Diagnostic Delay &amp; Blind Triage</span>
                </div>
                <p className="text-xs text-[#c6c6ce] leading-relaxed">
                  Unconscious patient arrives as an unknown individual. Time lost cross-matching blood and tracing family contacts through police registries.
                </p>
                <div className="w-full bg-[#3e4660] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#E52538] h-full w-[85%]"></div>
                </div>
                <span className="text-xs text-[#c6c6ce] block">Elevated risk of contraindicated pharmaceutical intervention.</span>
              </div>

              {/* With FlashXHealth */}
              <div className="bg-[#131a33] p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-[#39b8fd]">With FlashXHealth</span>
                  <span className="text-xs bg-[#39b8fd] text-[#004666] px-2.5 py-1 rounded font-extrabold">Instant Contactless Scan</span>
                </div>
                <p className="text-xs text-[#c6c6ce] leading-relaxed">
                  Paramedic taps NFC or scans QR. Patient identity, blood group, donor status, severe allergy alert, and one-click family call unlocked instantly.
                </p>
                <div className="w-full bg-[#3e4660] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#39b8fd] h-full w-[10%]"></div>
                </div>
                <span className="text-xs text-[#39b8fd] block font-bold">Zero guesswork. Immediate precision emergency therapy.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 2: 5 LIFESAVING PILLARS ================= */}
      <section className="w-full bg-[#f7f9fb] py-12 sm:py-16 lg:py-24" id="features">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 space-y-10 sm:space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-[#006591] uppercase tracking-widest">Architected for High-Stress Moments</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#191c1e] tracking-tight font-heading">
              How FlashXHealth Completely Protects You &amp; Your Family
            </h2>
            <p className="text-base text-[#45464d]">
              Engineered alongside active flight paramedics and ER trauma physicians to eliminate critical points of failure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Pillar 1 */}
            <div className="md:col-span-7 bg-[#ffffff] rounded-2xl p-5 sm:p-8 lg:p-10 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-6 sm:space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-[#E52538] text-white flex items-center justify-center">
                    <HeartPulse className="w-6 h-6" />
                  </div>
                  <span className="text-xs px-3 py-1 bg-[#eceef0] rounded-full text-[#45464d] font-bold font-mono">PILLAR 01</span>
                </div>
                <h3 className="text-2xl font-extrabold text-[#191c1e] font-heading">
                  Instant Access to Critical Vitals (Saves Crucial Time)
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  The very millisecond a bystander, nurse, or trauma surgeon taps your card, your clinical emergency profile appears on their mobile screen. They immediately view verified blood group, anaphylactic medication alerts, past bypass surgeries, and active insulin/anti-coagulant schedules.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#f2f4f6] p-4 rounded-xl text-center">
                <div className="p-3 bg-[#ffffff] rounded-lg shadow-xs">
                  <span className="text-[11px] text-[#45464d] uppercase font-bold block">Blood Group</span>
                  <span className="text-lg font-extrabold text-[#191c1e] font-mono">O Positive</span>
                </div>
                <div className="p-3 bg-[#ffffff] rounded-lg shadow-xs">
                  <span className="text-[11px] text-[#E52538] uppercase font-bold block">Lethal Allergy</span>
                  <span className="text-lg font-extrabold text-[#E52538]">Penicillin</span>
                </div>
                <div className="p-3 bg-[#ffffff] rounded-lg shadow-xs">
                  <span className="text-[11px] text-[#006591] uppercase font-bold block">Daily Regimen</span>
                  <span className="text-lg font-extrabold text-[#006591]">Metformin</span>
                </div>
              </div>
            </div>

            {/* Pillar 2 */}
            <div className="md:col-span-5 bg-[#ffffff] rounded-2xl p-5 sm:p-8 lg:p-10 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-6 sm:space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-[#006591] text-white flex items-center justify-center">
                    <Phone className="w-6 h-6" />
                  </div>
                  <span className="text-xs px-3 py-1 bg-[#eceef0] rounded-full text-[#45464d] font-bold font-mono">PILLAR 02</span>
                </div>
                <h3 className="text-2xl font-extrabold text-[#191c1e] font-heading">
                  One-Click Automated SOS Family Alert
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  No digging through encrypted iPhones. The digital emergency screen displays high-contrast direct dial buttons for designated ICE contacts, complete with pre-configured hospital GPS coordinates.
                </p>
              </div>

              <div className="bg-[#eceef0] p-4 rounded-xl flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-[#006591] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-[#45464d]">Primary Emergency Contact</div>
                  <div className="text-base font-bold text-[#191c1e]">Sarah Doe (Spouse)</div>
                </div>
              </div>
            </div>

            {/* Pillar 3 */}
            <div className="md:col-span-4 bg-[#ffffff] rounded-2xl p-5 sm:p-8 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#e6e8ea] text-[#191c1e] flex items-center justify-center">
                  <Folder className="w-6 h-6" />
                </div>
                <span className="text-xs px-3 py-1 bg-[#eceef0] rounded-full text-[#45464d] font-bold font-mono inline-block">PILLAR 03</span>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">
                  Complete Medical History In Your Wallet
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Replaces thick folders of paper files, imaging summaries, and prior cardiology diagnostics. Traveling out of state? Your complete health profile is stored in durable titanium-grade composite.
                </p>
              </div>
              <div className="text-[#006591] text-xs font-bold flex items-center gap-1">
                <span>Always updated via secure cloud</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            {/* Pillar 4 */}
            <div className="md:col-span-4 bg-[#ffffff] rounded-2xl p-5 sm:p-8 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#000000] text-white flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <span className="text-xs px-3 py-1 bg-[#eceef0] rounded-full text-[#45464d] font-bold font-mono inline-block">PILLAR 04</span>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">
                  Dual-Layer Privacy Architecture
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Total security for your peace of mind. <strong>Layer 1</strong> shows strictly emergency vitals to any rescuer. <strong>Layer 2</strong> holds full lab tests, psychiatric notes, and family history locked behind a 4-digit PIN.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#45464d]">
                <Key className="w-4 h-4 text-[#000000]" />
                <span>Zero-Knowledge AES-256 Architecture</span>
              </div>
            </div>

            {/* Pillar 5 */}
            <div className="md:col-span-4 bg-[#ffffff] rounded-2xl p-5 sm:p-8 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#c9e6ff] text-[#004666] flex items-center justify-center">
                  <Smartphone className="w-6 h-6" />
                </div>
                <span className="text-xs px-3 py-1 bg-[#eceef0] rounded-full text-[#45464d] font-bold font-mono inline-block">PILLAR 05</span>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">
                  Absolute Zero Setup For Responders
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  No specialized hospital equipment. First responders do not download an app, create an account, or remember passwords. It opens natively in Apple Safari or Google Chrome the exact second it is tapped.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#006591] font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Universal Native Browser Handshake</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 3: PHYSICAL HARDWARE SPECIFICATION ================= */}
      <section className="w-full bg-[#eceef0] py-12 sm:py-16 lg:py-24 overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Card Visual */}
            <div className="lg:col-span-6 flex justify-center w-full">
              <InteractiveCard
                cardholderName={customName}
                bloodGroup={customBlood}
                finish={selectedFinish}
                shortId="a8pi14d7b5qs1cyzx3niacil"
                scale={1}
              />
            </div>

            {/* Right Specs Breakdown */}
            <div className="lg:col-span-6 space-y-6 sm:space-y-8">
              <div className="space-y-3">
                <span className="text-xs text-[#006591] font-bold uppercase tracking-widest">Clinical-Grade Hardware</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#191c1e] tracking-tight font-heading">
                  Crafted for Real-World Trauma Conditions.
                </h2>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Your emergency pass cannot run out of battery, cannot crack in severe impacts, and cannot fail in water immersion. FlashXHealth is engineered like an impenetrable survival tool.
                </p>
              </div>

              <div className="space-y-4">
                <div className="bg-[#ffffff] p-5 rounded-xl shadow-sm border border-[#e0e3e5] flex items-start gap-4">
                  <Radio className="w-6 h-6 text-[#006591] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#191c1e]">Dual NFC + High-Contrast Dynamic QR</h3>
                    <p className="text-xs text-[#45464d] leading-relaxed">Tap natively with any smartphone, or scan the laser-etched high-density QR code even if the card surface is scuffed or wet.</p>
                  </div>
                </div>

                <div className="bg-[#ffffff] p-5 rounded-xl shadow-sm border border-[#e0e3e5] flex items-start gap-4">
                  <Zap className="w-6 h-6 text-[#E52538] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#191c1e]">Zero Batteries. No Charging Needed Forever</h3>
                    <p className="text-xs text-[#45464d] leading-relaxed">Powered via harmless near-field magnetic induction from the paramedic&apos;s phone. Stays 100% active in your wallet for up to 10+ years without maintenance.</p>
                  </div>
                </div>

                <div className="bg-[#ffffff] p-5 rounded-xl shadow-sm border border-[#e0e3e5] flex items-start gap-4">
                  <Droplet className="w-6 h-6 text-[#191c1e] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#191c1e]">IP68 Waterproof &amp; Heat Shielded</h3>
                    <p className="text-xs text-[#45464d] leading-relaxed">Hermetically sealed poly-carbonate core impervious to saltwater, washing machine cycles, and extreme heat up to 85°C.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 4: EMERGENCY MEDICINE PROTOCOLS & STANDARDS ================= */}
      <section className="w-full bg-[#f7f9fb] py-12 sm:py-16 lg:py-24" id="clinical-standards">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 space-y-10 sm:space-y-16">
          <div className="max-w-2xl">
            <span className="text-xs text-[#E52538] font-bold uppercase tracking-widest">Clinical Emergency Standards</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#191c1e] tracking-tight font-heading mt-2">
              Engineered for Real-World Field Trauma Protocols.
            </h2>
            <p className="text-base text-[#45464d] mt-2">
              FlashXHealth removes friction for emergency personnel, first responders, and emergency departments during time-critical triage situations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            
            {/* Standard 1 */}
            <div className="bg-[#f2f4f6] rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6 flex flex-col justify-between border border-[#e0e3e5]">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#E52538] text-white flex items-center justify-center">
                  <Smartphone className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">
                  Universal Browser Handshake
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  First responders never need to install an app or register an account. Tapping the NFC chip or scanning the QR code triggers the standard browser URL instantly on any modern iOS or Android device.
                </p>
              </div>
              <div className="pt-4 border-t border-[#e0e3e5]">
                <span className="text-xs font-mono font-bold text-[#E52538] block uppercase">Standard</span>
                <span className="text-xs text-[#191c1e] font-medium">NFC Forum Type 2 Tag • NDEF Compliant</span>
              </div>
            </div>

            {/* Standard 2 */}
            <div className="bg-[#f2f4f6] rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6 flex flex-col justify-between border border-[#e0e3e5]">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#006591] text-white flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">
                  Good Samaritan Alignment
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  Built to facilitate rapid emergency identification under India&apos;s Good Samaritan protections. Any bystander or paramedic can dial next-of-kin contacts with a single tap to coordinate trauma care.
                </p>
              </div>
              <div className="pt-4 border-t border-[#e0e3e5]">
                <span className="text-xs font-mono font-bold text-[#006591] block uppercase">Compliance</span>
                <span className="text-xs text-[#191c1e] font-medium">ICE SOS Coordination • Direct Calling</span>
              </div>
            </div>

            {/* Standard 3 */}
            <div className="bg-[#f2f4f6] rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6 flex flex-col justify-between border border-[#e0e3e5]">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#191c1e] text-white flex items-center justify-center">
                  <HeartPulse className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#191c1e] font-heading">
                  Trauma Priority Hierarchy
                </h3>
                <p className="text-sm text-[#45464d] leading-relaxed">
                  The digital triage screen prioritizes critical lifesaving parameters first: primary blood group, anaphylactic medication warnings, organ donor registry, and DNR resuscitation directives.
                </p>
              </div>
              <div className="pt-4 border-t border-[#e0e3e5]">
                <span className="text-xs font-mono font-bold text-[#191c1e] block uppercase">Triage Hierarchy</span>
                <span className="text-xs text-[#191c1e] font-medium">High-Contrast Emergency Vitals HUD</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 5: PRICING & FAMILY PROTECTION PACKS ================= */}
      <section className="w-full bg-[#f2f4f6] py-12 sm:py-16 lg:py-24" id="family-pricing">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 space-y-10 sm:space-y-16">
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <span className="text-xs font-bold text-[#006591] uppercase tracking-widest">One-Time Hardware • Lifetime Protection</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#191c1e] tracking-tight font-heading">
              Invest In Your Family&apos;s Unspoken Safety
            </h2>
            <p className="text-base text-[#45464d]">
              No mandatory monthly fees. Update your medications, emergency contacts, and diagnoses anytime for life at zero extra cost.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            
            {/* Solo Tier */}
            <div className="bg-[#ffffff] rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-6 sm:space-y-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <span className="text-xs text-[#45464d] uppercase font-bold">Individual Tier</span>
                  <h3 className="text-2xl font-bold text-[#191c1e] font-heading">FlashXHealth Solo</h3>
                  <p className="text-xs text-[#45464d] leading-relaxed">Ideal for commuters, solo travelers, athletes, and individuals with existing medical conditions.</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold text-[#006591]">Single Card Protection</span>
                </div>
                <ul className="space-y-3 text-xs text-[#45464d]">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>1x Custom Smart NFC Card with Photo ID</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>Lifetime Encrypted Health Cloud Storage</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>Dual NFC + High-Density Dynamic QR</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>Unlimited profile updates anytime</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/store"
                className="w-full bg-[#000000] hover:bg-[#333333] text-white py-3.5 px-4 rounded-lg text-xs font-bold text-center block transition-colors"
              >
                View Plans &amp; Order →
              </Link>
            </div>

            {/* Family 4-Pack (FEATURED HERO CARD) */}
            <div className="bg-[#000000] text-white rounded-2xl p-6 sm:p-8 lg:p-10 shadow-2xl flex flex-col justify-between space-y-6 sm:space-y-8 relative overflow-hidden">
              <div className="absolute top-4 right-4 bg-[#E52538] text-white text-[10px] uppercase px-3 py-1 rounded-full font-bold tracking-wider">
                Best Family Value
              </div>
              <div className="space-y-6">
                <div className="space-y-2">
                  <span className="text-xs text-[#39b8fd] uppercase font-bold">Complete Family Protection</span>
                  <h3 className="text-2xl font-extrabold text-white font-heading">Family 4-Pack Bundle</h3>
                  <p className="text-xs text-[#c6c6ce] leading-relaxed">Protects you, your spouse, children, and parents with centralized family management.</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold text-[#39b8fd]">Full 4-Card Family Pack</span>
                </div>
                <ul className="space-y-3 text-xs text-[#e0e3e5]">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#39b8fd]" />
                    <span><strong className="text-white">4x Physical FlashXHealth Smart Cards</strong></span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#39b8fd]" />
                    <span>Centralized Family Dashboard Management</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#39b8fd]" />
                    <span>Priority Emergency Registry Verification</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#39b8fd]" />
                    <span>Pan-India Express Delivery</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/store"
                className="w-full bg-[#E52538] hover:bg-[#d6320a] text-white py-4 px-4 rounded-lg text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all block text-center"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>View Family Options &amp; Order</span>
              </Link>
            </div>

            {/* Caregiver / Senior Tier */}
            <div className="bg-[#ffffff] rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e0e3e5] flex flex-col justify-between space-y-6 sm:space-y-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <span className="text-xs text-[#45464d] uppercase font-bold">Card + Band Combo</span>
                  <h3 className="text-2xl font-bold text-[#191c1e] font-heading">Card + SOS Wristband</h3>
                  <p className="text-xs text-[#45464d] leading-relaxed">Tailored for athletes, swimming, gym sessions, and outdoor workouts.</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold text-[#006591]">All-Weather Protection</span>
                </div>
                <ul className="space-y-3 text-xs text-[#45464d]">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>1x Wallet Smart Card + 1x Silicone SOS Band</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>Waterproof IP68 Silicone Band for Swimming</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#006591]" />
                    <span>Direct Diagnostic &amp; SOS Dialing</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/store"
                className="w-full bg-[#e6e8ea] hover:bg-[#d8dadc] text-[#191c1e] py-3.5 px-4 rounded-lg text-xs font-bold text-center block transition-colors"
              >
                View Combo Details →
              </Link>
            </div>
          </div>

          {/* Guarantee Reassurance Bar */}
          <div className="bg-[#eceef0] p-6 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 border border-[#e0e3e5]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#ffffff] flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck className="w-6 h-6 text-[#006591]" />
              </div>
              <div>
                <div className="text-base font-bold text-[#191c1e]">30-Day Total Reassurance Guarantee</div>
                <div className="text-xs text-[#45464d]">If you or your family are not 100% satisfied with the build quality and rapid tap speed, receive a full refund. No questions asked.</div>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-2 text-xs text-[#45464d] font-mono">
              <Lock className="w-4 h-4 text-[#006591]" />
              <span>256-Bit SSL Checkout Encryption</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FINAL CONVERSION URGENCY BANNER ================= */}
      <section className="w-full bg-[#E52538] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-xs uppercase font-bold tracking-widest bg-white/20 px-3 py-1 rounded-full">
              Preparation Over Chance
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight font-heading">
              You Can&apos;t Predict an Accident. But You Can Control the First 2 Seconds.
            </h2>
            <p className="text-sm text-white/90 max-w-xl">
              Equip yourself and your loved ones with the definitive emergency health card before the next trip or morning drive.
            </p>
          </div>
          <div className="shrink-0 w-full sm:w-auto">
            <Link
              href="/store"
              className="inline-flex items-center justify-center gap-3 bg-[#000000] text-white w-full sm:w-auto px-7 sm:px-8 py-4 sm:py-5 rounded-xl text-sm font-bold shadow-2xl hover:bg-[#ffffff] hover:text-[#191c1e] transition-all min-h-[48px]"
            >
              <CreditCard className="w-5 h-5" />
              <span>Get Your FlashXHealth Card →</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive NFC Tap Simulation Modal */}
      <TapSimulatorModal
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        shortId="a8pi14d7b5qs1cyzx3niacil"
        patientName={customName}
        bloodGroup={customBlood}
      />
    </div>
  );
}
