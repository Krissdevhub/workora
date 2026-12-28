export interface MembershipPlan {
  id: "free" | "basic" | "plus" | "professional" | "premier";
  name: string;
  monthlyAllowance: number;
  priceUsd: number;
  description: string;
  badge?: string;
  features: string[];
}

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: "free",
    name: "Free (Early Access)",
    monthlyAllowance: 6,
    priceUsd: 0,
    description: "Standard starter allowance for new freelancers on WEYVORA.",
    badge: "Active Launch Tier",
    features: [
      "6 Monthly Standard Bids",
      "14 Extra Early Access Launch Bids (20 Total)",
      "Standard Proposal Visibility",
      "Escrow Milestone Protection",
      "WEYVORA Verified Profile",
    ],
  },
  {
    id: "basic",
    name: "Basic",
    monthlyAllowance: 50,
    priceUsd: 9.99,
    description: "Essential capacity for part-time specialists bidding on focused opportunities.",
    features: [
      "50 Monthly Bids",
      "Rollover Unused Bids (Up to 100)",
      "Standard Search Placement",
      "Proposal Withdrawal Bid Restoration",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    monthlyAllowance: 100,
    priceUsd: 19.99,
    badge: "Most Popular",
    description: "Optimized for active freelancers building a steady client pipeline.",
    features: [
      "100 Monthly Bids",
      "Rollover Unused Bids (Up to 200)",
      "Priority Notification on New Job Posts",
      "Direct Client Invitation Access",
    ],
  },
  {
    id: "professional",
    name: "Professional",
    monthlyAllowance: 300,
    priceUsd: 49.99,
    description: "High-volume allowance for agencies and full-time freelance professionals.",
    features: [
      "300 Monthly Bids",
      "Priority Proposal Highlighting",
      "Dedicated Mediation Specialist",
      "Advanced Proposal Analytics",
    ],
  },
  {
    id: "premier",
    name: "Premier",
    monthlyAllowance: 1500,
    priceUsd: 149.99,
    description: "Enterprise capacity for specialized development teams and top consultancies.",
    features: [
      "1,500 Monthly Bids",
      "Top-Tier Featured Profile Placement",
      "Fast-Track Milestone Dispute Resolution",
      "Multi-Seat Agency Operations",
    ],
  },
];

