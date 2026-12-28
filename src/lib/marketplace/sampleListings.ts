/**
 * WEYVORA Early Access Sample Listings Catalogue
 *
 * Transparent demonstration projects for marketplace discovery across 12 domains.
 * All sample listings are explicitly badged as "Early Access Sample" and are
 * barred from receiving real escrow funds or creating fictitious financial records.
 */

export interface SampleProjectDefinition {
  title: string;
  categorySlug: string;
  categoryName: string;
  projectType: "fixed" | "hourly";
  budgetMin: number;
  budgetMax: number;
  currency: string;
  experienceLevel: "entry" | "intermediate" | "expert";
  description: string;
  skills: string[];
  clientCountry: string;
  clientType: "Enterprise Client" | "Business Client" | "Verified Client";
}

export const EARLY_ACCESS_SAMPLE_PROJECTS: SampleProjectDefinition[] = [
  {
    title: "Enterprise Multi-Tenant Design System & Accessible Component Library",
    categorySlug: "ui-ux-design",
    categoryName: "UI/UX Design",
    projectType: "fixed",
    budgetMin: 3500,
    budgetMax: 6000,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Seeking a Lead Design Systems Architect to construct a WCAG 2.1 AA compliant Figma component library and token architecture for our enterprise SaaS ecosystem. Must have proven experience with Design Tokens, auto-layout variants, and dark-mode synchronization.",
    skills: ["Figma", "Design Systems", "WCAG 2.1", "Tailwind CSS", "Token Studio"],
    clientCountry: "United States",
    clientType: "Enterprise Client",
  },
  {
    title: "Next.js App Router Micro-Frontend Migration & Core Web Vitals Optimization",
    categorySlug: "web-development",
    categoryName: "Web Development",
    projectType: "fixed",
    budgetMin: 4500,
    budgetMax: 8500,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Looking for a Staff Next.js engineer to lead our migration from Pages Router to Next.js 15 App Router. Primary goals include eliminating client bundle waterfalls, optimizing streaming SSR with React Suspense, and achieving 95+ Mobile Lighthouse scores.",
    skills: ["Next.js", "React 19", "TypeScript", "Performance Tuning", "Tailwind CSS"],
    clientCountry: "Germany",
    clientType: "Enterprise Client",
  },
  {
    title: "Real-Time Streaming LLM Orchestration Engine with RAG & Evaluation Pipeline",
    categorySlug: "data-science-ai",
    categoryName: "Data Science & AI",
    projectType: "fixed",
    budgetMin: 6000,
    budgetMax: 12000,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Architect an enterprise-grade retrieval-augmented generation (RAG) system with hybrid vector + lexical search, citation attribution, and automated ground-truth evaluation for regulatory compliance documents.",
    skills: ["Python", "LangChain", "Vector Databases", "OpenAI / Gemini", "FastAPI"],
    clientCountry: "United Kingdom",
    clientType: "Enterprise Client",
  },
  {
    title: "Cross-Platform Flutter FinTech Mobile App with Biometric Auth & Offline Sync",
    categorySlug: "mobile-development",
    categoryName: "Mobile Development",
    projectType: "fixed",
    budgetMin: 5000,
    budgetMax: 9500,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Need an experienced mobile engineer to finalize our Flutter banking companion app. Deliverables include biometric face/fingerprint authentication, offline-first SQLite cache reconciliation, and high-frequency WebSocket charts.",
    skills: ["Flutter", "Dart", "Biometrics", "WebSockets", "State Management"],
    clientCountry: "Singapore",
    clientType: "Business Client",
  },
  {
    title: "Multi-Region Kubernetes Fleet Setup, Terraform IaC & Zero-Trust Security",
    categorySlug: "devops-cloud",
    categoryName: "DevOps & Cloud",
    projectType: "hourly",
    budgetMin: 70,
    budgetMax: 110,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Modernize our cloud infrastructure across AWS us-east-1 and eu-central-1 using Terraform modules. Establish automated GitOps delivery with ArgoCD, Istio service mesh, and automated mTLS certificate rotation.",
    skills: ["Kubernetes", "Terraform", "AWS", "ArgoCD", "Istio"],
    clientCountry: "Canada",
    clientType: "Enterprise Client",
  },
  {
    title: "Smart Contract Security Audit & Formal Verification for DeFi Staking Protocol",
    categorySlug: "blockchain",
    categoryName: "Blockchain",
    projectType: "fixed",
    budgetMin: 7000,
    budgetMax: 14000,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Conduct an independent security audit on our EVM smart contracts. Deliver comprehensive exploit analysis, re-entrancy verification, gas optimization audit, and an audit certificate ready for public investor disclosure.",
    skills: ["Solidity", "Foundry", "Smart Contract Security", "EVM", "Slither"],
    clientCountry: "Switzerland",
    clientType: "Business Client",
  },
  {
    title: "End-to-End Business Automation: HubSpot CRM to NetSuite & Slack Alerts via n8n",
    categorySlug: "web-development",
    categoryName: "Software Development",
    projectType: "fixed",
    budgetMin: 2500,
    budgetMax: 4500,
    currency: "USD",
    experienceLevel: "intermediate",
    description:
      "[EARLY_ACCESS_SAMPLE] Configure reliable event-driven automations connecting deal pipeline stages in HubSpot to customer records and invoicing in NetSuite. Include error-handling retry queues and executive Slack digests.",
    skills: ["n8n", "Webhooks", "HubSpot API", "REST APIs", "Node.js"],
    clientCountry: "Australia",
    clientType: "Business Client",
  },
  {
    title: "Interactive Developer Documentation & OpenAPI 3.1 Portal for Payment Gateway",
    categorySlug: "content-writing",
    categoryName: "Content Writing",
    projectType: "fixed",
    budgetMin: 2000,
    budgetMax: 3800,
    currency: "USD",
    experienceLevel: "intermediate",
    description:
      "[EARLY_ACCESS_SAMPLE] Write crystal-clear API reference documentation, authentication guides, SDK tutorials, and sandbox testing walkthroughs for an enterprise international payment gateway.",
    skills: ["Technical Writing", "OpenAPI", "API Documentation", "Markdown", "Developer Experience"],
    clientCountry: "Ireland",
    clientType: "Verified Client",
  },
  {
    title: "SOC 2 Type II Compliance Readiness, Penetration Testing & Vulnerability Assessment",
    categorySlug: "devops-cloud",
    categoryName: "Cybersecurity",
    projectType: "fixed",
    budgetMin: 5500,
    budgetMax: 9000,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Conduct a gap analysis and external black-box penetration test against our cloud web applications and API gateways to prepare for our upcoming annual SOC 2 Type II compliance audit.",
    skills: ["Penetration Testing", "SOC 2", "OWASP Top 10", "Network Security", "Risk Assessment"],
    clientCountry: "United States",
    clientType: "Enterprise Client",
  },
  {
    title: "High-Volume B2B SaaS Performance Marketing & Conversion Rate Optimization",
    categorySlug: "digital-marketing",
    categoryName: "Digital Marketing",
    projectType: "hourly",
    budgetMin: 55,
    budgetMax: 90,
    currency: "USD",
    experienceLevel: "intermediate",
    description:
      "[EARLY_ACCESS_SAMPLE] Optimize our B2B paid search acquisition funnel and landing pages. Formulate multi-variate copy experiments, set up server-side conversion tracking, and lower customer acquisition costs across LinkedIn and Google Ads.",
    skills: ["CRO", "Google Ads", "LinkedIn Ads", "Google Tag Manager", "Funnel Analytics"],
    clientCountry: "Netherlands",
    clientType: "Verified Client",
  },
  {
    title: "Snowflake & dbt Cloud Analytics Lakehouse Pipeline for E-Commerce Metrics",
    categorySlug: "data-science-ai",
    categoryName: "Data Science & AI",
    projectType: "fixed",
    budgetMin: 4000,
    budgetMax: 7500,
    currency: "USD",
    experienceLevel: "expert",
    description:
      "[EARLY_ACCESS_SAMPLE] Design dimensional data models (star schema) in Snowflake using dbt Cloud. Transform raw ingestion streams into business-ready marts tracking customer lifetime value, churn probability, and real-time inventory velocity.",
    skills: ["Snowflake", "dbt", "SQL", "Data Modeling", "ETL Pipelines"],
    clientCountry: "United States",
    clientType: "Enterprise Client",
  },
  {
    title: "Brand Identity Design, Motion Graphics Guidelines & Marketing Asset Kit",
    categorySlug: "graphic-design",
    categoryName: "Graphic Design",
    projectType: "fixed",
    budgetMin: 2800,
    budgetMax: 5000,
    currency: "USD",
    experienceLevel: "intermediate",
    description:
      "[EARLY_ACCESS_SAMPLE] Comprehensive brand refresh for an enterprise developer tooling startup. Deliver modern logo variants, typography pairings, color palette guidelines, social templates, and animated logo reveals.",
    skills: ["Brand Identity", "Figma", "After Effects", "Typography", "Vector Illustration"],
    clientCountry: "France",
    clientType: "Business Client",
  },
];

export {
  isSampleProject,
  isTestProject,
  isEligibleMarketplaceProject,
  cleanProjectDescription,
  applyEligibleProjectsFilter,
  KNOWN_TEST_PROJECT_IDS,
} from "./projectEligibility";

