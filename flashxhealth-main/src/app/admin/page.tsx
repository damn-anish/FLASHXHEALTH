'use client';

import React, { useState, useEffect } from 'react';
import { 
  Printer, 
  Download, 
  Layers, 
  CheckCircle2, 
  Clock, 
  Truck, 
  Search, 
  QrCode, 
  Sparkles, 
  RefreshCw, 
  CreditCard, 
  Check, 
  Copy, 
  ExternalLink, 
  ShieldCheck, 
  AlertCircle, 
  Key, 
  User, 
  Users, 
  Phone, 
  ArrowRight, 
  X, 
  Send, 
  FileCheck, 
  Lock, 
  Unlock, 
  LogOut, 
  Eye, 
  EyeOff, 
  ShieldAlert, 
  PlusCircle, 
  Trash2,
  PackageCheck,
  Calendar,
  MapPin,
  FileText,
  Tag,
  Wallet,
  Percent,
  TrendingUp,
  Banknote,
  Share2,
  Building2,
  UserPlus,
  Edit3,
  ChevronRight,
  BadgeCheck,
  Save
} from 'lucide-react';
import CardPrintPreview from '@/components/CardPrintPreview';
import { 
  getAllOrders, 
  updateOrderStatus, 
  verifyOrderPayment, 
  rejectOrderPayment, 
  provisionUserFromOrder, 
  createOrder, 
  deleteOrder,
  clearStoredOrders, 
  getAllReferralPartners,
  saveReferralPartner,
  deleteReferralPartner,
  clearPartnerCommissions,
  supabase, 
  isSupabaseConfigured 
} from '@/lib/supabase';
import { CardOrder, BloodGroup, CardFinish, ReferralPartner } from '@/lib/types';
import { formatCardUniqueId, getCardEmergencyUrl } from '@/lib/nfcUtils';
import { checkRateLimit, recordFailedLogin, clearFailedLogin } from '@/lib/utils';

export default function AdminPage() {
  const [orders, setOrders] = useState<CardOrder[]>([]);
  const [partners, setPartners] = useState<ReferralPartner[]>([]);
  const [loading, setLoading] = useState(true);

  // Top-level Admin Navigation Tab: 'orders' | 'channels'
  const [activeAdminTab, setActiveAdminTab] = useState<'orders' | 'channels'>('orders');

  // Unified Filter & Search (Orders Tab)
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_verification' | 'verified' | 'pending_print' | 'printed' | 'shipped' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Referral Channels Search & Filter (Channels Tab)
  const [channelSearch, setChannelSearch] = useState<string>('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'active' | 'pending_payout' | 'inactive'>('all');

  // Modals (Orders Tab)
  const [credentialModalOrder, setCredentialModalOrder] = useState<CardOrder | null>(null);
  const [printModalOrder, setPrintModalOrder] = useState<CardOrder | null>(null);
  const [activePrintMemberIndex, setActivePrintMemberIndex] = useState<number>(0);

  // Modals (Channels Tab)
  const [payoutModalPartner, setPayoutModalPartner] = useState<ReferralPartner | null>(null);
  const [payoutTxnRef, setPayoutTxnRef] = useState<string>('');
  const [isClearingPayout, setIsClearingPayout] = useState<boolean>(false);

  const [channelOrdersModal, setChannelOrdersModal] = useState<{ partner: ReferralPartner; orders: CardOrder[] } | null>(null);

  const [isAddChannelOpen, setIsAddChannelOpen] = useState<boolean>(false);
  const [channelEditingPartner, setChannelEditingPartner] = useState<ReferralPartner | null>(null);
  const [channelForm, setChannelForm] = useState<Partial<ReferralPartner>>({
    code: '',
    name: '',
    phone: '',
    password: '',
    email: '',
    upiId: '',
    commissionType: 'percentage',
    commissionValue: 20,
    status: 'active',
    notes: '',
  });
  const [channelFormError, setChannelFormError] = useState<string | null>(null);
  const [isSavingChannel, setIsSavingChannel] = useState<boolean>(false);

  // Copy Feedback & Actions
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Admin Authentication State
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [adminUsername, setAdminUsername] = useState<string>('admin');

  // Login Form State
  const [loginUser, setLoginUser] = useState<string>('admin');
  const [loginPass, setLoginPass] = useState<string>('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmittingLogin, setIsSubmittingLogin] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersData, partnersData] = await Promise.all([
        getAllOrders(),
        getAllReferralPartners()
      ]);
      setOrders(ordersData);
      setPartners(partnersData);
    } catch (err) {
      console.error('Error fetching admin data', err);
    } finally {
      setLoading(false);
    }
  };

  // Verify admin session on mount
  useEffect(() => {
    async function checkAuth() {
      setAuthLoading(true);
      try {
        const res = await fetch('/api/admin/auth', { method: 'GET' });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setIsAdminAuthenticated(true);
            setAdminUsername(data.username || 'admin');
            await loadData();
          } else {
            setIsAdminAuthenticated(false);
          }
        } else {
          setIsAdminAuthenticated(false);
        }
      } catch (err) {
        console.error('Failed to verify admin auth', err);
        setIsAdminAuthenticated(false);
      } finally {
        setAuthLoading(false);
      }
    }
    checkAuth();
  }, []);

  // Real-time listener on orders and referral partners
  useEffect(() => {
    if (!isAdminAuthenticated) return;

    if (isSupabaseConfigured && supabase) {
      const channel = supabase
        .channel('admin-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          (payload) => {
            console.log('Realtime change detected in orders:', payload);
            loadData();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'referral_partners' },
          (payload) => {
            console.log('Realtime change detected in referral_partners:', payload);
            loadData();
          }
        )
        .subscribe();

      return () => {
        if (supabase) supabase.removeChannel(channel);
      };
    }
  }, [isAdminAuthenticated]);



  const handleClearLocalCache = () => {
    if (!confirm('Are you sure you want to clear local sample orders?')) return;
    clearStoredOrders();
    loadData();
    setActionMessage({ type: 'success', text: 'Local demo orders cleared.' });
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmittingLogin(true);

    const username = loginUser.trim();
    const rateLimit = checkRateLimit('admin', username);
    if (!rateLimit.allowed) {
      const minutes = Math.ceil((rateLimit.remainingMs || 0) / 60000);
      setLoginError(`Too many failed attempts. Please try again in ${minutes} minutes.`);
      setIsSubmittingLogin(false);
      return;
    }

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUser.trim(),
          password: loginPass,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        clearFailedLogin('admin', username);
        setIsAdminAuthenticated(true);
        setAdminUsername(data.username || 'admin');
        setLoginPass('');
        await loadData();
      } else {
        recordFailedLogin('admin', username);
        setLoginError(data.error || 'Authentication failed. Please check your admin credentials.');
      }
    } catch (err) {
      console.error('Error logging in as admin:', err);
      setLoginError('Network error while authenticating. Please try again.');
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch (err) {
      console.error('Error logging out:', err);
    } finally {
      setIsAdminAuthenticated(false);
      setOrders([]);
      setPrintModalOrder(null);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: CardOrder['status']) => {
    await updateOrderStatus(orderId, newStatus);
    const target = orders.find((o) => o.id === orderId);
    if (target && target.paymentStatus === 'verified' && (newStatus === 'shipped' || newStatus === 'delivered')) {
      const provisioned = await provisionUserFromOrder({ ...target, status: newStatus });
      if (provisioned) {
        setActionMessage({ type: 'success', text: `Order marked as ${newStatus} & User profile provisioned in database!` });
        setTimeout(() => setActionMessage(null), 4000);
      }
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
  };

  const handleVerifyPayment = async (order: CardOrder) => {
    const accessCode = order.accessCode || `FXH-${Math.floor(1000 + Math.random() * 9000)}`;
    const updated = await verifyOrderPayment(order.id, accessCode);
    if (updated) {
      // verifyOrderPayment internally auto-provisions the user profile
      setActionMessage({ type: 'success', text: `Payment verified & User profile activated in database!` });
      setTimeout(() => setActionMessage(null), 4000);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      setCredentialModalOrder(updated);
    }
  };

  const handleRejectPayment = async (orderId: string) => {
    if (!confirm('Are you sure you want to mark this payment as rejected?')) return;
    await rejectOrderPayment(orderId, 'Payment could not be verified on UPI statement');
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'rejected' } : o))
    );
    setActionMessage({ type: 'error', text: 'Order payment rejected.' });
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleDeleteOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Are you sure you want to permanently delete Order #${orderNumber} from database?`)) return;
    try {
      await deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId && o.orderNumber !== orderNumber));
      setActionMessage({ type: 'success', text: `Order #${orderNumber} permanently deleted from database.` });
      setTimeout(() => setActionMessage(null), 3000);
    } catch (e) {
      console.error('Delete order error:', e);
      alert('Failed to delete order.');
    }
  };

  const openPrintModal = (order: CardOrder) => {
    setPrintModalOrder(order);
    setActivePrintMemberIndex(0);
  };

  // Metrics Calculations
  const pendingPaymentsCount = orders.filter((o) => o.paymentStatus === 'pending_verification').length;
  const verifiedPaymentsCount = orders.filter((o) => o.paymentStatus === 'verified').length;
  const rejectedPaymentsCount = orders.filter((o) => o.paymentStatus === 'rejected').length;
  const pendingPrintCount = orders.filter((o) => o.status === 'pending_print' && o.paymentStatus === 'verified').length;
  const printedCount = orders.filter((o) => o.status === 'printed').length;
  const shippedCount = orders.filter((o) => o.status === 'shipped' || o.status === 'delivered').length;
  const totalVerifiedRevenue = orders
    .filter((o) => o.paymentStatus === 'verified')
    .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

  // Filtered Orders List
  const filteredOrders = orders.filter((order) => {
    // Status Filter
    if (statusFilter === 'pending_verification' && order.paymentStatus !== 'pending_verification') return false;
    if (statusFilter === 'verified' && order.paymentStatus !== 'verified') return false;
    if (statusFilter === 'rejected' && order.paymentStatus !== 'rejected') return false;
    if (statusFilter === 'pending_print' && order.status !== 'pending_print') return false;
    if (statusFilter === 'printed' && order.status !== 'printed') return false;
    if (statusFilter === 'shipped' && order.status !== 'shipped' && order.status !== 'delivered') return false;

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchesOrderNum = order.orderNumber.toLowerCase().includes(q);
      const matchesName = order.cardholderName.toLowerCase().includes(q);
      const matchesPhone = order.shippingAddress?.phone?.toLowerCase().includes(q) || false;
      const matchesEmail = order.shippingAddress?.email?.toLowerCase().includes(q) || false;
      const matchesUtr = order.upiTransactionId?.toLowerCase().includes(q) || false;
      const matchesAccess = order.accessCode?.toLowerCase().includes(q) || false;
      const matchesBlood = order.bloodGroup?.toLowerCase().includes(q) || false;
      const matchesCity = order.shippingAddress?.city?.toLowerCase().includes(q) || false;
      const matchesMember = order.members?.some((m) => m.cardholderName.toLowerCase().includes(q) || m.emergencyContactName.toLowerCase().includes(q)) || false;

      return matchesOrderNum || matchesName || matchesPhone || matchesEmail || matchesUtr || matchesAccess || matchesBlood || matchesCity || matchesMember;
    }

    return true;
  });

  // Referral Channels Metrics Calculations
  const referralOrders = orders.filter((o) => Boolean(o.referralCode));
  const totalReferralSalesVolume = referralOrders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
  const totalPendingCommission = referralOrders
    .filter((o) => o.commissionStatus === 'pending')
    .reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);
  const totalClearedCommission = referralOrders
    .filter((o) => o.commissionStatus === 'cleared')
    .reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);
  const activePartnersCount = partners.filter((p) => p.status === 'active').length;
  const partnersWithPendingPayout = partners.filter((p) => {
    const pendingSum = orders
      .filter((o) => o.referralCode?.toUpperCase() === p.code.toUpperCase() && o.commissionStatus === 'pending')
      .reduce((s, o) => s + (Number(o.commissionAmount) || 0), 0);
    return pendingSum > 0;
  });

  // Filtered Partners List
  const filteredPartners = partners.filter((partner) => {
    if (channelFilter === 'active' && partner.status !== 'active') return false;
    if (channelFilter === 'inactive' && partner.status !== 'inactive') return false;
    if (channelFilter === 'pending_payout') {
      const pendingSum = orders
        .filter((o) => o.referralCode?.toUpperCase() === partner.code.toUpperCase() && o.commissionStatus === 'pending')
        .reduce((s, o) => s + (Number(o.commissionAmount) || 0), 0);
      if (pendingSum <= 0) return false;
    }

    if (channelSearch.trim()) {
      const q = channelSearch.toLowerCase().trim();
      const matchesCode = partner.code.toLowerCase().includes(q);
      const matchesName = partner.name.toLowerCase().includes(q);
      const matchesPhone = partner.phone?.toLowerCase().includes(q) || false;
      const matchesEmail = partner.email?.toLowerCase().includes(q) || false;
      const matchesUpi = partner.upiId?.toLowerCase().includes(q) || false;
      const matchesNotes = partner.notes?.toLowerCase().includes(q) || false;
      return matchesCode || matchesName || matchesPhone || matchesEmail || matchesUpi || matchesNotes;
    }
    return true;
  });

  // Channel Partner Actions
  const handleOpenAddChannel = (partnerToEdit?: ReferralPartner) => {
    if (partnerToEdit) {
      setChannelEditingPartner(partnerToEdit);
      setChannelForm({ ...partnerToEdit });
    } else {
      setChannelEditingPartner(null);
      setChannelForm({
        code: '',
        name: '',
        phone: '',
        password: '',
        email: '',
        upiId: '',
        commissionType: 'percentage',
        commissionValue: 20,
        status: 'active',
        notes: '',
      });
    }
    setChannelFormError(null);
    setIsAddChannelOpen(true);
  };

  const handleSaveChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelForm.code?.trim() || !channelForm.name?.trim()) {
      setChannelFormError('Please enter both a Referral Code and Partner Name.');
      return;
    }

    const cleanCode = channelForm.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) {
      setChannelFormError('Referral Code must contain alphanumeric characters.');
      return;
    }

    // Check duplicate code if creating new
    if (!channelEditingPartner && partners.some((p) => p.code.toUpperCase() === cleanCode)) {
      setChannelFormError(`Referral code "${cleanCode}" is already in use by another partner.`);
      return;
    }

    setIsSavingChannel(true);
    setChannelFormError(null);
    try {
      const partnerObj: ReferralPartner = {
        id: channelEditingPartner?.id || channelForm.id || `partner_${Date.now()}`,
        code: cleanCode,
        name: channelForm.name.trim(),
        phone: channelForm.phone?.trim() || '',
        password: channelForm.password?.trim() || channelEditingPartner?.password || 'partner123',
        email: channelForm.email?.trim() || '',
        upiId: channelForm.upiId?.trim() || '',
        commissionType: channelForm.commissionType || 'percentage',
        commissionValue: Number(channelForm.commissionValue) || (channelForm.commissionType === 'fixed' ? 60 : 20),
        status: channelForm.status || 'active',
        notes: channelForm.notes?.trim() || '',
        createdAt: channelEditingPartner?.createdAt || new Date().toISOString(),
      };

      await saveReferralPartner(partnerObj);
      await loadData();
      setIsAddChannelOpen(false);
      setChannelEditingPartner(null);
      setActionMessage({
        type: 'success',
        text: `Partner "${partnerObj.name}" (${partnerObj.code}) saved successfully!`
      });
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      console.error('Error saving channel partner', err);
      setChannelFormError(err?.message || 'Failed to save sales partner');
    } finally {
      setIsSavingChannel(false);
    }
  };

  const handleTogglePartnerStatus = async (partner: ReferralPartner) => {
    const newStatus: ReferralPartner['status'] = partner.status === 'active' ? 'inactive' : 'active';
    const updated: ReferralPartner = { ...partner, status: newStatus };
    await saveReferralPartner(updated);
    setPartners((prev) => prev.map((p) => p.id === partner.id ? updated : p));
    setActionMessage({
      type: 'success',
      text: `Partner ${partner.code} is now ${newStatus}.`
    });
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleDeletePartner = async (partner: ReferralPartner) => {
    if (!confirm(`Are you sure you want to delete partner "${partner.name}" (${partner.code})? Historical order commission records will remain intact.`)) return;
    try {
      await deleteReferralPartner(partner.id);
      setPartners((prev) => prev.filter((p) => p.id !== partner.id));
      setActionMessage({
        type: 'success',
        text: `Partner ${partner.code} deleted.`
      });
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      console.error('Delete partner error', err);
      alert('Failed to delete partner.');
    }
  };

  const handleClearPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutModalPartner) return;
    if (!payoutTxnRef.trim()) {
      alert('Please enter a bank transaction reference or UTR number.');
      return;
    }

    setIsClearingPayout(true);
    try {
      const pendingOrders = orders.filter(
        (o) => o.referralCode?.toUpperCase() === payoutModalPartner.code.toUpperCase() && o.commissionStatus === 'pending'
      );
      const orderIds = pendingOrders.map((o) => o.id);
      const totalAmount = pendingOrders.reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);

      const success = await clearPartnerCommissions(orderIds, payoutTxnRef.trim());
      if (success) {
        await loadData();
        setActionMessage({
          type: 'success',
          text: `Cleared ₹${totalAmount.toLocaleString('en-IN')} commission for ${payoutModalPartner.name} (Ref: ${payoutTxnRef.trim()})!`
        });
        setTimeout(() => setActionMessage(null), 4000);
        setPayoutModalPartner(null);
        setPayoutTxnRef('');
      } else {
        alert('Could not clear commission. Please check console for details.');
      }
    } catch (err: any) {
      console.error('Error in payout settlement', err);
      alert('Error clearing payout: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsClearingPayout(false);
    }
  };

  // Login Gate
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-[#E52538] animate-spin" />
          <span className="text-xs font-bold text-slate-600 font-mono tracking-wide">
            Authenticating Admin Portal...
          </span>
        </div>
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#E52538] flex items-center justify-center mx-auto shadow-xs">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 font-heading tracking-tight">
              FlashXHealth Console
            </h1>
            <p className="text-xs text-slate-500">
              Enter your credentials to manage orders, payments, and card production.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#E52538] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                Admin Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="admin"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-[#E52538]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                Admin Password
              </label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-[#E52538]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmittingLogin}
              className="w-full py-3.5 rounded-xl bg-[#E52538] hover:bg-[#C01526] text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmittingLogin ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
              <span>{isSubmittingLogin ? 'Signing In...' : 'Sign In to Operations Console'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 font-sans">
      
      {/* ========================================================================= */}
      {/* ================= HEADER & GLOBAL TOOLBAR =============================== */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 font-heading tracking-tight">
            Admin Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage orders, verify payments, print cards, and track partner referrals.
          </p>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {actionMessage && (
            <span className={`text-xs font-bold px-3 py-1.5 rounded-xl animate-in fade-in ${
              actionMessage.type === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-red-100 text-red-800 border border-red-300'
            }`}>
              {actionMessage.text}
            </span>
          )}

          <button
            onClick={loadData}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors"
            title="Refresh Orders & Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden xs:inline">Refresh</span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700 font-bold">
            <User className="w-3.5 h-3.5 text-[#E52538]" />
            <span>{adminUsername}</span>
          </div>

          <button
            onClick={handleAdminLogout}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-[#E52538] hover:border-red-200 border border-slate-200 text-slate-700 text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
            title="Log Out of Admin Console"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ================= TOP TABS: ORDERS vs SALES CHANNELS ==================== */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveAdminTab('orders')}
          className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center gap-2.5 cursor-pointer ${
            activeAdminTab === 'orders'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4 text-[#E52538]" />
          <span>Orders &amp; Production</span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
            activeAdminTab === 'orders' ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'
          }`}>
            {orders.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveAdminTab('channels')}
          className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center gap-2.5 cursor-pointer relative ${
            activeAdminTab === 'channels'
              ? 'bg-[#1665C1] text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Share2 className="w-4 h-4 text-[#25D366]" />
          <span>Sales Channels &amp; Referrals</span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
            activeAdminTab === 'channels' ? 'bg-blue-800 text-white' : 'bg-slate-100 text-slate-700'
          }`}>
            {partners.length}
          </span>
          {totalPendingCommission > 0 && (
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
          )}
        </button>
      </div>

      {activeAdminTab === 'orders' && (
        <div className="space-y-6">

      {/* ========================================================================= */}
      {/* ================= KEY METRICS & KPI SUMMARY ============================= */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        
        {/* Total Orders */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>Total Orders</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
            {orders.length}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">All registered orders</p>
        </div>

        {/* Pending Payments */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Pending Payments</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 font-heading">
            {pendingPaymentsCount}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">Needs statement verification</p>
        </div>

        {/* Ready for Print */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-[#1665C1] tracking-wider flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5 text-[#1665C1]" />
            <span>Ready for Print</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-[#1665C1] font-heading">
            {pendingPrintCount}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">Verified &amp; in queue</p>
        </div>

        {/* Dispatched & Shipped */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Shipped / Delivered</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 font-heading">
            {shippedCount}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">Vault profile active</p>
        </div>

        {/* Total Confirmed Revenue */}
        <div className="col-span-2 sm:col-span-2 lg:col-span-1 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-[#E52538]" />
            <span>Confirmed Revenue</span>
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
            ₹{totalVerifiedRevenue.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">Direct UPI settlement</p>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* ================= SEARCH & STATUS FILTER BAR ============================ */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        
        {/* Search Bar */}
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search order #, customer, phone, UTR, blood group, city, access code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#E52538]"
          />
        </div>

        {/* Quick Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'pending_verification', label: `Pending Payment (${pendingPaymentsCount})` },
            { id: 'verified', label: `Paid (${verifiedPaymentsCount})` },
            { id: 'pending_print', label: `Needs Print (${pendingPrintCount})` },
            { id: 'printed', label: `Printed (${printedCount})` },
            { id: 'shipped', label: `Shipped (${shippedCount})` },
            { id: 'rejected', label: `Rejected (${rejectedPaymentsCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ================= UNIFIED ORDERS LIST & STATUS CARDS ==================== */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 sm:p-16 text-center text-slate-500 border border-slate-200 shadow-xs space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <CreditCard className="w-7 h-7 text-slate-400" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg text-slate-800 font-heading">
                {orders.length === 0 ? 'No Orders Received Yet' : 'No Orders Match Filter'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                {orders.length === 0
                  ? 'Customer orders placed on the checkout page will appear here automatically in real time.'
                  : 'Try selecting a different filter pill or clearing your search query.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href="/checkout"
                target="_blank"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Checkout Page</span>
              </a>
            </div>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isVerified = order.paymentStatus === 'verified';
            const isRejected = order.paymentStatus === 'rejected';
            const isPendingPayment = order.paymentStatus === 'pending_verification';

            const isPendingPrint = order.status === 'pending_print';
            const isPrinted = order.status === 'printed';
            const isShipped = order.status === 'shipped';
            const isDelivered = order.status === 'delivered';

            const customerPhone = order.shippingAddress?.phone || '';
            const accessCode = order.accessCode || `FXH-${order.orderNumber.slice(-4)}`;
            const vaultUrl = `https://flashxhealth.com/dashboard?accessCode=${accessCode}&phone=${encodeURIComponent(customerPhone)}`;

            const membersCount = order.members?.length || 1;
            const primaryMember = order.members?.[0];
            const cardUniqueId = primaryMember?.cardId || order.cardId || formatCardUniqueId(order.id);

            return (
              <div
                key={order.id}
                className={`p-5 sm:p-6 rounded-3xl bg-white border transition-all shadow-xs space-y-4 ${
                  isVerified
                    ? 'border-emerald-200 hover:border-emerald-300'
                    : isRejected
                    ? 'border-red-200 bg-red-50/10'
                    : 'border-amber-200 hover:border-amber-300 bg-amber-50/10'
                }`}
              >
                {/* 1. Order Header Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-black text-sm text-slate-900">
                      #{order.orderNumber}
                    </span>

                    {/* Package Type */}
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 flex items-center gap-1">
                      {order.packageType === 'family' ? <Users className="w-3.5 h-3.5 text-[#E52538]" /> : <CreditCard className="w-3.5 h-3.5 text-[#1665C1]" />}
                      <span>{order.packageType === 'family' ? 'Family 4-Pack (4 Cards)' : 'Single Emergency Card'}</span>
                    </span>

                    {/* Amount */}
                    <span className="px-2 py-0.5 rounded-md text-xs font-black bg-slate-900 text-white font-mono">
                      ₹{order.totalPrice}
                    </span>

                    {/* Creation Date */}
                    {order.createdAt && (
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      </span>
                    )}

                    {/* Referral Attribution */}
                    {order.referralCode && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-indigo-500" />
                        <span>Ref: {order.referralCode}</span>
                        <span className="text-[10px] text-indigo-500 font-mono">
                          (₹{order.commissionAmount || 0} &bull; {order.commissionStatus === 'cleared' ? 'Cleared' : 'Pending'})
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Dual Status Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Payment Status Pill */}
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1 ${
                      isVerified
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : isRejected
                        ? 'bg-red-100 text-red-800 border border-red-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                    }`}>
                      {isVerified ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : isRejected ? <AlertCircle className="w-3.5 h-3.5 text-red-600" /> : <Clock className="w-3.5 h-3.5 text-amber-600" />}
                      <span>{isVerified ? 'Payment Verified' : isRejected ? 'Payment Rejected' : 'Awaiting Payment'}</span>
                    </span>

                    {/* Production / Fulfillment Status Pill */}
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1 ${
                      isDelivered
                        ? 'bg-emerald-100 text-emerald-800'
                        : isShipped
                        ? 'bg-purple-100 text-purple-800 border border-purple-200'
                        : isPrinted
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {isDelivered ? <CheckCircle2 className="w-3.5 h-3.5" /> : isShipped ? <Truck className="w-3.5 h-3.5" /> : isPrinted ? <Printer className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      <span>Card Status: {order.status.replace('_', ' ')}</span>
                    </span>
                  </div>
                </div>

                {/* 2. Order Body: Customer, Members & Delivery Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Column 1: Cardholder & Member Details */}
                  <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                    <div className="text-[10px] font-black uppercase text-[#E52538] tracking-wider flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      <span>Card Details ({membersCount} Card{membersCount > 1 ? 's' : ''})</span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span>{order.cardholderName}</span>
                        <span className="px-2 py-0.5 rounded-md bg-[#E52538] text-white font-mono font-black text-xs">
                          {order.bloodGroup}
                        </span>
                      </div>

                      {primaryMember?.emergencyContactName && (
                        <div className="text-xs text-slate-600">
                          ICE: <strong className="text-slate-800">{primaryMember.emergencyContactName}</strong>{primaryMember.emergencyContactRelation && primaryMember.emergencyContactRelation.toLowerCase() !== 'next of kin' ? ` (${primaryMember.emergencyContactRelation})` : ''}
                          {primaryMember.emergencyPhone && (
                            <div className="font-mono text-slate-700">{primaryMember.emergencyPhone}</div>
                          )}
                        </div>
                      )}

                      {/* If Family 4-Pack: Show other members summary */}
                      {order.packageType === 'family' && order.members && order.members.length > 1 && (
                        <div className="pt-1.5 border-t border-slate-200 space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Other Members in Pack:</span>
                          <div className="space-y-0.5">
                            {order.members.slice(1).map((m, idx) => (
                              <div key={idx} className="text-xs text-slate-700 flex items-center justify-between">
                                <span className="truncate">{m.cardholderName || `Member ${idx + 2}`}</span>
                                <span className="font-mono font-bold text-slate-900 text-[11px]">{m.bloodGroup}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="pt-1 text-[11px] font-mono text-slate-500">
                        Card ID: <strong className="text-[#E52538]">{cardUniqueId}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Shipping & Delivery Address */}
                  <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                    <div className="text-[10px] font-black uppercase text-[#1665C1] tracking-wider flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Delivery Address</span>
                    </div>

                    <div className="text-xs text-slate-700 space-y-0.5">
                      <div className="font-bold text-slate-900">{order.shippingAddress?.fullName || order.cardholderName}</div>
                      <div>{order.shippingAddress?.addressLine1}</div>
                      {order.shippingAddress?.addressLine2 && <div>{order.shippingAddress.addressLine2}</div>}
                      <div>
                        {order.shippingAddress?.city}, {order.shippingAddress?.state} - <strong className="font-mono">{order.shippingAddress?.postalCode}</strong>
                      </div>
                      <div className="pt-1 font-mono font-bold text-slate-800 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#1665C1]" />
                        <span>{order.shippingAddress?.phone}</span>
                      </div>
                      {order.shippingAddress?.email && (
                        <div className="text-[11px] text-slate-500 truncate">{order.shippingAddress.email}</div>
                      )}
                    </div>
                  </div>

                  {/* Column 3: Payment & Vault Credentials */}
                  <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                    <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1">
                      <Key className="w-3.5 h-3.5" />
                      <span>Payment Statement &amp; Vault</span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Payment ID / UTR:</span>
                        <span className="font-mono font-bold text-slate-900 truncate max-w-[130px]">{order.upiTransactionId || 'UPI_DIRECT'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Payee UPI:</span>
                        <span className="font-mono text-slate-700">{order.upiId || 'sooryatej@ptyes'}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                        <span className="text-slate-500">Vault Access PIN:</span>
                        <span className="font-mono font-black text-[#E52538] text-sm">{accessCode}</span>
                      </div>
                      {isVerified && (
                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(vaultUrl, `vault_${order.id}`)}
                            className="text-[11px] font-bold text-[#1665C1] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === `vault_${order.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === `vault_${order.id}` ? 'Copied Login Link!' : 'Copy Customer Login URL'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

                {/* 3. Action Controls Row: Payment Verification, Status Stepper & Print Trigger */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  
                  {/* Left Action: Payment Controls */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {isPendingPayment ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleVerifyPayment(order)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verify Payment</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRejectPayment(order.id)}
                          className="px-3 py-2 rounded-xl bg-white hover:bg-red-50 text-[#E52538] border border-red-200 font-bold text-xs cursor-pointer active:scale-95 transition-all"
                        >
                          Reject
                        </button>
                      </>
                    ) : isVerified ? (
                      <>
                        {customerPhone && (
                          <a
                            href={`https://wa.me/${customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                              `Hi ${order.cardholderName}, your FlashXHealth payment of ₹${order.totalPrice} for Order #${order.orderNumber} is CONFIRMED! ✅\n\nAccess your Emergency Health Vault to edit details, add emergency contacts & upload medical records:\n${vaultUrl}\n\nYour Access Code: ${accessCode}\nYour physical card is now queued for print & dispatch!`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black text-xs flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>WhatsApp Credentials</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => setCredentialModalOrder(order)}
                          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Key className="w-3.5 h-3.5 text-slate-500" />
                          <span>Credentials</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleVerifyPayment(order)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                      >
                        Re-verify Payment
                      </button>
                    )}
                  </div>

                  {/* Right Action: Card Production Stepper + Print Trigger */}
                  <div className="flex items-center gap-2 flex-wrap">
                    
                    {/* Status Stepper Dropdown / Buttons */}
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
                      {(['pending_print', 'printed', 'shipped', 'delivered'] as CardOrder['status'][]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(order.id, st)}
                          className={`px-2.5 py-1 rounded-lg capitalize transition-all cursor-pointer ${
                            order.status === st
                              ? 'bg-white text-slate-900 shadow-xs font-black'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      ))}
                    </div>

                    {/* Preview & Print Card Button */}
                    <button
                      type="button"
                      onClick={() => openPrintModal(order)}
                      className="px-4 py-2 rounded-xl bg-[#E52538] hover:bg-[#C01526] text-white font-black text-xs shadow-md hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Preview &amp; Print Card</span>
                    </button>

                    {/* Delete Order Button */}
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(order.id, order.orderNumber)}
                      title="Permanently delete order from database"
                      className="p-2 rounded-xl text-slate-400 hover:text-[#E52538] hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                  </div>

                </div>

              </div>
            );
          })
        )}
      </div>
      </div>
      )}

      {/* ========================================================================= */}
      {/* ================= TAB 2: SALES CHANNELS & REFERRALS ===================== */}
      {/* ========================================================================= */}
      {activeAdminTab === 'channels' && (
        <div className="space-y-6">
          {/* ========================================================================= */}
          {/* ================= REFERRAL CHANNELS EXECUTIVE SUMMARY =================== */}
          {/* ========================================================================= */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            
            {/* Total Referral Revenue */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                <span>Referred Sales</span>
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
                ₹{totalReferralSalesVolume.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">{referralOrders.length} orders via partner links</p>
            </div>

            {/* Total Referred Orders */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-slate-600" />
                <span>Referred Orders</span>
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
                {referralOrders.length}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Attributed transactions</p>
            </div>

            {/* Pending Commissions */}
            <div className="p-4 rounded-2xl bg-white border border-amber-200 shadow-xs space-y-1 bg-amber-50/20">
              <span className="text-[10px] font-black uppercase text-amber-700 tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Pending Payouts</span>
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-600 font-heading">
                ₹{totalPendingCommission.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-amber-700 font-medium">
                {partnersWithPendingPayout.length} partner{partnersWithPendingPayout.length !== 1 ? 's' : ''} awaiting payout
              </p>
            </div>

            {/* Cleared Commissions */}
            <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs space-y-1 bg-emerald-50/20">
              <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Cleared Payouts</span>
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 font-heading">
                ₹{totalClearedCommission.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-emerald-700 font-medium">Settled &amp; UTR recorded</p>
            </div>

            {/* Active Channels */}
            <div className="col-span-2 sm:col-span-2 lg:col-span-1 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#1665C1]" />
                <span>Active Channels</span>
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
                {activePartnersCount} <span className="text-sm text-slate-400 font-normal">/ {partners.length}</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Field reps &amp; clinics</p>
            </div>

          </div>

          {/* ========================================================================= */}
          {/* ================= CHANNEL CONTROLS & FILTER BAR ========================= */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-lg">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search partner name, code, phone, UPI, notes..."
                value={channelSearch}
                onChange={(e) => setChannelSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#1665C1]"
              />
            </div>

            {/* Filter Pills & Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {[
                  { id: 'all', label: `All (${partners.length})` },
                  { id: 'active', label: `Active (${partners.filter((p) => p.status === 'active').length})` },
                  { id: 'pending_payout', label: `Pending Payout (${partnersWithPendingPayout.length})` },
                  { id: 'inactive', label: `Inactive (${partners.filter((p) => p.status === 'inactive').length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChannelFilter(tab.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      channelFilter === tab.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleOpenAddChannel()}
                className="px-3.5 py-1.5 rounded-xl bg-[#1665C1] hover:bg-blue-700 text-white text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Add Partner</span>
              </button>

              <a
                href="/referral"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Open Sales Rep Portal in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Rep Portal</span>
              </a>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* ================= SALES CHANNEL PARTNERS LIST =========================== */}
          {/* ========================================================================= */}
          <div className="space-y-4">
            {filteredPartners.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center text-slate-500 border border-slate-200 shadow-xs space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1665C1] flex items-center justify-center mx-auto">
                  <Share2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-black text-base sm:text-lg text-slate-800 font-heading">
                    {partners.length === 0 ? 'No Sales Partners Configured' : 'No Channels Match Filter'}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                    {partners.length === 0
                      ? 'Add direct sales representatives, doctors, or clinics to issue referral links and track commissions.'
                      : 'Try selecting a different filter pill or clearing your search term.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAddChannel()}
                  className="px-4 py-2.5 rounded-xl bg-[#1665C1] hover:bg-blue-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create First Partner Channel</span>
                </button>
              </div>
            ) : (
              filteredPartners.map((partner) => {
                const partnerOrders = orders.filter(
                  (o) => o.referralCode?.toUpperCase() === partner.code.toUpperCase()
                );
                const partnerTotalSales = partnerOrders.reduce(
                  (sum, o) => sum + (Number(o.totalPrice) || 0),
                  0
                );
                const pendingOrders = partnerOrders.filter((o) => o.commissionStatus === 'pending');
                const pendingPayout = pendingOrders.reduce(
                  (sum, o) => sum + (Number(o.commissionAmount) || 0),
                  0
                );
                const clearedPayout = partnerOrders
                  .filter((o) => o.commissionStatus === 'cleared')
                  .reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);

                const refUrl = `https://flashxhealth.com/store?ref=${partner.code}`;

                return (
                  <div
                    key={partner.id}
                    className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 hover:border-slate-300 shadow-xs transition-all space-y-4"
                  >
                    {/* Header */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-heading font-black text-lg text-slate-900">
                          {partner.name}
                        </span>

                        {/* Referral Code Badge */}
                        <span className="px-3 py-1 rounded-xl text-xs font-black font-mono bg-slate-900 text-white flex items-center gap-1">
                          <Tag className="w-3 h-3 text-[#E52538]" />
                          <span>{partner.code}</span>
                        </span>

                        {/* Commission Rate Badge */}
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-[#1665C1] border border-blue-200">
                          {partner.commissionType === 'percentage'
                            ? `${partner.commissionValue}% commission`
                            : `₹${partner.commissionValue} per card`}
                        </span>

                        {/* Status Toggle Badge */}
                        <button
                          type="button"
                          onClick={() => handleTogglePartnerStatus(partner)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                            partner.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                          title="Click to toggle status"
                        >
                          {partner.status === 'active' ? '● Active' : '○ Inactive'}
                        </button>
                      </div>

                      {/* Top Action Buttons */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleCopy(refUrl, `url_${partner.id}`)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          title="Copy Store Referral Link"
                        >
                          {copiedKey === `url_${partner.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          <span>{copiedKey === `url_${partner.id}` ? 'Copied Link!' : 'Copy Link'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenAddChannel(partner)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                          title="Edit Partner Details"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeletePartner(partner)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                          title="Delete Partner"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Partner Contact & Info Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{partner.phone || 'No phone provided'}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-mono font-bold text-slate-800">
                          UPI: {partner.upiId || 'Not registered'}
                        </span>
                        {partner.upiId && (
                          <button
                            type="button"
                            onClick={() => handleCopy(partner.upiId!, `upi_${partner.id}`)}
                            className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Copy UPI ID"
                          >
                            {copiedKey === `upi_${partner.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>

                      {partner.notes && (
                        <div className="flex items-center gap-1.5 text-slate-500 italic">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{partner.notes}</span>
                        </div>
                      )}
                    </div>

                    {/* Financial Performance Mini-Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] uppercase font-black text-slate-400 block mb-0.5">
                          Total Orders
                        </span>
                        <span className="text-xl font-black text-slate-900 font-heading">
                          {partnerOrders.length}
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] uppercase font-black text-slate-400 block mb-0.5">
                          Sales Generated
                        </span>
                        <span className="text-xl font-black text-slate-900 font-heading">
                          ₹{partnerTotalSales.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className={`p-3 rounded-2xl border ${
                        pendingPayout > 0 ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <span className={`text-[10px] uppercase font-black block mb-0.5 ${
                          pendingPayout > 0 ? 'text-amber-700' : 'text-slate-400'
                        }`}>
                          Pending Payout
                        </span>
                        <span className={`text-xl font-black font-heading ${
                          pendingPayout > 0 ? 'text-amber-600' : 'text-slate-500'
                        }`}>
                          ₹{pendingPayout.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-emerald-50/40 border border-emerald-200">
                        <span className="text-[10px] uppercase font-black text-emerald-700 block mb-0.5">
                          Cleared Payout
                        </span>
                        <span className="text-xl font-black text-emerald-600 font-heading">
                          ₹{clearedPayout.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Channel Footer Actions */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setChannelOrdersModal({ partner, orders: partnerOrders })}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>View Orders Ledger ({partnerOrders.length})</span>
                      </button>

                      {/* Clear Payment Button */}
                      {pendingPayout > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPayoutModalPartner(partner);
                            setPayoutTxnRef('');
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Banknote className="w-4 h-4" />
                          <span>Clear ₹{pendingPayout.toLocaleString('en-IN')} Payout</span>
                        </button>
                      ) : (
                        <div className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>All Commissions Settled</span>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= MODAL: FULL CARD PRINT STUDIO ========================= */}
      {/* ========================================================================= */}
      {printModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-slate-950 text-white rounded-3xl max-w-4xl w-full p-5 sm:p-7 space-y-6 border border-slate-800 shadow-2xl max-h-[95vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#E52538] uppercase">
                    Order #{printModalOrder.orderNumber}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 font-bold">
                    CR80 300 DPI High-Res Export
                  </span>
                </div>
                <h2 className="text-xl font-black text-white font-heading">
                  Card Print &amp; Fulfillment Studio
                </h2>
                <p className="text-xs text-slate-400">
                  Exact replica of the home page card &bull; Ready for dual-sided PVC card printers.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPrintModalOrder(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If Family 4-Pack: Member Selection Tabs */}
            {printModalOrder.packageType === 'family' && printModalOrder.members && printModalOrder.members.length > 1 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Select Member Card to Preview &amp; Print:
                </span>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {printModalOrder.members.map((m, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePrintMemberIndex(idx)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
                        activePrintMemberIndex === idx
                          ? 'bg-[#E52538] text-white shadow-md'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span>Card #{idx + 1}: {m.cardholderName.split(' ')[0] || `Member ${idx + 1}`} ({m.bloodGroup})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Active Member Data Resolution */}
            {(() => {
              const activeMember = (printModalOrder.members && printModalOrder.members[activePrintMemberIndex]) 
                ? printModalOrder.members[activePrintMemberIndex]
                : {
                    cardholderName: printModalOrder.cardholderName,
                    bloodGroup: printModalOrder.bloodGroup,
                    emergencyContactName: printModalOrder.shippingAddress?.fullName || 'Emergency Contact',
                    emergencyContactRelation: '',
                    emergencyPhone: printModalOrder.shippingAddress?.phone || '+91 98765 43210',
                  };

              // Resolve unguessable Unique Emergency Card Token (< 130B for NTAG 213)
              const memberCardId = activeMember.cardId || printModalOrder.cardId || formatCardUniqueId(printModalOrder.id, activePrintMemberIndex);
              const memberShortUrl = activeMember.shortUrl || getCardEmergencyUrl(memberCardId);

              return (
                <CardPrintPreview
                  cardholderName={activeMember.cardholderName || printModalOrder.cardholderName}
                  bloodGroup={activeMember.bloodGroup || printModalOrder.bloodGroup}
                  emergencyContactName={activeMember.emergencyContactName || printModalOrder.shippingAddress?.fullName}
                  emergencyContactRelation={activeMember.emergencyContactRelation || ''}
                  emergencyPhone={activeMember.emergencyPhone || printModalOrder.shippingAddress?.phone}
                  cardUid={printModalOrder.cardUid}
                  cardId={memberCardId}
                  shortId={memberCardId}
                  shortUrl={memberShortUrl}
                  finish={printModalOrder.finish || 'obsidian'}
                  orderNumber={printModalOrder.orderNumber}
                  memberIndex={activePrintMemberIndex}
                />
              );
            })()}

            {/* Modal Footer Controls */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Card Status:</span>
                <span className="capitalize font-mono font-bold text-[#E52538] text-xs">
                  {printModalOrder.status.replace('_', ' ')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {printModalOrder.status === 'pending_print' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleStatusChange(printModalOrder.id, 'printed');
                      setPrintModalOrder({ ...printModalOrder, status: 'printed' });
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1665C1] hover:bg-[#004666] text-white text-xs font-bold cursor-pointer transition-all"
                  >
                    Mark as Printed
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPrintModalOrder(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer transition-all"
                >
                  Close Studio
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= MODAL: CREDENTIALS ISSUED CONFIRMATION ================= */}
      {/* ========================================================================= */}
      {credentialModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5">
            
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 font-heading">
                    Payment Verified &bull; Credentials Ready
                  </h3>
                  <p className="text-xs text-slate-500">
                    Order #{credentialModalOrder.orderNumber} is confirmed!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCredentialModalOrder(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Credential Details Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs text-slate-600 font-bold">Customer Name:</span>
                <span className="font-bold text-slate-900">{credentialModalOrder.cardholderName}</span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs text-slate-600 font-bold">Access Code / PIN:</span>
                <span className="font-mono font-black text-base text-[#E52538] bg-white px-2.5 py-0.5 rounded-lg border border-red-200">
                  {credentialModalOrder.accessCode}
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs text-slate-600 font-bold">Registered Phone:</span>
                <span className="font-mono font-bold text-slate-900">
                  {credentialModalOrder.shippingAddress?.phone}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 font-bold block">Direct Login URL:</span>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs font-mono text-slate-700 break-all select-all">
                  {`https://flashxhealth.com/dashboard?accessCode=${credentialModalOrder.accessCode}&phone=${encodeURIComponent(credentialModalOrder.shippingAddress?.phone || '')}`}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              {credentialModalOrder.shippingAddress?.phone && (
                <a
                  href={`https://wa.me/${credentialModalOrder.shippingAddress.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Hi ${credentialModalOrder.cardholderName}, your FlashXHealth payment of ₹${credentialModalOrder.totalPrice} for Order #${credentialModalOrder.orderNumber} is CONFIRMED! ✅\n\nAccess your Emergency Health Vault to edit details, add emergency contacts & upload medical records:\nhttps://flashxhealth.com/dashboard?accessCode=${credentialModalOrder.accessCode}&phone=${encodeURIComponent(credentialModalOrder.shippingAddress?.phone || '')}\n\nYour Access Code: ${credentialModalOrder.accessCode}\nYour physical card is now queued for print & dispatch!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Credentials via WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  const url = `https://flashxhealth.com/dashboard?accessCode=${credentialModalOrder.accessCode}&phone=${encodeURIComponent(credentialModalOrder.shippingAddress?.phone || '')}`;
                  handleCopy(url, 'modal_link');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {copiedKey === 'modal_link' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
                <span>{copiedKey === 'modal_link' ? 'Copied Login Link!' : 'Copy Login Link'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCredentialModalOrder(null)}
              className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 text-center cursor-pointer"
            >
              Done &bull; Close Modal
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= MODAL: CLEAR COMMISSION PAYOUT ======================== */}
      {/* ========================================================================= */}
      {payoutModalPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5 max-h-[95vh] overflow-y-auto">
            
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Banknote className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 font-heading">
                    Clear Commission Payout
                  </h3>
                  <p className="text-xs text-slate-500">
                    Settle pending commissions for partner <strong>{payoutModalPartner.name}</strong> ({payoutModalPartner.code})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPayoutModalPartner(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Payout Details Card */}
            {(() => {
              const pendingOrders = orders.filter(
                (o) => o.referralCode?.toUpperCase() === payoutModalPartner.code.toUpperCase() && o.commissionStatus === 'pending'
              );
              const totalPayout = pendingOrders.reduce((sum, o) => sum + (Number(o.commissionAmount) || 0), 0);

              return (
                <form onSubmit={handleClearPayout} className="space-y-4">
                  {/* Settlement Overview Box */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="text-xs text-slate-600 font-bold">Partner UPI ID:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {payoutModalPartner.upiId || 'Not provided'}
                        </span>
                        {payoutModalPartner.upiId && (
                          <button
                            type="button"
                            onClick={() => handleCopy(payoutModalPartner.upiId!, 'modal_payout_upi')}
                            className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                            title="Copy UPI ID"
                          >
                            {copiedKey === 'modal_payout_upi' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="text-xs text-slate-600 font-bold">Unsettled Orders:</span>
                      <span className="font-bold text-slate-900">{pendingOrders.length} order{pendingOrders.length !== 1 ? 's' : ''}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-slate-900 font-black uppercase">Total Settlement Amount:</span>
                      <span className="font-mono font-black text-xl text-emerald-600">
                        ₹{totalPayout.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Pending Orders List preview */}
                  <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs border border-slate-200 rounded-xl p-2.5 bg-white">
                    <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                      Orders included in this payout:
                    </span>
                    {pendingOrders.map((po) => (
                      <div key={po.id} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-none">
                        <div>
                          <span className="font-mono font-bold text-slate-800">#{po.orderNumber}</span>
                          <span className="text-slate-400 ml-1.5">({po.cardholderName})</span>
                        </div>
                        <span className="font-mono font-bold text-emerald-700">₹{po.commissionAmount || 0}</span>
                      </div>
                    ))}
                  </div>

                  {/* Transaction Reference Input */}
                  <div className="space-y-1">
                    <label className="block text-xs font-black uppercase text-slate-700">
                      Bank UTR / Transaction Reference <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. UPI/628192837192 or IMPS/89123847"
                      value={payoutTxnRef}
                      onChange={(e) => setPayoutTxnRef(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                    <p className="text-[11px] text-slate-500">
                      Enter the bank confirmation reference after sending funds via UPI or Net Banking.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPayoutModalPartner(null)}
                      className="w-1/3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isClearingPayout || !payoutTxnRef.trim()}
                      className="w-2/3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isClearingPayout ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      <span>{isClearingPayout ? 'Clearing Payout...' : `Confirm & Clear ₹${totalPayout}`}</span>
                    </button>
                  </div>
                </form>
              );
            })()}

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= MODAL: ADD / EDIT SALES CHANNEL PARTNER ================ */}
      {/* ========================================================================= */}
      {isAddChannelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5 max-h-[95vh] overflow-y-auto">
            
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1665C1] flex items-center justify-center shrink-0">
                  <UserPlus className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 font-heading">
                    {channelEditingPartner ? 'Edit Sales Channel' : 'Add New Sales Partner'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Register sales reps, clinics, or partners to earn commissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddChannelOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {channelFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#E52538] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{channelFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveChannel} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Referral Code */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Referral Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AMIT10"
                    value={channelForm.code || ''}
                    onChange={(e) => setChannelForm({ ...channelForm, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-black text-slate-900 focus:outline-none focus:border-[#1665C1]"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Unique code used in URL &amp; checkout</p>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={channelForm.status || 'active'}
                    onChange={(e) => setChannelForm({ ...channelForm, status: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                  >
                    <option value="active">Active (Earning)</option>
                    <option value="inactive">Inactive (Paused)</option>
                  </select>
                </div>
              </div>

              {/* Partner Name */}
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Partner / Representative Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amit Kumar (Field Sales)"
                  value={channelForm.name || ''}
                  onChange={(e) => setChannelForm({ ...channelForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Phone */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Phone Number (Login)
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={channelForm.phone || ''}
                    onChange={(e) => setChannelForm({ ...channelForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                  />
                </div>

                {/* Portal Password */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Partner Portal Password
                  </label>
                  <input
                    type="text"
                    placeholder="Default: partner123"
                    value={channelForm.password || ''}
                    onChange={(e) => setChannelForm({ ...channelForm, password: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Email */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="rep@example.com"
                    value={channelForm.email || ''}
                    onChange={(e) => setChannelForm({ ...channelForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                  />
                </div>

                {/* Payout UPI ID */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Payout UPI ID (VPA)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. partnername@okaxis"
                    value={channelForm.upiId || ''}
                    onChange={(e) => setChannelForm({ ...channelForm, upiId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                  />
                </div>
              </div>

              {/* Commission Structure */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="block text-xs font-black uppercase text-slate-800">
                  Commission Model &amp; Rate
                </span>
                
                <div className="grid grid-cols-2 gap-2">
                  <label className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                    channelForm.commissionType === 'percentage'
                      ? 'bg-blue-50 border-[#1665C1] text-[#1665C1]'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <input
                      type="radio"
                      name="commissionType"
                      checked={channelForm.commissionType === 'percentage'}
                      onChange={() => setChannelForm({ ...channelForm, commissionType: 'percentage', commissionValue: channelForm.commissionValue || 20 })}
                      className="text-[#1665C1]"
                    />
                    <span>Percentage (%)</span>
                  </label>

                  <label className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                    channelForm.commissionType === 'fixed'
                      ? 'bg-blue-50 border-[#1665C1] text-[#1665C1]'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <input
                      type="radio"
                      name="commissionType"
                      checked={channelForm.commissionType === 'fixed'}
                      onChange={() => setChannelForm({ ...channelForm, commissionType: 'fixed', commissionValue: channelForm.commissionValue || 60 })}
                      className="text-[#1665C1]"
                    />
                    <span>Fixed (₹ / card)</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {channelForm.commissionType === 'percentage' ? 'Commission Rate (% of Order Total)' : 'Commission Value (₹ Flat per card in order)'}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max={channelForm.commissionType === 'percentage' ? 100 : 2000}
                      value={channelForm.commissionValue ?? 20}
                      onChange={(e) => setChannelForm({ ...channelForm, commissionValue: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-black font-mono text-slate-900 focus:outline-none focus:border-[#1665C1]"
                    />
                    <span className="absolute right-3.5 top-2 text-xs font-mono font-bold text-slate-400">
                      {channelForm.commissionType === 'percentage' ? '%' : '₹/card'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Notes / Role / Territory
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hospital Distributor, South Delhi"
                  value={channelForm.notes || ''}
                  onChange={(e) => setChannelForm({ ...channelForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1665C1]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddChannelOpen(false)}
                  className="w-1/3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingChannel}
                  className="w-2/3 py-2.5 rounded-xl bg-[#1665C1] hover:bg-blue-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSavingChannel ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{isSavingChannel ? 'Saving Partner...' : channelEditingPartner ? 'Update Partner' : 'Create Partner'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ================= MODAL: CHANNEL ORDERS DRILLDOWN ======================= */}
      {/* ========================================================================= */}
      {channelOrdersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-slate-200 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-start justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1665C1] flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 font-heading">
                    {channelOrdersModal.partner.name} &bull; Orders Ledger
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing {channelOrdersModal.orders.length} order{channelOrdersModal.orders.length !== 1 ? 's' : ''} referred under code <strong>{channelOrdersModal.partner.code}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChannelOrdersModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] uppercase font-black text-slate-400 block mb-0.5">Orders</span>
                <span className="font-black text-slate-900 text-lg">{channelOrdersModal.orders.length}</span>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                <span className="text-[10px] uppercase font-black text-amber-600 block mb-0.5">Pending</span>
                <span className="font-black text-amber-700 text-lg">
                  ₹{channelOrdersModal.orders.filter(o => o.commissionStatus === 'pending').reduce((s, o) => s + (Number(o.commissionAmount) || 0), 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] uppercase font-black text-emerald-600 block mb-0.5">Cleared</span>
                <span className="font-black text-emerald-700 text-lg">
                  ₹{channelOrdersModal.orders.filter(o => o.commissionStatus === 'cleared').reduce((s, o) => s + (Number(o.commissionAmount) || 0), 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Orders Table */}
            {channelOrdersModal.orders.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No orders have been placed using referral code {channelOrdersModal.partner.code} yet.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {channelOrdersModal.orders.map((order) => {
                  const isCleared = order.commissionStatus === 'cleared';
                  return (
                    <div
                      key={order.id}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-slate-900">#{order.orderNumber}</span>
                          <span className="font-bold text-slate-700">{order.cardholderName}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-600">
                            {order.packageType === 'family' ? 'Family (4 Cards)' : 'Single Card'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2">
                          <span>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}</span>
                          <span>&bull;</span>
                          <span>Order Total: ₹{order.totalPrice}</span>
                        </div>
                        {isCleared && order.commissionClearedTxn && (
                          <div className="text-[10px] font-mono text-emerald-700">
                            Cleared Ref: {order.commissionClearedTxn}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 justify-between sm:justify-end">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block">Commission</span>
                          <span className="font-mono font-black text-sm text-slate-900">
                            ₹{order.commissionAmount || 0}
                          </span>
                        </div>

                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          isCleared ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isCleared ? 'Cleared' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setChannelOrdersModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer transition-colors"
            >
              Close Ledger
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
