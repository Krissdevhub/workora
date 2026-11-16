import {
  getAdminFinanceOverview,
  getAdminTransactionsList,
  getAdminWithdrawalRequests,
  getAdminWalletsDirectory,
  getAdminReconciliationReport,
} from "@/app/actions/super-admin";
import { FinanceClientView } from "./FinanceClientView";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const [
    overview,
    transactionsData,
    withdrawalsData,
    walletsData,
    reconciliationData,
  ] = await Promise.all([
    getAdminFinanceOverview(),
    getAdminTransactionsList({ limit: 50 }),
    getAdminWithdrawalRequests({ limit: 50 }),
    getAdminWalletsDirectory(1, 50).catch(() => ({ wallets: [], total: 0 })),
    getAdminReconciliationReport("INR").catch(() => ({ report: null })),
  ]);

  return (
    <FinanceClientView
      overview={overview}
      transactions={transactionsData.transactions || []}
      withdrawals={withdrawalsData.withdrawals || []}
      wallets={walletsData.wallets || []}
      reconciliationReport={reconciliationData.report}
    />
  );
}
