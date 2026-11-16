-- ============================================================================
-- WORKORA PRODUCTION FINANCIAL & WALLET INFRASTRUCTURE MIGRATION
-- Multi-Currency, Double-Entry Ledger, 5% Deposit Fee & Provider Architecture
-- ============================================================================

-- 1. Create Wallets Table (Client, Freelancer, Platform)
CREATE TABLE IF NOT EXISTS public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  wallet_type TEXT NOT NULL CHECK (wallet_type IN ('client', 'freelancer', 'platform')),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  available_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0.00),
  reserved_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (reserved_balance >= 0.00),
  pending_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (pending_balance >= 0.00),
  total_deposited DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (total_deposited >= 0.00),
  total_platform_fees DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (total_platform_fees >= 0.00),
  total_withdrawn DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (total_withdrawn >= 0.00),
  total_earned DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (total_earned >= 0.00),
  total_spent DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (total_spent >= 0.00),
  is_frozen BOOLEAN NOT NULL DEFAULT FALSE,
  freeze_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, currency, wallet_type)
);

CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON public.wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_wallets_type_currency ON public.wallets(wallet_type, currency);

-- 2. Create Payment Orders Table (Manual UPI & Razorpay tracking)
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_reference TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  order_type TEXT NOT NULL CHECK (order_type IN ('milestone_funding', 'wallet_deposit', 'contract_funding')),
  amount DECIMAL(14,2) NOT NULL CHECK (amount > 0),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  fee_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  fee_minor INTEGER NOT NULL DEFAULT 0,
  net_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  net_minor INTEGER NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL DEFAULT 'manual_upi' CHECK (provider IN ('manual_upi', 'razorpay', 'bank_wire')),
  provider_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'attempted', 'pending_verification', 'verified', 'paid', 'rejected', 'failed', 'cancelled', 'expired', 'refunded')),
  utr_number TEXT UNIQUE,
  screenshot_url TEXT,
  verification_notes TEXT,
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  rejection_reason TEXT,
  milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  idempotency_key TEXT UNIQUE,
  payment_id TEXT,
  signature TEXT,
  failure_reason TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_user ON public.payment_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_ref ON public.payment_orders(order_reference);
CREATE INDEX IF NOT EXISTS idx_payment_orders_utr ON public.payment_orders(utr_number);
CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON public.payment_orders(status);
CREATE INDEX IF NOT EXISTS idx_payment_orders_provider_order ON public.payment_orders(provider_order_id);

-- 3. Create Payment Events Table (Webhook audit & idempotency)
CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  raw_payload_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'duplicate', 'failed', 'ignored')),
  error_message TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider, event_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_events_provider_event ON public.payment_events(provider, event_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_hash ON public.payment_events(raw_payload_hash);

-- 4. Create Bank Accounts Table (Freelancer withdrawal destinations)
CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  account_holder_name TEXT NOT NULL,
  account_number_last4 TEXT NOT NULL,
  encrypted_account_number TEXT,
  ifsc_code TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'savings' CHECK (account_type IN ('savings', 'current')),
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  is_default BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_user ON public.bank_accounts(user_id);

-- 5. Create Refund Records Table
CREATE TABLE IF NOT EXISTS public.refund_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  refund_reference TEXT NOT NULL UNIQUE,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  payment_order_id UUID REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  client_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount DECIMAL(14,2) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'rejected')),
  provider_refund_id TEXT,
  approved_by_admin_id UUID REFERENCES public.users(id),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refund_records_client ON public.refund_records(client_id);
CREATE INDEX IF NOT EXISTS idx_refund_records_ref ON public.refund_records(refund_reference);

-- 6. Create Financial Audit Logs Table
CREATE TABLE IF NOT EXISTS public.financial_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_audit_logs_action ON public.financial_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_financial_audit_logs_entity ON public.financial_audit_logs(entity_type, entity_id);

-- 7. Ensure Ledger Entries table supports extended double-entry accounts
CREATE INDEX IF NOT EXISTS idx_ledger_entries_account ON public.ledger_entries(account_type, account_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_tx ON public.ledger_entries(transaction_id);

-- 8. Seed Default Platform Settings for Financial Engine
INSERT INTO public.platform_settings (key, value, description)
VALUES
  ('financial:deposit_fee_percentage', '5.0', 'Platform fee percentage deducted on wallet deposit credit (default 5%)'),
  ('financial:deposit_fee_refundable', 'false', 'Whether the 5% platform deposit fee is refunded on top-up cancellation'),
  ('financial:manual_upi_id', 'workora@icici', 'Admin configured official Workora VPA / UPI ID'),
  ('financial:manual_upi_name', 'Workora Escrow (KrissDevHub Technologies)', 'Admin configured merchant display name for UPI intent'),
  ('financial:manual_upi_qr_url', '', 'Admin configured UPI QR Code image URL'),
  ('financial:min_deposit_amount', '100', 'Minimum allowed client wallet top-up amount in INR'),
  ('financial:max_deposit_amount', '500000', 'Maximum allowed client wallet top-up amount in INR'),
  ('financial:active_payment_provider', 'manual_upi', 'Active platform payment provider (manual_upi or razorpay)'),
  ('financial:payment_collection_enabled', 'false', 'Enables live stored-value fund collection and wallet crediting')
ON CONFLICT (key) DO NOTHING;

-- 9. Row Level Security Policies
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refund_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_audit_logs ENABLE ROW LEVEL SECURITY;

-- Wallets RLS
CREATE POLICY "Users can view their own wallet" ON public.wallets
  FOR SELECT USING (auth.uid() = user_id);

-- Payment Orders RLS
CREATE POLICY "Users can view their own payment orders" ON public.payment_orders
  FOR SELECT USING (auth.uid() = user_id);

-- Bank Accounts RLS
CREATE POLICY "Users can manage their own bank accounts" ON public.bank_accounts
  FOR ALL USING (auth.uid() = user_id);

-- Refund Records RLS
CREATE POLICY "Clients can view their own refund records" ON public.refund_records
  FOR SELECT USING (auth.uid() = client_id);
