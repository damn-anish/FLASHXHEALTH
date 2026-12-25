import { createClient } from '@supabase/supabase-js';
import { UserProfile, PatientProfile, CardOrder, ReferralPartner } from './types';
import { generateCardUniqueId, generateNfcUid } from './nfcUtils';
import { INITIAL_USER_PROFILES, INITIAL_PATIENT_PROFILES, INITIAL_ORDERS, INITIAL_REFERRAL_PARTNERS } from './mockData';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('placeholder') &&
  !supabaseAnonKey.includes('placeholder') &&
  !supabaseUrl.includes('your-supabase-project')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

// Local storage storage keys for standalone / demo persistence
const PROFILES_STORAGE_KEY = 'fxh_user_profiles';
const ORDERS_STORAGE_KEY = 'fxh_orders';
const REFERRAL_PARTNERS_STORAGE_KEY = 'fxh_referral_partners';

export function getStoredProfiles(): UserProfile[] {
  if (typeof window === 'undefined') return INITIAL_USER_PROFILES;
  try {
    let raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    // Backward-compatibility migration if older key exists
    if (!raw) {
      const oldRaw = localStorage.getItem('fxh_patient_profiles');
      if (oldRaw) {
        raw = oldRaw;
        localStorage.setItem(PROFILES_STORAGE_KEY, oldRaw);
      }
    }
    if (!raw) {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(INITIAL_USER_PROFILES));
      return INITIAL_USER_PROFILES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not parse profiles from localStorage', e);
    return INITIAL_USER_PROFILES;
  }
}

export function saveStoredProfiles(profiles: UserProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch (e) {
    console.error('Could not write profiles to localStorage', e);
  }
}

export function getStoredOrders(): CardOrder[] {
  if (typeof window === 'undefined') return INITIAL_ORDERS;
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(INITIAL_ORDERS));
      return INITIAL_ORDERS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not parse orders from localStorage', e);
    return INITIAL_ORDERS;
  }
}

export function saveStoredOrders(orders: CardOrder[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch (e) {
    console.error('Could not write orders to localStorage', e);
  }
}

export function clearStoredOrders(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ORDERS_STORAGE_KEY);
    localStorage.removeItem(PROFILES_STORAGE_KEY);
    localStorage.removeItem('fxh_patient_profiles');
    localStorage.removeItem(REFERRAL_PARTNERS_STORAGE_KEY);
  } catch (e) {
    console.error('Error clearing local storage', e);
  }
}

export function getStoredReferralPartners(): ReferralPartner[] {
  if (typeof window === 'undefined') return INITIAL_REFERRAL_PARTNERS;
  try {
    const raw = localStorage.getItem(REFERRAL_PARTNERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(REFERRAL_PARTNERS_STORAGE_KEY, JSON.stringify(INITIAL_REFERRAL_PARTNERS));
      return INITIAL_REFERRAL_PARTNERS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not parse referral partners from localStorage', e);
    return INITIAL_REFERRAL_PARTNERS;
  }
}

export function saveStoredReferralPartners(partners: ReferralPartner[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(REFERRAL_PARTNERS_STORAGE_KEY, JSON.stringify(partners));
  } catch (e) {
    console.error('Could not write referral partners to localStorage', e);
  }
}

export function calculateOrderCommission(
  order: { totalPrice: number; quantity: number },
  partner?: ReferralPartner | null
): number {
  if (!partner) {
    return Math.round((Number(order.totalPrice || 299) * 20) / 100);
  }

  if (partner.commissionType === 'fixed') {
    return Math.round((partner.commissionValue || 60) * (order.quantity || 1));
  }

  return Math.round((Number(order.totalPrice || 299) * (partner.commissionValue || 20)) / 100);
}

export async function getAllReferralPartners(): Promise<ReferralPartner[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('referral_partners')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase get referral partners error:', error.message);
      } else if (data && data.length > 0) {
        const mapped: ReferralPartner[] = data.map((d: any) => ({
          id: d.id,
          code: (d.code || '').toUpperCase(),
          name: d.name,
          phone: d.phone,
          password: d.password || 'partner123',
          email: d.email,
          upiId: d.upi_id,
          commissionType: d.commission_type || 'percentage',
          commissionValue: Number(d.commission_value) || 20,
          status: d.status || 'active',
          notes: d.notes,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        }));
        saveStoredReferralPartners(mapped);
        return mapped;
      }
    } catch (e) {
      console.error('Supabase list referral partners exception:', e);
    }
  }

  return getStoredReferralPartners();
}

export async function getReferralPartnerByCode(code: string): Promise<ReferralPartner | null> {
  const cleanCode = (code || '').trim().toUpperCase();
  if (!cleanCode) return null;

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('referral_partners')
        .select('*')
        .ilike('code', cleanCode)
        .maybeSingle();

      if (data && !error) {
        return {
          id: data.id,
          code: data.code.toUpperCase(),
          name: data.name,
          phone: data.phone,
          password: data.password || 'partner123',
          email: data.email,
          upiId: data.upi_id,
          commissionType: data.commission_type || 'percentage',
          commissionValue: Number(data.commission_value) || 20,
          status: data.status || 'active',
          notes: data.notes,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }
    } catch (e) {
      console.warn('Supabase lookup partner by code error:', e);
    }
  }

  const stored = getStoredReferralPartners();
  return stored.find((p) => p.code.toUpperCase() === cleanCode) || null;
}

export async function getReferralPartnerByPhone(phone: string): Promise<ReferralPartner | null> {
  const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);
  if (!cleanDigits) return null;

  const all = await getAllReferralPartners();
  return all.find((p) => {
    const partnerDigits = (p.phone || '').replace(/[^0-9]/g, '').slice(-10);
    return partnerDigits === cleanDigits;
  }) || null;
}

export async function checkReferralCodeAvailable(code: string, currentPartnerId?: string): Promise<boolean> {
  const cleanCode = (code || '').trim().toUpperCase();
  if (!cleanCode) return false;

  const all = await getAllReferralPartners();
  const existing = all.find((p) => p.code.toUpperCase() === cleanCode);
  if (!existing) return true;
  if (currentPartnerId && existing.id === currentPartnerId) return true;
  return false;
}

export async function authenticateReferralPartner(
  phoneOrCode: string,
  passwordInput: string
): Promise<{ success: boolean; partner?: ReferralPartner; error?: string }> {
  const trimmedInput = (phoneOrCode || '').trim();
  const trimmedPassword = (passwordInput || '').trim();

  if (!trimmedInput || !trimmedPassword) {
    return { success: false, error: 'Please enter both your phone number and password.' };
  }

  try {
    const allPartners = await getAllReferralPartners();
    const inputDigits = trimmedInput.replace(/[^0-9]/g, '').slice(-10);
    const upperInput = trimmedInput.toUpperCase();

    // Match by phone number (last 10 digits) or by referral code
    const found = allPartners.find((p) => {
      const pDigits = (p.phone || '').replace(/[^0-9]/g, '').slice(-10);
      const isPhoneMatch = inputDigits.length >= 8 && pDigits === inputDigits;
      const isCodeMatch = p.code.toUpperCase() === upperInput;
      return isPhoneMatch || isCodeMatch;
    });

    if (!found) {
      return {
        success: false,
        error: 'No registered partner account found with this phone number or code. Please check your credentials or sign up.',
      };
    }

    if (found.status === 'inactive') {
      return {
        success: false,
        error: 'Your partner account is currently inactive. Please contact support.',
      };
    }

    const expectedPassword = (found.password || 'partner123').trim();
    if (expectedPassword !== trimmedPassword) {
      return {
        success: false,
        error: 'Incorrect password. Please verify your password and try again.',
      };
    }

    return { success: true, partner: found };
  } catch (err: any) {
    console.error('Partner authentication exception:', err);
    return { success: false, error: 'Authentication failed due to a network error. Please try again.' };
  }
}

export async function saveReferralPartner(partner: ReferralPartner): Promise<ReferralPartner> {
  const updatedPartner: ReferralPartner = {
    ...partner,
    code: partner.code.trim().toUpperCase(),
    password: partner.password || 'partner123',
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from('referral_partners').upsert({
        id: updatedPartner.id,
        code: updatedPartner.code,
        name: updatedPartner.name,
        phone: updatedPartner.phone,
        password: updatedPartner.password,
        email: updatedPartner.email,
        upi_id: updatedPartner.upiId,
        commission_type: updatedPartner.commissionType,
        commission_value: updatedPartner.commissionValue,
        status: updatedPartner.status,
        notes: updatedPartner.notes,
        created_at: updatedPartner.createdAt,
        updated_at: updatedPartner.updatedAt,
      }, { onConflict: 'id' });

      if (error) {
        console.warn('Supabase upsert referral partner error:', error.message);
      }
    } catch (e) {
      console.error('Supabase save referral partner exception:', e);
    }
  }

  const list = getStoredReferralPartners();
  const idx = list.findIndex((p) => p.id === updatedPartner.id || p.code === updatedPartner.code);
  if (idx >= 0) {
    list[idx] = updatedPartner;
  } else {
    list.unshift(updatedPartner);
  }
  saveStoredReferralPartners(list);
  return updatedPartner;
}

export async function deleteReferralPartner(partnerId: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('referral_partners').delete().eq('id', partnerId);
    } catch (e) {
      console.error('Supabase delete referral partner exception:', e);
    }
  }

  const list = getStoredReferralPartners();
  const filtered = list.filter((p) => p.id !== partnerId);
  saveStoredReferralPartners(filtered);
  return true;
}

export async function clearPartnerCommissions(orderIds: string[], txnRef: string): Promise<boolean> {
  const clearedAt = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          commission_status: 'cleared',
          commission_cleared_at: clearedAt,
          commission_cleared_txn: txnRef,
        })
        .in('id', orderIds);

      if (error) {
        console.warn('Supabase clear commissions error:', error.message);
      }
    } catch (e) {
      console.error('Supabase clear commissions exception:', e);
    }
  }

  const orders = getStoredOrders();
  let updatedAny = false;
  const updatedOrders = orders.map((o) => {
    if (orderIds.includes(o.id) || (o.orderNumber && orderIds.includes(o.orderNumber))) {
      updatedAny = true;
      return {
        ...o,
        commissionStatus: 'cleared' as const,
        commissionClearedAt: clearedAt,
        commissionClearedTxn: txnRef,
      };
    }
    return o;
  });

  if (updatedAny) {
    saveStoredOrders(updatedOrders);
  }
  return true;
}

export async function getOrdersByReferralCode(referralCode: string): Promise<CardOrder[]> {
  const cleanCode = (referralCode || '').trim().toUpperCase();
  if (!cleanCode) return [];
  const allOrders = await getAllOrders();
  return allOrders.filter((o) => o.referralCode && o.referralCode.toUpperCase() === cleanCode);
}

/**
 * Diagnostic helper: Returns live status of Supabase configuration
 */
export function getSupabaseStatus(): {
  isConfigured: boolean;
  url: string;
  maskedKey: string;
  projectDomain: string;
} {
  const maskedKey = supabaseAnonKey
    ? `${supabaseAnonKey.slice(0, 8)}...${supabaseAnonKey.slice(-6)}`
    : 'Not configured';

  let projectDomain = 'supabase.co';
  try {
    if (supabaseUrl) {
      const parsed = new URL(supabaseUrl);
      projectDomain = parsed.hostname;
    }
  } catch {
    projectDomain = 'invalid-url';
  }

  return {
    isConfigured: isSupabaseConfigured,
    url: supabaseUrl,
    maskedKey,
    projectDomain,
  };
}

/**
 * Actively pings Supabase and validates tables schema
 */
export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  url: string;
  projectDomain: string;
  error?: string;
  ordersCount?: number;
  usersCount?: number;
  patientsCount?: number;
}> {
  const status = getSupabaseStatus();
  if (!isSupabaseConfigured || !supabase) {
    return {
      connected: false,
      url: status.url || 'Not configured in environment variables',
      projectDomain: status.projectDomain,
      error: 'NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured in .env.local',
    };
  }

  try {
    const { count: ordersCount, error: ordersError } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });

    if (ordersError) {
      return {
        connected: false,
        url: status.url,
        projectDomain: status.projectDomain,
        error: `Error querying 'orders' table: ${ordersError.message} (${ordersError.hint || ordersError.code || 'Check SQL schema'})`,
      };
    }

    const { count: usersCount, error: usersError } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true });

    if (usersError) {
      return {
        connected: false,
        url: status.url,
        projectDomain: status.projectDomain,
        error: `Error querying users table ('patients'): ${usersError.message}`,
      };
    }

    return {
      connected: true,
      url: status.url,
      projectDomain: status.projectDomain,
      ordersCount: ordersCount ?? 0,
      usersCount: usersCount ?? 0,
      patientsCount: usersCount ?? 0,
    };
  } catch (err: any) {
    return {
      connected: false,
      url: status.url,
      projectDomain: status.projectDomain,
      error: err?.message || 'Network error connecting to Supabase database',
    };
  }
}

// =========================================================================
// UNIFIED DATA ACCESS LAYER (Connected directly to Supabase)
// =========================================================================

export async function getUserByIdOrShortId(identifier: string): Promise<UserProfile | null> {
  const cleanId = identifier.trim().toLowerCase();
  const strippedId = cleanId.replace(/[^a-z0-9]/g, '');

  // Try Supabase patients table if configured
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .or(`id.ilike.${cleanId},short_id.ilike.${cleanId},id.ilike.${strippedId},short_id.ilike.${strippedId},access_code.ilike.${cleanId}`)
        .limit(1)
        .maybeSingle();
      
      if (data && !error) {
        return {
          id: data.id,
          shortId: data.short_id,
          cardUid: data.card_uid,
          fullName: data.full_name,
          dob: data.dob,
          gender: data.gender,
          bloodGroup: data.blood_group,
          organDonor: data.organ_donor,
          resuscitationStatus: data.resuscitation_status,
          photoUrl: data.photo_url,
          heightCm: data.height_cm,
          weightKg: data.weight_kg,
          primaryLanguage: data.primary_language,
          insuranceProvider: data.insurance_provider,
          insurancePolicyNo: data.insurance_policy_no,
          primaryPhysician: data.primary_physician,
          allergies: data.allergies || [],
          chronicConditions: data.chronic_conditions || [],
          medications: data.medications || [],
          emergencyContacts: data.emergency_contacts || [],
          medicalRecords: data.medical_records || [],
          emergencyNotes: data.emergency_notes,
          securityPin: data.security_pin && !data.security_pin.startsWith('FXH-') ? data.security_pin : undefined,
          accessCode: data.access_code || (data.security_pin?.startsWith('FXH-') ? data.security_pin : undefined),
          phone: data.phone,
          email: data.email,
          orderNumber: data.order_number,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }

      // If not yet in patients table, search orders table in Supabase
      const { data: orderData } = await supabase
        .from('orders')
        .select('*')
        .or(`id.ilike.%${cleanId}%,short_url.ilike.%${strippedId}%`)
        .limit(5);

      if (orderData && orderData.length > 0) {
        for (const ord of orderData) {
          if (ord.payment_status !== 'verified') continue;

          const matchingMember = (ord.members || []).find((m: any) =>
            m.cardId?.toLowerCase() === cleanId ||
            m.cardId?.toLowerCase().replace(/[^a-z0-9]/g, '') === strippedId ||
            m.shortUrl?.toLowerCase().includes(cleanId) ||
            m.shortUrl?.toLowerCase().includes(strippedId)
          );

          if (matchingMember || ord.short_url?.toLowerCase().includes(cleanId)) {
            const memberToUse = matchingMember || ord.members?.[0];
            const constructed: UserProfile = {
              id: cleanId,
              shortId: cleanId,
              cardUid: ord.card_uid || '',
              fullName: memberToUse?.cardholderName || ord.cardholder_name || 'Emergency Cardholder',
              bloodGroup: memberToUse?.bloodGroup || ord.blood_group || 'O+',
              emergencyContacts: memberToUse?.emergencyContactName ? [
                {
                  id: `ec_${Date.now()}`,
                  name: memberToUse.emergencyContactName,
                  relationship: memberToUse.emergencyContactRelation || 'Emergency Contact',
                  phone: memberToUse.emergencyPhone || ord.shipping_address?.phone || '',
                  isPrimary: true,
                  canReceiveSms: true,
                }
              ] : [],
              phone: ord.shipping_address?.phone || '',
              email: ord.shipping_address?.email || '',
              orderNumber: ord.order_number,
              accessCode: ord.access_code,
              allergies: [],
              chronicConditions: [],
              medications: [],
              medicalRecords: [],
              createdAt: ord.created_at || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            // Return constructed profile for emergency preview without re-inserting into database
            return constructed;
          }
        }
      }
    } catch (err) {
      console.warn('Supabase user profile lookup exception:', err);
    }
  }

  // Fallback to local stored profiles
  const profiles = getStoredProfiles();
  const match = profiles.find(
    (p) => p.id.toLowerCase() === cleanId || 
           p.id.toLowerCase().replace(/[^a-z0-9]/g, '') === strippedId ||
           p.shortId?.toLowerCase() === cleanId ||
           p.shortId?.toLowerCase().replace(/[^a-z0-9]/g, '') === strippedId ||
           p.accessCode?.toLowerCase() === cleanId
  );
  if (match) return match;

  // Fallback to local stored orders
  const orders = getStoredOrders();
  for (const o of orders) {
    if (o.paymentStatus !== 'verified') continue;

    if (o.members && o.members.length > 0) {
      for (const m of o.members) {
        if (
          m.cardId?.toLowerCase() === cleanId ||
          m.cardId?.toLowerCase().replace(/[^a-z0-9]/g, '') === strippedId ||
          m.shortUrl?.toLowerCase().includes(cleanId) ||
          m.shortUrl?.toLowerCase().includes(strippedId)
        ) {
          return {
            id: cleanId,
            shortId: cleanId,
            fullName: m.cardholderName,
            bloodGroup: m.bloodGroup,
            emergencyContacts: [
              {
                id: `ec_${Date.now()}`,
                name: m.emergencyContactName,
                relationship: m.emergencyContactRelation || 'Emergency Contact',
                phone: m.emergencyPhone || o.shippingAddress?.phone || '',
                isPrimary: true,
                canReceiveSms: true,
              }
            ],
            phone: o.shippingAddress?.phone || '',
            email: o.shippingAddress?.email || '',
            orderNumber: o.orderNumber,
            accessCode: o.accessCode,
            allergies: [],
            chronicConditions: [],
            medications: [],
            medicalRecords: [],
            createdAt: o.createdAt,
            updatedAt: new Date().toISOString(),
          };
        }
      }
    }
    if (
      o.cardId?.toLowerCase() === cleanId ||
      o.cardId?.toLowerCase().replace(/[^a-z0-9]/g, '') === strippedId ||
      o.accessCode?.toLowerCase() === cleanId ||
      o.shortUrl?.toLowerCase().includes(cleanId) ||
      o.shortUrl?.toLowerCase().includes(strippedId)
    ) {
      return {
        id: cleanId,
        shortId: cleanId,
        fullName: o.cardholderName,
        bloodGroup: o.bloodGroup,
        emergencyContacts: o.members?.[0] ? [
          {
            id: `ec_${Date.now()}`,
            name: o.members[0].emergencyContactName,
            relationship: o.members[0].emergencyContactRelation || 'Emergency Contact',
            phone: o.members[0].emergencyPhone || o.shippingAddress?.phone || '',
            isPrimary: true,
            canReceiveSms: true,
          }
        ] : [],
        phone: o.shippingAddress?.phone || '',
        email: o.shippingAddress?.email || '',
        orderNumber: o.orderNumber,
        accessCode: o.accessCode,
        allergies: [],
        chronicConditions: [],
        medications: [],
        medicalRecords: [],
        emergencyNotes: 'Use the information below to treat me, please alert my emergency contact about this incident.',
        createdAt: o.createdAt,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  // Demo fallbacks for sample profiles
  if (cleanId === 'demo1' || cleanId === 'a8f9x2' || cleanId === 'fxh0007842') {
    return profiles[0] || INITIAL_USER_PROFILES[0];
  }
  if (cleanId === 'demo2' || cleanId === 'k7m3v9' || cleanId === 'fxh0003910') {
    return profiles[1] || INITIAL_USER_PROFILES[1];
  }

  return null;
}

export const getPatientByIdOrShortId = getUserByIdOrShortId;

export async function saveUserProfile(profile: UserProfile): Promise<UserProfile> {
  const updatedProfile: UserProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };

  // Sync to Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from('patients').upsert({
        id: updatedProfile.id,
        short_id: updatedProfile.shortId,
        card_uid: updatedProfile.cardUid,
        full_name: updatedProfile.fullName,
        dob: updatedProfile.dob,
        gender: updatedProfile.gender,
        blood_group: updatedProfile.bloodGroup,
        organ_donor: updatedProfile.organDonor,
        resuscitation_status: updatedProfile.resuscitationStatus,
        photo_url: updatedProfile.photoUrl,
        height_cm: updatedProfile.heightCm,
        weight_kg: updatedProfile.weightKg,
        primary_language: updatedProfile.primaryLanguage,
        insurance_provider: updatedProfile.insuranceProvider,
        insurance_policy_no: updatedProfile.insurancePolicyNo,
        primary_physician: updatedProfile.primaryPhysician,
        allergies: updatedProfile.allergies || [],
        chronic_conditions: updatedProfile.chronicConditions || [],
        medications: updatedProfile.medications || [],
        emergency_contacts: updatedProfile.emergencyContacts || [],
        medical_records: updatedProfile.medicalRecords || [],
        emergency_notes: updatedProfile.emergencyNotes,
        security_pin: updatedProfile.securityPin ? updatedProfile.securityPin.trim() : null,
        access_code: updatedProfile.accessCode,
        phone: updatedProfile.phone,
        email: updatedProfile.email,
        order_number: updatedProfile.orderNumber,
        updated_at: updatedProfile.updatedAt,
      }, { onConflict: 'id' });

      if (error) {
        console.error('Supabase user upsert error:', error);
      }
    } catch (err) {
      console.error('Supabase save user failed:', err);
    }
  }

  // Local storage update
  const profiles = getStoredProfiles();
  const index = profiles.findIndex((p) => p.id === updatedProfile.id || p.shortId === updatedProfile.shortId);
  if (index >= 0) {
    profiles[index] = updatedProfile;
  } else {
    profiles.unshift(updatedProfile);
  }
  saveStoredProfiles(profiles);

  return updatedProfile;
}

export const savePatient = saveUserProfile;

export async function getAllProfiles(): Promise<UserProfile[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase list profiles error:', error);
        return [];
      }

      if (data) {
        const mapped: UserProfile[] = data.map((d) => ({
          id: d.id,
          shortId: d.short_id,
          cardUid: d.card_uid,
          fullName: d.full_name,
          dob: d.dob,
          gender: d.gender,
          bloodGroup: d.blood_group,
          organDonor: d.organ_donor,
          resuscitationStatus: d.resuscitation_status,
          photoUrl: d.photo_url,
          heightCm: d.height_cm,
          weightKg: d.weight_kg,
          primaryLanguage: d.primary_language,
          insuranceProvider: d.insurance_provider,
          insurancePolicyNo: d.insurance_policy_no,
          primaryPhysician: d.primary_physician,
          allergies: d.allergies || [],
          chronicConditions: d.chronic_conditions || [],
          medications: d.medications || [],
          emergencyContacts: d.emergency_contacts || [],
          medicalRecords: d.medical_records || [],
          emergencyNotes: d.emergency_notes,
          securityPin: d.security_pin && !d.security_pin.startsWith('FXH-') ? d.security_pin : undefined,
          accessCode: d.access_code || (d.security_pin?.startsWith('FXH-') ? d.security_pin : undefined),
          phone: d.phone,
          email: d.email,
          orderNumber: d.order_number,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        }));
        // Mirror Supabase into local storage cache so deleted rows stay deleted
        saveStoredProfiles(mapped);
        return mapped;
      }
    } catch (e) {
      console.error('Supabase list profiles exception:', e);
      return [];
    }
  }

  return getStoredProfiles();
}

/**
 * Provisions a user profile in the 'patients' table in Supabase and local store.
 * STRICT CRITERIA: ONLY executes if:
 * 1. payment is verified (paymentStatus === 'verified')
 */
export async function provisionUserFromOrder(order: CardOrder): Promise<UserProfile | null> {
  const isPaymentVerified = order.paymentStatus === 'verified';

  if (!isPaymentVerified) {
    console.log(`[provisionUserFromOrder] Order ${order.orderNumber} does not yet satisfy provisioning criteria (verified=${isPaymentVerified}).`);
    return null;
  }

  // Check if profile already exists for this order
  const existingProfiles = await getAllProfiles();
  const existing = existingProfiles.find(
    (p) => (order.userId && p.id === order.userId) ||
           (order.patientId && p.id === order.patientId) ||
           p.orderNumber === order.orderNumber ||
           (p.accessCode && order.accessCode && p.accessCode.toUpperCase() === order.accessCode.toUpperCase())
  );

  if (existing) {
    console.log(`[provisionUserFromOrder] Profile already exists (${existing.id}) for order ${order.orderNumber}. Ensuring link is preserved.`);
    if (!order.userId || !order.patientId) {
      order.userId = existing.id;
      order.patientId = existing.id;
      if (isSupabaseConfigured && supabase) {
        await supabase.from('orders').update({ patient_id: existing.id }).eq('id', order.id);
      }
    }
    return existing;
  }

  // Construct new User Profile(s) from order details using unguessable random card tokens
  const now = new Date().toISOString();
  const membersToProvision = (order.members && order.members.length > 0) ? order.members : [
    {
      cardholderName: order.cardholderName,
      bloodGroup: order.bloodGroup,
      cardId: order.cardId || generateCardUniqueId(),
      emergencyContactName: order.shippingAddress?.fullName || 'Primary Emergency Contact',
      emergencyContactRelation: 'Emergency Contact',
      emergencyPhone: order.shippingAddress?.phone || '+91 98765 43210',
    }
  ];

  let savedPrimaryProfile: UserProfile | null = null;

  for (let idx = 0; idx < membersToProvision.length; idx++) {
    const m = membersToProvision[idx];
    let memberToken = m.cardId || (idx === 0 ? order.cardId : '');
    if (!memberToken) {
      const sUrl = m.shortUrl || (idx === 0 ? order.shortUrl : '');
      if (sUrl) {
        const parts = sUrl.split('/p/');
        if (parts.length > 1) {
          memberToken = parts[1];
        }
      }
    }
    memberToken = (memberToken || generateCardUniqueId()).replace(/[^a-z0-9]/g, '').toLowerCase();
    
    const profile: UserProfile = {
      id: memberToken,
      shortId: memberToken,
      cardUid: idx === 0 ? (order.cardUid || generateNfcUid()) : generateNfcUid(),
      fullName: m.cardholderName || (idx === 0 ? order.cardholderName : `Member ${idx + 1}`),
      bloodGroup: m.bloodGroup || 'O+',
      dob: '1800-01-01',
      gender: 'Not specified',
      allergies: [],
      chronicConditions: [],
      medications: [],
      emergencyContacts: [
        {
          id: `ec_${Date.now()}_${idx}`,
          name: m.emergencyContactName || order.shippingAddress?.fullName || 'Emergency Contact',
          relationship: m.emergencyContactRelation || 'Emergency Contact',
          phone: m.emergencyPhone || order.shippingAddress?.phone || '+91 98765 43210',
          isPrimary: true,
          canReceiveSms: true,
        },
      ],
      medicalRecords: [],
      emergencyNotes: 'Use the information below to treat me, please alert my emergency contact about this incident.',
      accessCode: order.accessCode,
      securityPin: undefined,
      phone: order.shippingAddress?.phone,
      email: order.shippingAddress?.email,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt || now,
      updatedAt: now,
    };

    const saved = await saveUserProfile(profile);
    if (idx === 0) {
      savedPrimaryProfile = saved;
    }
  }

  const primaryProfileId = savedPrimaryProfile?.id || order.id;

  // 2. Link orders.patient_id in Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      const { error: linkErr } = await supabase
        .from('orders')
        .update({ patient_id: primaryProfileId })
        .eq('id', order.id);
      if (linkErr) {
        console.warn('Could not link order.patient_id in Supabase:', linkErr);
      } else {
        console.log(`Linked order ${order.orderNumber} to profile ${primaryProfileId}`);
      }
    } catch (e) {
      console.error('Failed to link order to profile in Supabase:', e);
    }
  }

  // 3. Update in-memory / local storage orders
  const storedOrders = getStoredOrders();
  const orderIdx = storedOrders.findIndex((o) => o.id === order.id);
  if (orderIdx >= 0) {
    storedOrders[orderIdx].userId = primaryProfileId;
    storedOrders[orderIdx].patientId = primaryProfileId;
    saveStoredOrders(storedOrders);
  }

  console.log(`[provisionUserFromOrder] Successfully created and activated user profile ${primaryProfileId} for order ${order.orderNumber}`);
  return savedPrimaryProfile;
}

export const provisionPatientFromOrder = provisionUserFromOrder;

export async function getAllOrders(): Promise<CardOrder[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase list orders error:', error.message || error);
        return getStoredOrders();
      }

      if (data) {
        const supabaseOrders: CardOrder[] = data.map((d) => ({
          id: d.id,
          orderNumber: d.order_number,
          userId: d.patient_id,
          patientId: d.patient_id,
          cardholderName: d.cardholder_name,
          bloodGroup: d.blood_group,
          finish: d.finish || 'obsidian',
          packageType: d.package_type || 'single',
          quantity: d.quantity || 1,
          totalPrice: Number(d.total_price) || 299,
          status: d.status || 'pending_print',
          paymentStatus: d.payment_status || 'pending_verification',
          accessCode: d.access_code,
          upiId: d.upi_id,
          upiTransactionId: d.upi_transaction_id,
          verifiedAt: d.verified_at,
          adminNotes: d.admin_notes,
          members: Array.isArray(d.members) ? d.members : [],
          shippingAddress: d.shipping_address || {},
          cardUid: d.card_uid,
          shortUrl: d.short_url,
          referralCode: d.referral_code,
          commissionAmount: d.commission_amount ? Number(d.commission_amount) : 0,
          commissionStatus: d.commission_status || 'pending',
          commissionClearedAt: d.commission_cleared_at,
          commissionClearedTxn: d.commission_cleared_txn,
          createdAt: d.created_at,
        }));

        // Mirror authoritative Supabase data into local storage so deleted rows never come back
        saveStoredOrders(supabaseOrders);
        return supabaseOrders;
      }
    } catch (e) {
      console.error('Supabase list orders exception:', e);
      return getStoredOrders();
    }
  }

  return getStoredOrders();
}

/**
 * Permanently deletes an order from Supabase and local storage
 */
export async function deleteOrder(orderId: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .or(`id.eq.${orderId},order_number.eq.${orderId}`);
      if (error) {
        console.error('Supabase delete order error:', error);
      } else {
        console.log(`Order ${orderId} successfully deleted from Supabase`);
      }
    } catch (e) {
      console.error('Supabase delete order exception:', e);
    }
  }

  const stored = getStoredOrders();
  const filtered = stored.filter((o) => o.id !== orderId && o.orderNumber !== orderId);
  saveStoredOrders(filtered);
  return true;
}

/**
 * Permanently deletes a patient / user profile from Supabase and local storage
 */
export async function deleteUserProfile(profileId: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('patients')
        .delete()
        .or(`id.eq.${profileId},short_id.eq.${profileId}`);
      if (error) {
        console.error('Supabase delete patient error:', error);
      } else {
        console.log(`Patient ${profileId} successfully deleted from Supabase`);
      }
    } catch (e) {
      console.error('Supabase delete patient exception:', e);
    }
  }

  const stored = getStoredProfiles();
  const filtered = stored.filter((p) => p.id !== profileId && p.shortId !== profileId);
  saveStoredProfiles(filtered);
  return true;
}

export const deletePatient = deleteUserProfile;

export async function createOrder(order: CardOrder): Promise<CardOrder> {
  const generatedCode = order.accessCode || `FXH-${Math.floor(1000 + Math.random() * 9000)}`;
  const fullOrder: CardOrder = {
    ...order,
    finish: order.finish || 'obsidian',
    accessCode: generatedCode,
    paymentStatus: order.paymentStatus || 'pending_verification',
    status: order.status || 'pending_print',
    createdAt: order.createdAt || new Date().toISOString(),
  };

  // Sync to Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      const payload: any = {
        id: fullOrder.id,
        order_number: fullOrder.orderNumber,
        patient_id: null, // Always null at order creation (patient profile is only provisioned after payment verified & shipped)
        cardholder_name: fullOrder.cardholderName || 'Emergency Cardholder',
        blood_group: fullOrder.bloodGroup || 'O+',
        finish: fullOrder.finish || 'obsidian',
        package_type: fullOrder.packageType || 'single',
        quantity: fullOrder.quantity || 1,
        total_price: Number(fullOrder.totalPrice) || 299,
        status: fullOrder.status || 'pending_print',
        payment_status: fullOrder.paymentStatus || 'pending_verification',
        access_code: fullOrder.accessCode,
        upi_id: fullOrder.upiId || 'sooryatej@ptyes',
        upi_transaction_id: fullOrder.upiTransactionId || 'UPI_TRANSFER_PENDING',
        shipping_address: fullOrder.shippingAddress || {},
        card_uid: fullOrder.cardUid || '',
        short_url: fullOrder.shortUrl || `https://flashxhealth.com/p/${fullOrder.id.slice(-6)}`,
        members: fullOrder.members || [],
        referral_code: fullOrder.referralCode ? fullOrder.referralCode.trim().toUpperCase() : null,
        commission_amount: fullOrder.commissionAmount || 0,
        commission_status: fullOrder.commissionStatus || 'pending',
        commission_cleared_at: fullOrder.commissionClearedAt || null,
        commission_cleared_txn: fullOrder.commissionClearedTxn || null,
        created_at: fullOrder.createdAt || new Date().toISOString(),
      };

      let { error } = await supabase.from('orders').upsert(payload, { onConflict: 'id' });

      if (error) {
        console.warn('Supabase upsert returned error, retrying with insert:', error.message);
        const insertRes = await supabase.from('orders').insert(payload);
        error = insertRes.error;
      }

      // If error is about optional columns that may not exist in older table schemas, retry with core columns
      if (error && (error.message?.includes('column') || error.message?.includes('does not exist'))) {
        console.warn('Retrying order insert with core columns only:', error.message);
        const corePayload: any = {
          id: fullOrder.id,
          order_number: fullOrder.orderNumber,
          cardholder_name: fullOrder.cardholderName || 'Emergency Cardholder',
          blood_group: fullOrder.bloodGroup || 'O+',
          finish: fullOrder.finish || 'obsidian',
          package_type: fullOrder.packageType || 'single',
          quantity: fullOrder.quantity || 1,
          total_price: Number(fullOrder.totalPrice) || 299,
          status: fullOrder.status || 'pending_print',
          shipping_address: fullOrder.shippingAddress || {},
          short_url: fullOrder.shortUrl || `https://flashxhealth.com/p/${fullOrder.id.slice(-6)}`,
          created_at: fullOrder.createdAt || new Date().toISOString(),
        };
        const fallbackRes = await supabase.from('orders').insert(corePayload);
        error = fallbackRes.error;
      }

      if (error) {
        console.error('CRITICAL: Supabase order insert failed:', error);
      } else {
        console.log('Order successfully synced to Supabase:', fullOrder.orderNumber);
      }
    } catch (e) {
      console.error('Supabase insert order exception:', e);
    }
  }

  // Save to local storage cache so orders are always preserved
  const orders = getStoredOrders();
  const existingIdx = orders.findIndex((o) => o.id === fullOrder.id || o.orderNumber === fullOrder.orderNumber);
  if (existingIdx >= 0) {
    orders[existingIdx] = fullOrder;
  } else {
    orders.unshift(fullOrder);
  }
  saveStoredOrders(orders);
  return fullOrder;
}

export async function updateOrderStatus(orderId: string, status: CardOrder['status']): Promise<void> {
  let targetOrder: CardOrder | null = null;
  const orders = getStoredOrders();
  const target = orders.find((o) => o.id === orderId);
  if (target) {
    target.status = status;
    saveStoredOrders(orders);
    targetOrder = target;
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select()
        .single();

      if (error) console.error('Supabase update order status error:', error);
      if (data) {
        targetOrder = {
          id: data.id,
          orderNumber: data.order_number,
          userId: data.patient_id,
          patientId: data.patient_id,
          cardholderName: data.cardholder_name,
          bloodGroup: data.blood_group,
          finish: data.finish,
          packageType: data.package_type,
          quantity: data.quantity,
          totalPrice: data.total_price,
          status: data.status,
          paymentStatus: data.payment_status,
          accessCode: data.access_code,
          shippingAddress: data.shipping_address,
          cardUid: data.card_uid,
          shortUrl: data.short_url,
          members: data.members || [],
          referralCode: data.referral_code,
          commissionAmount: data.commission_amount ? Number(data.commission_amount) : 0,
          commissionStatus: data.commission_status || 'pending',
          commissionClearedAt: data.commission_cleared_at,
          commissionClearedTxn: data.commission_cleared_txn,
          createdAt: data.created_at,
        };
      }
    } catch (e) {
      console.error('Supabase update order status failed:', e);
    }
  }

  // Auto-provision user profile if order is verified
  if (targetOrder && targetOrder.paymentStatus === 'verified') {
    await provisionUserFromOrder(targetOrder);
  }
}

export async function verifyOrderPayment(
  orderId: string,
  accessCode: string,
  adminNotes?: string
): Promise<CardOrder | null> {
  const verifiedAt = new Date().toISOString();
  let verifiedOrder: CardOrder | null = null;

  if (isSupabaseConfigured && supabase) {
    try {
      // 1. Update Order in Supabase
      const { data: updatedOrder, error: orderErr } = await supabase
        .from('orders')
        .update({
          payment_status: 'verified',
          access_code: accessCode,
          verified_at: verifiedAt,
          admin_notes: adminNotes || null,
        })
        .eq('id', orderId)
        .select()
        .single();

      if (orderErr) {
        console.error('Supabase verify order payment error:', orderErr);
      }

      if (updatedOrder) {
        verifiedOrder = {
          id: updatedOrder.id,
          orderNumber: updatedOrder.order_number,
          userId: updatedOrder.patient_id,
          patientId: updatedOrder.patient_id,
          cardholderName: updatedOrder.cardholder_name,
          bloodGroup: updatedOrder.blood_group,
          packageType: updatedOrder.package_type,
          quantity: updatedOrder.quantity,
          totalPrice: updatedOrder.total_price,
          status: updatedOrder.status,
          paymentStatus: updatedOrder.payment_status,
          accessCode: updatedOrder.access_code,
          shippingAddress: updatedOrder.shipping_address,
          cardUid: updatedOrder.card_uid,
          shortUrl: updatedOrder.short_url,
          members: updatedOrder.members || [],
          referralCode: updatedOrder.referral_code,
          commissionAmount: updatedOrder.commission_amount ? Number(updatedOrder.commission_amount) : 0,
          commissionStatus: updatedOrder.commission_status || 'pending',
          commissionClearedAt: updatedOrder.commission_cleared_at,
          commissionClearedTxn: updatedOrder.commission_cleared_txn,
          createdAt: updatedOrder.created_at,
        };

        // 2. Also update corresponding user profile in Supabase if one was already provisioned
        if (updatedOrder.patient_id) {
          const { error: patErr } = await supabase
            .from('patients')
            .update({
              access_code: accessCode,
              updated_at: verifiedAt,
            })
            .eq('id', updatedOrder.patient_id);
          
          if (patErr) {
            console.warn('Could not update user access_code in Supabase:', patErr);
          }
        }
      }
    } catch (e) {
      console.error('Supabase verify order payment failed:', e);
    }
  }

  const orders = getStoredOrders();
  const target = orders.find((o) => o.id === orderId);
  if (target) {
    target.paymentStatus = 'verified';
    target.accessCode = accessCode;
    target.verifiedAt = verifiedAt;
    if (adminNotes) target.adminNotes = adminNotes;
    saveStoredOrders(orders);

    // Link accessCode to corresponding user profile if existing
    const profiles = getStoredProfiles();
    const user = profiles.find((p) => p.id === target.userId || p.id === target.patientId || p.fullName.toLowerCase() === target.cardholderName.toLowerCase());
    if (user) {
      user.accessCode = accessCode;
      user.phone = target.shippingAddress?.phone;
      user.email = target.shippingAddress?.email;
      user.orderNumber = target.orderNumber;
      saveStoredProfiles(profiles);
    }

    if (!verifiedOrder) {
      verifiedOrder = target;
    }
  }

  // Auto-provision user profile if order is verified
  if (verifiedOrder && verifiedOrder.paymentStatus === 'verified') {
    await provisionUserFromOrder(verifiedOrder);
  }

  return verifiedOrder || target || null;
}

export async function rejectOrderPayment(orderId: string, reason?: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: 'rejected', admin_notes: reason || null })
        .eq('id', orderId);
      if (error) console.error('Supabase reject payment error:', error);
    } catch (e) {
      console.error('Supabase reject order payment failed:', e);
    }
  }
  const orders = getStoredOrders();
  const target = orders.find((o) => o.id === orderId);
  if (target) {
    target.paymentStatus = 'rejected';
    if (reason) target.adminNotes = reason;
    saveStoredOrders(orders);
  }
}

/**
 * Seeds sample orders and users directly into Supabase (useful for testing live connection)
 */
export async function seedSampleOrdersToSupabase(): Promise<{ success: boolean; count: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, count: 0, error: 'Supabase is not configured in .env.local' };
  }

  try {
    // 1. Seed users first to satisfy foreign key in patients table
    for (const p of INITIAL_USER_PROFILES) {
      await supabase.from('patients').upsert({
        id: p.id,
        short_id: p.shortId,
        card_uid: p.cardUid,
        full_name: p.fullName,
        dob: p.dob,
        gender: p.gender,
        blood_group: p.bloodGroup,
        organ_donor: p.organDonor,
        resuscitation_status: p.resuscitationStatus,
        photo_url: p.photoUrl,
        height_cm: p.heightCm,
        weight_kg: p.weightKg,
        primary_language: p.primaryLanguage,
        insurance_provider: p.insuranceProvider,
        insurance_policy_no: p.insurancePolicyNo,
        primary_physician: p.primaryPhysician,
        allergies: p.allergies,
        chronic_conditions: p.chronicConditions,
        medications: p.medications,
        emergency_contacts: p.emergencyContacts,
        medical_records: p.medicalRecords,
        emergency_notes: p.emergencyNotes,
        security_pin: p.securityPin,
        access_code: p.accessCode,
        phone: p.phone,
        email: p.email,
        order_number: p.orderNumber,
      }, { onConflict: 'id' });
    }

    // 2. Seed orders
    for (const o of INITIAL_ORDERS) {
      await supabase.from('orders').upsert({
        id: o.id,
        order_number: o.orderNumber,
        patient_id: o.userId || o.patientId || null,
        cardholder_name: o.cardholderName,
        blood_group: o.bloodGroup,
        finish: o.finish,
        package_type: o.packageType,
        quantity: o.quantity,
        total_price: o.totalPrice,
        status: o.status,
        payment_status: o.paymentStatus,
        access_code: o.accessCode,
        upi_id: o.upiId,
        upi_transaction_id: o.upiTransactionId,
        verified_at: o.verifiedAt,
        admin_notes: o.adminNotes,
        members: o.members || [],
        shipping_address: o.shippingAddress,
        card_uid: o.cardUid,
        short_url: o.shortUrl,
      }, { onConflict: 'id' });
    }

    return { success: true, count: INITIAL_ORDERS.length };
  } catch (err: any) {
    return { success: false, count: 0, error: err?.message || 'Failed to seed sample orders' };
  }
}

export async function authenticateVaultUser(
  identifier: string,
  accessCode: string
): Promise<{ profiles: UserProfile[]; order?: CardOrder } | null> {
  const cleanId = identifier.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanCode = accessCode.trim().toUpperCase();

  const orders = await getAllOrders();
  const profiles = await getAllProfiles();

  // 1. Find matching order by accessCode or orderNumber or phone
  const matchedOrder = orders.find((o) => {
    const codeMatch = (o.accessCode && o.accessCode.toUpperCase() === cleanCode) ||
                      (cleanCode.length > 0 && o.orderNumber.toUpperCase().includes(cleanCode));
    
    const idMatch = !identifier.trim() || 
      o.orderNumber.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cleanId) ||
      (o.shippingAddress?.phone && o.shippingAddress.phone.replace(/[^0-9]/g, '').includes(cleanId)) ||
      (o.shippingAddress?.email && o.shippingAddress.email.toLowerCase().includes(identifier.trim().toLowerCase())) ||
      (o.cardholderName && o.cardholderName.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cleanId));

    return codeMatch && idMatch;
  });

  if (matchedOrder) {
    const linkedProfiles = profiles.filter((p) => 
      p.id === matchedOrder.userId || 
      p.id === matchedOrder.patientId || 
      p.fullName.toLowerCase() === matchedOrder.cardholderName.toLowerCase() ||
      p.accessCode === cleanCode ||
      p.orderNumber === matchedOrder.orderNumber
    );

    if (linkedProfiles.length > 0) {
      return { profiles: linkedProfiles, order: matchedOrder };
    }

    // If order is verified, provision the user profile
    if (matchedOrder.paymentStatus === 'verified') {
      const provisioned = await provisionUserFromOrder(matchedOrder);
      if (provisioned) {
        return { profiles: [provisioned], order: matchedOrder };
      }
    }

    // Return order without profiles so the dashboard can inform the user that their card is in progress
    return { profiles: [], order: matchedOrder };
  }

  // 2. Direct lookup in existing profiles by accessCode
  const profileMatch = profiles.find((p) => 
    (p.accessCode && p.accessCode.toUpperCase() === cleanCode) ||
    (p.securityPin && p.securityPin.toUpperCase() === cleanCode)
  );

  if (profileMatch) {
    const linkedOrder = orders.find(
      (o) =>
        (profileMatch.orderNumber && o.orderNumber === profileMatch.orderNumber) ||
        o.userId === profileMatch.id ||
        o.patientId === profileMatch.id ||
        (o.accessCode && o.accessCode.toUpperCase() === cleanCode)
    );
    return { profiles: [profileMatch], order: linkedOrder };
  }

  return null;
}
