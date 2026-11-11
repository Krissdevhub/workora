# Workora – External Service Requirements Inventory

**Product:** Workora – Work. Prove. Grow.  
**Company:** KrissDevHub Technologies  
**Architecture:** Next.js, TypeScript, PostgreSQL (Supabase), Row-Level Security, Server Actions  
**Document Purpose:** Complete evaluation of third-party external dependencies across the Workora Freelancer & Client Marketplace V3.

---

## 1. Architectural Baseline: Native vs External

Before onboarding external paid services, Workora has been architected to maximize internal native capabilities:

| Functional Domain | Native Infrastructure Handling | External Provider Required? | Status |
| :--- | :--- | :--- | :--- |
| **Relational Database** | Supabase PostgreSQL 15 with Row-Level Security (RLS) & Triggers | No | **OPERATIONAL** |
| **Authentication & Sessions** | Supabase Auth (JWT, secure HTTP-only cookies, role-based metadata) | No | **OPERATIONAL** |
| **Double-Entry Financial Ledger** | Internal `transactions`, `ledger_entries`, `commission_records`, `milestones` | No | **OPERATIONAL** |
| **Skill Assessment Engine** | Native question bank, proctored attempt countdown, server-side scoring | No | **OPERATIONAL** |
| **Cryptographic Certificates** | Unguessable UUID v4 credentials, public verification URL (`/verify/certificate/[id]`) | No | **OPERATIONAL** |
| **Messaging & Notifications** | Real-time PostgreSQL tables (`messages`, `conversations`, `notifications`) | No | **OPERATIONAL** |
| **File / Media Storage** | Supabase Storage S3-compatible Buckets (`avatars`, `project-attachments`) | Optional CDN | **OPERATIONAL** |
| **Escrow Card/Bank Charging** | Internal transaction intent architecture | **Yes (PSP Gateway)** | **PENDING CONFIGURATION** |
| **Freelancer Payouts / Wires** | Internal withdrawal queue & ledger debiting | **Yes (Disbursement Rail)** | **PENDING CONFIGURATION** |
| **Transactional Email / Alerts** | Internal notifications feed | **Yes (SMTP / Resend)** | **PENDING CONFIGURATION** |
| **Live Video Interview Calls** | Native chat messaging & meeting metadata | **Yes (Daily.co / Zoom)** | **PENDING CONFIGURATION** |
| **KYC Identity Verification** | Internal document registration & audit queue | **Yes (Sumsub / Persona)** | **PENDING CONFIGURATION** |

---

## 2. Comprehensive Service Dependency Matrix (Categories A – L)

### Category A: Payment Gateway & Escrow Funding

1. **Service Name:** Stripe Payments / Custom Escrow Rail
2. **Exact Feature Requiring It:** Client project funding, escrow deposit lock on milestone creation, debit/credit card and SEPA/ACH charge processing.
3. **Recommended Provider:** **Stripe** (with Stripe Elements & PaymentIntents)
4. **Why That Provider is Required:** Stripe provides global multi-currency payment collection, automated 3D-Secure (SCA) compliance for EU transactions, and webhook-driven payment intent confirmations with zero PCI compliance footprint on Workora servers.
5. **Free Tier Availability:** No fixed monthly fees; pay-per-transaction pricing.
6. **Paid Plan Requirements:** Standard pricing: 2.9% + $0.30 per successful card charge (custom volume discounts available above $100k/mo).
7. **Account Registration Link:** [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register)
8. **Required API Credentials:**
   - Publishable Key (`pk_live_...` / `pk_test_...`)
   - Secret Key (`sk_live_...` / `sk_test_...`)
   - Webhook Signing Secret (`whsec_...`)
9. **Required Environment Variables:**
   ```bash
   STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   PAYMENT_PROVIDER_ENABLED=true
   ```
10. **Required Webhook Configuration:**
    - Webhook Endpoint: `https://workora.com/api/webhooks/stripe`
    - Subscribed Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.dispute.created`.
11. **Required Domain Verification:** Stripe Apple Pay / Google Pay domain association file served at `/.well-known/apple-developer-merchantid-domain-association`.
12. **Regional Availability:** Global (47+ countries, 135+ currencies).
13. **Compliance Requirements:** PCI-DSS SAQ A (handled by Stripe hosted elements), GDPR/SOC-2.
14. **Estimated Setup Complexity:** Moderate (3–5 hours for webhook hardening & reconciliation).
15. **Dependencies on Other Services:** Domain SSL, internal `transactions` table.

---

### Category B: Freelancer Payouts & Global Withdrawals

1. **Service Name:** Stripe Connect / Wise Platform / Hyperwallet
2. **Exact Feature Requiring It:** Freelancer withdrawal fulfillment (`withdrawal_requests`), Automated Clearing House (ACH), SEPA, and local currency bank wire delivery.
3. **Recommended Provider:** **Stripe Connect (Custom or Express Accounts)** or **Wise Business API**
4. **Why That Provider is Required:** Freelancers operate across 60+ countries. Stripe Connect or Wise handles localized bank disbursements, currency FX conversions, cross-border remittance compliance, and 1099/W-8BEN tax form generation.
5. **Free Tier Availability:** No setup fees.
6. **Paid Plan Requirements:** $2 per active monthly account + 0.25% + $0.25 per payout. Wise charges nominal mid-market FX markup (0.4–0.6%).
7. **Account Registration Link:** [https://stripe.com/connect](https://stripe.com/connect) or [https://wise.com/business](https://wise.com/business)
8. **Required API Credentials:**
   - Connect Client ID (`ca_...`)
   - Payout Secret Key (`sk_live_...`)
   - Webhook Secret (`whsec_...`)
9. **Required Environment Variables:**
   ```bash
   STRIPE_CONNECT_CLIENT_ID=ca_...
   STRIPE_CONNECT_WEBHOOK_SECRET=whsec_...
   ```
10. **Required Webhook Configuration:**
    - Webhook Endpoint: `https://workora.com/api/webhooks/payouts`
    - Subscribed Events: `payout.paid`, `payout.failed`, `account.updated`.
11. **Required Domain Verification:** Business identity verification, beneficial ownership disclosures.
12. **Regional Availability:** 45+ receiving countries for Stripe; 170+ receiving countries for Wise.
13. **Compliance Requirements:** Anti-Money Laundering (AML), FinCEN/FCA licensing, KYC.
14. **Estimated Setup Complexity:** High (Requires legal entity onboarding, business bank account, and KYC verification).
15. **Dependencies on Other Services:** Category A (Payment Gateway).

---

### Category C: Transactional Email Delivery

1. **Service Name:** Resend / SendGrid Email API
2. **Exact Feature Requiring It:** Password resets, contract milestone alerts, proposal acceptance notifications, and assessment certificate delivery.
3. **Recommended Provider:** **Resend** (native Next.js and React Email support)
4. **Why That Provider is Required:** Supabase default email rate limit is 3–4 emails per hour. An enterprise marketplace requires high-deliverability DKIM/SPF authenticated email delivery.
5. **Free Tier Availability:** Free tier includes 3,000 emails/month (100 emails/day).
6. **Paid Plan Requirements:** $20/month for 50,000 emails.
7. **Account Registration Link:** [https://resend.com](https://resend.com)
8. **Required API Credentials:** Resend API Key (`re_...`)
9. **Required Environment Variables:**
   ```bash
   RESEND_API_KEY=re_...
   EMAIL_FROM=notifications@workora.com
   ```
10. **Required Webhook Configuration:** Optional delivery receipt webhooks: `email.bounced`, `email.delivered`.
11. **Required Domain Verification:**
    - TXT record for SPF: `v=spf1 include:amazonses.com ~all`
    - CNAME records for DKIM (`resend._domainkey.workora.com`)
    - TXT record for DMARC: `v=DMARC1; p=none;`
12. **Regional Availability:** Worldwide.
13. **Compliance Requirements:** CAN-SPAM Act, GDPR opt-out compliance (unsubscribes).
14. **Estimated Setup Complexity:** Low (1 hour: DNS records propagation).
15. **Dependencies on Other Services:** Domain DNS control (`workora.com`).

---

### Category D: SMS & Phone OTP Verification

1. **Service Name:** Twilio Verify API
2. **Exact Feature Requiring It:** Optional 2-Factor Authentication (2FA) for high-value withdrawal requests and account security changes.
3. **Recommended Provider:** **Twilio**
4. **Why That Provider is Required:** Global carrier routing reliability with automated short-code and alphanumeric sender ID fallbacks.
5. **Free Tier Availability:** $15 initial trial credit.
6. **Paid Plan Requirements:** $0.05 per successful OTP verification check.
7. **Account Registration Link:** [https://www.twilio.com/try-twilio](https://www.twilio.com/try-twilio)
8. **Required API Credentials:**
   - Account SID (`AC...`)
   - Auth Token (`...`)
   - Verify Service SID (`VA...`)
9. **Required Environment Variables:**
   ```bash
   TWILIO_ACCOUNT_SID=AC...
   TWILIO_AUTH_TOKEN=...
   TWILIO_VERIFY_SERVICE_SID=VA...
   ```
10. **Required Webhook Configuration:** Not required for basic Verify API.
11. **Required Domain Verification:** Not required.
12. **Regional Availability:** 180+ countries.
13. **Compliance Requirements:** A2P 10DLC registration for US/Canada outbound SMS.
14. **Estimated Setup Complexity:** Moderate (A2P 10DLC campaign approval takes 2–3 weeks if targeting US numbers).
15. **Dependencies on Other Services:** Business registration documents.

---

### Category E: Cloud File Storage & CDN Delivery

1. **Service Name:** Supabase Storage (Existing) / AWS S3 + Cloudflare
2. **Exact Feature Requiring It:** Profile avatars, portfolio screenshots, proposal attachments, and milestone deliverable packages.
3. **Recommended Provider:** **Supabase Storage** (Already configured and operational in Workora)
4. **Why That Provider is Required:** Natively integrated into existing Supabase instance with Row-Level Security policies tied to PostgreSQL roles. No additional third-party vendor required.
5. **Free Tier Availability:** 1 GB free file storage included with Supabase free plan.
6. **Paid Plan Requirements:** $25/month Supabase Pro plan (includes 100 GB storage + 250 GB bandwidth).
7. **Account Registration Link:** Active on project instance.
8. **Required API Credentials:** Existing `SUPABASE_SERVICE_ROLE_KEY`.
9. **Required Environment Variables:** Already configured in `.env.local`.
10. **Required Webhook Configuration:** None.
11. **Required Domain Verification:** Optional custom domain for storage URLs.
12. **Regional Availability:** Worldwide (served via AWS S3 Frankfurt/global CDN).
13. **Compliance Requirements:** Storage RLS policies ensure private contract deliverables remain accessible only to contract participants.
14. **Estimated Setup Complexity:** Zero (Already implemented and tested).
15. **Dependencies on Other Services:** Supabase.

---

### Category F: Video Meetings & Interview Scheduling

1. **Service Name:** Daily.co / Zoom Video SDK
2. **Exact Feature Requiring It:** In-browser 1-on-1 client-freelancer interview calls and milestone kick-off meetings.
3. **Recommended Provider:** **Daily.co** (Prebuilt WebRTC rooms)
4. **Why That Provider is Required:** Daily.co provides embedded video calls with 2 lines of React code, zero end-user app downloads, and ephemeral room creation via REST API.
5. **Free Tier Availability:** 10,000 video call minutes free per month.
6. **Paid Plan Requirements:** $0.0015 per participant minute thereafter.
7. **Account Registration Link:** [https://www.daily.co](https://www.daily.co)
8. **Required API Credentials:** Daily API Key (`...`)
9. **Required Environment Variables:**
   ```bash
   DAILY_API_KEY=...
   DAILY_DOMAIN=workora.daily.co
   ```
10. **Required Webhook Configuration:** Optional meeting completion webhooks: `meeting.started`, `meeting.ended`.
11. **Required Domain Verification:** None.
12. **Regional Availability:** Worldwide.
13. **Compliance Requirements:** HIPAA/GDPR WebRTC compliance.
14. **Estimated Setup Complexity:** Low (2 hours for room token generation in `conversations` view).
15. **Dependencies on Other Services:** Browser Camera/Microphone permissions.

---

### Category G: Automated Identity Verification & KYC

1. **Service Name:** Sumsub / Persona / Stripe Identity
2. **Exact Feature Requiring It:** Automated government ID, selfie biometric liveness, and sanctions watchlist screening for verified freelancer badges and high-volume clients.
3. **Recommended Provider:** **Stripe Identity** (if using Stripe PSP) or **Sumsub**
4. **Why That Provider is Required:** Stripe Identity seamlessly unifies with Stripe PSP; Sumsub supports 220+ countries with 98.7% automated pass rates in under 45 seconds.
5. **Free Tier Availability:** Sandbox testing free.
6. **Paid Plan Requirements:** ~$1.50 – $2.00 per verified verification attempt.
7. **Account Registration Link:** [https://sumsub.com](https://sumsub.com) or [https://stripe.com/identity](https://stripe.com/identity)
8. **Required API Credentials:**
   - App Token / API Secret
   - Webhook Secret
9. **Required Environment Variables:**
   ```bash
   KYC_PROVIDER=stripe_identity # or sumsub
   KYC_API_KEY=...
   KYC_WEBHOOK_SECRET=...
   ```
10. **Required Webhook Configuration:**
    - Webhook Endpoint: `https://workora.com/api/webhooks/identity`
    - Subscribed Events: `identity.verification_session.verified`, `identity.verification_session.requires_input`.
11. **Required Domain Verification:** None.
12. **Regional Availability:** 220+ countries and territories.
13. **Compliance Requirements:** Biometric data retention consents (BIPA compliance), GDPR data deletion APIs.
14. **Estimated Setup Complexity:** Moderate (3–4 hours for webhook update of `freelancer_profiles.identity_verification_status`).
15. **Dependencies on Other Services:** Camera capture on mobile/desktop.

---

### Category H: Electronic Signatures & Legal Agreements

1. **Service Name:** DocuSign API / Dropbox Sign (formerly HelloSign)
2. **Exact Feature Requiring It:** Enterprise master services agreements (MSA), Non-Disclosure Agreements (NDA), and IP assignment contracts.
3. **Recommended Provider:** **Workora Internal Ledger Attestation (Recommended)** or **Dropbox Sign**
4. **Why That Provider is Required:** Standard marketplace contracts do not require external electronic signature software: digital mutual assent via authenticated button click backed by timestamped database records and IP logging is legally binding under the US ESIGN Act and EU eIDAS regulations. Only custom enterprise MSA uploads require Dropbox Sign.
5. **Free Tier Availability:** Native ledger attestation: 100% Free. Dropbox Sign: 3 free signature requests/month.
6. **Paid Plan Requirements:** Dropbox Sign API: $100/month for 50 requests.
7. **Account Registration Link:** [https://www.hellosign.com/api](https://www.hellosign.com/api)
8. **Required API Credentials:** API Key (`...`)
9. **Required Environment Variables:**
   ```bash
   DROPBOX_SIGN_API_KEY=...
   ```
10. **Required Webhook Configuration:** `signature_request_signed`, `signature_request_declined`.
11. **Required Domain Verification:** None.
12. **Regional Availability:** Global.
13. **Compliance Requirements:** ESIGN Act, UETA, eIDAS compliant audit trails.
14. **Estimated Setup Complexity:** Low to Moderate.
15. **Dependencies on Other Services:** None.

---

### Category I: Maps, Location & Geocoding

1. **Service Name:** OpenStreetMap Nominatim / Mapbox
2. **Exact Feature Requiring It:** City/country autofill and timezone alignment on profile setup.
3. **Recommended Provider:** **Native Browser Intl API + OpenStreetMap Nominatim (Free)**
4. **Why That Provider is Required:** Full geocoding is overkill for a remote freelance marketplace where country and timezone are standard dropdowns. Browser `Intl.DateTimeFormat().resolvedOptions().timeZone` natively determines timezone without external API calls or costs.
5. **Free Tier Availability:** 100% Free (OpenStreetMap / browser native).
6. **Paid Plan Requirements:** $0.
7. **Account Registration Link:** None required.
8. **Required API Credentials:** None.
9. **Required Environment Variables:** None.
10. **Required Webhook Configuration:** None.
11. **Required Domain Verification:** None.
12. **Regional Availability:** Worldwide.
13. **Compliance Requirements:** None.
14. **Estimated Setup Complexity:** Zero (Already implemented using native standards).
15. **Dependencies on Other Services:** None.

---

### Category J: AI APIs for Project Matching & Proposal Assistance

1. **Service Name:** Google Gemini API / OpenAI API
2. **Exact Feature Requiring It:** Automated skill-to-project semantic matching, proposal draft coaching, and automated project scope generation.
3. **Recommended Provider:** **Google Gemini API** (`gemini-1.5-flash`)
4. **Why That Provider is Required:** Extremely fast inference, generous free tier (15 RPM, 1 million TPM free), lowest cost per token, and high reasoning fidelity for technical job matching.
5. **Free Tier Availability:** Free Tier allows up to 15 requests per minute and 1,500 requests per day at zero charge.
6. **Paid Plan Requirements:** Pay-as-you-go ($0.075 per 1M input tokens).
7. **Account Registration Link:** [https://aistudio.google.com](https://aistudio.google.com)
8. **Required API Credentials:** Gemini API Key (`AIzaSy...`)
9. **Required Environment Variables:**
   ```bash
   GEMINI_API_KEY=AIzaSy...
   ```
10. **Required Webhook Configuration:** None.
11. **Required Domain Verification:** None.
12. **Regional Availability:** 180+ countries.
13. **Compliance Requirements:** User prompt privacy compliance.
14. **Estimated Setup Complexity:** Low (1 hour to connect vector embeddings or direct prompt matching).
15. **Dependencies on Other Services:** None.

---

### Category K: Tax & Financial Compliance

1. **Service Name:** Stripe Tax / Quaderno / Anrok
2. **Exact Feature Requiring It:** Automated sales tax, VAT calculation, and 1099-K / DAC7 marketplace reporting.
3. **Recommended Provider:** **Stripe Tax** (Integrated with Category A Stripe PSP)
4. **Why That Provider is Required:** Automatically calculates and collects EU VAT, UK VAT, and US sales tax on platform service fees (the 5% commission) directly during checkout.
5. **Free Tier Availability:** None.
6. **Paid Plan Requirements:** 0.5% per transaction where Stripe Tax calculates tax.
7. **Account Registration Link:** Included in Stripe Dashboard.
8. **Required API Credentials:** Shared with Category A Stripe credentials.
9. **Required Environment Variables:** Enabled via Stripe Dashboard settings.
10. **Required Webhook Configuration:** Handled via standard Stripe webhooks.
11. **Required Domain Verification:** Business tax registration numbers (VAT ID, EIN).
12. **Regional Availability:** 50+ countries.
13. **Compliance Requirements:** DAC7 (EU marketplace directive), US IRS 1099-K reporting rules.
14. **Estimated Setup Complexity:** Moderate.
15. **Dependencies on Other Services:** Category A (Stripe).

---

## 3. Credentials & Information Required from Platform Owner

To transition external integrations from **`PENDING CONFIGURATION`** to **`LIVE PRODUCTION`**, the platform owner (KrissDevHub Technologies) must provide the following:

### Priority 1: Payments & Escrow (Critical for Live Money Movement)
- [ ] **Stripe Account:**
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_live_...` or `pk_test_...` for sandbox)
  - `STRIPE_SECRET_KEY` (`sk_live_...` or `sk_test_...`)
  - `STRIPE_WEBHOOK_SECRET` (`whsec_...`)
- [ ] **Stripe Connect Enabled:** For freelancer bank disbursements and payouts.

### Priority 2: Transactional Emails
- [ ] **Resend Account:**
  - `RESEND_API_KEY` (`re_...`)
  - Verified sending domain (e.g., `notifications@workora.com` with configured SPF/DKIM DNS records).

### Priority 3: Video Meetings & KYC (Optional Enhancements)
- [ ] **Daily.co Account:** `DAILY_API_KEY` for live browser video interview rooms.
- [ ] **Stripe Identity or Sumsub:** For automated government document scanning.

---

## 4. Setup Instructions for External Integrations

### Step-by-Step Activation Guide:

#### 1. Stripe Payment Gateway Setup
1. Log in to [Stripe Dashboard](https://dashboard.stripe.com).
2. Navigate to **Developers &rarr; API Keys** and copy the Publishable and Secret keys into `.env.local`.
3. In Stripe Dashboard, navigate to **Webhooks &rarr; Add Endpoint**.
   - URL: `https://your-domain.com/api/webhooks/stripe`
   - Events: Select `payment_intent.succeeded` and `payment_intent.payment_failed`.
4. Copy the Webhook Signing Secret into `STRIPE_WEBHOOK_SECRET`.
5. Set `PAYMENT_PROVIDER_ENABLED=true` in `.env.local`.

#### 2. Resend Email Setup
1. Log in to [Resend](https://resend.com) and click **Add Domain**.
2. Add the provided DKIM and SPF CNAME records to your DNS registrar (e.g., Cloudflare, GoDaddy).
3. Generate an API Key under **API Keys** and set `RESEND_API_KEY=re_...` in `.env.local`.
4. Set `EMAIL_FROM=Workora <notifications@workora.com>`.

#### 3. Verification & Safety Testing
1. Always run complete sandbox tests using Stripe Test Cards (`4242 4242...`) before enabling live keys.
2. Confirm that transactions debit and credit matching amounts in the Workora PostgreSQL `transactions` and `ledger_entries` tables.
3. Verify that 5% platform fees populate `commission_records`.

