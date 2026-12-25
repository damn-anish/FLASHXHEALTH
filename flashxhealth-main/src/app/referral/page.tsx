'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Sparkles, 
  TrendingUp, 
  Users, 
  CreditCard, 
  Copy, 
  Check, 
  Share2, 
  ExternalLink, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  QrCode, 
  DollarSign, 
  Wallet, 
  ArrowRight, 
  LogOut, 
  Search, 
  Calendar, 
  ShieldCheck, 
  RefreshCw, 
  Tag, 
  UserPlus,
  User, 
  ChevronRight, 
  Edit2, 
  Save, 
  X,
  Phone,
  Mail,
  Building,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  getAllOrders, 
  getAllReferralPartners, 
  getReferralPartnerByCode, 
  getReferralPartnerByPhone,
  authenticateReferralPartner,
  saveReferralPartner, 
  supabase, 
  isSupabaseConfigured 
} from '@/lib/supabase';
import { CardOrder, ReferralPartner } from '@/lib/types';
import { checkRateLimit, recordFailedLogin, clearFailedLogin } from '@/lib/utils';

function ReferralPartnerDashboardContent() {
  const searchParams = useSearchParams();

  // Authentication & Partner State
  const [partner, setPartner] = useState<ReferralPartner | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard Data State
  const [orders, setOrders] = useState<CardOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending' | 'cleared'>('all');

  // UI Modals & Actions
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [newUpiId, setNewUpiId] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Show Toast Helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Check saved partner session on mount or from URL query
  useEffect(() => {
    async function restoreSession() {
      if (searchParams.get('welcome')) {
        showToast('Welcome to FlashXHealth Partner Network! Your partner account is active.');
      }

      const codeFromUrl = searchParams.get('code') || searchParams.get('ref');
      let targetCode = codeFromUrl || '';

      if (!targetCode && typeof window !== 'undefined') {
        try {
          targetCode = sessionStorage.getItem('flashx_partner_code') || '';
        } catch {}
      }

      if (targetCode) {
        setIsAuthenticating(true);
        try {
          const found = await getReferralPartnerByCode(targetCode);
          if (found && found.status === 'active') {
            setPartner(found);
            setNewUpiId(found.upiId || '');
            setNewPhone(found.phone || '');
            setNewPassword(found.password || '');
            await fetchPartnerOrders(found.code);
          }
        } catch (e) {
          console.error('Session restore error:', e);
        } finally {
          setIsAuthenticating(false);
        }
      }
    }
    restoreSession();
  }, [searchParams]);

  // Load orders for active partner
  const fetchPartnerOrders = async (partnerCode: string) => {
    setLoadingOrders(true);
    try {
      const all = await getAllOrders();
      const clean = partnerCode.trim().toUpperCase();
      const filtered = all.filter(
        (o) => o.referralCode && o.referralCode.trim().toUpperCase() === clean
      );
      // Sort newest first
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOrders(filtered);
    } catch (err) {
      console.error('Error fetching partner orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Realtime updates for partner orders
  useEffect(() => {
    if (!partner) return;

    fetchPartnerOrders(partner.code);

    if (isSupabaseConfigured && supabase) {
      const channel = supabase
        .channel('partner-orders-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            fetchPartnerOrders(partner.code);
          }
        )
        .subscribe();

      return () => {
        if (supabase) supabase.removeChannel(channel);
      };
    }
  }, [partner?.code]);

  // Authenticate Partner with Phone Number and Password
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPhone.trim() || !loginPassword.trim()) {
      setAuthError('Please enter both your registered phone number and password.');
      return;
    }

    const safePhone = loginPhone.trim();
    const rateLimit = checkRateLimit('sales', safePhone);
    if (!rateLimit.allowed) {
      const minutes = Math.ceil((rateLimit.remainingMs || 0) / 60000);
      setAuthError(`Too many failed attempts. Please try again in ${minutes} minutes.`);
      return;
    }

    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const res = await authenticateReferralPartner(loginPhone, loginPassword);
      if (res.success && res.partner) {
        clearFailedLogin('sales', safePhone);
        setPartner(res.partner);
        setNewUpiId(res.partner.upiId || '');
        setNewPhone(res.partner.phone || '');
        setNewPassword(res.partner.password || '');
        try {
          sessionStorage.setItem('flashx_partner_code', res.partner.code);
        } catch {}
        showToast(`Welcome back, ${res.partner.name}!`);
        await fetchPartnerOrders(res.partner.code);
      } else {
        recordFailedLogin('sales', safePhone);
        setAuthError(res.error || 'Invalid phone number or password.');
      }
    } catch (err: any) {
      setAuthError('Authentication error. Please check your network and try again.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Logout
  const handleLogout = () => {
    setPartner(null);
    setOrders([]);
    try {
      sessionStorage.removeItem('flashx_partner_code');
    } catch {}
  };

  // Update Profile Info
  const handleSaveProfile = async () => {
    if (!partner) return;
    setSavingProfile(true);
    try {
      const updated: ReferralPartner = {
        ...partner,
        phone: newPhone.trim(),
        password: newPassword.trim(),
        upiId: newUpiId.trim(),
      };
      await saveReferralPartner(updated);
      setPartner(updated);
      setIsEditingProfile(false);
      showToast('Profile settings updated successfully!');
    } catch (err) {
      alert('Could not update profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Referral URL calculation
  const referralUrl = partner 
    ? `https://flashxhealth.com/store?ref=${encodeURIComponent(partner.code)}`
    : '';

  // Copy helpers
  const handleCopyLink = () => {
    if (!referralUrl) return;
    navigator.clipboard.writeText(referralUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyCode = () => {
    if (!partner) return;
    navigator.clipboard.writeText(partner.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  // Share to WhatsApp
  const handleShareWhatsApp = () => {
    if (!partner) return;
    const text = `🚨 *FlashXHealth Emergency Medical ID Card*\n\nHey! I recommend getting a FlashXHealth Contactless NFC Medical Card. In accidents or trauma, emergency doctors can tap your card with their phone to instantly see your blood group, severe allergies, and call your family.\n\n👉 *Order your custom card here (Special Referral Link):*\n${referralUrl}\n\nKeep yourself and your family protected!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  // Financial Calculations
  const totalOrdersCount = orders.length;
  const verifiedOrders = orders.filter((o) => o.paymentStatus === 'verified');
  const totalGrossSales = orders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
  const totalVerifiedSales = verifiedOrders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

  // Commissions
  const totalCommissionEarned = orders.reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);
  const pendingCommission = orders
    .filter((o) => o.commissionStatus !== 'cleared')
    .reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);
  const clearedCommission = orders
    .filter((o) => o.commissionStatus === 'cleared')
    .reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);

  // Filtered Orders for the table
  const filteredOrders = orders.filter((ord) => {
    const q = searchQuery.toLowerCase().trim();
    const matchQuery = 
      !q ||
      ord.orderNumber.toLowerCase().includes(q) ||
      ord.cardholderName.toLowerCase().includes(q) ||
      (ord.shippingAddress?.city || '').toLowerCase().includes(q) ||
      (ord.shippingAddress?.fullName || '').toLowerCase().includes(q);

    if (!matchQuery) return false;

    if (statusFilter === 'verified') return ord.paymentStatus === 'verified';
    if (statusFilter === 'pending') return ord.paymentStatus !== 'verified';
    if (statusFilter === 'cleared') return ord.commissionStatus === 'cleared';
    return true;
  });

  // =========================================================================
  // VIEW: LOGIN SCREEN (PHONE NUMBER + PASSWORD)
  // =========================================================================
  if (!partner) {
    return (
      <div className="min-h-screen pt-24 pb-20 max-w-lg mx-auto px-4 sm:px-6 font-sans">
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-200 space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#1665C1] to-[#38BDF8] text-white flex items-center justify-center mx-auto shadow-md">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#1665C1] text-xs font-black uppercase tracking-wider">
              <span>Partner &amp; Sales Channel Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Sales Partner Sign In
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Enter your registered mobile number and password to access your commissions, sales ledger, and referral link.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">
                Registered Mobile Number:
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  placeholder="e.g. 98765 43210 or +91 98765 43210"
                  autoComplete="tel"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono font-bold text-sm focus:outline-none focus:border-[#1665C1] focus:bg-white min-h-[46px] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">
                Password:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-[#1665C1] focus:bg-white min-h-[46px] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-3.5 px-4 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white font-black text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[48px] mt-2"
            >
              {isAuthenticating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4" />
                  <span>Sign In to Sales Panel</span>
                </>
              )}
            </button>
          </form>

          {/* Sign Up / Create Account Trigger */}
          <div className="text-center pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs text-slate-600">
              Want to earn 20% recurring commissions recommending FlashXHealth Emergency Cards?
            </p>
            <Link
              href="/referral/signup"
              className="w-full py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-black transition-all inline-flex items-center justify-center gap-2 shadow-xs"
            >
              <UserPlus className="w-4 h-4 text-emerald-600" />
              <span>Create New Partner Account (Sign Up)</span>
            </Link>
          </div>

          {/* Security & Support Note */}
          <div className="pt-2 text-center">
            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
              <span>Encrypted partner authentication</span>
            </p>
          </div>

        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW: AUTHENTICATED PARTNER DASHBOARD
  // =========================================================================
  return (
    <div className="pt-24 pb-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-5 z-50 p-3.5 rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700 flex items-center gap-2 text-xs font-bold animate-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HEADER BAR & PARTNER PROFILE SUMMARY                                      */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-black text-[#1665C1] uppercase tracking-widest">
              FLASHXHEALTH SALES CHANNEL
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>Active Partner</span>
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-100 text-blue-800 font-bold">
              Rate: {partner.commissionType === 'percentage' ? `${partner.commissionValue}%` : `₹${partner.commissionValue}/card`}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 font-heading tracking-tight mt-1 flex items-center gap-2.5">
            <span>{partner.name}</span>
            <span className="px-3 py-1 rounded-xl bg-slate-900 text-white font-mono text-sm tracking-wider">
              {partner.code}
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-500">
            Real-time tracking of your customer referrals, commissions, and payment clearances.
          </p>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => fetchPartnerOrders(partner.code)}
            disabled={loadingOrders}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#1665C1] ${loadingOrders ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleShareWhatsApp}
            className="px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share on WhatsApp</span>
          </button>

          <button
            onClick={handleLogout}
            className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E52538] border border-red-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION: REFERRAL LINK & SHARE CARD (THE SALES WEAPON)                    */}
      {/* ========================================================================= */}
      <div className="p-5 sm:p-7 rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[11px] font-mono font-bold">
              <Tag className="w-3 h-3" />
              <span>YOUR UNIQUE REFERRAL CHANNEL</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-heading tracking-tight text-white">
              Share Your Link &amp; Earn 20% on Every Card
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              When patients or customers tap your link or scan your QR code, your partner code <strong className="text-cyan-400 font-mono">{partner.code}</strong> is automatically applied at checkout.
            </p>
          </div>

          {/* Action Hub */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowQrModal(true)}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-all backdrop-blur-xs"
            >
              <QrCode className="w-4 h-4 text-cyan-400" />
              <span>Show QR Code</span>
            </button>

            <button
              onClick={handleCopyCode}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all backdrop-blur-xs"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-300" />}
              <span>{copiedCode ? 'Copied Code!' : `Code: ${partner.code}`}</span>
            </button>
          </div>
        </div>

        {/* Copyable URL Banner */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-2xl bg-black/40 border border-white/10 backdrop-blur-md">
          <div className="flex-1 px-3 py-1 font-mono text-xs text-cyan-300 truncate select-all">
            {referralUrl}
          </div>
          <button
            onClick={handleCopyLink}
            className="px-5 py-2.5 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95 shrink-0"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            <span>{copiedLink ? 'Link Copied! ✓' : 'Copy Referral Link'}</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* KEY METRICS & COMMISSIONS SUMMARY                                         */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        
        {/* Total Orders */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>Referred Orders</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
            {totalOrdersCount}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">
            {verifiedOrders.length} verified &amp; paid
          </p>
        </div>

        {/* Total Sales Volume */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-blue-600 tracking-wider flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-[#1665C1]" />
            <span>Total Sales Volume</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
            ₹{totalGrossSales.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">
            ₹{totalVerifiedSales.toLocaleString('en-IN')} confirmed revenue
          </p>
        </div>

        {/* Pending Payout */}
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-amber-800 tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Pending Payout</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-amber-700 font-heading">
            ₹{pendingCommission.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-amber-800 font-medium">
            Awaiting admin clearance
          </p>
        </div>

        {/* Cleared Payout */}
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Cleared (Paid Out)</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-emerald-700 font-heading">
            ₹{clearedCommission.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-emerald-800 font-medium">
            Settled to your UPI ID
          </p>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* PROFILE & PAYOUT SETTINGS                                                 */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-slate-800 font-bold">
            <User className="w-4 h-4 text-[#1665C1]" />
            <span>Profile &amp; Payout Settings</span>
          </div>
          {!isEditingProfile ? (
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="px-3 py-1.5 rounded-lg text-[#1665C1] hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-3 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          )}
        </div>

        {isEditingProfile ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Phone Number (Login)</label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="e.g. +91 9876543210"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#1665C1]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Password</label>
              <input
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#1665C1]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Payout UPI ID</label>
              <input
                type="text"
                value={newUpiId}
                onChange={(e) => setNewUpiId(e.target.value)}
                placeholder="e.g. name@okaxis"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#1665C1]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Phone Number</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{partner.phone}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Password</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{partner.password ? '••••••••' : 'Not set'}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1665C1] flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Payout UPI ID</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 text-sm">{partner.upiId || 'Not set'}</span>
                  {partner.upiId && (
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(partner.upiId!);
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2000);
                      }}
                      className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      title="Copy UPI ID"
                    >
                      {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ORDERS LEDGER & SALES HISTORY TABLE                                       */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-5 sm:p-7">
        
        {/* Table Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-black text-slate-900 font-heading">
              Referred Sales &amp; Commission Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Detailed list of cards ordered using your referral code {partner.code}.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search orders, names, cities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#1665C1] w-full sm:w-60"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {[
                { id: 'all', label: `All (${orders.length})` },
                { id: 'verified', label: `Paid (${verifiedOrders.length})` },
                { id: 'pending', label: 'Pending Payment' },
                { id: 'cleared', label: 'Payout Cleared' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Orders Table */}
        {filteredOrders.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Tag className="w-6 h-6 text-slate-300" />
            </div>
            <p className="text-sm font-bold text-slate-600">No referred orders found yet</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Share your referral link on WhatsApp or show your QR code to prospective customers to start earning commissions!
            </p>
            <button
              onClick={handleShareWhatsApp}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold shadow-xs hover:bg-[#20bd5a] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share on WhatsApp</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase font-black text-[10px] tracking-wider">
                  <th className="py-3 px-3">Order #</th>
                  <th className="py-3 px-3">Customer &amp; City</th>
                  <th className="py-3 px-3">Package</th>
                  <th className="py-3 px-3">Order Value</th>
                  <th className="py-3 px-3">Your Commission</th>
                  <th className="py-3 px-3">Customer Payment</th>
                  <th className="py-3 px-3">Commission Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((ord) => {
                  const isPaid = ord.paymentStatus === 'verified';
                  const isCleared = ord.commissionStatus === 'cleared';
                  const commission = Number(ord.commissionAmount) || 0;

                  return (
                    <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                      {/* Order Number & Date */}
                      <td className="py-3.5 px-3">
                        <div className="font-mono font-bold text-slate-900">{ord.orderNumber}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                      </td>

                      {/* Customer & City */}
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-800">{ord.cardholderName}</div>
                        <div className="text-[11px] text-slate-500">
                          {ord.shippingAddress?.city || 'India'}
                        </div>
                      </td>

                      {/* Package */}
                      <td className="py-3.5 px-3">
                        <span className="font-bold text-slate-700 uppercase font-mono text-[10px]">
                          {ord.packageType === 'family' ? 'Family (4 Cards)' : 'Single Card'}
                        </span>
                      </td>

                      {/* Order Value */}
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                        ₹{Number(ord.totalPrice).toLocaleString('en-IN')}
                      </td>

                      {/* Your Commission */}
                      <td className="py-3.5 px-3 font-mono font-black text-emerald-700 text-sm">
                        +₹{commission.toLocaleString('en-IN')}
                      </td>

                      {/* Customer Payment Status */}
                      <td className="py-3.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isPaid ? '✓ Customer Paid' : '⏳ Payment Pending'}
                        </span>
                      </td>

                      {/* Commission Status */}
                      <td className="py-3.5 px-3">
                        {isCleared ? (
                          <div className="space-y-0.5">
                            <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Cleared / Paid</span>
                            </span>
                            {ord.commissionClearedTxn && (
                              <div className="text-[10px] font-mono text-slate-400">
                                Ref: {ord.commissionClearedTxn}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                            ⏳ Pending Clearance
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: QR CODE FOR IN-PERSON SCANNING                                     */}
      {/* ========================================================================= */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-mono font-bold text-[#1665C1] uppercase tracking-wider">
                Partner QR Code
              </span>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="font-heading font-black text-slate-900 text-base">
                Scan to Order Emergency Card
              </h3>
              <p className="text-xs text-slate-500">
                Show this QR code to customers on your mobile screen. Tapping opens FlashXHealth Store with your partner code.
              </p>
            </div>

            {/* QR Code Container */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 inline-block shadow-inner mx-auto">
              <QRCodeSVG
                value={referralUrl}
                size={220}
                level="M"
                includeMargin={false}
              />
            </div>

            <div className="font-mono font-bold text-xs text-slate-700 bg-slate-100 p-2 rounded-xl truncate">
              {partner.code}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="flex-1 py-2.5 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {copiedLink ? 'Link Copied! ✓' : 'Copy Link'}
              </button>
              <button
                onClick={() => setShowQrModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function ReferralPartnerDashboard() {
  return (
    <React.Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-[#1665C1] animate-spin" />
          <span className="text-xs font-bold text-slate-600 font-mono tracking-wide">
            Loading Partner Dashboard...
          </span>
        </div>
      </div>
    }>
      <ReferralPartnerDashboardContent />
    </React.Suspense>
  );
}
