'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { HeartPulse, ShieldCheck, Lock, Radio, PhoneCall } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-slate-50 text-slate-900 border-t border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-10">
          
          {/* Col 1 & 2: Brand Info */}
          <div className="lg:col-span-2 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
                <Image 
                  src="/logo.png" 
                  alt="FlashXHealth" 
                  width={36} 
                  height={36} 
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-extrabold text-2xl text-slate-900 font-heading tracking-tight">
                Flash<span className="text-[#E52538]">X</span>Health
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm">
              Contactless emergency health intelligence engineered with clinical-grade NFC chips and dynamic high-contrast QR codes. Designed for instant access across India.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#1665C1] border border-blue-200/60 text-xs font-semibold">
                NFC Contactless
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-xs font-semibold">
                No App Needed
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-200/70 text-slate-700 text-xs font-semibold">
                CR80 300 DPI
              </span>
            </div>

            <div className="pt-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                India Emergency Helplines
              </div>
              <div className="text-lg font-black font-heading text-[#E52538] tracking-tight flex items-center gap-2">
                <PhoneCall className="w-4 h-4" />
                <span>112 (National SOS) / 108 (Ambulance)</span>
              </div>
            </div>
          </div>

          {/* Col 3: Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Emergency Network
            </h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="https://flashxhealth.com/p/a8pi14d7b5qs1cyzx3niacil" className="hover:text-slate-900 transition-colors">First Responder View</Link></li>
              <li><Link href="https://flashxhealth.com/p/a8pi14d7b5qs1cyzx3niacil" className="hover:text-slate-900 transition-colors">Live QR Scan Demo</Link></li>
              <li><Link href="/#features" className="hover:text-slate-900 transition-colors">Allergy &amp; Blood Registry</Link></li>
              <li><Link href="/#features" className="hover:text-slate-900 transition-colors">Next-of-Kin SOS Alert</Link></li>
            </ul>
          </div>

          {/* Col 4: Platform & Management */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Get Started
            </h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="/store" className="hover:text-slate-900 transition-colors">Order Single Card</Link></li>
              <li><Link href="/store" className="hover:text-slate-900 transition-colors">Family 4-Pack Plan</Link></li>
              <li><Link href="/dashboard" className="hover:text-slate-900 transition-colors">User Health Vault</Link></li>
              <li><Link href="/referral" className="hover:text-slate-900 transition-colors font-medium text-[#1665C1]">Sales &amp; Partner Portal</Link></li>
              <li><Link href="/admin" className="hover:text-slate-900 transition-colors">Admin Print Studio</Link></li>
            </ul>
          </div>

          {/* Col 5: Security */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Security &amp; Hardware
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Standard CR80 dimensions with waterproof matte polycarbonate finish and laser-etched payload.
            </p>
            <div className="p-2.5 rounded-lg bg-slate-200/60 text-[11px] text-slate-700 font-mono">
              NTAG213: 144-Byte payload engine strictly optimized for zero scan lag.
            </div>
          </div>
        </div>

        {/* Clinical Disclaimer Box */}
        <div className="rounded-xl bg-slate-100 p-4 mb-6 text-xs text-slate-600 leading-relaxed border border-slate-200">
          <strong className="text-slate-900 font-bold">Clinical Disclaimer:</strong> FlashXHealth is an auxiliary emergency medical identification system. Emergency data (blood group, allergies, medications, emergency contacts) is maintained by the cardholder. First responders and EMS teams utilize clinical discretion alongside physical individual presentation and triage protocols.
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 border-t border-slate-200 pt-5">
          <p>© {new Date().getFullYear()} FlashXHealth Technologies. Built for India.</p>
          <div className="flex items-center gap-4">
            <Link href="https://flashxhealth.com/p/a8pi14d7b5qs1cyzx3niacil" className="hover:text-slate-800 transition-colors">Interactive Demo</Link>
            <Link href="/admin" className="hover:text-slate-800 transition-colors">Admin Studio</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
