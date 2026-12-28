import {
  getAdminFinanceOverview,
  getAdminTransactionsList,
  getAdminWithdrawalRequests,
  getAdminWalletsDirectory,
  getAdminReconciliationReport,
  getAdminPaymentRequests,
  getAdminFinancialSettings,
} from "@/app/actions/super-admin";
import { isWalletEnabled } from "@/lib/financial";
import { FinanceClientView } from "./FinanceClientView";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const [
    overview,
    transactionsData,
    withdrawalsData,
    walletsData,
    reconciliationData,
    paymentRequestsData,
    financialSettings,
  ] = await Promise.all([
    getAdminFinanceOverview(),
    getAdminTransactionsList({ limit: 50 }),
    getAdminWithdrawalRequests({ limit: 50 }),
    getAdminWalletsDirectory(1, 50).catch(() => ({ wallets: [], total: 0 })),
    getAdminReconciliationReport("INR").catch(() => ({ report: null })),
    getAdminPaymentRequests({ limit: 50 }).catch(() => ({ orders: [], count: 0 })),
    getAdminFinancialSettings().catch(() => ({
      depositFeePercentage: 5.0,
      depositFeeRefundable: false,
      manualUpiId: "weyvora@icici",
      manualUpiName: "WEYVORA Escrow (KrissDevHub Technologies)",
      manualUpiQrUrl: "",
      minDepositAmount: 100,
      maxDepositAmount: 500000,
      paymentCollectionEnabled: false,
      activePaymentProvider: "manual_upi",
    })),
  ]);

  return (
    <FinanceClientView
      overview={overview}
      transactions={transactionsData.transactions || []}
      withdrawals={withdrawalsData.withdrawals || []}
      wallets={walletsData.wallets || []}
      reconciliationReport={reconciliationData.report}
      paymentOrders={paymentRequestsData.orders || []}
      initialSettings={financialSettings}
      walletEnabled={isWalletEnabled()}
    />
  );
}
