-- =============================================================================
-- WORKORA — Complete Database Schema
-- PostgreSQL / Supabase
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE user_role AS ENUM ('client', 'freelancer', 'admin');
CREATE TYPE profile_status AS ENUM ('incomplete', 'pending_verification', 'active', 'suspended', 'banned');
CREATE TYPE project_status AS ENUM ('draft', 'published', 'receiving_proposals', 'reviewing', 'paused', 'awarded', 'in_progress', 'completed', 'cancelled', 'disputed', 'closed');
CREATE TYPE project_type AS ENUM ('fixed', 'hourly');
CREATE TYPE experience_level AS ENUM ('entry', 'intermediate', 'expert');
CREATE TYPE proposal_status AS ENUM ('pending', 'shortlisted', 'rejected', 'withdrawn', 'awarded');
CREATE TYPE contract_status AS ENUM ('pending', 'active', 'paused', 'completed', 'cancelled', 'disputed');
CREATE TYPE milestone_status AS ENUM ('pending', 'funded', 'in_progress', 'submitted', 'revision_requested', 'approved', 'disputed', 'cancelled');
CREATE TYPE message_type AS ENUM ('text', 'file', 'system');
CREATE TYPE notification_type AS ENUM ('new_proposal', 'proposal_accepted', 'proposal_rejected', 'project_awarded', 'milestone_submitted', 'milestone_approved', 'milestone_revision', 'new_message', 'assessment_complete', 'certificate_issued', 'referral_reward', 'invitation', 'review_received');
CREATE TYPE transaction_type AS ENUM ('project_payment', 'commission', 'freelancer_earning', 'refund', 'withdrawal', 'adjustment', 'reversal');
CREATE TYPE transaction_status AS ENUM ('pending', 'processing', 'completed', 'failed', 'reversed', 'disputed');
CREATE TYPE assessment_status AS ENUM ('not_started', 'in_progress', 'completed', 'failed', 'expired');
CREATE TYPE skill_level AS ENUM ('beginner', 'intermediate', 'advanced', 'expert');
CREATE TYPE certificate_status AS ENUM ('active', 'revoked', 'expired');
CREATE TYPE withdrawal_status AS ENUM ('pending', 'under_review', 'approved', 'processing', 'completed', 'rejected', 'cancelled');
CREATE TYPE dispute_status AS ENUM ('open', 'under_review', 'awaiting_response', 'resolved', 'escalated', 'closed');
CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'waiting_user', 'resolved', 'closed');
CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');

-- Ensure 'paused' exists in project_status for existing databases:
-- ALTER TYPE project_status ADD VALUE IF NOT EXISTS 'paused';

-- =============================================================================
-- CORE USER TABLES
-- =============================================================================

-- Users (extends Supabase auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role user_role,
  profile_status profile_status DEFAULT 'incomplete',
  onboarding_step INTEGER DEFAULT 0,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  referral_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  referred_by UUID REFERENCES users(id),
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Freelancer Profiles
CREATE TABLE freelancer_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  professional_headline TEXT,
  bio TEXT,
  hourly_rate DECIMAL(10,2),
  preferred_currency CHAR(3) DEFAULT 'USD',
  country TEXT,
  timezone TEXT,
  languages TEXT[] DEFAULT '{}',
  profile_completion INTEGER DEFAULT 0,
  identity_verification_status verification_status DEFAULT 'unverified',
  identity_verified_at TIMESTAMPTZ,
  total_earned DECIMAL(12,2) DEFAULT 0,
  available_balance DECIMAL(12,2) DEFAULT 0,
  total_projects_completed INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  profile_url_slug TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client Profiles
CREATE TABLE client_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  company_name TEXT,
  company_website TEXT,
  company_description TEXT,
  industry TEXT,
  company_size TEXT,
  hiring_requirements TEXT,
  country TEXT,
  timezone TEXT,
  profile_completion INTEGER DEFAULT 0,
  business_verification_status verification_status DEFAULT 'unverified',
  business_verified_at TIMESTAMPTZ,
  total_projects_posted INTEGER DEFAULT 0,
  total_spent DECIMAL(12,2) DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SKILLS
-- =============================================================================

CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  icon TEXT,
  description TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE freelancer_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id),
  level skill_level DEFAULT 'intermediate',
  years_of_experience INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(freelancer_id, skill_id)
);

-- =============================================================================
-- EXPERIENCE & EDUCATION
-- =============================================================================

CREATE TABLE work_experience (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE education (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  institution_name TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT,
  start_year INTEGER,
  end_year INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- PORTFOLIO
-- =============================================================================

CREATE TABLE portfolios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  project_url TEXT,
  cover_image_url TEXT,
  images TEXT[] DEFAULT '{}',
  skills TEXT[] DEFAULT '{}',
  is_featured BOOLEAN DEFAULT FALSE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- CATEGORIES
-- =============================================================================

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  parent_id UUID REFERENCES categories(id),
  seo_title TEXT,
  seo_description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  project_count INTEGER DEFAULT 0,
  freelancer_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- PROJECTS
-- =============================================================================

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id UUID REFERENCES categories(id),
  project_type project_type NOT NULL DEFAULT 'fixed',
  budget_min DECIMAL(12,2),
  budget_max DECIMAL(12,2),
  currency CHAR(3) DEFAULT 'USD',
  experience_level experience_level DEFAULT 'intermediate',
  deadline DATE,
  status project_status DEFAULT 'draft',
  visibility TEXT DEFAULT 'public',
  freelancers_required INTEGER DEFAULT 1,
  proposal_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  featured_until TIMESTAMPTZ,
  slug TEXT UNIQUE,
  published_at TIMESTAMPTZ,
  awarded_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE project_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id),
  UNIQUE(project_id, skill_id)
);

CREATE TABLE project_attachments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE saved_projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, project_id)
);

-- =============================================================================
-- PROPOSALS
-- =============================================================================

CREATE TABLE proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  bid_amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  delivery_days INTEGER NOT NULL,
  cover_letter TEXT NOT NULL,
  status proposal_status DEFAULT 'pending',
  portfolio_items UUID[] DEFAULT '{}',
  client_notes TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, freelancer_id)
);

-- =============================================================================
-- INVITATIONS
-- =============================================================================

CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES client_profiles(id),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id),
  message TEXT,
  status TEXT DEFAULT 'pending',
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, freelancer_id)
);

-- =============================================================================
-- CONTRACTS
-- =============================================================================

CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id),
  proposal_id UUID REFERENCES proposals(id),
  client_id UUID NOT NULL REFERENCES client_profiles(id),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id),
  title TEXT NOT NULL,
  description TEXT,
  project_type project_type NOT NULL,
  total_amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  platform_commission_rate DECIMAL(5,4) DEFAULT 0.05,
  platform_commission_amount DECIMAL(12,2),
  freelancer_amount DECIMAL(12,2),
  status contract_status DEFAULT 'pending',
  start_date DATE,
  end_date DATE,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- MILESTONES
-- =============================================================================

CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  due_date DATE,
  status milestone_status DEFAULT 'pending',
  deliverables TEXT,
  submission_notes TEXT,
  submitted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  revision_count INTEGER DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- MESSAGING
-- =============================================================================

CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id),
  contract_id UUID REFERENCES contracts(id),
  participant_1 UUID NOT NULL REFERENCES users(id),
  participant_2 UUID NOT NULL REFERENCES users(id),
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_preview TEXT,
  unread_count_1 INTEGER DEFAULT 0,
  unread_count_2 INTEGER DEFAULT 0,
  is_blocked BOOLEAN DEFAULT FALSE,
  blocked_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(participant_1, participant_2, project_id)
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id),
  message_type message_type DEFAULT 'text',
  content TEXT,
  file_url TEXT,
  file_name TEXT,
  file_size INTEGER,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- REVIEWS
-- =============================================================================

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  reviewer_id UUID NOT NULL REFERENCES users(id),
  reviewee_id UUID NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  comment TEXT,
  is_public BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(contract_id, reviewer_id)
);

-- =============================================================================
-- NOTIFICATIONS
-- =============================================================================

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  metadata JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  email_new_proposal BOOLEAN DEFAULT TRUE,
  email_proposal_accepted BOOLEAN DEFAULT TRUE,
  email_new_message BOOLEAN DEFAULT TRUE,
  email_milestone_update BOOLEAN DEFAULT TRUE,
  email_assessment_complete BOOLEAN DEFAULT TRUE,
  email_certificate_issued BOOLEAN DEFAULT TRUE,
  push_new_proposal BOOLEAN DEFAULT TRUE,
  push_new_message BOOLEAN DEFAULT TRUE,
  push_milestone_update BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SKILL ASSESSMENTS
-- =============================================================================

CREATE TABLE assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  skill_id UUID NOT NULL REFERENCES skills(id),
  title TEXT NOT NULL,
  description TEXT,
  instructions TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  total_questions INTEGER NOT NULL,
  passing_score INTEGER NOT NULL DEFAULT 70,
  max_attempts INTEGER DEFAULT 3,
  retake_after_days INTEGER DEFAULT 30,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE assessment_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT DEFAULT 'multiple_choice',
  options JSONB,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  points INTEGER DEFAULT 1,
  display_order INTEGER DEFAULT 0,
  difficulty TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE assessment_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id UUID NOT NULL REFERENCES assessments(id),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  status assessment_status DEFAULT 'in_progress',
  score INTEGER,
  percentage DECIMAL(5,2),
  passed BOOLEAN,
  time_taken_seconds INTEGER,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE assessment_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES assessment_questions(id),
  selected_answer TEXT,
  is_correct BOOLEAN,
  points_earned INTEGER DEFAULT 0,
  answered_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- CERTIFICATES
-- =============================================================================

CREATE TABLE certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  certificate_id TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(12), 'hex'),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL UNIQUE REFERENCES assessment_attempts(id),
  skill_id UUID NOT NULL REFERENCES skills(id),
  skill_name TEXT NOT NULL,
  candidate_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  achievement_level TEXT NOT NULL,
  issued_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  status certificate_status DEFAULT 'active',
  verification_url TEXT,
  pdf_url TEXT,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- ACHIEVEMENTS
-- =============================================================================

CREATE TABLE achievement_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  badge_color TEXT,
  criteria JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_type_id UUID NOT NULL REFERENCES achievement_types(id),
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}',
  UNIQUE(user_id, achievement_type_id)
);

-- =============================================================================
-- REFERRALS
-- =============================================================================

CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id UUID NOT NULL REFERENCES users(id),
  referred_id UUID NOT NULL UNIQUE REFERENCES users(id),
  referral_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  reward_type TEXT,
  reward_amount DECIMAL(12,2),
  reward_currency CHAR(3) DEFAULT 'USD',
  reward_paid_at TIMESTAMPTZ,
  conversion_event TEXT,
  converted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- FINANCIAL LEDGER
-- =============================================================================

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reference_id TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(8), 'hex'),
  type transaction_type NOT NULL,
  status transaction_status DEFAULT 'pending',
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  description TEXT,
  from_user_id UUID REFERENCES users(id),
  to_user_id UUID REFERENCES users(id),
  contract_id UUID REFERENCES contracts(id),
  milestone_id UUID REFERENCES milestones(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES transactions(id),
  account_type TEXT NOT NULL,
  account_id UUID NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('debit', 'credit')),
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  balance_after DECIMAL(12,2),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE commission_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES transactions(id),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  gross_amount DECIMAL(12,2) NOT NULL,
  commission_rate DECIMAL(5,4) NOT NULL,
  commission_amount DECIMAL(12,2) NOT NULL,
  freelancer_amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id),
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  payment_method TEXT NOT NULL,
  payment_details JSONB DEFAULT '{}',
  status withdrawal_status DEFAULT 'pending',
  admin_notes TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- DISPUTES
-- =============================================================================

CREATE TABLE disputes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  milestone_id UUID REFERENCES milestones(id),
  raised_by UUID NOT NULL REFERENCES users(id),
  against_user UUID NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  evidence_urls TEXT[] DEFAULT '{}',
  status dispute_status DEFAULT 'open',
  admin_id UUID REFERENCES users(id),
  resolution TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SUPPORT
-- =============================================================================

CREATE SEQUENCE IF NOT EXISTS ticket_seq START 1;

CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_number TEXT NOT NULL UNIQUE DEFAULT 'WRK-' || LPAD(NEXTVAL('ticket_seq')::TEXT, 6, '0'),
  user_id UUID NOT NULL REFERENCES users(id),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  priority ticket_priority DEFAULT 'medium',
  status ticket_status DEFAULT 'open',
  assigned_to UUID REFERENCES users(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ticket_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  attachments TEXT[] DEFAULT '{}',
  is_internal BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- REPORTS AND MODERATION
-- =============================================================================

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES users(id),
  reported_type TEXT NOT NULL,
  reported_id UUID NOT NULL,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- ADMIN AUDIT LOGS
-- =============================================================================

CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- USER CONSENTS
-- =============================================================================

CREATE TABLE user_consents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  version TEXT NOT NULL,
  consented_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,
  UNIQUE(user_id, consent_type, version)
);

-- =============================================================================
-- PLATFORM SETTINGS
-- =============================================================================

CREATE TABLE platform_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value TEXT,
  value_json JSONB,
  description TEXT,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- LEADERBOARD (materialized for performance)
-- =============================================================================

CREATE TABLE leaderboard_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id),
  skill_id UUID REFERENCES skills(id),
  rank INTEGER NOT NULL,
  score DECIMAL(10,2) NOT NULL,
  metrics JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- INDEXES
-- =============================================================================

-- Users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_referral_code ON users(referral_code);

-- Freelancer profiles
CREATE INDEX idx_freelancer_profiles_user_id ON freelancer_profiles(user_id);
CREATE INDEX idx_freelancer_profiles_country ON freelancer_profiles(country);
CREATE INDEX idx_freelancer_profiles_rating ON freelancer_profiles(rating DESC);
CREATE INDEX idx_freelancer_profiles_featured ON freelancer_profiles(is_featured);
CREATE INDEX idx_freelancer_profiles_slug ON freelancer_profiles(profile_url_slug);

-- Client profiles
CREATE INDEX idx_client_profiles_user_id ON client_profiles(user_id);

-- Projects
CREATE INDEX idx_projects_client_id ON projects(client_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_category_id ON projects(category_id);
CREATE INDEX idx_projects_created_at ON projects(created_at DESC);
CREATE INDEX idx_projects_published_at ON projects(published_at DESC);
CREATE INDEX idx_projects_is_featured ON projects(is_featured);
CREATE INDEX idx_projects_slug ON projects(slug);

-- Proposals
CREATE INDEX idx_proposals_project_id ON proposals(project_id);
CREATE INDEX idx_proposals_freelancer_id ON proposals(freelancer_id);
CREATE INDEX idx_proposals_status ON proposals(status);

-- Messages
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);

-- Notifications
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- Transactions
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_contract_id ON transactions(contract_id);

-- Certificates
CREATE INDEX idx_certificates_user_id ON certificates(user_id);
CREATE INDEX idx_certificates_certificate_id ON certificates(certificate_id);

-- Assessment attempts
CREATE INDEX idx_assessment_attempts_user_id ON assessment_attempts(user_id);
CREATE INDEX idx_assessment_attempts_assessment_id ON assessment_attempts(assessment_id);

-- =============================================================================
-- UPDATED_AT TRIGGER FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_freelancer_profiles_updated_at BEFORE UPDATE ON freelancer_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_client_profiles_updated_at BEFORE UPDATE ON client_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_proposals_updated_at BEFORE UPDATE ON proposals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_contracts_updated_at BEFORE UPDATE ON contracts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_milestones_updated_at BEFORE UPDATE ON milestones FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_disputes_updated_at BEFORE UPDATE ON disputes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_withdrawal_requests_updated_at BEFORE UPDATE ON withdrawal_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================================

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_consents ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own record" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own record" ON users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own record" ON users FOR UPDATE USING (auth.uid() = id);
-- Note: Service role automatically bypasses RLS for administrative access. Avoid subqueries on `users` to prevent infinite recursion (42P17).

-- Freelancer profiles (public read for active profiles)
CREATE POLICY "Public can view active freelancer profiles" ON freelancer_profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM users u WHERE u.id = user_id AND u.profile_status = 'active')
);
CREATE POLICY "Freelancers can manage own profile" ON freelancer_profiles FOR ALL USING (user_id = auth.uid());

-- Client profiles (limited public read)
CREATE POLICY "Clients can manage own profile" ON client_profiles FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Authenticated users can view client profiles" ON client_profiles FOR SELECT USING (auth.uid() IS NOT NULL);

-- Projects (public read for published projects)
CREATE POLICY "Public can view published projects" ON projects FOR SELECT USING (status IN ('published', 'receiving_proposals', 'reviewing', 'awarded', 'in_progress', 'completed'));
CREATE POLICY "Clients can manage own projects" ON projects FOR ALL USING (
  client_id IN (SELECT id FROM client_profiles WHERE user_id = auth.uid())
);

-- Proposals (restricted access)
CREATE POLICY "Freelancers can view own proposals" ON proposals FOR SELECT USING (
  freelancer_id IN (SELECT id FROM freelancer_profiles WHERE user_id = auth.uid())
);
CREATE POLICY "Clients can view proposals for their projects" ON proposals FOR SELECT USING (
  project_id IN (SELECT id FROM projects WHERE client_id IN (SELECT id FROM client_profiles WHERE user_id = auth.uid()))
);
CREATE POLICY "Freelancers can submit proposals" ON proposals FOR INSERT WITH CHECK (
  freelancer_id IN (SELECT id FROM freelancer_profiles WHERE user_id = auth.uid())
);
CREATE POLICY "Freelancers can update own proposals" ON proposals FOR UPDATE USING (
  freelancer_id IN (SELECT id FROM freelancer_profiles WHERE user_id = auth.uid())
);

-- Contracts
CREATE POLICY "Contract parties can view" ON contracts FOR SELECT USING (
  client_id IN (SELECT id FROM client_profiles WHERE user_id = auth.uid()) OR
  freelancer_id IN (SELECT id FROM freelancer_profiles WHERE user_id = auth.uid())
);

-- Milestones
CREATE POLICY "Contract parties can view milestones" ON milestones FOR SELECT USING (
  contract_id IN (
    SELECT id FROM contracts WHERE
    client_id IN (SELECT id FROM client_profiles WHERE user_id = auth.uid()) OR
    freelancer_id IN (SELECT id FROM freelancer_profiles WHERE user_id = auth.uid())
  )
);

-- Conversations
CREATE POLICY "Participants can access conversations" ON conversations FOR ALL USING (
  participant_1 = auth.uid() OR participant_2 = auth.uid()
);

-- Messages
CREATE POLICY "Conversation participants can access messages" ON messages FOR ALL USING (
  conversation_id IN (
    SELECT id FROM conversations WHERE participant_1 = auth.uid() OR participant_2 = auth.uid()
  )
);

-- Notifications
CREATE POLICY "Users can view own notifications" ON notifications FOR ALL USING (user_id = auth.uid());

-- Transactions (users see own transactions)
CREATE POLICY "Users can view own transactions" ON transactions FOR SELECT USING (
  from_user_id = auth.uid() OR to_user_id = auth.uid()
);

-- Certificates (public read for verification)
CREATE POLICY "Public can verify certificates" ON certificates FOR SELECT USING (status = 'active');
CREATE POLICY "Users can view own certificates" ON certificates FOR SELECT USING (user_id = auth.uid());

-- Assessment attempts
CREATE POLICY "Users can manage own attempts" ON assessment_attempts FOR ALL USING (user_id = auth.uid());

-- Withdrawal requests
CREATE POLICY "Freelancers can manage own withdrawal requests" ON withdrawal_requests FOR ALL USING (
  freelancer_id IN (SELECT id FROM freelancer_profiles WHERE user_id = auth.uid())
);

-- Admin audit logs (admin only)
CREATE POLICY "Only admins can view audit logs" ON admin_audit_logs FOR SELECT USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Support tickets
CREATE POLICY "Users can view own tickets" ON support_tickets FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create tickets" ON support_tickets FOR INSERT WITH CHECK (user_id = auth.uid());

-- =============================================================================
-- SEED DATA — CATEGORIES & SKILLS
-- =============================================================================

INSERT INTO categories (name, slug, description, icon, display_order, seo_title, seo_description) VALUES
('Web Development', 'web-development', 'Frontend and backend web development', '🌐', 1, 'Hire Web Developers | Workora', 'Find verified web developers for your project'),
('Mobile Development', 'mobile-development', 'iOS, Android and cross-platform apps', '📱', 2, 'Hire Mobile App Developers | Workora', 'Find verified mobile developers'),
('UI/UX Design', 'ui-ux-design', 'User interface and experience design', '🎨', 3, 'Hire UI/UX Designers | Workora', 'Find verified UI/UX designers'),
('Graphic Design', 'graphic-design', 'Visual design, branding and illustration', '✏️', 4, 'Hire Graphic Designers | Workora', 'Find verified graphic designers'),
('Digital Marketing', 'digital-marketing', 'SEO, SEM, social media and content marketing', '📈', 5, 'Hire Digital Marketers | Workora', 'Find verified digital marketing specialists'),
('Content Writing', 'content-writing', 'Blog posts, copywriting and technical writing', '✍️', 6, 'Hire Content Writers | Workora', 'Find verified content writers'),
('Video & Animation', 'video-animation', 'Video editing, motion graphics and animation', '🎬', 7, 'Hire Video Editors | Workora', 'Find verified video editors'),
('Data Science & AI', 'data-science-ai', 'Machine learning, data analysis and AI development', '🤖', 8, 'Hire Data Scientists | Workora', 'Find verified data scientists'),
('DevOps & Cloud', 'devops-cloud', 'Infrastructure, CI/CD and cloud services', '☁️', 9, 'Hire DevOps Engineers | Workora', 'Find verified DevOps engineers'),
('Blockchain', 'blockchain', 'Smart contracts, DeFi and Web3 development', '⛓️', 10, 'Hire Blockchain Developers | Workora', 'Find verified blockchain developers');

INSERT INTO skills (name, slug, category, is_featured) VALUES
('JavaScript', 'javascript', 'Web Development', true),
('TypeScript', 'typescript', 'Web Development', true),
('React', 'react', 'Web Development', true),
('Next.js', 'nextjs', 'Web Development', true),
('Node.js', 'nodejs', 'Web Development', true),
('Python', 'python', 'Data Science & AI', true),
('SQL', 'sql', 'Web Development', true),
('PostgreSQL', 'postgresql', 'Web Development', false),
('MongoDB', 'mongodb', 'Web Development', false),
('Vue.js', 'vuejs', 'Web Development', false),
('Angular', 'angular', 'Web Development', false),
('React Native', 'react-native', 'Mobile Development', true),
('Flutter', 'flutter', 'Mobile Development', true),
('Swift', 'swift', 'Mobile Development', false),
('Kotlin', 'kotlin', 'Mobile Development', false),
('Figma', 'figma', 'UI/UX Design', true),
('UI Design', 'ui-design', 'UI/UX Design', true),
('UX Research', 'ux-research', 'UI/UX Design', false),
('Graphic Design', 'graphic-design', 'Graphic Design', true),
('Adobe Photoshop', 'adobe-photoshop', 'Graphic Design', false),
('Adobe Illustrator', 'adobe-illustrator', 'Graphic Design', false),
('SEO', 'seo', 'Digital Marketing', true),
('Content Marketing', 'content-marketing', 'Digital Marketing', false),
('Social Media Marketing', 'social-media-marketing', 'Digital Marketing', false),
('Content Writing', 'content-writing', 'Content Writing', true),
('Copywriting', 'copywriting', 'Content Writing', false),
('Video Editing', 'video-editing', 'Video & Animation', true),
('Motion Graphics', 'motion-graphics', 'Video & Animation', false),
('Machine Learning', 'machine-learning', 'Data Science & AI', true),
('Data Analysis', 'data-analysis', 'Data Science & AI', false),
('AWS', 'aws', 'DevOps & Cloud', true),
('Docker', 'docker', 'DevOps & Cloud', false),
('Kubernetes', 'kubernetes', 'DevOps & Cloud', false),
('Solidity', 'solidity', 'Blockchain', true);

INSERT INTO achievement_types (key, name, description, icon, badge_color) VALUES
('first_assessment', 'First Assessment', 'Completed your first skill assessment', '🎯', '#1B3A6B'),
('top_scorer', 'Top Scorer', 'Scored 90% or above on an assessment', '⭐', '#1A7A4A'),
('profile_complete', 'Profile Complete', 'Completed your professional profile', '✅', '#1B3A6B'),
('first_project', 'First Project', 'Completed your first project', '🚀', '#1A7A4A'),
('five_projects', '5 Projects', 'Successfully completed 5 projects', '🏆', '#7A5A1A'),
('ten_projects', '10 Projects', 'Successfully completed 10 projects', '💎', '#1B3A6B'),
('verified_professional', 'Verified Professional', 'Identity verified by Workora', '✔️', '#1A7A4A'),
('top_rated', 'Top Rated', 'Maintained a 4.8+ rating', '⭐', '#7A5A1A');

INSERT INTO platform_settings (key, value, description) VALUES
('commission_rate', '0.05', 'Platform commission rate (5%)'),
('min_project_budget', '5', 'Minimum project budget in USD'),
('max_project_budget', '1000000', 'Maximum project budget in USD'),
('min_withdrawal', '50', 'Minimum withdrawal amount in USD'),
('payment_enabled', 'false', 'Whether payment processing is enabled'),
('featured_listing_price', '29', 'Price for featured project listing in USD'),
('max_proposal_count', '50', 'Maximum proposals per project'),
('max_active_proposals', '10', 'Maximum active proposals per freelancer'),
('maintenance_mode', 'false', 'Whether platform is in maintenance mode');
