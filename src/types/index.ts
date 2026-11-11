// Workora TypeScript Types
// Mirrors the database schema

export type UserRole = "client" | "freelancer" | "admin";
export type ProfileStatus =
  | "incomplete"
  | "pending_verification"
  | "active"
  | "suspended"
  | "banned";
export type ProjectStatus =
  | "draft"
  | "published"
  | "receiving_proposals"
  | "reviewing"
  | "paused"
  | "awarded"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "disputed"
  | "closed";
export type ProjectType = "fixed" | "hourly";
export type ExperienceLevel = "entry" | "intermediate" | "expert";
export type ProposalStatus =
  | "pending"
  | "shortlisted"
  | "rejected"
  | "withdrawn"
  | "awarded";
export type ContractStatus =
  | "pending"
  | "active"
  | "paused"
  | "completed"
  | "cancelled"
  | "disputed";
export type MilestoneStatus =
  | "pending"
  | "funded"
  | "in_progress"
  | "submitted"
  | "revision_requested"
  | "approved"
  | "disputed"
  | "cancelled";
export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected";
export type TransactionType =
  | "project_payment"
  | "commission"
  | "freelancer_earning"
  | "refund"
  | "withdrawal"
  | "adjustment"
  | "reversal";
export type SkillLevel = "beginner" | "intermediate" | "advanced" | "expert";
export type CertificateStatus = "active" | "revoked" | "expired";

export interface User {
  id: string;
  email: string;
  role: UserRole | null;
  profile_status: ProfileStatus;
  onboarding_step: number;
  onboarding_completed: boolean;
  referral_code: string;
  referred_by: string | null;
  is_verified: boolean;
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FreelancerProfile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  professional_headline: string | null;
  bio: string | null;
  hourly_rate: number | null;
  preferred_currency: string;
  country: string | null;
  timezone: string | null;
  languages: string[];
  profile_completion: number;
  identity_verification_status: VerificationStatus;
  identity_verified_at: string | null;
  total_earned: number;
  available_balance: number;
  total_projects_completed: number;
  rating: number;
  review_count: number;
  is_featured: boolean;
  profile_url_slug: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientProfile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  company_name: string | null;
  company_website: string | null;
  company_description: string | null;
  industry: string | null;
  company_size: string | null;
  hiring_requirements: string | null;
  country: string | null;
  timezone: string | null;
  profile_completion: number;
  business_verification_status: VerificationStatus;
  business_verified_at: string | null;
  total_projects_posted: number;
  total_spent: number;
  rating: number;
  review_count: number;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  category: string;
  icon: string | null;
  description: string | null;
  is_featured: boolean;
  usage_count: number;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  parent_id: string | null;
  seo_title: string | null;
  seo_description: string | null;
  is_active: boolean;
  display_order: number;
  project_count: number;
  freelancer_count: number;
  created_at: string;
}

export interface Project {
  id: string;
  client_id: string;
  title: string;
  description: string;
  category_id: string | null;
  project_type: ProjectType;
  budget_min: number | null;
  budget_max: number | null;
  currency: string;
  experience_level: ExperienceLevel;
  deadline: string | null;
  status: ProjectStatus;
  visibility: string;
  freelancers_required: number;
  proposal_count: number;
  view_count: number;
  is_featured: boolean;
  featured_until: string | null;
  slug: string | null;
  published_at: string | null;
  awarded_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  client_profile?: ClientProfile;
  skills?: Skill[];
  category?: Category;
}

export interface Proposal {
  id: string;
  project_id: string;
  freelancer_id: string;
  bid_amount: number;
  currency: string;
  delivery_days: number;
  cover_letter: string;
  status: ProposalStatus;
  portfolio_items: string[];
  client_notes: string | null;
  submitted_at: string;
  updated_at: string;
  // Joined fields
  freelancer_profile?: FreelancerProfile;
  project?: Project;
}

export interface Contract {
  id: string;
  project_id: string;
  proposal_id: string | null;
  client_id: string;
  freelancer_id: string;
  title: string;
  description: string | null;
  project_type: ProjectType;
  total_amount: number;
  currency: string;
  platform_commission_rate: number;
  platform_commission_amount: number | null;
  freelancer_amount: number | null;
  status: ContractStatus;
  start_date: string | null;
  end_date: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  milestones?: Milestone[];
  client_profile?: ClientProfile;
  freelancer_profile?: FreelancerProfile;
}

export interface Milestone {
  id: string;
  contract_id: string;
  title: string;
  description: string | null;
  amount: number;
  currency: string;
  due_date: string | null;
  status: MilestoneStatus;
  deliverables: string | null;
  submission_notes: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  revision_count: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  action_url: string | null;
  metadata: Record<string, unknown>;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface Assessment {
  id: string;
  skill_id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  duration_minutes: number;
  total_questions: number;
  passing_score: number;
  max_attempts: number;
  retake_after_days: number;
  is_active: boolean;
  created_at: string;
  // Joined
  skill?: Skill;
}

export interface AssessmentAttempt {
  id: string;
  assessment_id: string;
  user_id: string;
  started_at: string;
  submitted_at: string | null;
  expires_at: string | null;
  status: string;
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  time_taken_seconds: number | null;
  created_at: string;
}

export interface Certificate {
  id: string;
  certificate_id: string;
  user_id: string;
  attempt_id: string;
  skill_id: string;
  skill_name: string;
  candidate_name: string;
  score: number;
  percentage: number;
  achievement_level: string;
  issued_at: string;
  expires_at: string | null;
  status: CertificateStatus;
  verification_url: string | null;
  pdf_url: string | null;
  created_at: string;
}

export interface Transaction {
  id: string;
  reference_id: string;
  type: TransactionType;
  status: string;
  amount: number;
  currency: string;
  description: string | null;
  from_user_id: string | null;
  to_user_id: string | null;
  contract_id: string | null;
  milestone_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// API response types
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Form types
export interface ProjectFormData {
  title: string;
  description: string;
  category_id: string;
  project_type: ProjectType;
  budget_min: number;
  budget_max: number;
  currency: string;
  experience_level: ExperienceLevel;
  deadline: string;
  visibility: string;
  freelancers_required: number;
  skills: string[];
}

export interface ProposalFormData {
  bid_amount: number;
  currency: string;
  delivery_days: number;
  cover_letter: string;
  portfolio_items: string[];
}

