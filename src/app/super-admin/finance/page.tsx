import {
  getAdminFinanceOverview,
  getAdminTransactionsList,
  getAdminWithdrawalRequests,
} from "@/app/actions/super-admin";
import { FinanceClientView } from "./FinanceClientView";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const [overview, transactionsData, withdrawalsData] = await Promise.all([
    getAdminFinanceOverview(),
    getAdminTransactionsList({ limit: 30 }),
    getAdminWithdrawalRequests({ limit: 30 }),
  ]);

  return (
    <FinanceClientView
      overview={overview}
      transactions={transactionsData.transactions}
      withdrawals={withdrawalsData.withdrawals}
    />
  );
}

