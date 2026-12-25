'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  HeartPulse, 
  Radio, 
  ShieldAlert, 
  ArrowLeft, 
  RefreshCw,
  Sparkles,
  Check,
  CreditCard,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { getUserByIdOrShortId } from '@/lib/supabase';
import EmergencyVitalsCard from '@/components/EmergencyVitalsCard';
import { UserProfile } from '@/lib/types';

export default function UserEmergencyPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id as string) || 'demo1';

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const found = await getUserByIdOrShortId(id);
        setProfile(found);
      } catch (err) {
        console.error('Error fetching emergency profile', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  return (
    <div className="min-h-screen pt-24 pb-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
      
      {/* Top Navigation & NFC Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="py-20 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-[#E52538] flex items-center justify-center mx-auto animate-spin">
            <RefreshCw className="w-6 h-6" />
          </div>
          <p className="text-sm font-mono text-slate-500">Loading emergency medical records...</p>
        </div>
      ) : profile ? (
        <>
          <EmergencyVitalsCard profile={profile} patient={profile} isPublicView={true} />

          {/* ========================================================================= */}
          {/* GET YOURS CALL-TO-ACTION (AFTER DOCUMENTS & MEDICAL RECORDS)               */}
          {/* ========================================================================= */}
          <div className="mt-8 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-700/80 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/30 text-xs font-bold text-red-300">
                <Sparkles className="w-3.5 h-3.5 text-red-400" />
                <span>Emergency Medical NFC Smart Card</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black font-heading text-white tracking-tight">
                Get Your Own FlashXHealth Emergency Card
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Contactless NFC medical ID + instant emergency QR code. In an accident or critical situation, first responders tap your card to access life-saving vitals and notify your family immediately.
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4 pt-1 text-xs font-bold">
                <span className="flex items-center gap-1 text-emerald-400">
                  <Check className="w-4 h-4" /> Pan-India Express Delivery
                </span>
                <span className="flex items-center gap-1 text-sky-400">
                  <CreditCard className="w-4 h-4" /> Starts at just ₹299
                </span>
                <span className="flex items-center gap-1 text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Bank-Grade Security
                </span>
              </div>
            </div>

            <div className="shrink-0 w-full sm:w-auto">
              <Link
                href="/checkout"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-[#E52538] to-[#F43F5E] hover:from-[#C01526] hover:to-[#E52538] text-white font-black text-sm sm:text-base shadow-[0_6px_25px_rgba(229,37,56,0.4)] hover:scale-105 active:scale-95 transition-all cursor-pointer min-h-[52px]"
              >
                <span>Get Yours Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-2xl p-10 text-center space-y-4 border border-slate-200 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-[#E52538] mx-auto" />
          <h2 className="text-2xl font-bold text-slate-900 font-heading">Emergency ID Not Found</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            No emergency health profile is currently registered under identifier <code className="text-[#E52538] font-mono font-bold">{id}</code>.
          </p>
          <div className="pt-4 flex items-center justify-center gap-3">
            <Link
              href="/p/demo1"
              className="px-5 py-2.5 rounded-lg bg-[#E52538] hover:bg-[#C01526] text-white font-bold text-xs shadow-xs"
            >
              View Sample Emergency Profile
            </Link>
            <Link
              href="/store"
              className="px-5 py-2.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-200 transition-colors"
            >
              Order New Card
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
