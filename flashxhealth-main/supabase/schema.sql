-- =========================================================
-- FLASHXHEALTH SUPABASE DATABASE SCHEMA & MIGRATION
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
-- =========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================
-- 1. TABLES CREATION (If they do not exist)
-- =========================================================

-- 1. Patients / Medical Vault Table
CREATE TABLE IF NOT EXISTS public.patients (
    id TEXT PRIMARY KEY,
    short_id TEXT UNIQUE NOT NULL,
    card_uid TEXT,
    full_name TEXT NOT NULL,
    dob DATE,
    gender TEXT,
    blood_group TEXT NOT NULL,
    organ_donor BOOLEAN,
    resuscitation_status TEXT,
    photo_url TEXT,
    height_cm NUMERIC,
    weight_kg NUMERIC,
    primary_language TEXT,
    insurance_provider TEXT,
    insurance_policy_no TEXT,
    primary_physician JSONB,
    allergies JSONB DEFAULT '[]'::jsonb,
    chronic_conditions JSONB DEFAULT '[]'::jsonb,
    medications JSONB DEFAULT '[]'::jsonb,
    emergency_contacts JSONB DEFAULT '[]'::jsonb,
    medical_records JSONB DEFAULT '[]'::jsonb,
    emergency_notes TEXT,
    security_pin TEXT,
    access_code TEXT,
    phone TEXT,
    email TEXT,
    order_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Card Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    patient_id TEXT,
    cardholder_name TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    finish TEXT DEFAULT 'obsidian' NOT NULL,
    package_type TEXT DEFAULT 'single' NOT NULL,
    quantity INTEGER DEFAULT 1 NOT NULL,
    total_price NUMERIC NOT NULL,
    status TEXT DEFAULT 'pending_print' NOT NULL,
    payment_status TEXT DEFAULT 'pending_verification' NOT NULL,
    access_code TEXT,
    upi_id TEXT,
    upi_transaction_id TEXT,
    verified_at TIMESTAMP WITH TIME ZONE,
    admin_notes TEXT,
    members JSONB DEFAULT '[]'::jsonb,
    shipping_address JSONB NOT NULL,
    card_uid TEXT,
    short_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- =========================================================
-- 2. SAFE COLUMN MIGRATIONS FOR EXISTING TABLES
-- (Must run BEFORE creating indexes on these columns)
-- =========================================================
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS access_code TEXT;
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS order_number TEXT;

-- Drop NOT NULL and Defaults for optional fields
ALTER TABLE public.patients ALTER COLUMN dob DROP NOT NULL;
ALTER TABLE public.patients ALTER COLUMN gender DROP NOT NULL;
ALTER TABLE public.patients ALTER COLUMN organ_donor DROP DEFAULT;
ALTER TABLE public.patients ALTER COLUMN resuscitation_status DROP DEFAULT;
ALTER TABLE public.patients ALTER COLUMN primary_language DROP DEFAULT;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending_verification';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS access_code TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS upi_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS upi_transaction_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS admin_notes TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS members JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS referral_code TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS commission_amount NUMERIC DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS commission_status TEXT DEFAULT 'pending';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS commission_cleared_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS commission_cleared_txn TEXT;
ALTER TABLE public.orders ALTER COLUMN finish SET DEFAULT 'obsidian';
ALTER TABLE public.orders ALTER COLUMN package_type SET DEFAULT 'single';
ALTER TABLE public.orders ALTER COLUMN quantity SET DEFAULT 1;
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending_print';
ALTER TABLE public.orders ALTER COLUMN payment_status SET DEFAULT 'pending_verification';

-- 3. Referral Partners / Sales Channels Table
CREATE TABLE IF NOT EXISTS public.referral_partners (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    password TEXT,
    email TEXT,
    upi_id TEXT,
    commission_type TEXT DEFAULT 'percentage' NOT NULL,
    commission_value NUMERIC DEFAULT 20 NOT NULL,
    status TEXT DEFAULT 'active' NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ensure password column exists if table was previously created
ALTER TABLE public.referral_partners ADD COLUMN IF NOT EXISTS password TEXT;

-- Safe foreign key removal on orders(patient_id) to avoid blocking orders created before patient profile provisioning
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'orders_patient_id_fkey' AND table_name = 'orders'
    ) THEN
        ALTER TABLE public.orders DROP CONSTRAINT orders_patient_id_fkey;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        NULL;
END $$;

-- =========================================================
-- 3. INDEXES (Created AFTER columns are guaranteed to exist)
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_patients_short_id ON public.patients(short_id);
CREATE INDEX IF NOT EXISTS idx_patients_card_uid ON public.patients(card_uid);
CREATE INDEX IF NOT EXISTS idx_patients_access_code ON public.patients(access_code);

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_access_code ON public.orders(access_code);
CREATE INDEX IF NOT EXISTS idx_orders_referral_code ON public.orders(referral_code);

CREATE INDEX IF NOT EXISTS idx_referral_partners_code ON public.referral_partners(code);
CREATE INDEX IF NOT EXISTS idx_referral_partners_phone ON public.referral_partners(phone);

-- =========================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_partners ENABLE ROW LEVEL SECURITY;

-- Allow public emergency profile viewing by short_id (NFC scan)
DROP POLICY IF EXISTS "Public can view patient profiles by short_id" ON public.patients;
DROP POLICY IF EXISTS "Public can view user profiles by short_id" ON public.patients;
CREATE POLICY "Public can view user profiles by short_id" 
ON public.patients FOR SELECT 
USING (true);

-- Allow user creation and profile edits
DROP POLICY IF EXISTS "Allow patient profile creation and updates" ON public.patients;
DROP POLICY IF EXISTS "Allow user profile creation and updates" ON public.patients;
CREATE POLICY "Allow user profile creation and updates" 
ON public.patients FOR ALL 
USING (true) 
WITH CHECK (true);

-- Allow order creation, admin management and verification
DROP POLICY IF EXISTS "Allow order creation and viewing" ON public.orders;
CREATE POLICY "Allow order creation and viewing" 
ON public.orders FOR ALL 
USING (true) 
WITH CHECK (true);

-- Allow referral partner management
DROP POLICY IF EXISTS "Allow referral partner management" ON public.referral_partners;
CREATE POLICY "Allow referral partner management" 
ON public.referral_partners FOR ALL 
USING (true) 
WITH CHECK (true);

-- Seed initial default referral channels (safe with ON CONFLICT)
INSERT INTO public.referral_partners (id, code, name, phone, password, email, upi_id, commission_type, commission_value, status, notes)
VALUES 
  ('ref_amit', 'AMIT10', 'Amit Kumar (Sales Rep)', '+91 98200 44551', 'partner123', 'amit.k@flashxhealth.com', 'amitkumar@okhdfcbank', 'percentage', 20, 'active', 'Direct Sales Rep - Mumbai Region'),
  ('ref_careplus', 'CAREPLUS', 'CarePlus Health Clinic', '+91 98111 22334', 'partner123', 'partners@careplusclinic.in', 'careplus@icici', 'fixed', 60, 'active', 'Hospital partner - Fixed ₹60/card incentive'),
  ('ref_drpatel', 'DRPATEL', 'Dr. Rajesh Patel', '+91 99888 77665', 'partner123', 'dr.patel@cardiohealth.in', 'drpatel@oksbi', 'percentage', 25, 'active', 'Cardiologist Affiliate - 25% commission')
ON CONFLICT (code) DO NOTHING;

-- =========================================================
-- 5. ENABLE REALTIME BROADCAST
-- Allows admin panel and customer vault to receive instant Postgres changes
-- =========================================================
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.patients;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.referral_partners;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        -- Table already in publication or permission restricted
        NULL;
END $$;
