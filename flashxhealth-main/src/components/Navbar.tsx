'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { 
  Menu, 
  X, 
  User, 
  CreditCard, 
  ChevronRight
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close on outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [mobileMenuOpen]);

  // Modern navigation links
  const navLinks = [
    { name: 'Why FlashXHealth', href: '/#why-it-counts' },
    { name: 'Features', href: '/#features' },
    { name: 'Pricing & Plans', href: '/store' },
    { name: 'Live Emergency Demo', href: 'https://flashxhealth.com/p/a8pi14d7b5qs1cyzx3niacil' },
  ];

  return (
    <header ref={menuRef} className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] transition-colors duration-200">
      <div className="h-16 sm:h-20 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
        
        {/* ================= BRAND LOGO & TITLE ================= */}
        <Link 
          href="/" 
          className="flex items-center gap-2.5 shrink-0 group select-none"
        >
          {/* Logo with solid bg matching logo colors */}
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center rounded-xl bg-white border border-slate-200 shadow-sm transition-all duration-200 group-hover:shadow-md group-hover:scale-105 group-hover:border-[#E52538]/40">
            <Image 
              src="/logo.png" 
              alt="FlashXHealth Smart Emergency Health ID" 
              width={40} 
              height={40} 
              priority
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
            />
          </div>

          {/* Typography */}
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-2">
              <span className="font-card font-black text-xl sm:text-2xl tracking-tight text-slate-900 leading-none group-hover:text-[#E52538] transition-colors">
                Flash<span className="text-[#E52538]">X</span>Health
              </span>
              
              {/* Sleek status pill */}
              <span className="hidden xs:inline-flex items-center gap-1 bg-blue-50 text-[#1665C1] border border-blue-200 font-mono font-bold text-[10px] px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1665C1] animate-pulse" />
                <span>NFC ID</span>
              </span>
            </div>

            <span className="text-[10.5px] font-card font-semibold text-slate-500 tracking-wide uppercase mt-0.5 hidden sm:block">
              Emergency Contactless ID
            </span>
          </div>
        </Link>

        {/* ================= DESKTOP NAVIGATION ================= */}
        <nav className="hidden lg:flex items-center gap-1.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`px-4 py-2 rounded-full text-xs font-card font-bold transition-all duration-200 ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-[#E52538] hover:bg-slate-50'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* ================= RIGHT ACTIONS ================= */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Patient Portal / Vault */}
          <Link
            href="/dashboard"
            className="hidden sm:flex w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 items-center justify-center transition-all shadow-xs"
            title="My Health Vault & Profile"
          >
            <User className="w-4 h-4" />
          </Link>

          {/* Primary CTA: Buy */}
          <Link
            href="/store"
            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#E52538] to-[#F43F5E] hover:from-[#C01526] hover:to-[#E52538] text-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-card font-black shadow-[0_4px_16px_rgba(229,37,56,0.32)] hover:shadow-[0_6px_22px_rgba(229,37,56,0.45)] hover:scale-[1.03] active:scale-95 transition-all duration-200"
          >
            <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Buy</span>
          </Link>

          {/* Mobile Drawer Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* ================= MOBILE BACKDROP OVERLAY ================= */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 top-16 sm:top-20 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* ================= MOBILE DRAWER ================= */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed top-16 sm:top-20 left-0 right-0 max-h-[calc(100vh-4rem)] sm:max-h-[calc(100vh-5rem)] overflow-y-auto bg-white/98 backdrop-blur-2xl border-b border-slate-200 px-5 py-5 space-y-4 shadow-2xl z-50 animate-in slide-in-from-top-3 duration-200">
          <div className="flex flex-col space-y-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-3 text-sm font-card font-bold rounded-xl text-slate-800 hover:bg-slate-50 hover:text-[#E52538] flex items-center justify-between transition-colors min-h-[44px]"
              >
                <span>{link.name}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
            <Link
              href="/store"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-3.5 text-sm font-card font-black text-white bg-gradient-to-r from-[#E52538] to-[#F43F5E] rounded-full shadow-md min-h-[44px] active:scale-95 transition-transform"
            >
              <CreditCard className="w-4 h-4" />
              <span>Buy Smart Emergency ID</span>
            </Link>

            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-card font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full min-h-[40px] active:scale-95 transition-transform"
            >
              <User className="w-3.5 h-3.5" />
              <span>Access Health Vault</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
