'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  TrendingUp,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Phone,
  Lock,
  User,
  Mail,
  Wallet,
  Tag,
  Building,
  Sparkles,
  HelpCircle,
  ChevronLeft,
  RefreshCw
} from 'lucide-react';
import {
  saveReferralPartner,
  getAllReferralPartners,
  checkReferralCodeAvailable,
  getReferralPartnerByPhone
} from '@/lib/supabase';
import { ReferralPartner } from '@/lib/types';

function ReferralSignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [partnerType, setPartnerType] = useState('sales_rep');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Validation & UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [codeStatus, setCodeStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  // Debounced referral code availability check
  useEffect(() => {
    const clean = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (clean.length < 3) {
      setCodeStatus('idle');
      return;
    }

    setCodeStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const available = await checkReferralCodeAvailable(clean);
        setCodeStatus(available ? 'available' : 'taken');
      } catch (err) {
        setCodeStatus('idle');
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [code]);

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('Please enter your full name or organisation name.');
      return;
    }

    const cleanPhoneDigits = phone.replace(/[^0-9]/g, '');
    if (cleanPhoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile / WhatsApp number.');
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match. Please re-enter your password.');
      return;
    }

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3) {
      setFormError('Referral code must be at least 3 characters (letters and numbers only).');
      return;
    }

    if (!agreeTerms) {
      setFormError('Please accept the FlashXHealth Partner Terms to register.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Check if phone is already registered
      const existingPhone = await getReferralPartnerByPhone(cleanPhoneDigits);
      if (existingPhone) {
        setFormError(`A partner account is already registered with mobile number ending in ...${cleanPhoneDigits.slice(-4)}. Please sign in instead.`);
        setIsSubmitting(false);
        return;
      }

      // Check if code is available
      const isAvailable = await checkReferralCodeAvailable(cleanCode);
      if (!isAvailable) {
        setFormError(`Referral code "${cleanCode}" is already claimed. Please choose a different code.`);
        setCodeStatus('taken');
        setIsSubmitting(false);
        return;
      }

      // Map partner category to notes
      const partnerCategoryLabels: Record<string, string> = {
        sales_rep: 'Medical Representative / Field Sales',
        clinic: 'Clinic / Diagnostic Center',
        hospital: 'Hospital / Healthcare Institution',
        doctor: 'Doctor / Medical Practitioner',
        pharmacy: 'Pharmacy / Retail Partner',
        influencer: 'Health Creator / Digital Affiliate',
      };

      const newPartner: ReferralPartner = {
        id: `ref_${Date.now()}_${cleanCode.toLowerCase()}`,
        code: cleanCode,
        name: cleanName,
        phone: phone.trim(),
        password: password.trim(),
        email: email.trim() || undefined,
        upiId: upiId.trim() || undefined,
        commissionType: 'percentage',
        commissionValue: 20, // Standard 20% commission on orders
        status: 'active',
        notes: `${partnerCategoryLabels[partnerType] || 'Partner'} - Self Registered`,
        createdAt: new Date().toISOString(),
      };

      await saveReferralPartner(newPartner);

      // Persist authenticated session
      try {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('flashx_partner_code', cleanCode);
        }
      } catch {}

      // Redirect to partner dashboard with welcome parameter
      router.push(`/referral?welcome=1&code=${encodeURIComponent(cleanCode)}`);
    } catch (err: any) {
      console.error('Sign up error:', err);
      setFormError('Could not complete your registration at this time. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-20 max-w-2xl mx-auto px-4 sm:px-6 font-sans">
      {/* Top Breadcrumb */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/referral"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1665C1] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Partner Login</span>
        </Link>
        <span className="text-xs text-slate-400 font-mono">
          FlashXHealth Affiliate Network
        </span>
      </div>

      {/* Main Registration Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-200 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white flex items-center justify-center mx-auto shadow-md">
            <UserPlus className="w-7 h-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>20% Recurring Commission</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Become a Sales Partner
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            Recommend FlashXHealth NFC Emergency Medical Cards to patients, clinics, and families. Track your sales live and get instant UPI payouts.
          </p>
        </div>

        {/* Highlight Perks Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
          <div className="p-2">
            <div className="text-xs font-black text-slate-900">₹60 - ₹120+ / order</div>
            <div className="text-[11px] text-slate-500 font-medium">Instant 20% on all card sales</div>
          </div>
          <div className="p-2 border-y sm:border-y-0 sm:border-x border-slate-200">
            <div className="text-xs font-black text-slate-900">Direct UPI Payouts</div>
            <div className="text-[11px] text-slate-500 font-medium">Weekly / On-demand settlements</div>
          </div>
          <div className="p-2">
            <div className="text-xs font-black text-slate-900">Unique QR &amp; Links</div>
            <div className="text-[11px] text-slate-500 font-medium">Real-time live order ledger</div>
          </div>
        </div>

        {/* Error Banner */}
        {formError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Sign Up Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span>Full Name or Clinic / Business Name <span className="text-red-500">*</span></span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Amit Sharma or LifeCare Clinic"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-medium focus:outline-none focus:border-[#1665C1] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span>Mobile Phone Number (Used for Login &amp; WhatsApp) <span className="text-red-500">*</span></span>
              <span className="text-[11px] text-slate-400">10-digit number</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210 or +91 98765 43210"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-sm font-bold focus:outline-none focus:border-[#1665C1] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Create Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-[#1665C1] focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-[#1665C1] focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Desired Referral Code */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#1665C1]" />
                <span>Your Desired Referral Code <span className="text-red-500">*</span></span>
              </label>
              {codeStatus === 'checking' && (
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Checking availability...
                </span>
              )}
              {codeStatus === 'available' && (
                <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Code available!
                </span>
              )}
              {codeStatus === 'taken' && (
                <span className="text-[11px] font-bold text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Code is already taken
                </span>
              )}
            </div>

            <div className="relative">
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="e.g. AMIT10, CAREPLUS, DRGUPTA"
                maxLength={16}
                className={`w-full px-4 py-3 rounded-xl border text-sm font-mono font-black uppercase tracking-wider focus:outline-none transition-all ${
                  codeStatus === 'available'
                    ? 'bg-emerald-50/40 border-emerald-500 text-emerald-950 focus:border-emerald-600'
                    : codeStatus === 'taken'
                    ? 'bg-red-50/40 border-red-400 text-red-900 focus:border-red-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-[#1665C1] focus:bg-white'
                }`}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Your customers will order via:{' '}
              <span className="font-mono font-bold text-[#1665C1]">
                flashxhealth.com/store?ref={code.trim().toUpperCase() || 'YOURCODE'}
              </span>
            </p>
          </div>

          {/* Email & Payout UPI ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>Email Address (Optional)</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. partner@example.com"
                className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-[#1665C1] focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-slate-400" />
                <span>Payout UPI ID (Optional)</span>
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. 9876543210@upi or amit@okaxis"
                className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-[#1665C1] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Partner Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              <span>Partner Channel Type</span>
            </label>
            <select
              value={partnerType}
              onChange={(e) => setPartnerType(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-medium focus:outline-none focus:border-[#1665C1] focus:bg-white"
            >
              <option value="sales_rep">Medical Representative / Field Sales Representative</option>
              <option value="doctor">Doctor / Medical Consultant / Specialist</option>
              <option value="clinic">Clinic / Hospital / Diagnostics Center</option>
              <option value="pharmacy">Pharmacy / Medical Retail Store</option>
              <option value="influencer">Health Influencer / Fitness Creator / Affiliate</option>
            </select>
          </div>

          {/* Terms Agreement Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#1665C1] focus:ring-[#1665C1] w-4 h-4 cursor-pointer"
              />
              <span>
                I agree to the FlashXHealth Partner Terms, agreeing to promote genuine NFC Emergency Cards ethically. I understand commissions are credited per verified order.
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || codeStatus === 'taken'}
            className="w-full py-4 px-6 rounded-2xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white font-black text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[50px] mt-2"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Creating Your Partner Account...</span>
              </>
            ) : (
              <>
                <span>Complete Registration &amp; Get Partner Link</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link: Already have account */}
        <div className="pt-4 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-600">
            Already have an active sales partner account?{' '}
            <Link
              href="/referral"
              className="text-[#1665C1] font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Sign In with Phone &amp; Password</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ReferralSignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <RefreshCw className="w-8 h-8 text-[#1665C1] animate-spin" />
        </div>
      }
    >
      <ReferralSignUpContent />
    </Suspense>
  );
}
