'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  CreditCard, 
  Truck, 
  QrCode, 
  ArrowRight, 
  ArrowLeft, 
  ShieldCheck, 
  ExternalLink, 
  Copy, 
  Check, 
  Download, 
  User, 
  Users, 
  MapPin, 
  Clock,
  Sparkles,
  Lock,
  Phone,
  Tag,
  AlertCircle
} from 'lucide-react';
import { createOrder, saveUserProfile, getReferralPartnerByCode, calculateOrderCommission } from '@/lib/supabase';
import { generateCardUniqueId, generateNfcUid, getCardEmergencyUrl } from '@/lib/nfcUtils';
import { BloodGroup, CardMemberDetail, CardOrder, UserProfile, ReferralPartner } from '@/lib/types';

function CheckoutContent() {
  const searchParams = useSearchParams();

  // Initial plan from search params (?plan=single | family)
  const initialPlan = searchParams.get('plan') === 'family' ? 'family' : 'single';
  const [packageType, setPackageType] = useState<'single' | 'family'>(initialPlan);

  // Current Step: 1 = UPI Payment -> 2 = Card Details -> 3 = Address -> 4 = Order Complete
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Sub-step navigation ('phone' -> 'qr')
  const [paymentSubStep, setPaymentSubStep] = useState<'phone' | 'qr'>('phone');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Step 1: UPI Payment state
  const upiId = 'sooryatej@ptyes';
  const totalPrice = packageType === 'family' ? 899 : 299;
  const cardsCount = packageType === 'family' ? 4 : 1;
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [customerPhone, setCustomerPhone] = useState('');

  // Referral / Partner Tracking State
  const [referralCode, setReferralCode] = useState<string>('');
  const [appliedPartner, setAppliedPartner] = useState<ReferralPartner | null>(null);
  const [referralInput, setReferralInput] = useState<string>('');
  const [referralStatus, setReferralStatus] = useState<{ valid: boolean; message: string } | null>(null);
  const [isCheckingReferral, setIsCheckingReferral] = useState<boolean>(false);

  useEffect(() => {
    async function initReferral() {
      const codeFromUrl = searchParams.get('ref') || searchParams.get('referral') || searchParams.get('coupon');
      let code = codeFromUrl || '';
      if (!code && typeof window !== 'undefined') {
        try {
          code = sessionStorage.getItem('flashx_referral_code') || '';
        } catch {}
      }
      if (code) {
        const clean = code.trim().toUpperCase();
        setReferralInput(clean);
        try {
          const partner = await getReferralPartnerByCode(clean);
          if (partner && partner.status === 'active') {
            setReferralCode(clean);
            setAppliedPartner(partner);
            setReferralStatus({ 
              valid: true, 
              message: `Coupon code "${clean}" applied! Free Express Shipping unlocked by ${partner.name}.` 
            });
            try {
              sessionStorage.setItem('flashx_referral_code', clean);
            } catch {}
          }
        } catch (e) {
          console.warn('Error loading partner code', e);
        }
      }
    }
    initReferral();
  }, [searchParams]);

  const handleApplyReferralCode = async () => {
    const clean = referralInput.trim().toUpperCase().replace(/\s/g, '');
    if (!clean) {
      setReferralCode('');
      setAppliedPartner(null);
      setReferralStatus(null);
      try {
        sessionStorage.removeItem('flashx_referral_code');
      } catch {}
      return;
    }

    setIsCheckingReferral(true);
    try {
      const partner = await getReferralPartnerByCode(clean);
      if (partner && partner.status === 'active') {
        setReferralCode(clean);
        setAppliedPartner(partner);
        setReferralStatus({ 
          valid: true, 
          message: `Coupon code "${clean}" applied! Free Express Shipping unlocked by ${partner.name}.` 
        });
        try {
          sessionStorage.setItem('flashx_referral_code', clean);
        } catch {}
      } else {
        setReferralCode('');
        setAppliedPartner(null);
        setReferralStatus({ 
          valid: false, 
          message: `Invalid coupon code "${clean}". Please verify and try again.` 
        });
        try {
          sessionStorage.removeItem('flashx_referral_code');
        } catch {}
      }
    } catch (err) {
      console.warn('Coupon verification error:', err);
      setReferralStatus({ valid: false, message: 'Could not verify coupon code. Please try again.' });
    } finally {
      setIsCheckingReferral(false);
    }
  };

  const handleRemoveReferralCode = () => {
    setReferralCode('');
    setReferralInput('');
    setAppliedPartner(null);
    setReferralStatus(null);
    try {
      sessionStorage.removeItem('flashx_referral_code');
    } catch {}
  };

  // Hidden timers for QR screen Add Address button (20s delay to show button + 5s delay for moving animation)
  const [isAddressButtonVisible, setIsAddressButtonVisible] = useState(false);
  const [hasMovingAnimation, setHasMovingAnimation] = useState(false);

  // 20s hidden timer after visiting QR code screen: button shows up and is enabled
  useEffect(() => {
    if (currentStep !== 1 || paymentSubStep !== 'qr') return;
    if (isAddressButtonVisible) return;

    const timer = setTimeout(() => {
      setIsAddressButtonVisible(true);
    }, 20000);

    return () => clearTimeout(timer);
  }, [currentStep, paymentSubStep, isAddressButtonVisible]);

  // 5s hidden timer after button is enabled: triggers moving animation to grab attention
  useEffect(() => {
    if (!isAddressButtonVisible || currentStep !== 1 || paymentSubStep !== 'qr') return;
    if (hasMovingAnimation) return;

    const animationTimer = setTimeout(() => {
      setHasMovingAnimation(true);
    }, 5000);

    return () => clearTimeout(animationTimer);
  }, [isAddressButtonVisible, hasMovingAnimation, currentStep, paymentSubStep]);

  // Unique Verification Code: generated synchronously on initialization
  // Included in QR code message note (&tn=) and stored in order.upiTransactionId
  const [uniquePaymentCode] = useState<string>(() => {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    return `FXH-${randomDigits}`;
  });

  // Dynamic UPI QR payload (Pre-fills recipient, name, amount and both unique code & customer phone in message note)
  const upiMessage = customerPhone.trim()
    ? `${uniquePaymentCode} ${customerPhone.trim()}`
    : uniquePaymentCode;

  const upiPayload = `upi://pay?pa=${upiId}&pn=FlashXHealth&am=${totalPrice}&cu=INR&tn=${encodeURIComponent(upiMessage)}&tr=${encodeURIComponent(uniquePaymentCode)}`;
  // Step 2: Member Card Details State (clean defaults, no pre-filled fake names)
  const [activeCardTab, setActiveCardTab] = useState(0);
  const [cardsData, setCardsData] = useState<CardMemberDetail[]>([
    {
      cardholderName: '',
      bloodGroup: 'O+',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyPhone: '',
    },
    {
      cardholderName: '',
      bloodGroup: 'B+',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyPhone: '',
    },
    {
      cardholderName: '',
      bloodGroup: 'O+',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyPhone: '',
    },
    {
      cardholderName: '',
      bloodGroup: 'A+',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyPhone: '',
    },
  ]);

  // Step 3: Shipping Address State (clean defaults)
  const [shippingData, setShippingData] = useState({
    fullName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  // Step 4: Final Order Confirmation
  const [loading, setLoading] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CardOrder | null>(null);

  // Update cards data length when packageType changes
  useEffect(() => {
    if (packageType === 'single') {
      setActiveCardTab(0);
    }
  }, [packageType]);

  // UPI Copy helper
  const handleCopyUpi = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  // Download QR helper
  const handleDownloadQr = () => {
    if (typeof window === 'undefined') return;
    const svgElement = document.getElementById('payment-qr-svg');
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      const padding = 24;
      canvas.width = img.width + padding * 2;
      canvas.height = img.height + padding * 2;
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, padding, padding);
        const pngUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `flashxhealth-upi-qr-${totalPrice}.png`;
        downloadLink.href = pngUrl;
        downloadLink.click();
      }
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  // Handler for advancing from Phone screen to QR screen
  const handleProceedToQr = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setPhoneError('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    setPhoneError(null);
    setShippingData((prev) => ({
      ...prev,
      phone: prev.phone || cleanPhone,
    }));
    setCardsData((prev) => {
      const copy = [...prev];
      if (!copy[0].emergencyPhone) {
        copy[0].emergencyPhone = `+91 ${cleanPhone}`;
      }
      return copy;
    });

    // Reset hidden button visibility and attention animation if not already enabled
    if (!isAddressButtonVisible) {
      setIsAddressButtonVisible(false);
      setHasMovingAnimation(false);
    }
    setPaymentSubStep('qr');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Move to next step (Add Address / Card Details) from QR screen
  const handleConfirmPayment = () => {
    if (!isAddressButtonVisible) return;
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Copy contact to all cards helper
  const handleCopyContactToAll = (sourceIndex: number) => {
    const src = cardsData[sourceIndex];
    setCardsData((prev) =>
      prev.map((c, i) =>
        i === sourceIndex
          ? c
          : {
              ...c,
              emergencyContactName: src.emergencyContactName,
              emergencyContactRelation: src.emergencyContactRelation,
              emergencyPhone: src.emergencyPhone,
            }
      )
    );
  };

  // Update specific card field
  const updateCardField = (index: number, field: keyof CardMemberDetail, value: string) => {
    setCardsData((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Step 2 Submission -> Step 3
  const handleProceedToAddress = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!cardsData[0].cardholderName.trim()) {
      alert('Please enter the Cardholder Full Name for Card #1');
      return;
    }
    setCurrentStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 3 Submission -> Create Order & Complete
  const handleFinalOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const orderNumber = `FXH-IND-${Math.floor(1000 + Math.random() * 9000)}`;
    const accessCode = `FXH-${Math.floor(1000 + Math.random() * 9000)}`;

    const relevantMembers = packageType === 'family' ? cardsData.slice(0, 4) : [cardsData[0]];

    // Assign unique FXH emergency access code for each member in FXH0000000 format
    const membersWithCodes: CardMemberDetail[] = relevantMembers.map((m) => {
      const code = generateCardUniqueId();
      return {
        ...m,
        cardId: code,
        shortUrl: getCardEmergencyUrl(code),
      };
    });

    const primaryMember = membersWithCodes[0];
    const primaryCardId = primaryMember.cardId || generateCardUniqueId();
    const primaryShortUrl = primaryMember.shortUrl || getCardEmergencyUrl(primaryCardId);
    const cardUid = generateNfcUid();

    const commission = referralCode ? calculateOrderCommission({ totalPrice, quantity: cardsCount }, appliedPartner) : 0;

    // Create Card Order with official member cardIds and unique verification code
    const newOrder: CardOrder = {
      id: `ord_${Date.now()}`,
      orderNumber,
      cardId: primaryCardId,
      cardholderName: primaryMember.cardholderName,
      bloodGroup: primaryMember.bloodGroup,
      finish: 'obsidian',
      packageType,
      quantity: cardsCount,
      totalPrice,
      upiId,
      upiTransactionId: uniquePaymentCode || 'UPI_DIRECT',
      paymentStatus: 'pending_verification',
      accessCode,
      status: 'pending_print',
      referralCode: referralCode || undefined,
      commissionAmount: commission,
      commissionStatus: 'pending',
      members: membersWithCodes,
      shippingAddress: {
        fullName: shippingData.fullName,
        email: shippingData.email,
        addressLine1: shippingData.addressLine1,
        addressLine2: shippingData.addressLine2,
        city: shippingData.city,
        state: shippingData.state,
        postalCode: shippingData.postalCode,
        country: shippingData.country,
        phone: shippingData.phone,
      },
      cardUid,
      shortUrl: primaryShortUrl,
      createdAt: new Date().toISOString(),
    };

    try {
      await createOrder(newOrder);

      // Auto-provision public emergency profile for each member immediately so /p/fxh... works
      for (const m of membersWithCodes) {
        if (m.cardId) {
          const profile: UserProfile = {
            id: m.cardId.toLowerCase(),
            shortId: m.cardId.toLowerCase(),
            cardUid: generateNfcUid(),
            fullName: m.cardholderName || 'Emergency Cardholder',
            dob: '',
            bloodGroup: m.bloodGroup || 'O+',
            emergencyContacts: m.emergencyContactName ? [
              {
                id: `ec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                name: m.emergencyContactName,
                relationship: m.emergencyContactRelation || 'Emergency Contact',
                phone: m.emergencyPhone || shippingData.phone || '',
                isPrimary: true,
                canReceiveSms: true,
              }
            ] : [],
            phone: shippingData.phone,
            email: shippingData.email,
            orderNumber,
            accessCode,
            allergies: [],
            chronicConditions: [],
            medications: [],
            medicalRecords: [],
            emergencyNotes: 'Use the information below to treat me, please alert my emergency contact about this incident.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          saveUserProfile(profile).catch((err) => console.warn('Could not auto-provision patient profile:', err));
        }
      }

      setCreatedOrder(newOrder);
      setCurrentStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Trigger Celebration Confetti
      try {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#E52538', '#1665C1', '#38BDF8', '#10B981'],
        });
      } catch (err) {
        console.log(err);
      }
    } catch (err) {
      console.error('Error placing order', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-24 pb-20 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 font-sans">
      
      {/* ================= STEP PROGRESS INDICATOR ================= */}
      <div className="max-w-3xl mx-auto mb-10">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 w-full z-0" />
          <div 
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-[#E52538] transition-all duration-500 z-0" 
            style={{ width: currentStep === 1 ? '0%' : currentStep === 2 ? '33%' : currentStep === 3 ? '66%' : '100%' }}
          />

          {[
            { step: 1, label: 'UPI Payment' },
            { step: 2, label: 'Card Details' },
            { step: 3, label: 'Shipping' },
            { step: 4, label: 'Receipt' },
          ].map((s) => {
            const isDone = currentStep > s.step;
            const isCurrent = currentStep === s.step;
            return (
              <div key={s.step} className="flex flex-col items-center relative z-10">
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-black text-xs transition-all duration-300 ${
                    isDone
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isCurrent
                      ? 'bg-[#E52538] text-white shadow-md ring-4 ring-red-100'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4" /> : s.step}
                </div>
                <span className={`text-[11px] sm:text-xs font-bold mt-2 ${isCurrent ? 'text-[#E52538] font-black' : isDone ? 'text-slate-800' : 'text-slate-400'}`}>
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ================= STEP 1: QR & UPI PAYMENT SCREEN ======================= */}
      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* ================= STEP 1: CONTACT & UPI PAYMENT ========================= */}
      {/* ========================================================================= */}
      {currentStep === 1 && (
        <div className="max-w-md mx-auto space-y-4 pb-28 sm:pb-32 animate-in fade-in slide-in-from-bottom-3 duration-300">
          
          {/* ──────────────────────────────────────────────────────────── */}
          {/* SUB-STEP A: SELECT PLAN & ENTER MOBILE NUMBER                */}
          {/* ──────────────────────────────────────────────────────────── */}
          {paymentSubStep === 'phone' ? (
            <>
              {/* Header */}
              <div className="text-center space-y-1">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-heading">
                  Select Plan &amp; Mobile Number
                </h1>
                <p className="text-xs text-slate-500">
                  Enter your mobile number to link your NFC Emergency Card and receive instant order updates.
                </p>
              </div>

              {/* Plan Selector Toggle (1 Card vs 4 Cards) */}
              <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center gap-2 max-w-sm mx-auto border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPackageType('single')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px] ${
                    packageType === 'single'
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 text-[#E52538]" />
                  <span>1 Card (₹299)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPackageType('family')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px] ${
                    packageType === 'family'
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-[#E52538]" />
                  <span>Family 4-Pack (₹899)</span>
                  <span className="text-[9px] bg-red-100 text-[#E52538] px-1.5 py-0.5 rounded font-black">
                    SAVE ₹297
                  </span>
                </button>
              </div>

              {/* Mobile Collection Box */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-black uppercase text-slate-800 tracking-wide flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-[#E52538]" />
                      <span>Mobile Number (Primary Contact)</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">10 Digits</span>
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 flex items-center gap-1 text-slate-600 font-bold text-xs pointer-events-none border-r border-slate-300 pr-2">
                      <span>🇮🇳</span>
                      <span>+91</span>
                    </div>
                    <input
                      type="tel"
                      inputMode="tel"
                      maxLength={10}
                      placeholder="98765 43210"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value.replace(/\D/g, ''));
                        if (phoneError) setPhoneError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleProceedToQr();
                        }
                      }}
                      className={`w-full pl-20 pr-4 py-3 rounded-xl bg-slate-50 border text-slate-900 font-mono font-bold text-base tracking-wider focus:outline-none focus:bg-white transition-all min-h-[48px] ${
                        phoneError ? 'border-red-500 ring-2 ring-red-200' : 'border-slate-300 focus:border-[#E52538]'
                      }`}
                    />
                  </div>
                  {phoneError && (
                    <p className="text-xs text-red-600 font-bold flex items-center gap-1 mt-1">
                      <span>⚠️</span> {phoneError}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    Your phone number will be embedded in the UPI message note for instant payment verification and SMS dispatch tracking.
                  </p>
                </div>

                {/* Coupon Code Input Box (Placed directly below Mobile Number) */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label className="block text-xs font-black uppercase text-slate-800 tracking-wide flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Tag className="w-4 h-4 text-[#1665C1]" />
                      <span>Have a Coupon Code?</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">Optional</span>
                  </label>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        placeholder="Enter coupon code (e.g. DRPATEL)"
                        value={referralInput}
                        onChange={(e) => {
                          setReferralInput(e.target.value.toUpperCase().replace(/\s/g, ''));
                          if (referralStatus && !referralStatus.valid) setReferralStatus(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyReferralCode();
                          }
                        }}
                        disabled={Boolean(referralCode && referralStatus?.valid)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-slate-900 font-mono font-bold text-sm tracking-wider uppercase focus:outline-none focus:bg-white transition-all min-h-[44px] ${
                          referralStatus?.valid
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                            : referralStatus && !referralStatus.valid
                            ? 'bg-red-50 border-red-400 text-red-800'
                            : 'bg-slate-50 border-slate-300 focus:border-[#1665C1]'
                        }`}
                      />
                    </div>
                    {referralCode && referralStatus?.valid ? (
                      <button
                        type="button"
                        onClick={handleRemoveReferralCode}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer min-h-[44px]"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyReferralCode}
                        disabled={!referralInput.trim() || isCheckingReferral}
                        className="px-5 py-2.5 rounded-xl bg-[#1665C1] hover:bg-[#0e4d94] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-all cursor-pointer min-h-[44px]"
                      >
                        {isCheckingReferral ? 'Checking...' : 'Apply'}
                      </button>
                    )}
                  </div>

                  {/* Feedback Message */}
                  {referralStatus && (
                    <div
                      className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                        referralStatus.valid
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border border-red-200 text-red-700'
                      }`}
                    >
                      {referralStatus.valid ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold">
                            Coupon <strong>{referralCode}</strong> applied! Free Express Shipping unlocked by {appliedPartner?.name || referralCode}.
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                          <span>{referralStatus.message}</span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Plan Breakdown */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Selected Plan:</span>
                    <span className="text-slate-900 font-black">
                      {packageType === 'family' ? 'Family Safeguard 4-Pack' : 'Single Emergency Card'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Number of Cards:</span>
                    <span className="text-slate-900 font-black">{cardsCount} NFC Smart Card{cardsCount > 1 ? 's' : ''}</span>
                  </div>
                  {/* If user enters coupon code, say that free shipping is due to the coupon code */}
                  {referralCode && referralStatus?.valid && (
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 bg-emerald-50/70 p-2 rounded-xl border border-emerald-200">
                      <span className="flex items-center gap-1.5 text-emerald-800">
                        <Truck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Pan-India Express Shipping:</span>
                      </span>
                      <span className="text-emerald-700 font-black">
                        FREE (Coupon: {referralCode})
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-slate-500">Total Payable:</span>
                    <span className="text-2xl font-black text-[#E52538]">₹{totalPrice}</span>
                  </div>
                </div>

                {/* Security note */}
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-slate-600 text-xs space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Next step: Scan UPI QR to pay ₹{totalPrice}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Secured with 256-bit bank-grade encryption</span>
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Bar for Phone sub-step */}
              <div className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 sm:py-3.5 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
                <div className="max-w-md mx-auto flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block leading-tight">
                      Total Payable
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        ₹{totalPrice}
                      </span>
                      {referralCode && referralStatus?.valid && (
                        <span className="text-[10px] text-emerald-600 font-bold hidden sm:inline">
                          Free Delivery ({referralCode})
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    id="btn-sticky-proceed-qr"
                    onClick={handleProceedToQr}
                    className="flex-1 max-w-[260px] py-3.5 px-5 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-[#E52538] to-[#F43F5E] hover:from-[#C01526] hover:to-[#E52538] text-white shadow-[0_6px_20px_rgba(229,37,56,0.35)] hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
                  >
                    <span>Proceed to QR Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* ──────────────────────────────────────────────────────────── */
            /* SUB-STEP B: CLEAN UPI QR SCREEN                             */
            /* ──────────────────────────────────────────────────────────── */
            <>
              {/* Header */}
              <div className="text-center space-y-1">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-heading">
                  Pay ₹{totalPrice} via UPI QR Code
                </h1>
                <p className="text-xs text-slate-500">
                  Scan using any UPI app (Google Pay, PhonePe, Paytm, BHIM, Cred).
                </p>
              </div>

              {/* Customer Mobile Info Pill with change button */}
              <div className="flex items-center justify-between bg-slate-100 p-2.5 px-3.5 rounded-2xl border border-slate-200 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Phone className="w-3.5 h-3.5 text-[#E52538] shrink-0" />
                  <span className="font-bold text-slate-700 truncate">
                    Paying for: <strong className="text-slate-900 font-mono">+91 {customerPhone}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentSubStep('phone')}
                  className="text-xs font-bold text-[#1665C1] hover:underline cursor-pointer shrink-0 pl-2"
                >
                  Change
                </button>
              </div>

              {/* Main Payment Card */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4">
                
                {/* Amount Banner */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      Amount Due
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-[#E52538] tracking-tight">
                      ₹{totalPrice}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-800 block">
                      {packageType === 'family' ? 'Family Safeguard 4-Pack' : 'Single Emergency Card'}
                    </span>
                    {referralCode && referralStatus?.valid ? (
                      <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-end gap-1">
                        <Truck className="w-3.5 h-3.5" /> Free Express Delivery ({referralCode})
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 font-medium flex items-center justify-end gap-1">
                        <Truck className="w-3.5 h-3.5 text-slate-400" /> Pan-India Express
                      </span>
                    )}
                  </div>
                </div>

                {/* QR Code Section */}
                <div className="flex flex-col items-center justify-center p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3.5 text-center">
                  
                  {/* QR Code SVG */}
                  <div className="p-3 bg-white rounded-2xl shadow-xs border border-slate-200 inline-flex items-center justify-center">
                    <QRCodeSVG
                      id="payment-qr-svg"
                      value={upiPayload}
                      size={195}
                      level="H"
                      includeMargin={true}
                    />
                  </div>

                  {/* Download QR Button */}
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 px-3.5 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1665C1]" />
                    <span>Download QR Code</span>
                  </button>

                  {/* UPI ID Box with 1-Click Copy */}
                  <div className="w-full flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-slate-200">
                    <div className="text-left min-w-0 pl-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block leading-tight">UPI ID:</span>
                      <span className="font-mono font-black text-sm text-slate-900 truncate block select-all">
                        {upiId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className={`px-3.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 ${
                        copiedUpi
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {copiedUpi ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white" />}
                      <span>{copiedUpi ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-tight">
                    Payment code <span className="font-mono font-bold text-slate-700">{uniquePaymentCode}</span> and mobile <span className="font-mono font-bold text-slate-700">{customerPhone}</span> are automatically included in the QR note.
                  </p>

                </div>

                {/* Security note */}
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-slate-600 text-xs space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instant payment receipt &amp; dispatch tracking sent via SMS</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Secured with 256-bit bank-grade encryption</span>
                  </div>
                </div>

              </div>

              {/* ========================================================================= */}
              {/* STICKIED AT THE BOTTOM OF SCREEN ON PAYMENT PAGE: ADD ADDRESS BUTTON     */}
              {/* ========================================================================= */}
              <div className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 sm:py-3.5 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
                <div className="max-w-md mx-auto relative flex items-center justify-between gap-3 min-h-[48px]">
                  
                  {/* Floating Attention Callout Banner (appears 5s after button enables) */}
                  {hasMovingAnimation && (
                    <div className="absolute -top-12 right-2 sm:right-4 bg-slate-900 text-white text-[11px] font-black px-3.5 py-1.5 rounded-xl shadow-2xl flex items-center gap-1.5 border border-slate-700 animate-bounce pointer-events-none z-50">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Payment completed? Tap here to add address!</span>
                      <div className="absolute -bottom-1.5 right-10 w-3 h-3 bg-slate-900 rotate-45 border-r border-b border-slate-700" />
                    </div>
                  )}

                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block leading-tight">
                      Total Payable
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        ₹{totalPrice}
                      </span>
                      {referralCode && referralStatus?.valid && (
                        <span className="text-[10px] text-emerald-600 font-bold hidden sm:inline">
                          Free Delivery ({referralCode})
                        </span>
                      )}
                    </div>
                  </div>

                  {isAddressButtonVisible && (
                    <button
                      type="button"
                      id="btn-sticky-add-address"
                      onClick={handleConfirmPayment}
                      className={`flex-1 max-w-[240px] py-3.5 px-5 rounded-2xl font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2 min-h-[48px] bg-gradient-to-r from-[#E52538] to-[#F43F5E] text-white shadow-[0_6px_20px_rgba(229,37,56,0.35)] cursor-pointer animate-in fade-in slide-in-from-right-4 duration-500 ${
                        hasMovingAnimation
                          ? 'animate-bounce shadow-[0_0_25px_rgba(229,37,56,0.6)] ring-4 ring-red-400/80 ring-offset-2'
                          : 'hover:from-[#C01526] hover:to-[#E52538] hover:scale-[1.01] active:scale-[0.98]'
                      }`}
                    >
                      <span>Add Address</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                </div>
              </div>
            </>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= STEP 2: CARD DETAILS FOR PAID CARDS ==================== */}
      {/* ========================================================================= */}
      {currentStep === 2 && (
        <div className="max-w-2xl mx-auto space-y-6 pb-28 sm:pb-32 animate-in fade-in slide-in-from-bottom-3 duration-300">
          
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              <span>Payment Step Logged: ₹{totalPrice} via UPI</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Enter Details for Your {cardsCount} Emergency Card{cardsCount > 1 ? 's' : ''}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Provide cardholder name, blood group, and emergency contact. These will be high-precision printed and programmed onto each card.
            </p>
          </div>

          <div className="space-y-6">
            
            {/* If Family 4-Pack: Show 4 Card Sub-Tabs */}
            {packageType === 'family' && (
              <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200 flex items-center gap-2 overflow-x-auto no-scrollbar">
                {[0, 1, 2, 3].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveCardTab(idx)}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[44px] ${
                      activeCardTab === idx
                        ? 'bg-[#E52538] text-white shadow-md'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>Card #{idx + 1}: {cardsData[idx].cardholderName.split(' ')[0] || `Member ${idx + 1}`}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Active Card Form */}
            <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-sm border border-slate-200 space-y-5">
              
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#E52538] text-white flex items-center justify-center font-bold text-xs">
                    {activeCardTab + 1}
                  </div>
                  <h3 className="text-base font-black text-slate-900">
                    {packageType === 'family' ? `Card #${activeCardTab + 1} Configuration` : 'Emergency Card Details'}
                  </h3>
                </div>

                {packageType === 'family' && activeCardTab > 0 && (
                  <button
                    type="button"
                    onClick={() => handleCopyContactToAll(0)}
                    className="text-xs font-bold text-[#1665C1] hover:underline cursor-pointer min-h-[36px] flex items-center"
                  >
                    Copy Contact from Card #1
                  </button>
                )}
              </div>

              {/* 1. Cardholder Full Name */}
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">
                  Cardholder Full Name (Front of Card):
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={cardsData[activeCardTab].cardholderName}
                  onChange={(e) => updateCardField(activeCardTab, 'cardholderName', e.target.value)}
                  placeholder="e.g. Rahul Kumar"
                  autoComplete="name"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-base focus:outline-none focus:border-[#E52538] focus:ring-1 focus:ring-[#E52538]/30 min-h-[48px]"
                />
              </div>

              {/* 2. Blood Group Selector */}
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-2">
                  Blood Group (Printed Badge):
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {(['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] as BloodGroup[]).map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => updateCardField(activeCardTab, 'bloodGroup', bg)}
                      className={`py-2.5 rounded-xl text-xs font-black font-mono transition-all cursor-pointer min-h-[44px] flex items-center justify-center ${
                        cardsData[activeCardTab].bloodGroup === bg
                          ? 'bg-[#E52538] text-white shadow-md scale-105'
                          : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-slate-100 pt-4 space-y-4">
                <div className="text-xs font-black uppercase tracking-wider text-[#E52538]">
                  Emergency Contact (Printed on Back):
                </div>

                {/* 3. Emergency Contact Name & Relation */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Emergency Contact Name:
                    </label>
                    <input
                      type="text"
                      value={cardsData[activeCardTab].emergencyContactName}
                      onChange={(e) => updateCardField(activeCardTab, 'emergencyContactName', e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      autoComplete="name"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Relationship:
                    </label>
                    <input
                      type="text"
                      value={cardsData[activeCardTab].emergencyContactRelation}
                      onChange={(e) => updateCardField(activeCardTab, 'emergencyContactRelation', e.target.value)}
                      placeholder="e.g. Father, Spouse, Sister"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                    />
                  </div>
                </div>

                {/* 4. Emergency Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Emergency Phone Number (Direct Call):
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={cardsData[activeCardTab].emergencyPhone}
                    onChange={(e) => updateCardField(activeCardTab, 'emergencyPhone', e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* ========================================================================= */}
          {/* STICKIED AT THE BOTTOM OF SCREEN ON STEP 2: PROCEED TO ADDRESS BUTTON     */}
          {/* ========================================================================= */}
          <div className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 sm:py-3.5 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
            <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setCurrentStep(1);
                  setPaymentSubStep('qr');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3.5 py-3 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-1.5 transition-all cursor-pointer min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to QR</span>
              </button>

              <button
                type="button"
                id="btn-sticky-proceed-address"
                onClick={handleProceedToAddress}
                className="flex-1 max-w-[280px] py-3.5 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-[#E52538] to-[#F43F5E] hover:from-[#C01526] hover:to-[#E52538] text-white shadow-[0_6px_20px_rgba(229,37,56,0.35)] hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
              >
                <span>Proceed to Delivery Address</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= STEP 3: SHIPPING & DELIVERY ADDRESS ==================== */}
      {/* ========================================================================= */}
      {currentStep === 3 && (
        <div className="max-w-2xl mx-auto space-y-6 pb-28 sm:pb-32 animate-in fade-in slide-in-from-bottom-3 duration-300">
          
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Where Should We Ship Your Card{cardsCount > 1 ? 's' : ''}?
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Pan-India Delivery via Bluedart / DTDC with live tracking link sent to your phone.
            </p>
            {referralCode && referralStatus?.valid && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Free Express Shipping unlocked via Coupon {referralCode}</span>
              </div>
            )}
          </div>

          <form id="shipping-form" onSubmit={handleFinalOrderSubmit} className="bg-white rounded-3xl p-5 sm:p-8 shadow-md border border-slate-200 space-y-5">
            
            {/* Full Name & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Recipient Full Name:
                </label>
                <input
                  type="text"
                  value={shippingData.fullName}
                  onChange={(e) => setShippingData({ ...shippingData, fullName: e.target.value })}
                  placeholder="e.g. Rahul Kumar"
                  autoComplete="name"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Delivery Contact Phone:
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={shippingData.phone}
                  onChange={(e) => setShippingData({ ...shippingData, phone: e.target.value })}
                  placeholder="e.g. +91 98765 43210"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                />
              </div>
            </div>

            {/* Email for Profile Access */}
            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                Email Address (For Lifetime Emergency Vault Access):
              </label>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={shippingData.email}
                onChange={(e) => setShippingData({ ...shippingData, email: e.target.value })}
                placeholder="e.g. rahul@example.com"
                required
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
              />
            </div>

            {/* Address Line 1 & Line 2 */}
            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                House / Flat No., Building & Street:
              </label>
              <input
                type="text"
                value={shippingData.addressLine1}
                onChange={(e) => setShippingData({ ...shippingData, addressLine1: e.target.value })}
                placeholder="e.g. Flat 402, Green Glen Layout"
                autoComplete="address-line1"
                required
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                Area, Landmark <span className="font-normal text-slate-400">(Optional)</span>:
              </label>
              <input
                type="text"
                value={shippingData.addressLine2}
                onChange={(e) => setShippingData({ ...shippingData, addressLine2: e.target.value })}
                placeholder="e.g. Near Outer Ring Road"
                autoComplete="address-line2"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
              />
            </div>

            {/* City, State, PIN */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City:</label>
                <input
                  type="text"
                  value={shippingData.city}
                  onChange={(e) => setShippingData({ ...shippingData, city: e.target.value })}
                  placeholder="e.g. Bengaluru"
                  autoComplete="address-level2"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">State:</label>
                <input
                  type="text"
                  value={shippingData.state}
                  onChange={(e) => setShippingData({ ...shippingData, state: e.target.value })}
                  placeholder="e.g. Karnataka"
                  autoComplete="address-level1"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">PIN Code:</label>
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="postal-code"
                  value={shippingData.postalCode}
                  onChange={(e) => setShippingData({ ...shippingData, postalCode: e.target.value })}
                  placeholder="e.g. 560103"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-base focus:outline-none focus:border-[#E52538] min-h-[48px]"
                />
              </div>
            </div>

            {/* Referral / Partner Promo Code Section in Step 3 */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#1665C1]" />
                  <span>Coupon / Referral Code</span>
                </label>
                {referralCode && referralStatus?.valid && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 border border-emerald-300/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Free Shipping: {referralCode}</span>
                  </span>
                )}
              </div>

              {!referralCode && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Enter coupon code (e.g. DRPATEL)"
                    value={referralInput}
                    onChange={(e) => setReferralInput(e.target.value.toUpperCase().replace(/\s/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyReferralCode();
                      }
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 font-mono font-bold text-xs uppercase tracking-wider focus:outline-none focus:border-[#1665C1] min-h-[42px]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyReferralCode}
                    disabled={!referralInput.trim() || isCheckingReferral}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all cursor-pointer min-h-[42px]"
                  >
                    {isCheckingReferral ? 'Checking...' : 'Apply'}
                  </button>
                </div>
              )}

              {referralStatus && (
                <p className={`text-[11px] font-bold ${referralStatus.valid ? 'text-emerald-700' : 'text-red-600'}`}>
                  {referralStatus.message}
                </p>
              )}
            </div>

          </form>

          {/* ========================================================================= */}
          {/* STICKIED AT THE BOTTOM OF SCREEN ON STEP 3: COMPLETE ORDER BUTTON         */}
          {/* ========================================================================= */}
          <div className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 sm:py-3.5 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
            <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setCurrentStep(2);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3.5 py-3 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-1.5 transition-all cursor-pointer min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Cards</span>
              </button>

              <button
                type="submit"
                form="shipping-form"
                disabled={loading}
                id="btn-sticky-complete-order"
                className="flex-1 max-w-[320px] py-3.5 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-[#E52538] to-[#F43F5E] hover:from-[#C01526] hover:to-[#E52538] text-white shadow-[0_6px_20px_rgba(229,37,56,0.35)] hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[48px]"
              >
                <span>{loading ? 'Submitting Order...' : 'Complete & Place Order'}</span>
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= STEP 4: ORDER COMPLETION & RECEIPT ===================== */}
      {/* ========================================================================= */}
      {currentStep === 4 && createdOrder && (
        <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-300">
          
          <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-xl border border-slate-200 text-center space-y-6">
            
            {/* Success Icon */}
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Order Received &bull; Payment Pending Verification
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Thank You, {shippingData.fullName}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Your emergency smart ID card order has been submitted. Our fulfillment team is verifying your UPI payment of <strong className="text-slate-900">₹{totalPrice}</strong>.
              </p>
              <div className="mt-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-xs sm:text-sm font-bold flex items-center gap-2.5 max-w-md mx-auto text-left shadow-sm">
                <Clock className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="leading-tight">
                  You will be contacted by our team within 1-2 business days about the status of your order.
                </span>
              </div>
            </div>

            {/* Order Details Receipt Box */}
            <div className="bg-slate-50 rounded-2xl p-5 text-left border border-slate-200 space-y-3 text-xs">
              <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                <span className="font-bold text-slate-500">Order Reference No:</span>
                <span className="font-mono font-black text-sm text-[#E52538]">{createdOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Payment Target:</span>
                <span className="font-mono font-bold text-slate-900">{upiId}</span>
              </div>
              {createdOrder.upiTransactionId && createdOrder.upiTransactionId !== 'UPI_TRANSFER_PENDING' && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">UPI Ref / UTR No:</span>
                  <span className="font-mono font-bold text-slate-900">{createdOrder.upiTransactionId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Payment Status:</span>
                <span className="font-bold text-amber-600 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Manual Verification in Progress</span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Total Quantity:</span>
                <span className="font-bold text-slate-900">{cardsCount} Card(s) ({packageType === 'family' ? 'Family Safeguard 4-Pack' : 'Single Card'})</span>
              </div>

              {/* Cards Summary */}
              <div className="pt-2 border-t border-slate-200 space-y-1">
                <span className="text-[11px] font-black uppercase text-slate-500">Cards In This Order:</span>
                {createdOrder.members?.map((m, i) => (
                  <div key={i} className="flex justify-between text-[11px] text-slate-700">
                    <span>Card #{i + 1}: {m.cardholderName} (Blood Group: {m.bloodGroup})</span>
                    <span className="font-mono text-slate-500">ICE: {m.emergencyPhone}</span>
                  </div>
                ))}
              </div>

              {/* Shipping Address */}
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[11px] font-black uppercase text-slate-500 block mb-0.5">Shipping Destination:</span>
                <p className="text-slate-700 text-[11px]">
                  {shippingData.fullName}, {shippingData.addressLine1}, {shippingData.addressLine2 ? `${shippingData.addressLine2}, ` : ''}{shippingData.city}, {shippingData.state} - {shippingData.postalCode} (Phone: {shippingData.phone})
                </p>
              </div>
            </div>

            {/* Next Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href="/p/fxh0007842"
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#E52538] hover:bg-[#C01526] text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer active:scale-95"
              >
                <span>View Sample Emergency Profile</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-all flex items-center justify-center gap-1.5 min-h-[48px] cursor-pointer active:scale-95 border border-slate-200"
              >
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-sm font-bold">Loading Checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
