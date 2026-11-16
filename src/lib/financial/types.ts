/**
 * Workora Financial & Wallet Infrastructure — Core Types
 * Double-Entry Accounting & Multi-Currency Standards
 */

export type SupportedCurrency = "INR" | "USD" | "EUR" | "GBP";

export const DEFAULT_CURRENCY: SupportedCurrency = "INR";

export const SUPPORTED_CURRENCIES: Record<SupportedCurrency, { symbol: string; name: string; minorUnits: number; minWithdrawal: number }> = {
  INR: { symbol: "₹", name: "Indian Rupee", minorUnits: 100, minWithdrawal: 500 }, // ₹500 min withdrawal
  USD: { symbol: "$", name: "US Dollar", minorUnits: 100, minWithdrawal: 20 },     // $20 min withdrawal
  EUR: { symbol: "€", name: "Euro", minorUnits: 100, minWithdrawal: 20 },          // €20 min withdrawal
  GBP: { symbol: "£", name: "British Pound", minorUnits: 100, minWithdrawal: 15 }, // £15 min withdrawal
};

export type AccountType =
  | "client_wallet"        // Client available deposit funds
  | "freelancer_wallet"    // Freelancer available & withdrawable earnings
  | "freelancer_pending"   // Freelancer pending clearance earnings
  | "milestone_escrow"     // Reserved funds locked for active milestones
  | "platform_revenue"     // Workora 5% commission revenue
  | "payment_gateway"      // Funds at gateway (Razorpay settlement rail)
  | "payout_clearing"      // Funds disbursed in transit to bank accounts
  | "dispute_holding";     // Funds frozen pending dispute resolution

export type EntryType = "debit" | "credit";

export interface LedgerEntryInput {
  accountType: AccountType;
  accountId: string; // User ID or 'platform' or contract/milestone ID
  entryType: EntryType;
  amount: number; // in major currency units (e.g., 100.50)
  amountMinor?: number; // in integer minor units (paise/cents, e.g., 10050)
  currency: SupportedCurrency;
  description: string;
}

export interface LedgerTransactionInput {
  referenceId?: string;
  type: string;
  description: string;
  currency: SupportedCurrency;
  entries: LedgerEntryInput[];
  fromUserId?: string | null;
  toUserId?: string | null;
  contractId?: string | null;
  milestoneId?: string | null;
  metadata?: Record<string, any>;
  idempotencyKey?: string;
}

export interface LedgerTransactionResult {
  transactionId: string;
  referenceId: string;
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean;
  entriesCount: number;
  currency: SupportedCurrency;
  createdAt: string;
}

export interface WalletRecord {
  id: string;
  userId: string;
  walletType: "client" | "freelancer" | "platform";
  currency: SupportedCurrency;
  availableBalance: number;
  reservedBalance: number;
  pendingBalance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalEarned: number;
  totalSpent: number;
  totalPlatformFees?: number;
  isFrozen: boolean;
  freezeReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BankAccountRecord {
  id: string;
  userId: string;
  accountHolderName: string;
  accountNumberLast4: string;
  ifscCode: string;
  bankName: string;
  accountType: "savings" | "current";
  verificationStatus: "pending" | "verified" | "rejected";
  isDefault: boolean;
  createdAt: string;
}

export interface PaymentOrderRecord {
  id: string;
  orderReference: string;
  userId: string;
  orderType: "milestone_funding" | "wallet_deposit" | "contract_funding";
  amount: number;
  amountMinor: number;
  currency: SupportedCurrency;
  provider: string;
  providerOrderId?: string;
  status:
    | "created"
    | "attempted"
    | "pending_verification"
    | "verified"
    | "paid"
    | "rejected"
    | "failed"
    | "cancelled"
    | "expired"
    | "refunded";
  feeAmount?: number;
  feeMinor?: number;
  netAmount?: number;
  netMinor?: number;
  utrNumber?: string | null;
  screenshotUrl?: string | null;
  verificationNotes?: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  milestoneId?: string | null;
  contractId?: string | null;
  idempotencyKey?: string;
  paymentId?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DepositFeeCalculationResult {
  paymentAmount: number;
  platformFee: number;
  netWalletCredit: number;
  feePercentage: number;
  currency: SupportedCurrency;
  paymentAmountMinor: number;
  platformFeeMinor: number;
  netWalletCreditMinor: number;
  isBalanced: boolean;
}

export interface ManualUpiConfig {
  upiId: string;
  recipientName: string;
  qrCodeUrl?: string;
  minDeposit: number;
  maxDeposit: number;
  feePercentage: number;
  feeRefundable: boolean;
  isCollectionEnabled: boolean;
}

export interface RefundRecord {
  id: string;
  refundReference: string;
  transactionId?: string;
  paymentOrderId?: string;
  milestoneId?: string;
  clientId: string;
  amount: number;
  currency: SupportedCurrency;
  reason: string;
  status: "pending" | "processing" | "completed" | "failed" | "rejected";
  providerRefundId?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface FinancialReconciliationReport {
  generatedAt: string;
  currency: SupportedCurrency;
  totalDebits: number;
  totalCredits: number;
  isDoubleEntryBalanced: boolean;
  discrepancyAmount: number;
  totalTransactionsCount: number;
  totalLedgerEntriesCount: number;
  totalClientWalletsBalance: number;
  totalFreelancerWalletsBalance: number;
  totalMilestoneEscrowReserved: number;
  totalPlatformRevenueEarned: number;
  pendingWithdrawalsCount: number;
  pendingWithdrawalsAmount: number;
  reconciliationStatus: "BALANCED" | "DISCREPANCY_DETECTED";
  auditNotes: string;
}

