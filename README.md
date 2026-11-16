# Workora — Enterprise Freelance Marketplace Platform

Workora is a modern, enterprise-grade freelance marketplace platform developed by KrissDevHub Technologies. It connects clients and vetted freelance talent with end-to-end milestone management, double-entry financial settlement, secure messaging, escrow contracts, verified assessments, and an integrated Super Admin Command Center.

---

## 🚀 Key Features

### 1. Client Workspace
- **Project Lifecycle Management:** Guided project creation, budget estimation, proposal evaluation, and talent hiring.
- **Contract & Milestone Execution:** Escrow funding, deliverable inspection, revision cycles, and milestone fund releases.
- **Financial & Invoicing Hub:** Itemized transaction history, downloadable billing receipts, and RFC 4180 CSV export.
- **Talent Discovery:** Filtered marketplace search by verified skills, hourly rates, categories, and ratings.

### 2. Freelancer Workspace
- **Marketplace Browsing & Bidding:** Project bidding with proposal templates, custom cover letters, and milestones.
- **Delivery Management:** Workroom messaging, deliverable submissions, revision logs, and completion tracking.
- **Earnings & Payouts:** Available balance calculation, escrow tracking, payout requests, and invoice exports.
- **Skill Assessments & Credentials:** Dynamic 30-question proctored skill examinations with cryptographically verifiable certificates and Open Graph previews.
- **Milestone Calendar:** Delivery schedule tracking with RFC 5545 iCalendar (`.ics`) feed integration.

### 3. Super Admin Command Center
- **Enterprise Operations:** Real-time platform metrics, user directory controls, role governance, and suspension policies.
- **Contract & Escrow Oversight:** Detailed contract inspection, milestone reconciliation, dispute resolution, and audit logs.
- **Financial Ledger & Reconciliation:** Double-entry platform commission tracking and payment gateway monitoring.
- **Content & Service Moderation:** Project, service listing, and review moderation workflows.

---

## 🛠️ Technology Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL, Row Level Security, Supabase Auth)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) with Lucide Icons
- **Document & PDF Generation:** jsPDF with deterministic Euclidean canvas layouts
- **Automated Testing & Audit:** Chromium headless browser validation and AST verification engines

---

## 📦 Getting Started

### Prerequisites
- Node.js 18.18+ or 20+
- pnpm (or npm / yarn)
- Active Supabase project

### Installation

1. **Clone the repository:**
   \`\`\`bash
   git clone https://github.com/Krissdevhub/workora.git
   cd workora
   \`\`\`

2. **Install dependencies:**
   \`\`\`bash
   pnpm install
   \`\`\`

3. **Configure Environment Variables:**
   Copy the example environment file and configure your credentials:
   \`\`\`bash
   cp .env.example .env.local
   \`\`\`

   Required variables:
   \`\`\`env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NEXT_PUBLIC_APP_NAME=Workora
   \`\`\`

4. **Initialize Database Schema:**
   Apply the SQL migrations and schema located in \`supabase_schema.sql\` to your Supabase project.

5. **Start Development Server:**
   \`\`\`bash
   pnpm run dev
   \`\`\`
   Open [http://localhost:3000](http://localhost:3000) in your browser.

6. **Build for Production:**
   \`\`\`bash
   pnpm run build
   pnpm run start
   \`\`\`

---

## 🔒 Security & Privacy

- **Row Level Security (RLS):** All database operations strictly adhere to authenticated user roles and tenant boundaries.
- **Zero Secrets Policy:** No production keys, tokens, or credentials are committed to version control.
- **Anti-Circumvention:** Automated contact masking safeguards platform communications.

---

## 📄 License & Attribution

Developed and maintained by **KrissDevHub Technologies**. All rights reserved.

