'use client';

import React, { useState, useEffect, Suspense, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  HeartPulse, 
  User, 
  ShieldAlert, 
  Activity, 
  Pill, 
  Phone, 
  FileText, 
  Save, 
  Plus, 
  Trash2, 
  ExternalLink, 
  Check, 
  Copy, 
  RefreshCw,
  Download,
  Eye,
  FileCheck,
  Upload,
  LogOut,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Users,
  CreditCard,
  ChevronRight,
  Calendar,
  FileUp,
  Zap,
  X,
  Lock,
  Unlock,
  CheckCircle2,
  Camera,
  Image as ImageIcon
} from 'lucide-react';
import { getAllProfiles, saveUserProfile, authenticateVaultUser, getAllOrders } from '@/lib/supabase';
import CardDeliveryTracker from '@/components/CardDeliveryTracker';
import { 
  UserProfile, 
  BloodGroup, 
  AllergySeverity, 
  Allergy, 
  ChronicCondition, 
  Medication, 
  EmergencyContact, 
  MedicalRecord,
  CardOrder 
} from '@/lib/types';
import { checkRateLimit, recordFailedLogin, clearFailedLogin } from '@/lib/utils';

const BLOOD_GROUPS: BloodGroup[] = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

function DashboardContent() {
  const searchParams = useSearchParams();

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [loginAccessCode, setLoginAccessCode] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  
  // Profile and Order state
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [associatedOrder, setAssociatedOrder] = useState<CardOrder | null>(null);
  const isDelivered = associatedOrder ? associatedOrder.status === 'delivered' : false;
  
  // Navigation and saving state
  const [isJumpModalOpen, setIsJumpModalOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState('section-vitals');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Document upload state (Cloudflare R2, up to 500MB)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedDocFile, setSelectedDocFile] = useState<File | null>(null);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<MedicalRecord['type']>('Lab Report');
  const [newDocDate, setNewDocDate] = useState(new Date().toISOString().split('T')[0]);
  const [newDocDoctor, setNewDocDoctor] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docUploadProgress, setDocUploadProgress] = useState<number | null>(null);

  // Patient Photo Upload state (Cloudflare R2)
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadProgress, setPhotoUploadProgress] = useState<number | null>(null);

  // Helper to upload any file to Cloudflare R2 via presigned PUT URL
  const uploadFileToR2 = async (
    file: File,
    folder: 'medical_records' | 'avatars',
    profileId: string,
    onProgress?: (percent: number) => void
  ): Promise<string> => {
    const res = await fetch('/api/documents/upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        profileId,
        folder,
      }),
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || 'Failed to initialize R2 upload');
    }

    // Fallback to base64 if storage credentials are not yet configured (files <= 5MB)
    if (!data.isR2Configured) {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error(
          'Files over 5MB require cloud storage setup. Please upload a file under 5MB or configure your storage keys.'
        );
      }
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    // Direct streaming PUT upload to Cloudflare R2
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', data.uploadUrl, true);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data.publicUrl);
        } else {
          reject(new Error(`R2 upload failed (${xhr.status}): ${xhr.statusText}`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during R2 upload'));
      xhr.send(file);
    });
  };

  // Document PIN Protection state
  const [isDocPinEnabled, setIsDocPinEnabled] = useState(false);
  const [docPinValue, setDocPinValue] = useState('');
  const [pinSaveSuccess, setPinSaveSuccess] = useState(false);
  const [newDocConfidential, setNewDocConfidential] = useState(true);

  // Sync PIN settings when currentProfile loads, ignoring legacy FXH- access codes
  useEffect(() => {
    if (currentProfile) {
      const rawPin = currentProfile.securityPin || '';
      const isLegacyAccessCode = rawPin.startsWith('FXH-');
      const hasRealPin = Boolean(rawPin && rawPin.trim() !== '' && !isLegacyAccessCode);
      setIsDocPinEnabled(hasRealPin);
      setDocPinValue(hasRealPin ? rawPin : '');
    }
  }, [currentProfile?.id]);

  const handleToggleDocPin = async (enabled: boolean) => {
    if (!currentProfile) return;
    setIsDocPinEnabled(enabled);

    let pinToSet = '';
    if (enabled) {
      const existing = docPinValue.trim();
      pinToSet = existing && !existing.startsWith('FXH-') && existing.length >= 4 ? existing : '1234';
      setDocPinValue(pinToSet);
    }

    const updated: UserProfile = {
      ...currentProfile,
      securityPin: pinToSet,
    };

    setCurrentProfile(updated);
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

    try {
      await saveUserProfile(updated);
      setPinSaveSuccess(true);
      setTimeout(() => setPinSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Error saving PIN toggle:', err);
    }
  };

  const handleSaveDocPin = async () => {
    if (!currentProfile) return;
    const cleanPin = docPinValue.trim();
    if (!cleanPin || cleanPin.length < 4) {
      alert('Please enter a 4 to 6 digit numeric security PIN.');
      return;
    }
    const updated = {
      ...currentProfile,
      securityPin: cleanPin,
    };
    setCurrentProfile(updated);
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    try {
      await saveUserProfile(updated);
      setPinSaveSuccess(true);
      setTimeout(() => setPinSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Error saving PIN:', err);
    }
  };

  // Check URL parameters or saved session on mount
  useEffect(() => {
    async function checkExistingAuth() {
      const codeFromUrl = searchParams.get('accessCode') || searchParams.get('code');
      const phoneFromUrl = searchParams.get('phone') || searchParams.get('identifier') || '';

      if (codeFromUrl) {
        setLoginAccessCode(codeFromUrl);
        if (phoneFromUrl) setLoginIdentifier(phoneFromUrl);
        await performAuthentication(phoneFromUrl, codeFromUrl);
        return;
      }

      // Check session storage
      try {
        const savedSession = sessionStorage.getItem('flashx_vault_auth');
        if (savedSession) {
          const { identifier, accessCode } = JSON.parse(savedSession);
          if (accessCode) {
            await performAuthentication(identifier || '', accessCode);
          }
        }
      } catch (e) {
        console.warn('Session restoration failed', e);
      }
    }
    checkExistingAuth();
  }, [searchParams]);

  const performAuthentication = async (identifier: string, accessCode: string) => {
    setIsAuthenticating(true);
    setAuthError(null);

    const safeId = identifier.trim() || 'unknown';
    const rateLimit = checkRateLimit('user', safeId);
    if (!rateLimit.allowed) {
      const minutes = Math.ceil((rateLimit.remainingMs || 0) / 60000);
      setAuthError(`Too many failed attempts. Please try again in ${minutes} minutes.`);
      setIsAuthenticating(false);
      return;
    }

    try {
      const result = await authenticateVaultUser(identifier, accessCode);
      if (result && result.profiles && result.profiles.length > 0) {
        setProfiles(result.profiles);
        setSelectedProfileId(result.profiles[0].id);
        const prof = { ...result.profiles[0] };
        if (prof.securityPin && prof.securityPin.startsWith('FXH-')) {
          prof.securityPin = '';
        }
        if (!prof.emergencyNotes || !prof.emergencyNotes.trim()) {
          prof.emergencyNotes = "Use the information below to treat me, please alert my emergency contact about this incident.";
        }
        setCurrentProfile(prof);

        let order = result.order || null;
        if (!order && prof.orderNumber) {
          try {
            const allOrders = await getAllOrders();
            order = allOrders.find(
              (o) => o.orderNumber === prof.orderNumber || o.userId === prof.id || o.patientId === prof.id
            ) || null;
          } catch (e) {
            console.warn('Could not retrieve order for profile:', e);
          }
        }
        setAssociatedOrder(order);
        setIsAuthenticated(true);
        clearFailedLogin('user', safeId);

        // Store session
        try {
          sessionStorage.setItem('flashx_vault_auth', JSON.stringify({ identifier, accessCode }));
        } catch {}
      } else if (result && result.order) {
        clearFailedLogin('user', safeId);
        setAuthError(`Order #${result.order.orderNumber} is in progress (${result.order.status.replace('_', ' ')}). Your health vault will activate once payment is verified!`);
      } else {
        recordFailedLogin('user', safeId);
        setAuthError('Invalid Access Passcode or Phone Number. Please check the credentials provided in your payment confirmation.');
      }
    } catch (err) {
      console.error('Auth error', err);
      setAuthError('Authentication service temporarily unavailable. Please try again.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginAccessCode.trim()) {
      setAuthError('Please enter your Access Passcode (e.g. FXH-7842)');
      return;
    }
    performAuthentication(loginIdentifier, loginAccessCode);
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem('flashx_vault_auth');
    } catch {}
    setIsAuthenticated(false);
    setCurrentProfile(null);
    setProfiles([]);
    setAssociatedOrder(null);
    setLoginAccessCode('');
  };

  const handleSelectProfile = async (id: string) => {
    setSelectedProfileId(id);
    const target = profiles.find((p) => p.id === id);
    if (target) {
      const cloned = JSON.parse(JSON.stringify(target));
      if (cloned.securityPin && cloned.securityPin.startsWith('FXH-')) {
        cloned.securityPin = '';
      }
      if (!cloned.emergencyNotes || !cloned.emergencyNotes.trim()) {
        cloned.emergencyNotes = "Use the information below to treat me, please alert my emergency contact about this incident.";
      }
      setCurrentProfile(cloned);

      if (cloned.orderNumber) {
        try {
          const allOrders = await getAllOrders();
          const orderForProfile = allOrders.find(
            (o) => o.orderNumber === cloned.orderNumber || o.userId === cloned.id || o.patientId === cloned.id
          );
          if (orderForProfile) {
            setAssociatedOrder(orderForProfile);
          }
        } catch {}
      }
    }
  };

  const handleSave = async () => {
    if (!currentProfile) return;
    setSaving(true);
    try {
      // Guarantee securityPin strictly follows the PIN toggle switch state
      const finalPin = isDocPinEnabled
        ? (docPinValue.trim() && !docPinValue.startsWith('FXH-') && docPinValue.trim().length >= 4
            ? docPinValue.trim()
            : '1234')
        : '';

      const profileToSave: UserProfile = {
        ...currentProfile,
        securityPin: finalPin,
      };

      const saved = await saveUserProfile(profileToSave);
      setCurrentProfile(saved);
      
      // Update in profiles list too
      setProfiles((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving profile', err);
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 500MB (Cloudflare R2 supported)
    const MAX_SIZE_BYTES = 500 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      alert(`File size exceeds 500MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please upload a file under 500MB.`);
      return;
    }

    setSelectedDocFile(file);
    setUploadedFileName(file.name);
    if (!newDocTitle) {
      setNewDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleAddUploadedDocument = async () => {
    if (!currentProfile) return;
    if (!newDocTitle.trim()) {
      alert('Please enter a Title for this document.');
      return;
    }
    if (!selectedDocFile) {
      alert('Please select a file to upload.');
      return;
    }

    setIsUploadingDoc(true);
    setDocUploadProgress(0);

    try {
      const fileUrl = await uploadFileToR2(
        selectedDocFile,
        'medical_records',
        currentProfile.id,
        (progress) => setDocUploadProgress(progress)
      );

      const fileSizeMb = (selectedDocFile.size / (1024 * 1024)).toFixed(1);
      const newDoc: MedicalRecord = {
        id: `rec_${Date.now()}`,
        title: newDocTitle.trim(),
        type: newDocType,
        fileUrl,
        date: newDocDate,
        doctor: newDocDoctor.trim() || undefined,
        isConfidential: isDocPinEnabled ? newDocConfidential : false,
        notes: uploadedFileName ? `Uploaded file: ${uploadedFileName} (${fileSizeMb}MB)` : undefined,
      };

      const updatedProfile = {
        ...currentProfile,
        medicalRecords: [newDoc, ...currentProfile.medicalRecords],
      };

      setCurrentProfile(updatedProfile);
      setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      await saveUserProfile(updatedProfile);

      // Reset upload fields
      setNewDocTitle('');
      setNewDocDoctor('');
      setSelectedDocFile(null);
      setUploadedFileName(null);
      setDocUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      console.error('Error uploading document to R2:', err);
      alert(`Upload failed: ${err.message || 'Please try again'}`);
    } finally {
      setIsUploadingDoc(false);
      setDocUploadProgress(null);
    }
  };

  // Patient Photo Upload Handlers (Cloudflare R2)
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentProfile) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert('Photo size exceeds 20MB limit. Please upload a smaller photo.');
      return;
    }

    setIsUploadingPhoto(true);
    setPhotoUploadProgress(0);

    try {
      const publicUrl = await uploadFileToR2(
        file,
        'avatars',
        currentProfile.id,
        (progress) => setPhotoUploadProgress(progress)
      );

      const updatedProfile = {
        ...currentProfile,
        photoUrl: publicUrl,
      };

      setCurrentProfile(updatedProfile);
      setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      await saveUserProfile(updatedProfile);
    } catch (err: any) {
      console.error('Error uploading photo to R2:', err);
      alert(`Photo upload failed: ${err.message || 'Please try again'}`);
    } finally {
      setIsUploadingPhoto(false);
      setPhotoUploadProgress(null);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    if (!currentProfile) return;
    const updatedProfile = {
      ...currentProfile,
      photoUrl: '',
    };
    setCurrentProfile(updatedProfile);
    setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
    await saveUserProfile(updatedProfile);
  };

  // ================= SIGN-IN / AUTHENTICATION GATE =================
  if (!isAuthenticated || !currentProfile) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 pt-20 sm:pt-28 pb-16 px-4 sm:px-6 flex flex-col justify-center items-center">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
          
          {/* Brand Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-red-50 text-[#E52538] rounded-2xl flex items-center justify-center mx-auto border border-red-100 shadow-xs">
              <KeyRound className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-100/70 text-[#E52538] rounded-full text-xs font-bold tracking-wider uppercase">
              <ShieldCheck className="w-3.5 h-3.5" />
              User Health Vault
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-heading">
              Cardholder Sign-In
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed px-1">
              Enter your Access Passcode to update your emergency vitals, emergency contacts, and medical reports.
            </p>
          </div>

          {/* Error Banner */}
          {authError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleManualLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Phone Number or Order Number:
              </label>
              <input
                type="text"
                inputMode="text"
                placeholder="e.g. 9876543210 or FXH-928174"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-base sm:text-sm focus:outline-none focus:border-[#E52538] focus:bg-white transition-all min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Access Passcode:</span>
                <span className="text-[11px] text-[#E52538] font-mono font-bold">e.g. FXH-7842</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="FXH-XXXX"
                  value={loginAccessCode}
                  onChange={(e) => setLoginAccessCode(e.target.value.toUpperCase())}
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-base sm:text-sm font-mono font-bold tracking-wider focus:outline-none focus:border-[#E52538] focus:bg-white transition-all uppercase min-h-[48px]"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-3.5 px-4 rounded-xl bg-[#E52538] hover:bg-[#C01526] active:scale-[0.98] text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer disabled:opacity-60"
            >
              {isAuthenticating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Unlock Emergency Vault</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="pt-2 text-center text-[11px] text-slate-500">
            Passcode is provided via SMS/WhatsApp upon payment verification.
          </p>
        </div>
      </div>
    );
  }

  // ================= AUTHENTICATED VAULT DASHBOARD =================
  const patientUrl = `https://flashxhealth.com/p/${currentProfile.shortId}`;

  const SECTIONS = [
    {
      id: 'section-vitals',
      index: '01',
      label: 'Core Vitals',
      fullLabel: 'Core Emergency Vitals & Directives',
      icon: HeartPulse,
      color: 'text-[#E52538]',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      badge: currentProfile.bloodGroup,
      badgeColor: 'bg-red-100 text-[#E52538]',
      summary: `${currentProfile.bloodGroup} Blood • ${currentProfile.resuscitationStatus}`,
    },
    {
      id: 'section-contacts',
      index: '02',
      label: 'Contacts',
      fullLabel: 'Emergency Contacts & SOS Numbers',
      icon: Phone,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      badge: `${currentProfile.emergencyContacts.length}`,
      badgeColor: 'bg-amber-100 text-amber-800',
      summary: `${currentProfile.emergencyContacts.length} emergency contacts registered`,
    },
    {
      id: 'section-records',
      index: '03',
      label: 'Documents',
      fullLabel: 'Medical Documents & Diagnostic Reports',
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      badge: `${currentProfile.medicalRecords.length}`,
      badgeColor: 'bg-blue-100 text-blue-800',
      summary: `${currentProfile.medicalRecords.length} diagnostic reports & records`,
    },
    {
      id: 'section-allergies',
      index: '04',
      label: 'Allergies',
      fullLabel: 'Allergies & Chronic Conditions',
      icon: ShieldAlert,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      badge: `${currentProfile.allergies.length + currentProfile.chronicConditions.length}`,
      badgeColor: 'bg-purple-100 text-purple-800',
      summary: `${currentProfile.allergies.length} allergies • ${currentProfile.chronicConditions.length} conditions`,
    },
    {
      id: 'section-meds',
      index: '05',
      label: 'Medications',
      fullLabel: 'Active Medications & Dosages',
      icon: Pill,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      badge: `${currentProfile.medications.length}`,
      badgeColor: 'bg-emerald-100 text-emerald-800',
      summary: `${currentProfile.medications.length} active prescription medications`,
    },
  ];

  const scrollToSection = (id: string) => {
    setIsJumpModalOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSectionId(id);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pt-20 sm:pt-24 pb-28 sm:pb-20">
      <div className="max-w-[1280px] mx-auto px-3.5 sm:px-6 lg:px-10 space-y-4 sm:space-y-6">

        {/* Top Header Card - Highly Optimized for Mobile Viewports */}
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* User Details & Badges */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-[10px] sm:text-[11px] font-black text-[#E52538] uppercase tracking-wider bg-red-50 border border-red-200 px-2 sm:px-2.5 py-0.5 rounded-full">
                  HEALTH VAULT
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 sm:px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Verified
                </span>
                {currentProfile.accessCode && (
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                    Code: {currentProfile.accessCode}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 truncate">
                  <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight font-heading truncate">
                    {currentProfile.fullName}
                  </h1>
                  <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-[#E52538] text-white font-black text-xs sm:text-sm font-mono shadow-xs shrink-0">
                    {currentProfile.bloodGroup}
                  </span>
                </div>

                {/* Mobile-only Logout button in header */}
                <button
                  onClick={handleLogout}
                  title="Log Out"
                  className="sm:hidden p-2 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-[#E52538] text-slate-600 border border-slate-200 shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500 max-w-2xl leading-relaxed hidden sm:block">
                Emergency personnel see these updated details immediately upon scanning your QR code or tapping your physical NFC card.
              </p>
            </div>

            {/* Family Profile Switcher (if pack) & Desktop Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1 lg:pt-0">
              {profiles.length > 1 && (
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold w-full sm:w-auto">
                  <Users className="w-4 h-4 text-slate-600 shrink-0" />
                  <span className="text-slate-500 text-[11px] sm:hidden">Switch:</span>
                  <select
                    value={selectedProfileId}
                    onChange={(e) => handleSelectProfile(e.target.value)}
                    className="bg-transparent text-slate-900 font-bold focus:outline-none cursor-pointer flex-1 w-full"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.bloodGroup})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Desktop-only action bar in header */}
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href={`/p/${currentProfile.shortId}`}
                  target="_blank"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-200"
                >
                  <span>Preview Live Card</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                </Link>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#E52538] hover:bg-[#C01526] active:scale-[0.98] text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : savedSuccess ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Changes Saved!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleLogout}
                  title="Log Out"
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-[#E52538] text-slate-600 border border-slate-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* ========================================================================= */}
        {/* CARD DELIVERY STATUS - TOP PLACEMENT (NOT DELIVERED YET)                 */}
        {/* ========================================================================= */}
        {!isDelivered && (
          <CardDeliveryTracker 
            order={associatedOrder} 
            isDelivered={false} 
          />
        )}

        {/* Quick Jump Overview Grid (2 columns on mobile, 5 on desktop - Zero Horizontal Scrolling) */}
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] sm:text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#E52538]" />
              <span>Emergency Profile Sections (Tap to Glide)</span>
            </span>
            <span className="text-[11px] font-mono font-bold text-slate-400 hidden sm:inline">
              Single-Page Continuous View
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-2.5">
            {SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className="flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-2xl bg-slate-50/80 hover:bg-red-50/40 hover:border-red-200 active:scale-95 border border-slate-200 transition-all text-center group cursor-pointer"
              >
                <div className={`w-9 h-9 rounded-xl ${sec.bgColor} ${sec.color} flex items-center justify-center mb-1.5 transition-transform group-hover:scale-110 shadow-xs`}>
                  <sec.icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-800 truncate w-full group-hover:text-[#E52538] transition-colors">
                  {sec.label}
                </span>
                <span className={`mt-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${sec.badgeColor}`}>
                  {sec.badge}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ================= SECTION 1: CORE EMERGENCY VITALS ================= */}
        <section id="section-vitals" className="scroll-mt-24 sm:scroll-mt-28 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm sm:text-base pb-3 border-b border-slate-100">
            <span className="w-6 h-6 rounded-lg bg-red-100 text-[#E52538] font-mono text-xs font-black flex items-center justify-center">
              01
            </span>
            <HeartPulse className="w-5 h-5 text-[#E52538] shrink-0" />
            <h2 className="font-heading font-black">Core Emergency Vitals &amp; Directives</h2>
          </div>

          {/* Patient Emergency Photo Upload Card (Stored in Cloudflare R2) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div className="relative shrink-0">
              {currentProfile.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentProfile.photoUrl}
                  alt={currentProfile.fullName}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-slate-300 shadow-md"
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-200 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
                  <User className="w-8 h-8 sm:w-10 sm:h-10 text-slate-400" />
                  <span className="text-[9px] font-bold mt-1">No Photo</span>
                </div>
              )}

              {isUploadingPhoto && (
                <div className="absolute inset-0 bg-black/70 rounded-2xl flex flex-col items-center justify-center text-white text-[10px] font-bold p-1">
                  <RefreshCw className="w-5 h-5 animate-spin mb-1 text-white" />
                  <span>{photoUploadProgress ?? 0}%</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="font-heading font-black text-slate-900 text-sm sm:text-base">
                  Patient Emergency Photo
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                This photo is shown on the emergency screen when first responders tap your NFC card or scan your QR code so paramedics can visually confirm your identity.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  className="px-3.5 py-2 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50 min-h-[38px]"
                >
                  <Camera className="w-4 h-4" />
                  <span>{currentProfile.photoUrl ? 'Change Photo' : 'Upload Patient Photo'}</span>
                </button>

                {currentProfile.photoUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    disabled={isUploadingPhoto}
                    className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer min-h-[38px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

            {/* Quick 1-Tap Blood Group Selector (Mobile First Grid) */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-slate-800">
                Blood Group <span className="text-[#E52538]">*</span> (Printed on Card Front):
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {BLOOD_GROUPS.map((bg) => {
                  const isSelected = currentProfile.bloodGroup === bg;
                  return (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setCurrentProfile({ ...currentProfile, bloodGroup: bg })}
                      className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-black font-mono transition-all flex items-center justify-center border min-h-[44px] cursor-pointer ${
                        isSelected
                          ? 'bg-[#E52538] text-white border-[#E52538] shadow-sm scale-[1.02]'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span>{bg}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Demographics Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Legal Name:</label>
                <input
                  type="text"
                  value={currentProfile.fullName}
                  onChange={(e) => setCurrentProfile({ ...currentProfile, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold text-sm sm:text-xs focus:outline-none focus:border-[#E52538] focus:bg-white min-h-[46px]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Date of Birth:</label>
                <input
                  type="date"
                  value={currentProfile.dob || ''}
                  onChange={(e) => setCurrentProfile({ ...currentProfile, dob: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono text-sm sm:text-xs focus:outline-none focus:border-[#E52538] focus:bg-white min-h-[46px]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Biological Gender:</label>
                <select
                  value={currentProfile.gender || ''}
                  onChange={(e) => setCurrentProfile({ ...currentProfile, gender: e.target.value as UserProfile['gender'] })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm sm:text-xs focus:outline-none focus:border-[#E52538] focus:bg-white min-h-[46px]"
                >
                  <option value="" disabled>Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-Binary">Non-Binary</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Resuscitation Status (Code):</label>
                <select
                  value={currentProfile.resuscitationStatus || ''}
                  onChange={(e) => setCurrentProfile({ ...currentProfile, resuscitationStatus: e.target.value as UserProfile['resuscitationStatus'] })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold text-sm sm:text-xs focus:outline-none focus:border-[#E52538] focus:bg-white min-h-[46px]"
                >
                  <option value="" disabled>Select Status</option>
                  <option value="Full Code">Full Code (Resuscitate)</option>
                  <option value="DNR">DNR (Do Not Resuscitate)</option>
                  <option value="DNI">DNI (Do Not Intubate)</option>
                  <option value="Not Specified">Not Specified</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="block font-bold text-slate-700 mb-1">Organ Donor Status:</label>
                <button
                  type="button"
                  onClick={() => setCurrentProfile({ ...currentProfile, organDonor: !currentProfile.organDonor })}
                  className={`py-2.5 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between border min-h-[46px] cursor-pointer ${
                    currentProfile.organDonor
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  <span>{currentProfile.organDonor ? '✓ Registered Organ Donor' : 'Not Registered'}</span>
                  <span className={`w-3 h-3 rounded-full ${currentProfile.organDonor ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                </button>
              </div>
            </div>

            {/* Emergency Directive / Paramedic Alert */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-bold uppercase text-[#E52538] text-xs flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#E52538] shrink-0" />
                  <span>Paramedic Emergency Directives (High-Priority Alert Banner):</span>
                </label>
                <button
                  type="button"
                  onClick={() => setCurrentProfile({ 
                    ...currentProfile, 
                    emergencyNotes: "Use the information below to treat me, please alert my emergency contact about this incident." 
                  })}
                  className="text-[10px] font-bold text-slate-500 hover:text-[#E52538] bg-slate-100 hover:bg-red-50 px-2 py-0.5 rounded-md transition-colors cursor-pointer border border-slate-200"
                >
                  Reset to Standard Directive
                </button>
              </div>
              <textarea
                rows={3}
                value={currentProfile.emergencyNotes || ''}
                onChange={(e) => setCurrentProfile({ ...currentProfile, emergencyNotes: e.target.value })}
                placeholder="Use the information below to treat me, please alert my emergency contact about this incident."
                className="w-full p-3.5 rounded-2xl bg-red-50/50 border border-red-200 text-red-900 text-sm sm:text-xs font-mono font-medium focus:outline-none focus:border-[#E52538] placeholder:text-red-300"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                This high-priority directive displays prominently at the top of your public emergency card when first responders scan or tap it.
              </p>
            </div>


          </section>

        {/* ================= SECTION 2: EMERGENCY CONTACTS ================= */}
        <section id="section-contacts" className="scroll-mt-24 sm:scroll-mt-28 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm sm:text-base">
                <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 font-mono text-xs font-black flex items-center justify-center">
                  02
                </span>
                <Phone className="w-5 h-5 text-amber-600 shrink-0" />
                <h2 className="font-heading font-black">Emergency Contacts &amp; SOS Numbers</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                First responders can call these numbers with 1 tap. Primary contact is printed on the physical card.
              </p>
            </div>

              <button
                onClick={() => {
                  const newContact: EmergencyContact = {
                    id: `cnt_${Date.now()}`,
                    name: '',
                    relationship: 'Family',
                    phone: '+91 ',
                    isPrimary: currentProfile.emergencyContacts.length === 0,
                    canReceiveSms: true,
                  };
                  setCurrentProfile({
                    ...currentProfile,
                    emergencyContacts: [...currentProfile.emergencyContacts, newContact],
                  });
                }}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-[#E52538] hover:bg-[#C01526] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shrink-0 min-h-[44px] cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Emergency Contact</span>
              </button>
            </div>

            {currentProfile.emergencyContacts.length === 0 ? (
              <div className="py-10 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-4">
                <Phone className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-bold text-slate-600">No emergency contacts added yet.</p>
                <p className="text-xs text-slate-400 mt-1">Tap &quot;Add Emergency Contact&quot; to add family members or doctors.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {currentProfile.emergencyContacts.map((cnt, index) => (
                  <div key={cnt.id} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-3 shadow-xs">
                    
                    {/* Card Top Row: Index Badge, Primary Tag, Delete Button */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center">
                          {index + 1}
                        </span>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={cnt.isPrimary}
                            onChange={(e) => {
                              const updated = currentProfile.emergencyContacts.map((c, i) => ({
                                ...c,
                                isPrimary: i === index ? e.target.checked : false,
                              }));
                              setCurrentProfile({ ...currentProfile, emergencyContacts: updated });
                            }}
                            className="rounded text-[#E52538] focus:ring-[#E52538] w-4 h-4"
                          />
                          <span className={cnt.isPrimary ? 'text-[#E52538] font-black' : 'text-slate-600'}>
                            {cnt.isPrimary ? '★ Primary SOS (On Card)' : 'Make Primary SOS'}
                          </span>
                        </label>
                      </div>

                      <button
                        onClick={() => {
                          const updated = currentProfile.emergencyContacts.filter((_, i) => i !== index);
                          setCurrentProfile({ ...currentProfile, emergencyContacts: updated });
                        }}
                        title="Delete Contact"
                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Inputs Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Contact Name:</label>
                        <input
                          type="text"
                          placeholder="e.g. Ramesh Kumar"
                          value={cnt.name}
                          onChange={(e) => {
                            const updated = [...currentProfile.emergencyContacts];
                            updated[index].name = e.target.value;
                            setCurrentProfile({ ...currentProfile, emergencyContacts: updated });
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-bold focus:outline-none focus:border-[#E52538] min-h-[44px]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Relationship:</label>
                        <input
                          type="text"
                          placeholder="e.g. Father, Spouse, Doctor"
                          value={cnt.relationship}
                          onChange={(e) => {
                            const updated = [...currentProfile.emergencyContacts];
                            updated[index].relationship = e.target.value;
                            setCurrentProfile({ ...currentProfile, emergencyContacts: updated });
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 focus:outline-none focus:border-[#E52538] min-h-[44px]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone Number (+91):</label>
                        <input
                          type="tel"
                          inputMode="tel"
                          placeholder="+91 98765 43210"
                          value={cnt.phone}
                          onChange={(e) => {
                            const updated = [...currentProfile.emergencyContacts];
                            updated[index].phone = e.target.value;
                            setCurrentProfile({ ...currentProfile, emergencyContacts: updated });
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-[#E52538] min-h-[44px]"
                        />
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}


          </section>

        {/* ================= SECTION 3: MEDICAL DOCUMENTS & UPLOAD ================= */}
        <section id="section-records" className="scroll-mt-24 sm:scroll-mt-28 space-y-4 sm:space-y-6">
          
          {/* Document Security & PIN Protection Settings Card */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDocPinEnabled ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'}`}>
                  {isDocPinEnabled ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-heading font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                    <span>Medical Document PIN Protection</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isDocPinEnabled ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {isDocPinEnabled ? '🔒 PIN Protected' : '🌐 Open Access'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Control whether first responders need a PIN code to view your attached reports &amp; ECGs.
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <div 
                onClick={() => handleToggleDocPin(!isDocPinEnabled)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleToggleDocPin(!isDocPinEnabled);
                  }
                }}
                className="flex items-center gap-3 cursor-pointer select-none group p-1.5 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-bold text-slate-700 group-hover:text-slate-900 transition-colors">
                  {isDocPinEnabled ? 'Require PIN' : 'No PIN (Open)'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isDocPinEnabled}
                  aria-label="Toggle Document PIN Protection"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleDocPin(!isDocPinEnabled);
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#1665C1]/40 ${
                    isDocPinEnabled ? 'bg-[#1665C1]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isDocPinEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {isDocPinEnabled ? (
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <label className="text-xs font-black uppercase text-amber-900 tracking-wide block">
                      Custom Security PIN (4 to 6 Digits):
                    </label>
                    <p className="text-[11px] text-amber-700">
                      Paramedics scanning your card must enter this PIN to unlock your attached files. Basic vitals (blood group, allergies, medications) stay readable for emergency care.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={docPinValue}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setDocPinValue(val);
                        if (currentProfile) {
                          setCurrentProfile({
                            ...currentProfile,
                            securityPin: val,
                          });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveDocPin();
                        }
                      }}
                      placeholder="e.g. 1234"
                      className="w-28 px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-slate-900 font-mono font-bold text-sm tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-amber-500/30 min-h-[40px]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveDocPin}
                      className="px-4 py-2 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white text-xs font-bold transition-all shadow-xs cursor-pointer min-h-[40px]"
                    >
                      Save PIN
                    </button>
                  </div>
                </div>

                {pinSaveSuccess && (
                  <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>PIN settings updated &amp; saved!</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Open Access Active: First responders can view all uploaded diagnostic reports immediately upon tapping your NFC card.</span>
                </div>
                {pinSaveSuccess && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100/80 border border-emerald-300/80 px-2.5 py-1 rounded-lg shrink-0 animate-in fade-in flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Open Access Saved</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Real File Upload Card */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm sm:text-base pb-2 border-b border-slate-100">
              <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-800 font-mono text-xs font-black flex items-center justify-center">
                03
              </span>
              <FileUp className="w-5 h-5 text-[#1665C1] shrink-0" />
              <h2 className="font-heading font-black">Upload Medical Records &amp; Diagnostic Reports</h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Upload prescriptions, ECG reports, and vaccination certificates. First responders can view them during emergencies.
            </p>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                
                {/* File Drop / Camera Select Area */}
                <div 
                  className="md:col-span-6 flex flex-col items-center justify-center p-5 sm:p-6 border-2 border-dashed border-slate-300 hover:border-[#1665C1] rounded-2xl bg-slate-50 transition-colors cursor-pointer text-center min-h-[140px]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,image/*,.dcm,.dicom"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1665C1] flex items-center justify-center mb-2.5 shadow-xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800 break-all px-2">
                    {uploadedFileName 
                      ? `Selected: ${uploadedFileName} ${selectedDocFile ? `(${(selectedDocFile.size / (1024 * 1024)).toFixed(1)} MB)` : ''}` 
                      : 'Tap to select PDF, DICOM, Scan or Image'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Supports PDF, DICOM, MRI, ECG, Images (Max 500MB)
                  </p>
                </div>

                {/* Metadata Fields */}
                <div className="md:col-span-6 space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Document Title:</label>
                    <input
                      type="text"
                      placeholder="e.g. 12-Lead ECG Report / Lipid Profile"
                      value={newDocTitle}
                      onChange={(e) => setNewDocTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm sm:text-xs text-slate-900 font-bold focus:outline-none focus:border-[#1665C1] min-h-[44px]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Category:</label>
                      <select
                        value={newDocType}
                        onChange={(e) => setNewDocType(e.target.value as MedicalRecord['type'])}
                        className="w-full px-2.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm sm:text-xs text-slate-900 font-medium focus:outline-none focus:border-[#1665C1] min-h-[44px]"
                      >
                        <option value="Lab Report">Lab Report</option>
                        <option value="ECG">ECG Report</option>
                        <option value="Prescription">Prescription</option>
                        <option value="Vaccination">Vaccination</option>
                        <option value="Imaging">Imaging / X-Ray</option>
                        <option value="Other">Other Document</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Date:</label>
                      <input
                        type="date"
                        value={newDocDate}
                        onChange={(e) => setNewDocDate(e.target.value)}
                        className="w-full px-2.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm sm:text-xs text-slate-900 font-mono focus:outline-none focus:border-[#1665C1] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Doctor / Hospital (Optional):</label>
                    <input
                      type="text"
                      placeholder="e.g. Apollo Hospital / Dr. Mehta"
                      value={newDocDoctor}
                      onChange={(e) => setNewDocDoctor(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm sm:text-xs text-slate-900 focus:outline-none focus:border-[#1665C1] min-h-[44px]"
                    />
                  </div>

                  {isDocPinEnabled && (
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1 pb-1">
                      <input
                        type="checkbox"
                        checked={newDocConfidential}
                        onChange={(e) => setNewDocConfidential(e.target.checked)}
                        className="w-4 h-4 rounded text-[#1665C1] focus:ring-[#1665C1]"
                      />
                      <span className="font-bold">Protect this document with your Security PIN</span>
                    </label>
                  )}

                  {/* Upload Progress Bar for Large Files up to 500MB */}
                  {isUploadingDoc && (
                    <div className="space-y-1.5 p-3 rounded-xl bg-blue-50 border border-blue-200">
                      <div className="flex justify-between text-xs font-bold text-[#1665C1]">
                        <span>Uploading document...</span>
                        <span>{docUploadProgress ?? 0}%</span>
                      </div>
                      <div className="w-full bg-blue-200 rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-[#1665C1] h-2 transition-all duration-150 rounded-full" 
                          style={{ width: `${docUploadProgress ?? 0}%` }} 
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleAddUploadedDocument}
                    disabled={isUploadingDoc || !newDocTitle.trim() || !selectedDocFile}
                    className="w-full py-3 px-4 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all min-h-[46px] cursor-pointer active:scale-95"
                  >
                    {isUploadingDoc ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Uploading ({docUploadProgress ?? 0}%)...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Upload &amp; Attach to Vault</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            </div>

            {/* List of Attached Documents */}
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm sm:text-base">
                  <FileCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <h2>Attached Documents ({currentProfile.medicalRecords.length})</h2>
                </div>
              </div>

              {currentProfile.medicalRecords.length === 0 ? (
                <div className="py-10 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-4">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-bold text-slate-600">No medical records uploaded yet.</p>
                  <p className="text-xs text-slate-400 mt-1">Use the upload box above to attach your reports.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentProfile.medicalRecords.map((doc, index) => (
                    <div key={doc.id} className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                            {doc.type}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">Date: {doc.date}</span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">{doc.title}</h4>
                        {doc.doctor && (
                          <p className="text-[11px] text-slate-500">Issued by: {doc.doctor}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            download={doc.title}
                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs min-h-[40px]"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        )}

                        <button
                          onClick={() => {
                            const updated = currentProfile.medicalRecords.filter((_, i) => i !== index);
                            setCurrentProfile({ ...currentProfile, medicalRecords: updated });
                          }}
                          title="Remove Document"
                          className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>


          </section>

        {/* ================= SECTION 4: ALLERGIES & CHRONIC CONDITIONS ================= */}
        <section id="section-allergies" className="scroll-mt-24 sm:scroll-mt-28 space-y-4 sm:space-y-6">
          {/* Allergies Card */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm sm:text-base">
                <span className="w-6 h-6 rounded-lg bg-purple-100 text-purple-800 font-mono text-xs font-black flex items-center justify-center">
                  04
                </span>
                <ShieldAlert className="w-5 h-5 text-purple-600 shrink-0" />
                <h2 className="font-heading font-black">Allergies &amp; Hypersensitivities</h2>
              </div>
                <button
                  onClick={() => {
                    const newAlg: Allergy = {
                      id: `alg_${Date.now()}`,
                      name: '',
                      severity: 'Severe (Anaphylaxis)',
                      reaction: '',
                    };
                    setCurrentProfile({
                      ...currentProfile,
                      allergies: [...currentProfile.allergies, newAlg],
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#E52538] hover:bg-[#C01526] text-white text-xs font-bold flex items-center gap-1 shadow-xs min-h-[40px] cursor-pointer active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Allergy</span>
                </button>
              </div>

              {currentProfile.allergies.length === 0 ? (
                <div className="py-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-xs font-bold text-slate-500">No known allergies registered.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentProfile.allergies.map((alg, index) => (
                    <div key={alg.id} className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#E52538]">Allergy #{index + 1}</span>
                        <button
                          onClick={() => {
                            const updated = currentProfile.allergies.filter((_, i) => i !== index);
                            setCurrentProfile({ ...currentProfile, allergies: updated });
                          }}
                          className="p-1.5 rounded-lg bg-red-50 text-[#E52538] hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Allergen:</label>
                          <input
                            type="text"
                            placeholder="e.g. Penicillin, Peanuts, Latex"
                            value={alg.name}
                            onChange={(e) => {
                              const updated = [...currentProfile.allergies];
                              updated[index].name = e.target.value;
                              setCurrentProfile({ ...currentProfile, allergies: updated });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-bold min-h-[44px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Severity:</label>
                          <select
                            value={alg.severity}
                            onChange={(e) => {
                              const updated = [...currentProfile.allergies];
                              updated[index].severity = e.target.value as AllergySeverity;
                              setCurrentProfile({ ...currentProfile, allergies: updated });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-[#E52538] font-bold min-h-[44px]"
                          >
                            <option value="Severe (Anaphylaxis)">Severe (Anaphylaxis)</option>
                            <option value="Moderate">Moderate</option>
                            <option value="Mild">Mild</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Reaction / Symptoms:</label>
                          <input
                            type="text"
                            placeholder="e.g. Airway constriction, hives"
                            value={alg.reaction || ''}
                            onChange={(e) => {
                              const updated = [...currentProfile.allergies];
                              updated[index].reaction = e.target.value;
                              setCurrentProfile({ ...currentProfile, allergies: updated });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 min-h-[44px]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Chronic Conditions Card */}
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm sm:text-base">
                  <Activity className="w-5 h-5 text-[#1665C1] shrink-0" />
                  <h2>Chronic Medical Conditions</h2>
                </div>
                <button
                  onClick={() => {
                    const newCond: ChronicCondition = {
                      id: `cond_${Date.now()}`,
                      name: '',
                      diagnosedYear: new Date().getFullYear().toString(),
                      notes: '',
                    };
                    setCurrentProfile({
                      ...currentProfile,
                      chronicConditions: [...currentProfile.chronicConditions, newCond],
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#1665C1] hover:bg-[#0f4f9a] text-white text-xs font-bold flex items-center gap-1 shadow-xs min-h-[40px] cursor-pointer active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Condition</span>
                </button>
              </div>

              {currentProfile.chronicConditions.length === 0 ? (
                <div className="py-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-xs font-bold text-slate-500">No chronic conditions registered.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentProfile.chronicConditions.map((cond, index) => (
                    <div key={cond.id} className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#1665C1]">Condition #{index + 1}</span>
                        <button
                          onClick={() => {
                            const updated = currentProfile.chronicConditions.filter((_, i) => i !== index);
                            setCurrentProfile({ ...currentProfile, chronicConditions: updated });
                          }}
                          className="p-1.5 rounded-lg bg-red-50 text-[#E52538] hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Condition Name:</label>
                          <input
                            type="text"
                            placeholder="e.g. Hypertension, Type 2 Diabetes"
                            value={cond.name}
                            onChange={(e) => {
                              const updated = [...currentProfile.chronicConditions];
                              updated[index].name = e.target.value;
                              setCurrentProfile({ ...currentProfile, chronicConditions: updated });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-bold min-h-[44px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Diagnosed Year:</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="e.g. 2021"
                            value={cond.diagnosedYear || ''}
                            onChange={(e) => {
                              const updated = [...currentProfile.chronicConditions];
                              updated[index].diagnosedYear = e.target.value;
                              setCurrentProfile({ ...currentProfile, chronicConditions: updated });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-mono min-h-[44px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Clinical Notes:</label>
                          <input
                            type="text"
                            placeholder="e.g. Under regular medical supervision"
                            value={cond.notes || ''}
                            onChange={(e) => {
                              const updated = [...currentProfile.chronicConditions];
                              updated[index].notes = e.target.value;
                              setCurrentProfile({ ...currentProfile, chronicConditions: updated });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 min-h-[44px]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>


          </section>

        {/* ================= SECTION 5: MEDICATIONS ================= */}
        <section id="section-meds" className="scroll-mt-24 sm:scroll-mt-28 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm sm:text-base">
              <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-black flex items-center justify-center">
                05
              </span>
              <Pill className="w-5 h-5 text-emerald-600 shrink-0" />
              <h2 className="font-heading font-black">Active Medications &amp; Dosages</h2>
            </div>
              <button
                onClick={() => {
                  const newMed: Medication = {
                    id: `med_${Date.now()}`,
                    name: '',
                    dosage: '',
                    frequency: 'Daily',
                    prescribedFor: '',
                  };
                  setCurrentProfile({
                    ...currentProfile,
                    medications: [...currentProfile.medications, newMed],
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-[#E52538] hover:bg-[#C01526] text-white text-xs font-bold flex items-center gap-1 shadow-xs min-h-[40px] cursor-pointer active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Medication</span>
              </button>
            </div>

            {currentProfile.medications.length === 0 ? (
              <div className="py-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <p className="text-xs font-bold text-slate-500">No active medications registered.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {currentProfile.medications.map((med, index) => (
                  <div key={med.id} className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800">Medicine #{index + 1}</span>
                      <button
                        onClick={() => {
                          const updated = currentProfile.medications.filter((_, i) => i !== index);
                          setCurrentProfile({ ...currentProfile, medications: updated });
                        }}
                        className="p-1.5 rounded-lg bg-red-50 text-[#E52538] hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Medicine Name:</label>
                        <input
                          type="text"
                          placeholder="e.g. Metformin / Telmisartan"
                          value={med.name}
                          onChange={(e) => {
                            const updated = [...currentProfile.medications];
                            updated[index].name = e.target.value;
                            setCurrentProfile({ ...currentProfile, medications: updated });
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-bold min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Dosage:</label>
                        <input
                          type="text"
                          placeholder="e.g. 500mg, 1 tablet"
                          value={med.dosage}
                          onChange={(e) => {
                            const updated = [...currentProfile.medications];
                            updated[index].dosage = e.target.value;
                            setCurrentProfile({ ...currentProfile, medications: updated });
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 font-mono min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Frequency / Timing:</label>
                        <input
                          type="text"
                          placeholder="e.g. Once daily after breakfast"
                          value={med.frequency}
                          onChange={(e) => {
                            const updated = [...currentProfile.medications];
                            updated[index].frequency = e.target.value;
                            setCurrentProfile({ ...currentProfile, medications: updated });
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm sm:text-xs text-slate-900 min-h-[44px]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}


          </section>

        {/* ========================================================================= */}
        {/* CARD DELIVERY STATUS - BOTTOM PLACEMENT (ONCE DELIVERED)                 */}
        {/* ========================================================================= */}
        {isDelivered && (
          <CardDeliveryTracker 
            order={associatedOrder} 
            isDelivered={true} 
          />
        )}

      </div>

      {/* ========================================================================= */}
      {/* MOBILE FLOATING QUICK-JUMP BUTTON (HOVERS ABOVE STICKY BAR)              */}
      {/* ========================================================================= */}
      <button
        type="button"
        onClick={() => setIsJumpModalOpen(true)}
        className="fixed bottom-20 right-4 sm:hidden z-40 py-2 px-3 rounded-full bg-slate-900 text-white text-xs font-black shadow-xl border border-slate-700 flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer backdrop-blur-md"
      >
        <Zap className="w-3.5 h-3.5 text-[#E52538] fill-[#E52538]" />
        <span>Sections</span>
      </button>

      {/* ========================================================================= */}
      {/* MOBILE STICKY BOTTOM ACTION BAR (THUMB-ACCESSIBLE SAVE & PREVIEW)        */}
      {/* ========================================================================= */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 p-2.5 sm:hidden shadow-[0_-8px_25px_rgba(0,0,0,0.08)] flex items-center justify-between gap-2 safe-area-pb">
        <button
          type="button"
          onClick={() => setIsJumpModalOpen(true)}
          className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-300 active:scale-95 transition-all min-h-[46px] shrink-0"
        >
          <Zap className="w-3.5 h-3.5 text-[#E52538]" />
          <span>Jump</span>
        </button>

        <Link
          href={`/p/${currentProfile.shortId}`}
          target="_blank"
          className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-300 active:scale-95 transition-all min-h-[46px] shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#1665C1]" />
          <span>Preview</span>
        </Link>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 py-2.5 px-3.5 rounded-xl bg-[#E52538] hover:bg-[#C01526] active:scale-95 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 min-h-[46px] cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : savedSuccess ? (
            <>
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Saved! ✓</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* QUICK JUMP BOTTOM SHEET MODAL (MOBILE MODAL / POPUP)                     */}
      {/* ========================================================================= */}
      {isJumpModalOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center items-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
          <div 
            className="fixed inset-0" 
            onClick={() => setIsJumpModalOpen(false)} 
          />
          <div className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-3.5 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-250">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-50 text-[#E52538] flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading">Jump to Section</h3>
                  <p className="text-[11px] text-slate-500">Tap any section to glide directly to it</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsJumpModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className="flex items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-slate-50 hover:bg-red-50/50 hover:border-red-200 border border-slate-200 transition-all text-left active:scale-[0.98] group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${sec.bgColor} ${sec.color} flex items-center justify-center shrink-0 shadow-xs`}>
                      <sec.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-slate-400">{sec.index}</span>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#E52538] transition-colors">{sec.fullLabel}</h4>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px] sm:max-w-xs">{sec.summary}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${sec.badgeColor}`}>
                      {sec.badge}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#E52538] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center pt-24 text-slate-600 text-xs font-bold gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#E52538]" />
        <span>Loading Emergency Vault...</span>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
