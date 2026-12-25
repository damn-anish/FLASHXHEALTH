'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  CreditCard, 
  Sparkles, 
  ShieldCheck, 
  Check, 
  ArrowRight, 
  HeartPulse, 
  Users, 
  Zap, 
  Truck,
  QrCode,
  Smartphone,
  PhoneCall,
  CheckCircle2,
  Tag
} from 'lucide-react';
import InteractiveCard from '@/components/InteractiveCard';
import { BloodGroup } from '@/lib/types';

function StorePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [packageType, setPackageType] = useState<'single' | 'family'>('single');
  const [referralCode, setReferralCode] = useState<string>('');

  useEffect(() => {
    const ref = searchParams.get('ref') || searchParams.get('referral');
    if (ref) {
      const code = ref.trim().toUpperCase();
      setReferralCode(code);
      try {
        sessionStorage.setItem('flashx_referral_code', code);
      } catch {}
    } else {
      try {
        const saved = sessionStorage.getItem('flashx_referral_code');
        if (saved) setReferralCode(saved);
      } catch {}
    }
  }, [searchParams]);

  const packages = [
    {
      type: 'single' as const,
      cardsCount: 1,
      name: 'Single Emergency Card',
      subtitle: 'Individual Protection',
      price: 299,
      originalPrice: 499,
      discount: '40% OFF',
      description: '1x High-Precision CR80 NFC Smart Card with printed emergency blood group, camera QR code & lifetime medical profile access.',
      icon: CreditCard,
      badge: 'Most Popular',
      features: [
        '1x Custom NFC Contactless Card',
        'Instant Camera QR Fallback',
        'Direct Call to Emergency Contacts',
        'Lifetime Profile Updates (Free)',
        'Zero Monthly / Annual Fees',
        'Pan-India Express Delivery',
      ],
    },
    {
      type: 'family' as const,
      cardsCount: 4,
      name: 'Family 4-Pack Safeguard',
      subtitle: 'Complete Household Protection',
      price: 899,
      originalPrice: 1196,
      discount: 'Save ₹297',
      description: '4x Custom NFC Smart Cards for parents, spouse & children. Individualized blood groups and emergency contacts on each card.',
      icon: Users,
      badge: 'Best Value for Family',
      features: [
        '4x Individualized NFC Smart Cards',
        'Separate Profiles for 4 Family Members',
        'Independent Emergency Contacts',
        'Lifetime Unlimited Profile Updates',
        'Zero App Download Required for EMS',
        'Priority Express Delivery',
      ],
    },
  ];

  const currentPkg = packages.find((p) => p.type === packageType) || packages[0];

  const handleProceedToPayment = () => {
    const refQuery = referralCode ? `&ref=${encodeURIComponent(referralCode)}` : '';
    router.push(`/checkout?plan=${packageType}${refQuery}`);
  };

  return (
    <div className="pt-24 pb-20 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 font-sans">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-50 border border-red-200/80 text-[#E52538] text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>FlashXHealth Smart Hardware</span>
          </div>

          {referralCode && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold animate-in fade-in">
              <Tag className="w-3.5 h-3.5 text-emerald-600" />
              <span>Partner Link: <strong className="font-mono">{referralCode}</strong></span>
            </div>
          )}
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
          Select Your Emergency Card Pack
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          One-time hardware fee. Zero subscription fees. Pay securely via UPI, then customize names, blood groups &amp; emergency contacts for your cards.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Plan Selector & Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Step 1: Pack Selection (1 Card vs 4 Cards) */}
          <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-xs border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#E52538] text-white flex items-center justify-center font-black text-xs">
                  1
                </div>
                <h2 className="text-base sm:text-lg font-black text-slate-900">Choose Pack Option</h2>
              </div>
              <span className="text-xs font-black text-[#E52538]">One-Time Fee</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {packages.map((pkg) => (
                <div
                  key={pkg.type}
                  onClick={() => setPackageType(pkg.type)}
                  className={`p-5 rounded-2xl border-2 cursor-pointer flex flex-col justify-between transition-all duration-200 relative overflow-hidden ${
                    packageType === pkg.type
                      ? 'bg-red-50/40 border-[#E52538] shadow-md scale-[1.01]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {pkg.badge && (
                    <div className="absolute top-3 right-3">
                      <span className="text-[10px] font-black bg-[#E52538] text-white px-2.5 py-0.5 rounded-full shadow-xs">
                        {pkg.badge}
                      </span>
                    </div>
                  )}

                  <div>
                    <div className="w-10 h-10 rounded-xl bg-red-100 text-[#E52538] flex items-center justify-center mb-3">
                      <pkg.icon className="w-5 h-5" />
                    </div>
                    <div className="text-base font-black text-slate-900">{pkg.name}</div>
                    <div className="text-xs font-bold text-[#1665C1] mt-0.5">{pkg.subtitle}</div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{pkg.description}</p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">₹{pkg.price}</span>
                    {pkg.originalPrice && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{pkg.originalPrice}
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded ml-auto">
                      {pkg.discount}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Features List for Selected Pack */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2.5">
              <div className="text-xs font-black uppercase tracking-wider text-slate-800">
                Included in {currentPkg.name}:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentPkg.features.map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-[#E52538] shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Simple 3-Step Ordering Notice */}
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-3">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E52538]" />
              <span>How The Instant Mobile UPI Order Works</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-xs font-black text-[#E52538]">1. 1-Tap UPI Payment</span>
                <p className="text-[11px] text-slate-600 leading-snug">Pay directly via any UPI app with your phone's native prompt.</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-xs font-black text-[#1665C1]">2. Fill Card Details</span>
                <p className="text-[11px] text-slate-600 leading-snug">Provide name, blood group &amp; emergency contact for your {currentPkg.cardsCount} card(s).</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-xs font-black text-emerald-700">3. Fast Dispatch</span>
                <p className="text-[11px] text-slate-600 leading-snug">Enter your address for pan-India express delivery with live tracking.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Card Showcase & Checkout Trigger */}
        <div className="lg:col-span-5 sticky top-24 space-y-5 pb-16 lg:pb-0">
          
          <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-lg border border-slate-200 space-y-4 sm:space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-[#E52538]">
                Official Card Standard
              </span>
              <span className="text-xs text-slate-500">Tap card to flip</span>
            </div>

            {/* 3D Interactive Card Showcase */}
            <div className="py-2 flex justify-center w-full">
              <InteractiveCard
                cardholderName="Rahul Kumar"
                bloodGroup="O+"
                emergencyContactName="Ramesh Kumar"
                emergencyContactRelation="Father"
                emergencyPhone="+91 98588 35789"
                scale={1}
              />
            </div>

            {/* Order Summary */}
            <div className="border-t border-slate-100 pt-4 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Selected Plan:</span>
                <span className="text-slate-900 font-bold">{currentPkg.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Cards Included:</span>
                <span className="text-[#E52538] font-bold">{currentPkg.cardsCount} Smart NFC Card(s)</span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between text-base font-black text-slate-900">
                <span>Total Amount to Pay:</span>
                <span className="text-2xl font-black text-[#E52538]">₹{currentPkg.price}</span>
              </div>
            </div>

            {/* Action Button: Go to Checkout (UPI Payment) */}
            <button
              onClick={handleProceedToPayment}
              className="w-full py-4 rounded-full bg-gradient-to-r from-[#E52538] to-[#F43F5E] hover:from-[#C01526] hover:to-[#E52538] text-white font-black text-sm sm:text-base shadow-[0_6px_20px_rgba(229,37,56,0.35)] hover:shadow-[0_8px_25px_rgba(229,37,56,0.5)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 group cursor-pointer min-h-[50px]"
            >
              <span>Proceed to UPI Payment (₹{currentPkg.price})</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* Guarantees */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#1665C1]" />
                <span>Pan-India Delivery</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>Instant Phone Tap</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar for Mobile Only */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 p-3.5 bg-white/95 backdrop-blur-md border-t border-slate-200 z-40 shadow-[0_-4px_16px_rgba(0,0,0,0.1)] flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] text-slate-500 block font-bold">
            {currentPkg.name} ({currentPkg.cardsCount} {currentPkg.cardsCount > 1 ? 'Cards' : 'Card'})
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#E52538]">₹{currentPkg.price}</span>
            {currentPkg.originalPrice && (
              <span className="text-[11px] text-slate-400 line-through">₹{currentPkg.originalPrice}</span>
            )}
          </div>
        </div>

        <button
          onClick={handleProceedToPayment}
          className="py-3 px-5 rounded-full bg-gradient-to-r from-[#E52538] to-[#F43F5E] active:scale-95 text-white font-black text-sm shadow-md flex items-center gap-2 cursor-pointer shrink-0 min-h-[46px]"
        >
          <span>Buy Now</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function StorePage() {
  return (
    <React.Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-xs font-bold text-slate-500 font-mono">
          Loading Store...
        </div>
      </div>
    }>
      <StorePageContent />
    </React.Suspense>
  );
}
