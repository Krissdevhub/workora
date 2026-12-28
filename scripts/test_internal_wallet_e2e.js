/**
 * WEYVORA INTERNAL WALLET & MULTI-PORTAL INTEGRATION TEST SUITE
 * Compiles and executes the REAL TypeScript financial modules and Server Actions
 * (src/lib/financial/*, src/app/actions/payments.ts, client.ts, freelancer.ts, bank-accounts.ts)
 * against an isolated in-memory Supabase relational & double-entry ledger store.
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Module = require("module");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const SCRATCH_DIR = path.join(ROOT_DIR, "scratch", "wallet_test_dist");

console.log("\n======================================================================");
console.log("  WEYVORA INTERNAL WALLET & PORTAL E2E INTEGRATION TEST SUITE");
console.log("======================================================================\n");

// 1. Compile actual TypeScript sources into scratch/wallet_test_dist
fs.mkdirSync(SCRATCH_DIR, { recursive: true });
const tsConfigPath = path.join(SCRATCH_DIR, "tsconfig.test.json");
fs.writeFileSync(
  tsConfigPath,
  JSON.stringify(
    {
      compilerOptions: {
        target: "ES2020",
        module: "commonjs",
        moduleResolution: "node",
        esModuleInterop: true,
        skipLibCheck: true,
        strict: false,
        outDir: SCRATCH_DIR,
        rootDir: path.join(ROOT_DIR, "src"),
        baseUrl: ROOT_DIR,
        paths: { "@/*": ["src/*"] },
      },
      include: [
        path.join(ROOT_DIR, "src/lib/financial/**/*.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/admin/**/*.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/email/**/*.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/currency.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/utils.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/validations.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/client-utils.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/freelancer-utils.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/privacy/**/*.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/marketplace/bidsConfig.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/marketplace/projectEligibility.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/lib/marketplace/sampleListings.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/payments.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/bids.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/projects.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/messages.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/client.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/freelancer.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/bank-accounts.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/profile.ts").replace(/\\/g, "/"),
        path.join(ROOT_DIR, "src/app/actions/super-admin.ts").replace(/\\/g, "/"),
      ],
    },
    null,
    2
  )
);

console.log("Compiling real TypeScript financial & action modules...");
execSync(`npx tsc -p "${tsConfigPath}"`, { cwd: ROOT_DIR, stdio: "inherit" });
console.log("TypeScript compilation succeeded.\n");

// 2. Build an isolated in-memory Supabase query/table engine
const db = {
  users: [],
  client_profiles: [],
  freelancer_profiles: [],
  projects: [],
  proposals: [],
  contracts: [],
  milestones: [],
  wallets: [],
  payment_orders: [],
  payment_events: [],
  bank_accounts: [],
  transactions: [],
  ledger_entries: [],
  commission_records: [],
  withdrawal_requests: [],
  refund_records: [],
  financial_audit_logs: [],
  admin_audit_logs: [],
  notifications: [],
  conversations: [],
  messages: [],
  platform_settings: [
    { key: "financial:deposit_fee_percentage", value: "5.0" },
    { key: "financial:deposit_fee_refundable", value: "false" },
    { key: "financial:manual_upi_id", value: "weyvora@icici" },
    { key: "financial:manual_upi_name", value: "WEYVORA Escrow" },
    { key: "financial:min_deposit_amount", value: "100" },
    { key: "financial:max_deposit_amount", value: "500000" },
  ],
};

let currentAuthUser = null;
let simulateLiveUnmigratedFinancialSchema = false;

const LIVE_PG_TX_TYPE_ENUM = new Set([
  "project_payment",
  "commission",
  "freelancer_earning",
  "refund",
  "withdrawal",
  "adjustment",
  "reversal",
]);

function resolveRelations(table, row) {
  const copy = { ...row };
  if (table === "milestones") {
    const c = db.contracts.find((x) => x.id === row.contract_id);
    copy.contracts = c ? { ...c } : null;
  } else if (table === "proposals") {
    const p = db.projects.find((x) => x.id === row.project_id);
    const fl = db.freelancer_profiles.find((f) => f.id === row.freelancer_id);
    copy.projects = p ? { ...p } : null;
    copy.project = p ? { ...p } : null;
    copy.freelancer = fl ? { ...fl } : null;
  } else if (table === "contracts") {
    copy.milestones = db.milestones.filter((m) => m.contract_id === row.id).map((m) => ({ ...m }));
  } else if (table === "withdrawal_requests") {
    const fl = db.freelancer_profiles.find((f) => f.id === row.freelancer_id);
    copy.freelancer = fl ? { ...fl } : null;
  } else if (table === "client_profiles" || table === "freelancer_profiles") {
    const u = db.users.find((x) => x.id === row.user_id);
    copy.user = u ? { ...u } : null;
  }
  return copy;
}

class QueryBuilder {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.op = "select";
    this.payload = null;
    this.orderBy = null;
    this.limitVal = null;
    this.singleMode = null;
    this.countMode = false;
    this.headMode = false;
  }

  select(_cols, opts) {
    if (opts?.count) this.countMode = true;
    if (opts?.head) this.headMode = true;
    return this;
  }

  insert(data) {
    this.op = "insert";
    this.payload = data;
    return this;
  }

  update(data) {
    this.op = "update";
    this.payload = data;
    return this;
  }

  upsert(data, opts) {
    this.op = "upsert";
    this.payload = data;
    this.onConflict = opts?.onConflict;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(col, val) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  neq(col, val) {
    this.filters.push((r) => r[col] !== val);
    return this;
  }

  in(col, vals) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  like(col, pattern) {
    const regex = new RegExp("^" + pattern.replace(/%/g, ".*") + "$");
    this.filters.push((r) => typeof r[col] === "string" && regex.test(r[col]));
    return this;
  }

  ilike(col, pattern) {
    const regex = new RegExp("^" + pattern.replace(/%/g, ".*") + "$", "i");
    this.filters.push((r) => typeof r[col] === "string" && regex.test(r[col]));
    return this;
  }

  or(expr) {
    const parts = expr.split(",").map((s) => s.trim());
    this.filters.push((r) =>
      parts.some((p) => {
        const [col, op, ...rest] = p.split(".");
        const val = rest.join(".");
        if (op === "eq") return String(r[col]) === val;
        return false;
      })
    );
    return this;
  }

  order(col, opts) {
    this.orderBy = { col, ascending: opts?.ascending !== false };
    return this;
  }

  limit(n) {
    this.limitVal = n;
    return this;
  }

  range(from, to) {
    this.rangeVal = [from, to];
    return this;
  }

  single() {
    this.singleMode = "single";
    return this;
  }

  maybeSingle() {
    this.singleMode = "maybeSingle";
    return this;
  }

  _execute() {
    if (
      simulateLiveUnmigratedFinancialSchema &&
      (this.table === "payment_orders" || this.table === "wallets")
    ) {
      return {
        data: null,
        count: null,
        error: {
          code: "PGRST205",
          message: `Could not find the table 'public.${this.table}' in the schema cache`,
        },
      };
    }
    if (!db[this.table]) db[this.table] = [];
    const rows = db[this.table];

    if (this.op === "insert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      if (simulateLiveUnmigratedFinancialSchema && this.table === "transactions") {
        for (const item of items) {
          if (!LIVE_PG_TX_TYPE_ENUM.has(item.type)) {
            return {
              data: null,
              error: {
                code: "22P02",
                message: `invalid input value for enum transaction_type: "${item.type}"`,
              },
            };
          }
        }
      }
      const inserted = items.map((item) => {
        // Enforce unique utr_number in payment_orders
        if (this.table === "payment_orders" && item.utr_number) {
          if (rows.some((r) => r.utr_number === item.utr_number)) {
            return { __dupError: "duplicate key value violates unique constraint utr_number" };
          }
        }
        const newRow = {
          id: item.id || crypto.randomUUID(),
          created_at: item.created_at || new Date().toISOString(),
          ...item,
        };
        rows.push(newRow);
        return resolveRelations(this.table, newRow);
      });
      const dup = inserted.find((x) => x.__dupError);
      if (dup) return { data: null, error: { message: dup.__dupError } };
      if (this.singleMode) return { data: inserted[0] || null, error: null };
      return { data: inserted, error: null };
    }

    const matching = rows.filter((r) => this.filters.every((fn) => fn(r)));

    if (this.op === "update") {
      if (this.table === "payment_orders" && this.payload.utr_number) {
        const collision = rows.find(
          (r) => r.utr_number === this.payload.utr_number && !matching.includes(r)
        );
        if (collision) {
          return { data: null, error: { message: "duplicate key value violates unique constraint utr_number" } };
        }
      }
      matching.forEach((r) => Object.assign(r, this.payload));
      const res = matching.map((r) => resolveRelations(this.table, r));
      if (this.singleMode) return { data: res[0] || null, error: res[0] ? null : { message: "Not found" } };
      return { data: res, error: null };
    }

    if (this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const upserted = items.map((item) => {
        const conflictCols = (this.onConflict || "id").split(",").map((s) => s.trim());
        const existing = rows.find((r) => conflictCols.every((c) => r[c] === item[c]));
        if (existing) {
          Object.assign(existing, item);
          return resolveRelations(this.table, existing);
        }
        const newRow = {
          id: item.id || crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...item,
        };
        rows.push(newRow);
        return resolveRelations(this.table, newRow);
      });
      if (this.singleMode) return { data: upserted[0] || null, error: null };
      return { data: upserted, error: null };
    }

    if (this.op === "delete") {
      db[this.table] = rows.filter((r) => !matching.includes(r));
      return { data: matching, error: null };
    }

    // Select
    let result = matching.map((r) => resolveRelations(this.table, r));
    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      result.sort((a, b) => {
        if (a[col] === b[col]) return 0;
        return (a[col] > b[col] ? 1 : -1) * (ascending ? 1 : -1);
      });
    }
    const totalCount = result.length;
    if (this.rangeVal) {
      result = result.slice(this.rangeVal[0], this.rangeVal[1] + 1);
    } else if (this.limitVal !== null) {
      result = result.slice(0, this.limitVal);
    }

    if (this.headMode) {
      return { data: null, count: totalCount, error: null };
    }
    if (this.singleMode === "single") {
      return result[0]
        ? { data: result[0], error: null }
        : { data: null, error: { message: "Row not found" } };
    }
    if (this.singleMode === "maybeSingle") {
      return { data: result[0] || null, error: null };
    }
    return { data: result, count: this.countMode ? totalCount : undefined, error: null };
  }

  then(resolve, reject) {
    try {
      resolve(this._execute());
    } catch (err) {
      reject(err);
    }
  }
}

const mockSupabaseClient = {
  auth: {
    async getUser() {
      return { data: { user: currentAuthUser }, error: null };
    },
  },
  from(table) {
    return new QueryBuilder(table);
  },
};

const sentResendEmails = [];
class MockResend {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.emails = {
      send: async (payload) => {
        const msgId = `re_test_${sentResendEmails.length + 1}`;
        sentResendEmails.push({ apiKey: this.apiKey, payload, msgId });
        return { data: { id: msgId }, error: null };
      },
    };
  }
}

// 3. Hook Node require() so @/* resolves to scratch/wallet_test_dist/* and Next/Supabase stubs apply
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "resend") {
    return { Resend: MockResend };
  }
  if (request === "next/cache") {
    return { revalidatePath: () => {} };
  }
  if (request === "next/headers") {
    return { cookies: async () => ({ getAll: () => [], set: () => {} }) };
  }
  if (request === "@/lib/supabase/server") {
    return {
      createClient: async () => mockSupabaseClient,
      createAdminClient: async () => mockSupabaseClient,
    };
  }
  if (request.startsWith("@/")) {
    const target = path.join(SCRATCH_DIR, request.slice(2));
    return originalLoad.call(this, target, parent, isMain);
  }
  return originalLoad.call(this, request, parent, isMain);
};

// 4. Load real compiled modules
const financial = require(path.join(SCRATCH_DIR, "lib/financial/index.js"));
const paymentsActions = require(path.join(SCRATCH_DIR, "app/actions/payments.js"));
const clientActions = require(path.join(SCRATCH_DIR, "app/actions/client.js"));
const freelancerActions = require(path.join(SCRATCH_DIR, "app/actions/freelancer.js"));
const bankActions = require(path.join(SCRATCH_DIR, "app/actions/bank-accounts.js"));
const profileActions = require(path.join(SCRATCH_DIR, "app/actions/profile.js"));
const superAdminActions = require(path.join(SCRATCH_DIR, "app/actions/super-admin.js"));
const projectActions = require(path.join(SCRATCH_DIR, "app/actions/projects.js"));
const messageActions = require(path.join(SCRATCH_DIR, "app/actions/messages.js"));

// 5. Seed test personas, project, and proposal
const clientUser = { id: "user-client-1", email: "client1@weyvora.test", user_metadata: { full_name: "Aarav Client" } };
const clientBUser = { id: "user-client-2", email: "client2@weyvora.test", user_metadata: { full_name: "Other Client" } };
const flUser = { id: "user-fl-1", email: "fl1@weyvora.test", user_metadata: { full_name: "Riya Freelancer" } };
const adminUser = { id: "user-admin-1", email: "admin@weyvora.test" };

db.users.push(
  { id: clientUser.id, email: clientUser.email, role: "client", profile_status: "active", onboarding_completed: true, is_active: true, is_verified: true },
  { id: clientBUser.id, email: clientBUser.email, role: "client", profile_status: "active", onboarding_completed: true, is_active: true, is_verified: true },
  { id: flUser.id, email: flUser.email, role: "freelancer", profile_status: "active", onboarding_completed: true, is_active: true, is_verified: true },
  { id: adminUser.id, email: adminUser.email, role: "admin", profile_status: "active", onboarding_completed: true, is_active: true, is_verified: true }
);

db.client_profiles.push(
  { id: "cp-1", user_id: clientUser.id, full_name: "Aarav Client", company_name: "Aarav Labs", total_spent: 0, hiring_requirements: JSON.stringify({ currency_preference: "INR" }) },
  { id: "cp-2", user_id: clientBUser.id, full_name: "Other Client", company_name: "Other Corp", total_spent: 0, hiring_requirements: JSON.stringify({ currency_preference: "INR" }) }
);

db.freelancer_profiles.push({
  id: "fp-1",
  user_id: flUser.id,
  full_name: "Riya Freelancer",
  available_balance: 0,
  total_earned: 0,
  preferred_currency: "INR",
});

db.projects.push({
  id: "proj-1",
  client_id: "cp-1",
  title: "Enterprise Wallet Architecture",
  project_type: "fixed",
  currency: "INR",
  status: "published",
});

db.proposals.push({
  id: "prop-1",
  project_id: "proj-1",
  freelancer_id: "fp-1",
  bid_amount: 5000,
  currency: "INR",
  delivery_days: 14,
  status: "pending",
});

async function runSuite() {
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}`);
      console.error(`         ${err.stack || err.message}`);
      failed++;
    }
  }

  let depositOrderRef = "";
  let createdContractId = "";
  let createdMilestoneId = "";

  await test("1. Client creates ₹10,000 manual UPI top-up order (5% fee = ₹500, net credit = ₹9,500)", async () => {
    currentAuthUser = clientUser;
    const res = await paymentsActions.createPaymentOrder({
      amount: 10000,
      orderType: "wallet_deposit",
      currency: "INR",
      provider: "manual_upi",
    });
    assert.strictEqual(res.error, null);
    assert.strictEqual(res.data.amount, 10000);
    assert.strictEqual(res.data.feeAmount, 500);
    assert.strictEqual(res.data.netAmount, 9500);
    assert.strictEqual(res.data.provider, "manual_upi");
    assert(res.data.upiIntentUrl.startsWith("upi://pay?pa=weyvora@icici"));
    depositOrderRef = res.data.orderReference;
  });

  await test("2. Client submits UTR & duplicate UTR submission is strictly blocked", async () => {
    currentAuthUser = clientUser;
    const submitRes = await paymentsActions.submitUtrVerification({
      orderReference: depositOrderRef,
      utrNumber: "431099887766",
      clientNotes: "Paid via HDFC UPI",
    });
    assert.strictEqual(submitRes.error, null);
    assert.strictEqual(submitRes.data.status, "pending_verification");

    // Second order trying same UTR must fail
    const order2 = await paymentsActions.createPaymentOrder({
      amount: 1000,
      orderType: "wallet_deposit",
      currency: "INR",
      provider: "manual_upi",
    });
    const dupRes = await paymentsActions.submitUtrVerification({
      orderReference: order2.data.orderReference,
      utrNumber: "431099887766",
    });
    assert(dupRes.error && dupRes.error.includes("Duplicate UTR detected"));
  });

  await test("3. Super Admin verifies deposit -> credits ₹9,500 to Client Wallet & ₹500 to Platform Revenue", async () => {
    const review = await financial.PaymentVerificationService.reviewPayment({
      orderReference: depositOrderRef,
      action: "approve",
      adminNotes: "Bank statement UTR 431099887766 verified",
      adminId: adminUser.id,
    });
    assert.strictEqual(review.action, "approved");
    assert.strictEqual(review.walletCredit, 9500);
    assert.strictEqual(review.platformFee, 500);
    assert.strictEqual(review.newAvailableBalance, 9500);

    currentAuthUser = clientUser;
    const walletData = await paymentsActions.getClientWalletData();
    assert.strictEqual(walletData.data.availableBalance, 9500);
    assert.strictEqual(walletData.data.totalDeposited, 10000);
    assert.strictEqual(walletData.data.totalPlatformFees, 500);
  });

  await test("4. Client accepts Freelancer proposal -> Contract & ₹5,000 Milestone created", async () => {
    currentAuthUser = clientUser;
    const res = await clientActions.acceptProposalAndCreateContract("prop-1");
    assert.strictEqual(res.success, true);
    createdContractId = res.contractId;
    const m = db.milestones.find((x) => x.contract_id === createdContractId);
    assert(m, "Milestone should be created");
    assert.strictEqual(Number(m.amount), 5000);
    createdMilestoneId = m.id;
  });

  await test("5. Unfunded milestone cannot be approved; Cross-client IDOR funding is blocked", async () => {
    currentAuthUser = clientUser;
    await assert.rejects(
      () => clientActions.approveMilestone(createdMilestoneId),
      /not funded yet/i
    );

    // Client B tries to fund Client A's milestone
    currentAuthUser = clientBUser;
    const idorRes = await paymentsActions.fundMilestoneFromWallet(createdMilestoneId);
    assert(idorRes.error && idorRes.error.includes("Unauthorized"));
  });

  await test("6. Insufficient wallet balance blocks funding & returns needsDeposit flag", async () => {
    // Temporarily create an expensive ₹50,000 milestone on cp-1
    db.milestones.push({
      id: "ms-expensive",
      contract_id: createdContractId,
      title: "Expensive Phase",
      amount: 50000,
      currency: "INR",
      status: "in_progress",
    });
    currentAuthUser = clientUser;
    const res = await paymentsActions.fundMilestoneFromWallet("ms-expensive");
    assert.strictEqual(res.needsDeposit, true);
    assert(res.error.includes("Insufficient wallet balance"));
    db.milestones = db.milestones.filter((m) => m.id !== "ms-expensive");
  });

  await test("7. Client funds ₹5,000 milestone from Internal Wallet (Available ₹9,500 -> ₹4,500, Reserved ₹5,000)", async () => {
    currentAuthUser = clientUser;
    const res = await paymentsActions.fundMilestoneFromWallet(createdMilestoneId);
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.newAvailableBalance, 4500);

    const walletData = await paymentsActions.getClientWalletData();
    assert.strictEqual(walletData.data.availableBalance, 4500);
    assert.strictEqual(walletData.data.reservedBalance, 5000);

    // Duplicate funding must fail
    const dupFund = await paymentsActions.fundMilestoneFromWallet(createdMilestoneId);
    assert(dupFund.error && dupFund.error.includes("already in 'funded'"));
  });

  await test("8. Freelancer picks up funded milestone & submits deliverable", async () => {
    currentAuthUser = flUser;
    const subRes = await freelancerActions.submitMilestoneDeliverable(
      createdMilestoneId,
      "https://github.com/weyvora/wallet-pr-1",
      "Implemented double-entry wallet and escrow tests."
    );
    assert.strictEqual(subRes.error, null);
    assert.strictEqual(subRes.success, true);

    const ms = db.milestones.find((m) => m.id === createdMilestoneId);
    assert.strictEqual(ms.status, "submitted");
  });

  await test("9. Client approves submitted milestone -> Escrow releases ₹4,750 (95%) to Freelancer & ₹250 (5%) commission", async () => {
    currentAuthUser = clientUser;
    const appRes = await clientActions.approveMilestone(createdMilestoneId);
    assert.strictEqual(appRes.success, true);

    const clientWallet = await paymentsActions.getClientWalletData();
    assert.strictEqual(clientWallet.data.availableBalance, 4500);
    assert.strictEqual(clientWallet.data.reservedBalance, 0);
    assert.strictEqual(clientWallet.data.totalSpent, 5000);

    currentAuthUser = flUser;
    const flWallet = await paymentsActions.getFreelancerEarningsData();
    assert.strictEqual(flWallet.data.availableBalance, 4750);
    assert.strictEqual(flWallet.data.totalEarned, 4750);

    // Double approval must fail
    currentAuthUser = clientUser;
    await assert.rejects(() => clientActions.approveMilestone(createdMilestoneId), /already been approved/i);
  });

  await test("10. Freelancer adds bank account, requests ₹2,000 withdrawal, and Super Admin rejection restores ₹4,750", async () => {
    currentAuthUser = flUser;
    const bankRes = await bankActions.addBankAccount({
      accountHolderName: "Riya Freelancer",
      accountNumber: "123456789012",
      ifscCode: "HDFC0001234",
      bankName: "HDFC Bank",
    });
    assert.strictEqual(bankRes.success, true);

    const wdRes = await paymentsActions.requestFreelancerWithdrawal(
      2000,
      "bank_wire",
      "9012",
      bankRes.data.id
    );
    assert.strictEqual(wdRes.error, null);
    assert.strictEqual(wdRes.newBalance, 2750);
    assert.strictEqual(wdRes.status, "pending");

    const wdRow = db.withdrawal_requests[0];
    assert(wdRow, "Withdrawal request should exist");

    // Super Admin rejects withdrawal -> double-entry reversal restores ₹4,750
    const rejRes = await financial.WithdrawalService.processWithdrawalDecision(
      wdRow.id,
      "rejected",
      "Beneficiary IFSC verification mismatch",
      adminUser.id
    );
    assert.strictEqual(rejRes.status, "rejected");

    const flAfter = await paymentsActions.getFreelancerEarningsData();
    assert.strictEqual(flAfter.data.availableBalance, 4750);
  });

  await test("11. Global Double-Entry Ledger Invariant: Sum(All Debits) === Sum(All Credits)", async () => {
    let totalDebitsPaise = 0;
    let totalCreditsPaise = 0;

    for (const entry of db.ledger_entries) {
      const paise = Math.round(Number(entry.amount) * 100);
      if (entry.entry_type === "debit") totalDebitsPaise += paise;
      else if (entry.entry_type === "credit") totalCreditsPaise += paise;
    }

    assert(db.ledger_entries.length >= 10, "Expected at least 10 double-entry rows");
    assert.strictEqual(totalDebitsPaise, totalCreditsPaise);
  });

  await test("12. Client onboarding queues for Super Admin review, blocks dashboard actions until approved, then unlocks", async () => {
    const newClientUser = { id: "user-client-pending", email: "shreya.pending@weyvora.test", user_metadata: { full_name: "Shreya Pandey" } };
    db.users.push({
      id: newClientUser.id,
      email: newClientUser.email,
      role: "client",
      onboarding_completed: false,
      profile_status: "incomplete",
      is_active: true,
      is_verified: false,
    });
    db.client_profiles.push({
      id: "cp-pending",
      user_id: newClientUser.id,
      full_name: "Shreya Pandey",
      company_name: "ABC well",
      business_verification_status: "unverified",
      total_spent: 0,
    });

    currentAuthUser = newClientUser;
    // Submitting without uploading a business document must be rejected
    const blockedRes = await profileActions.completeOnboarding("client");
    assert(blockedRes.error && /document is required/i.test(blockedRes.error));

    const prevStorage = mockSupabaseClient.storage;
    mockSupabaseClient.storage = {
      getBucket: async () => ({ data: { name: "verification-docs" }, error: null }),
      from: (bucket) => ({
        upload: async (key) => ({ data: { path: `${bucket}/${key}` }, error: null }),
        createSignedUrl: async (key) => ({
          data: { signedUrl: `https://signed.weyvora.test/${bucket}/${key}` },
          error: null,
        }),
      }),
    };
    try {
      const pdfBytes = Buffer.from("%PDF-1.4\n%Test Client Doc\n%%EOF");
      await profileActions.uploadOnboardingVerificationDoc(
        {
          get: (f) =>
            f === "file"
              ? {
                  name: "company-proof.pdf",
                  size: pdfBytes.length,
                  type: "application/pdf",
                  arrayBuffer: async () => pdfBytes,
                }
              : null,
        },
        "client"
      );
      const compRes = await profileActions.completeOnboarding("client");
      assert.strictEqual(compRes.error, null);
      assert.strictEqual(compRes.profileStatus, "pending_verification");
    } finally {
      mockSupabaseClient.storage = prevStorage;
    }

    const pendingUser = db.users.find((u) => u.id === newClientUser.id);
    assert.strictEqual(pendingUser.onboarding_completed, true);
    assert.strictEqual(pendingUser.profile_status, "pending_verification");

    // Client workspace actions must reject pending users
    await assert.rejects(() => clientActions.getAuthenticatedClient(), /Pending Review/i);

    // Super Admin sees client in /super-admin/verifications queue
    currentAuthUser = adminUser;
    const queueBefore = await superAdminActions.getAdminVerificationQueue();
    assert(queueBefore.clients.some((c) => c.id === "cp-pending"), "Client should appear in Super Admin queue");

    // Super Admin approves client business verification
    await superAdminActions.verifyClientBusinessStatus("cp-pending", "verified", "Verified ABC well company registration");
    const approvedUser = db.users.find((u) => u.id === newClientUser.id);
    assert.strictEqual(approvedUser.profile_status, "active");

    // Client workspace actions now succeed
    currentAuthUser = newClientUser;
    const authed = await clientActions.getAuthenticatedClient();
    assert.strictEqual(authed.clientProfile.id, "cp-pending");
  });

  await test("13. Freelancer onboarding queues for Super Admin review, blocks workspace until approved, then unlocks", async () => {
    const newFlUser = { id: "user-fl-pending", email: "fl.pending@weyvora.test", user_metadata: { full_name: "Karan Dev" } };
    db.users.push({
      id: newFlUser.id,
      email: newFlUser.email,
      role: "freelancer",
      onboarding_completed: false,
      profile_status: "incomplete",
      is_active: true,
      is_verified: false,
    });
    db.freelancer_profiles.push({
      id: "fp-pending",
      user_id: newFlUser.id,
      full_name: "Karan Dev",
      identity_verification_status: "unverified",
      available_balance: 0,
      total_earned: 0,
    });

    currentAuthUser = newFlUser;
    // Submitting without uploading an identity ID document must be rejected
    const blockedFlRes = await profileActions.completeOnboarding("freelancer");
    assert(blockedFlRes.error && /identity document is required/i.test(blockedFlRes.error));

    const prevStorageFl = mockSupabaseClient.storage;
    mockSupabaseClient.storage = {
      getBucket: async () => ({ data: { name: "verification-docs" }, error: null }),
      from: (bucket) => ({
        upload: async (key) => ({ data: { path: `${bucket}/${key}` }, error: null }),
        createSignedUrl: async (key) => ({
          data: { signedUrl: `https://signed.weyvora.test/${bucket}/${key}` },
          error: null,
        }),
      }),
    };
    try {
      const pngBytes = Buffer.from("89504e470d0a1a0a", "hex");
      await profileActions.uploadOnboardingVerificationDoc(
        {
          get: (f) =>
            f === "file"
              ? {
                  name: "gov-id.png",
                  size: pngBytes.length,
                  type: "image/png",
                  arrayBuffer: async () => pngBytes,
                }
              : null,
        },
        "freelancer"
      );
      const compRes = await profileActions.completeOnboarding("freelancer");
      assert.strictEqual(compRes.error, null);
      assert.strictEqual(compRes.profileStatus, "pending_verification");
    } finally {
      mockSupabaseClient.storage = prevStorageFl;
    }

    await assert.rejects(() => freelancerActions.getAuthenticatedFreelancer(), /Pending Review/i);

    currentAuthUser = adminUser;
    const queue = await superAdminActions.getAdminVerificationQueue();
    assert(queue.freelancers.some((f) => f.id === "fp-pending"), "Freelancer should appear in Super Admin queue");

    await superAdminActions.verifyFreelancerIdentityStatus("fp-pending", "verified", "KYC identity verified");
    const approvedFl = db.users.find((u) => u.id === newFlUser.id);
    assert.strictEqual(approvedFl.profile_status, "active");

    currentAuthUser = newFlUser;
    const authedFl = await freelancerActions.getAuthenticatedFreelancer();
    assert.strictEqual(authedFl.flProfile.id, "fp-pending");
  });

  await test("14. Client onboarding persists full profile into Company Profile without option mismatch", async () => {
    const clientUtils = require(path.join(SCRATCH_DIR, "lib/client-utils.js"));
    const onbClientUser = {
      id: "cli-onb-persist-1",
      email: "shreya.onb@weyvora.test",
      user_metadata: { full_name: "Shreya Pandey" },
    };
    currentAuthUser = onbClientUser;

    const prevStorage = mockSupabaseClient.storage;
    mockSupabaseClient.storage = {
      from: (bucket) => ({
        upload: async (key) => ({ data: { path: `${bucket}/${key}` }, error: null }),
        getPublicUrl: (key) => ({
          data: { publicUrl: `https://storage.weyvora.test/avatars/${key}` },
        }),
      }),
    };

    try {
      const sampleTinyPng =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

      const saveRes = await profileActions.updateClientProfile(9, {
        full_name: "Shreya Pandey",
        avatar_url: sampleTinyPng,
        phone: "+91 9876543210",
        company_name: "ABC well",
        company_website: "https://abcwell.in",
        industry: "Healthcare & Life Sciences",
        company_size: "Small Team (3-10 employees)",
        hiring_requirements: "Hiring senior React and Healthcare integration engineers.",
        country: "India",
        timezone: "Asia/Kolkata",
      });
      assert.strictEqual(saveRes.error, null);

      const savedProfile = db.client_profiles.find((p) => p.user_id === onbClientUser.id);
      assert(savedProfile, "client_profiles row should exist immediately after onboarding");
      assert.strictEqual(savedProfile.full_name, "Shreya Pandey");
      assert.strictEqual(savedProfile.company_name, "ABC well");
      assert.strictEqual(savedProfile.company_website, "https://abcwell.in");
      assert.strictEqual(savedProfile.industry, "Healthcare & Life Sciences");
      assert.strictEqual(savedProfile.company_size, "1-10 employees");
      assert.strictEqual(
        savedProfile.company_description,
        "Hiring senior React and Healthcare integration engineers."
      );
      assert.strictEqual(savedProfile.country, "India");
      assert.strictEqual(savedProfile.timezone, "Asia/Kolkata");
      assert(
        savedProfile.avatar_url.startsWith("https://storage.weyvora.test/avatars/"),
        "Onboarding avatar should be stored as a Storage URL"
      );
      assert.strictEqual(savedProfile.profile_completion, 100);

      const parsedMeta = clientUtils.parseHiringMetadata(savedProfile.hiring_requirements);
      assert.strictEqual(parsedMeta.phone, "+91 9876543210");
      assert.strictEqual(
        parsedMeta.hiring_summary,
        "Hiring senior React and Healthcare integration engineers."
      );

      // Reload via getClientOnboardingData and check normalization
      const reloaded = await profileActions.getClientOnboardingData();
      assert.strictEqual(reloaded.companyName, "ABC well");
      assert.strictEqual(reloaded.phone, "+91 9876543210");
      assert.strictEqual(reloaded.industry, "Healthcare & Life Sciences");
      assert.strictEqual(reloaded.companySize, "1-10 employees");
      assert.strictEqual(
        reloaded.hiringRequirements,
        "Hiring senior React and Healthcare integration engineers."
      );

      // Verify legacy plain-text hiring_requirements fallback also preserves summary & normalizes options
      const legacyMeta = clientUtils.parseHiringMetadata("Legacy plain text requirements");
      assert.strictEqual(legacyMeta.hiring_summary, "Legacy plain text requirements");
      assert.strictEqual(
        clientUtils.normalizeClientIndustry("Information Technology & Software"),
        "Software & Technology"
      );
      assert.strictEqual(
        clientUtils.normalizeClientCompanySize("Growing Business (11-50 employees)"),
        "11-50 employees"
      );
    } finally {
      mockSupabaseClient.storage = prevStorage;
    }
  });

  await test("15. Super Admin approval triggers Resend confirmation email and gracefully skips if key missing", async () => {
    const prevKey = process.env.RESEND_API_KEY;
    const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    const emailClientUser = {
      id: "cli-email-user-1",
      email: "testmail@gmail.com",
      role: "client",
      onboarding_completed: true,
      profile_status: "pending_review",
      is_active: false,
      created_at: new Date().toISOString(),
    };
    const emailClientProfile = {
      id: "cp-email-1",
      user_id: emailClientUser.id,
      full_name: "ASD",
      company_name: "ASD Labs",
      business_verification_status: "pending",
      created_at: new Date().toISOString(),
    };
    db.users.push(emailClientUser);
    db.client_profiles.push(emailClientProfile);

    try {
      // Case A: Missing RESEND_API_KEY still activates user without crashing
      delete process.env.RESEND_API_KEY;
      currentAuthUser = adminUser;
      const resNoKey = await superAdminActions.verifyClientBusinessStatus(
        emailClientProfile.id,
        "verified",
        "Approved in staging without Resend key"
      );
      assert.strictEqual(resNoKey.success, true);
      assert.strictEqual(resNoKey.emailDelivery.sent, false);
      assert(resNoKey.emailDelivery.skippedReason.includes("RESEND_API_KEY"));
      assert.strictEqual(
        db.users.find((u) => u.id === emailClientUser.id).profile_status,
        "active"
      );

      // Case B: Configured RESEND_API_KEY dispatches approval email to user
      process.env.RESEND_API_KEY = "re_test_dummy_key";
      process.env.NEXT_PUBLIC_APP_URL = "https://weyvora-two-steel.vercel.app";
      sentResendEmails.length = 0;

      const emailFlUser = {
        id: "fl-email-user-1",
        email: "freelancer.approved@gmail.com",
        role: "freelancer",
        onboarding_completed: true,
        profile_status: "pending_review",
        is_active: false,
        created_at: new Date().toISOString(),
      };
      const emailFlProfile = {
        id: "fp-email-1",
        user_id: emailFlUser.id,
        full_name: "Riya Sharma",
        identity_verification_status: "pending",
        created_at: new Date().toISOString(),
      };
      db.users.push(emailFlUser);
      db.freelancer_profiles.push(emailFlProfile);

      const resWithKey = await superAdminActions.verifyFreelancerIdentityStatus(
        emailFlProfile.id,
        "verified",
        "KYC documents verified"
      );
      assert.strictEqual(resWithKey.success, true);
      assert.strictEqual(resWithKey.emailDelivery.sent, true);
      assert.strictEqual(sentResendEmails.length, 1);
      assert.deepStrictEqual(sentResendEmails[0].payload.to, ["freelancer.approved@gmail.com"]);
      assert(sentResendEmails[0].payload.subject.includes("Approved & Activated"));
      assert(
        sentResendEmails[0].payload.html.includes(
          "https://weyvora-two-steel.vercel.app/dashboard/freelancer"
        )
      );
    } finally {
      if (prevKey === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = prevKey;
      if (prevAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
      else process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
    }
  });

  await test("16. Super Admin Account Control approve_activate activates pending user, verifies profile, sends email, and updates metrics", async () => {
    const prevKey = process.env.RESEND_API_KEY;
    process.env.RESEND_API_KEY = "re_test_dummy_key";
    sentResendEmails.length = 0;

    const pendingCtrlUser = {
      id: "cli-ctrl-pending-1",
      email: "pending.ctrl@weyvora.test",
      role: "client",
      onboarding_completed: true,
      profile_status: "pending_verification",
      is_active: false,
      is_verified: false,
      created_at: new Date().toISOString(),
    };
    const pendingCtrlProfile = {
      id: "cp-ctrl-pending-1",
      user_id: pendingCtrlUser.id,
      full_name: "Control Panel Client",
      company_name: "Control Corp",
      business_verification_status: "unverified",
      created_at: new Date().toISOString(),
    };
    db.users.push(pendingCtrlUser);
    db.client_profiles.push(pendingCtrlProfile);

    try {
      currentAuthUser = adminUser;

      // Queue should surface user because profile_status is pending_verification even if profile row was unverified
      const queueBefore = await superAdminActions.getAdminVerificationQueue();
      assert(queueBefore.clients.some((c) => c.id === pendingCtrlProfile.id));

      // Approve & Activate directly from Account Control Center
      const ctrlRes = await superAdminActions.applyAccountControlAction(
        pendingCtrlUser.id,
        "approve_activate",
        "Approved from Account Control Center"
      );
      assert.strictEqual(ctrlRes.success, true);
      assert.strictEqual(ctrlRes.emailDelivery.sent, true);
      assert.strictEqual(sentResendEmails.length, 1);
      assert.deepStrictEqual(sentResendEmails[0].payload.to, ["pending.ctrl@weyvora.test"]);

      const updatedUser = db.users.find((u) => u.id === pendingCtrlUser.id);
      const updatedProfile = db.client_profiles.find((c) => c.id === pendingCtrlProfile.id);
      assert.strictEqual(updatedUser.profile_status, "active");
      assert.strictEqual(updatedUser.is_active, true);
      assert.strictEqual(updatedProfile.business_verification_status, "verified");

      const metrics = await superAdminActions.getSuperAdminDashboardMetrics();
      assert.strictEqual(typeof metrics.finance.commissionRatePercent, "number");
      assert.strictEqual(typeof metrics.users.pendingReview, "number");
    } finally {
      if (prevKey === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = prevKey;
    }
  });

  await test("17. Client onboarding uploads company document to Storage and surfaces signed doc URL + full dossier & activity in Super Admin", async () => {
    const docClientUser = {
      id: "cli-doc-user-1",
      email: "docclient@weyvora.test",
      role: "client",
      onboarding_completed: false,
      onboarding_step: 8,
      profile_status: "incomplete",
      is_active: true,
      created_at: new Date().toISOString(),
    };
    const docClientProfile = {
      id: "cp-doc-1",
      user_id: docClientUser.id,
      full_name: "Shreya Docs",
      company_name: "ASD Incorporation",
      company_website: "https://asdlabs.io",
      industry: "Healthcare & Life Sciences",
      company_size: "1-10 employees",
      company_description: "Digital health APIs and compliance tools.",
      hiring_requirements: JSON.stringify({
        phone: "+91 9988776655",
        hiring_summary: "Digital health APIs and compliance tools.",
      }),
      country: "India",
      timezone: "Asia/Kolkata",
      business_verification_status: "pending",
      created_at: new Date().toISOString(),
    };
    db.users.push(docClientUser);
    db.client_profiles.push(docClientProfile);

    const prevStorage = mockSupabaseClient.storage;
    mockSupabaseClient.storage = {
      getBucket: async () => ({ data: { name: "verification-docs" }, error: null }),
      from: (bucket) => ({
        upload: async (key) => ({ data: { path: `${bucket}/${key}` }, error: null }),
        createSignedUrl: async (key) => ({
          data: { signedUrl: `https://signed.weyvora.test/${bucket}/${key}?token=abc` },
          error: null,
        }),
      }),
    };

    try {
      currentAuthUser = docClientUser;
      const pdfBytes = Buffer.from("%PDF-1.4\n%WEYVORA Test Certificate\n%%EOF");
      const mockForm = {
        get: (field) =>
          field === "file"
            ? {
                name: "incorporation-certificate.pdf",
                size: pdfBytes.length,
                type: "application/pdf",
                arrayBuffer: async () => pdfBytes,
              }
            : null,
      };

      const uploadRes = await profileActions.uploadOnboardingVerificationDoc(mockForm, "client");
      assert.strictEqual(uploadRes.error, null);
      assert(uploadRes.doc, "Uploaded document metadata should be returned");
      assert.strictEqual(uploadRes.doc.fileName, "incorporation-certificate.pdf");

      const onbReload = await profileActions.getClientOnboardingData();
      assert.strictEqual(onbReload.businessDocUploaded, true);
      assert.strictEqual(onbReload.uploadedDocName, "incorporation-certificate.pdf");

      await profileActions.completeOnboarding("client");
      const updatedDocUser = db.users.find((u) => u.id === docClientUser.id);
      assert.strictEqual(updatedDocUser.profile_status, "pending_verification");

      // Super Admin inspects queue + full client dossier
      currentAuthUser = adminUser;
      const queue = await superAdminActions.getAdminVerificationQueue();
      const queuedClient = queue.clients.find((c) => c.id === docClientProfile.id);
      assert(queuedClient, "Client should appear in verification queue");
      assert(queuedClient.verificationDocument, "Queue should attach verificationDocument");
      assert(
        queuedClient.verificationDocument.signedUrl.includes("incorporation-certificate.pdf"),
        "Queue should provide signed preview URL"
      );

      const details = await superAdminActions.getAdminClientDetails(docClientProfile.id);
      assert.strictEqual(details.onboardingMetadata.phone, "+91 9988776655");
      assert(details.verificationDocument, "Client detail dossier must include uploaded document");
      assert(
        details.verificationDocument.signedUrl.includes("https://signed.weyvora.test/"),
        "Client detail dossier must include signed download link"
      );
      assert(Array.isArray(details.paymentOrders), "Post-verification chittha includes paymentOrders");
      assert(Array.isArray(details.reviews), "Post-verification chittha includes reviews");
    } finally {
      mockSupabaseClient.storage = prevStorage;
    }
  });

  await test("18. Freelancer cannot submit duplicate proposal on same project until previous bid is withdrawn", async () => {
    const bidFlUser = {
      id: "fl-dup-bid-1",
      email: "dupbid.fl@weyvora.test",
      role: "freelancer",
      profile_status: "active",
      is_active: true,
      user_metadata: { full_name: "Arjun Dev" },
    };
    const bidFlProfile = {
      id: "fp-dup-bid-1",
      user_id: bidFlUser.id,
      full_name: "Arjun Dev",
      identity_verification_status: "verified",
      created_at: new Date().toISOString(),
    };
    const openProj = {
      id: "proj-dup-bid-1",
      title: "AI-Powered Customer Support Dashboard with Next.js",
      description: "Build customer support dashboard with Next.js and Supabase integration.",
      budget_min: 1500,
      budget_max: 3500,
      currency: "USD",
      project_type: "fixed",
      experience_level: "intermediate",
      status: "published",
      visibility: "public",
      proposal_count: 0,
      client_id: db.client_profiles[0].id,
      created_at: new Date().toISOString(),
    };
    db.users.push(bidFlUser);
    db.freelancer_profiles.push(bidFlProfile);
    db.projects.push(openProj);

    currentAuthUser = bidFlUser;

    // 1. First bid succeeds
    const firstBid = await projectActions.submitProposal(openProj.id, {
      bid_amount: 1800,
      currency: "USD",
      delivery_days: 14,
      cover_letter:
        "I have built multiple Next.js and Supabase dashboards with OpenAI integration and full authentication.",
    });
    assert.strictEqual(firstBid.error, null);
    assert.strictEqual(firstBid.data.status, "pending");

    // 2. getProjectForProposal now reports the active proposal
    const ctxWhileActive = await projectActions.getProjectForProposal(openProj.id);
    assert(ctxWhileActive.existingProposal, "Active existingProposal must block form");
    assert.strictEqual(ctxWhileActive.existingProposal.id, firstBid.data.id);

    // 3. Second bid while first is active must fail
    const secondBid = await projectActions.submitProposal(openProj.id, {
      bid_amount: 2000,
      currency: "USD",
      delivery_days: 10,
      cover_letter:
        "Attempting duplicate bid on same project while first bid is still active should fail cleanly.",
    });
    assert(secondBid.error && /already submitted/i.test(secondBid.error));

    // 4. Withdraw first proposal -> unlocks re-bid
    const withdrawRes = await projectActions.withdrawProposal(firstBid.data.id);
    assert.strictEqual(withdrawRes.error, null);

    const ctxAfterWithdraw = await projectActions.getProjectForProposal(openProj.id);
    assert.strictEqual(
      ctxAfterWithdraw.existingProposal,
      null,
      "Withdrawn proposal should unlock the proposal form"
    );

    // 5. Re-bidding after withdrawal succeeds cleanly by updating the withdrawn row
    const rebidRes = await projectActions.submitProposal(openProj.id, {
      bid_amount: 2100,
      currency: "USD",
      delivery_days: 12,
      cover_letter:
        "Updated proposal after withdrawing the initial bid with revised milestone schedule and delivery plan.",
    });
    assert.strictEqual(rebidRes.error, null);
    assert.strictEqual(rebidRes.data.id, firstBid.data.id);
    assert.strictEqual(rebidRes.data.status, "pending");
    assert.strictEqual(Number(rebidRes.data.bid_amount), 2100);
  });

  await test("19. Proposal messaging enforces client-first rule, attaches project context on first message, and unlocks freelancer replies", async () => {
    const msgClientUser = {
      id: "cli-msg-user-1",
      email: "client.msg@weyvora.test",
      user_metadata: { full_name: "Msg Client" },
    };
    const msgClientProfile = {
      id: "cp-msg-1",
      user_id: msgClientUser.id,
      full_name: "Msg Client",
      company_name: "Msg Corp",
      business_verification_status: "verified",
      created_at: new Date().toISOString(),
    };
    const msgFlUser = {
      id: "fl-msg-user-1",
      email: "fl.msg@weyvora.test",
      user_metadata: { full_name: "Msg Freelancer" },
    };
    const msgFlProfile = {
      id: "fp-msg-1",
      user_id: msgFlUser.id,
      full_name: "Msg Freelancer",
      professional_headline: "Next.js Specialist",
      rating: 5,
      review_count: 0,
      created_at: new Date().toISOString(),
    };
    const msgProject = {
      id: "proj-msg-1",
      title: "AI Customer Support SaaS Portal",
      project_type: "fixed",
      status: "published",
      client_id: msgClientProfile.id,
      created_at: new Date().toISOString(),
    };
    const msgProposal = {
      id: "prop-msg-1",
      project_id: msgProject.id,
      freelancer_id: msgFlProfile.id,
      bid_amount: 1389,
      currency: "USD",
      delivery_days: 14,
      status: "pending",
      cover_letter: "Ready to build the complete Next.js + OpenAI support portal with full milestones.",
      submitted_at: new Date().toISOString(),
    };

    db.users.push(
      { ...msgClientUser, role: "client", profile_status: "active", onboarding_completed: true, is_active: true },
      { ...msgFlUser, role: "freelancer", profile_status: "active", onboarding_completed: true, is_active: true }
    );
    db.client_profiles.push(msgClientProfile);
    db.freelancer_profiles.push(msgFlProfile);
    db.projects.push(msgProject);
    db.proposals.push(msgProposal);

    // 1. Even if an empty conversation exists, freelancer cannot see it or message client before client sends first message
    const [p1, p2] = [msgClientUser.id, msgFlUser.id].sort();
    const preConv = {
      id: "conv-msg-pre-1",
      project_id: msgProject.id,
      participant_1: p1,
      participant_2: p2,
      last_message_at: new Date().toISOString(),
      last_message_preview: "",
      unread_count_1: 0,
      unread_count_2: 0,
    };
    db.conversations.push(preConv);

    currentAuthUser = msgFlUser;
    const flConvBefore = await messageActions.getConversations();
    assert.strictEqual(flConvBefore.error, null);
    assert.strictEqual(
      flConvBefore.data.some((c) => c.id === preConv.id),
      false,
      "Freelancer must not see conversation before client sends first message"
    );

    const flReadBefore = await messageActions.getConversationMessages(preConv.id);
    assert(flReadBefore.error && /until the client/i.test(flReadBefore.error));

    const flSendBefore = await messageActions.sendMessage({
      conversationId: preConv.id,
      content: "Trying to message client before client initiated chat",
    });
    assert(flSendBefore.error && /until the client sends you a message first/i.test(flSendBefore.error));

    // Remove preConv to also verify fresh creation via draft proposal flow
    db.conversations = db.conversations.filter((c) => c.id !== preConv.id);

    // 2. Client resolves proposal chat context and cannot be spoofed by another user
    currentAuthUser = msgFlUser;
    const flCtxRes = await messageActions.resolveProposalChatContext(msgProposal.id);
    assert(flCtxRes.error, "Freelancer must not resolve client proposal chat context");

    currentAuthUser = msgClientUser;
    const cliCtxRes = await messageActions.resolveProposalChatContext(msgProposal.id);
    assert.strictEqual(cliCtxRes.error, null);
    assert.strictEqual(cliCtxRes.data.projectTitle, msgProject.title);
    assert.strictEqual(cliCtxRes.data.recipientUserId, msgFlUser.id);
    assert.strictEqual(cliCtxRes.data.existingConversationId, null);

    // 3. Client sends first message from Proposal page -> creates conversation & embeds project info
    const initSend = await messageActions.sendProposalInitialMessage({
      proposalId: msgProposal.id,
      content: "Can you share your implementation timeline for Milestone 1?",
    });
    assert.strictEqual(initSend.error, null);
    assert(initSend.conversationId, "Conversation ID must be returned");
    assert(
      initSend.data.text.includes(msgProject.title),
      "First proposal message must include project title info for freelancer"
    );
    assert(
      initSend.data.text.includes("Can you share your implementation timeline for Milestone 1?"),
      "First proposal message must preserve client text"
    );

    // 4. Freelancer now sees conversation with project title and can reply
    currentAuthUser = msgFlUser;
    const flConvAfter = await messageActions.getConversations();
    assert.strictEqual(flConvAfter.error, null);
    const unlockedConv = flConvAfter.data.find((c) => c.id === initSend.conversationId);
    assert(unlockedConv, "Freelancer should see conversation once client sent first message");
    assert.strictEqual(unlockedConv.projectTitle, msgProject.title);

    const flReadAfter = await messageActions.getConversationMessages(initSend.conversationId);
    assert.strictEqual(flReadAfter.error, null);
    assert.strictEqual(flReadAfter.data.length, 1);
    assert(flReadAfter.data[0].text.includes(msgProject.title));

    const flReply = await messageActions.sendMessage({
      conversationId: initSend.conversationId,
      content: "Yes! I can deliver Milestone 1 UI and auth within 4 days.",
    });
    assert.strictEqual(flReply.error, null);
    assert.strictEqual(
      flReply.data.text,
      "Yes! I can deliver Milestone 1 UI and auth within 4 days."
    );
  });

  await test("20. Proposal approval requires >= 30% of project amount in Client Wallet and blocks shortfall", async () => {
    const covClientUser = {
      id: "cli-cov-user-1",
      email: "client.cov@weyvora.test",
      user_metadata: { full_name: "Coverage Client" },
    };
    const covClientProfile = {
      id: "cp-cov-1",
      user_id: covClientUser.id,
      full_name: "Coverage Client",
      company_name: "Coverage Labs",
      hiring_requirements: JSON.stringify({ currency_preference: "INR" }),
      total_spent: 0,
      created_at: new Date().toISOString(),
    };
    const covProj = {
      id: "proj-cov-1",
      title: "30% Coverage Protection Test Project",
      project_type: "fixed",
      currency: "INR",
      status: "published",
      client_id: covClientProfile.id,
      created_at: new Date().toISOString(),
    };
    const covProp = {
      id: "prop-cov-1",
      project_id: covProj.id,
      freelancer_id: "fp-1",
      bid_amount: 10000,
      currency: "INR",
      delivery_days: 10,
      status: "pending",
      cover_letter: "Full implementation with milestone coverage test.",
      submitted_at: new Date().toISOString(),
    };

    db.users.push({
      ...covClientUser,
      role: "client",
      profile_status: "active",
      onboarding_completed: true,
      is_active: true,
    });
    db.client_profiles.push(covClientProfile);
    db.projects.push(covProj);
    db.proposals.push(covProp);

    currentAuthUser = covClientUser;

    // 1. 0 balance -> blocked with requiresMinimumDeposit & requiredAmount = 3000 (30% of 10000)
    const zeroRes = await clientActions.acceptProposalAndCreateContract(covProp.id);
    assert.strictEqual(zeroRes.success, false);
    assert.strictEqual(zeroRes.requiresMinimumDeposit, true);
    assert.strictEqual(zeroRes.walletCoverage.requiredAmount, 3000);
    assert.strictEqual(zeroRes.walletCoverage.shortfallAmount, 3000);
    assert.strictEqual(
      db.contracts.some((c) => c.proposal_id === covProp.id),
      false,
      "Contract must not be created when wallet balance < 30%"
    );
    assert.strictEqual(
      db.proposals.find((p) => p.id === covProp.id).status,
      "pending"
    );

    // 2. 2,000 INR wallet balance (20% < 30%) -> blocked with shortfall = 1,000
    db.wallets.push({
      id: "wal-cov-inr",
      user_id: covClientUser.id,
      wallet_type: "client",
      currency: "INR",
      available_balance: 2000,
      reserved_balance: 0,
      is_frozen: false,
    });
    const partialRes = await clientActions.acceptProposalAndCreateContract(covProp.id);
    assert.strictEqual(partialRes.success, false);
    assert.strictEqual(partialRes.requiresMinimumDeposit, true);
    assert.strictEqual(partialRes.walletCoverage.availableAmount, 2000);
    assert.strictEqual(partialRes.walletCoverage.shortfallAmount, 1000);

    // 3. Top up wallet to exact 30% (3,000 INR) -> approval succeeds and creates contract
    db.wallets.find((w) => w.id === "wal-cov-inr").available_balance = 3000;
    const passRes = await clientActions.acceptProposalAndCreateContract(covProp.id);
    assert.strictEqual(passRes.success, true);
    assert(passRes.contractId, "Contract must be created once wallet has >= 30%");
    assert.strictEqual(
      db.proposals.find((p) => p.id === covProp.id).status,
      "awarded"
    );
  });

  await test("21. Manual UPI deposit order, UTR submission, Super Admin approval, and wallet balance work even when payment_orders/wallets return PGRST205", async () => {
    const fallbackClientUser = {
      id: "cli-fb-user-1",
      email: "client.fallback@weyvora.test",
      user_metadata: { full_name: "Fallback Client" },
    };
    const fallbackClientProfile = {
      id: "cp-fb-1",
      user_id: fallbackClientUser.id,
      full_name: "Fallback Client",
      company_name: "Fallback Labs",
      hiring_requirements: JSON.stringify({ currency_preference: "INR" }),
      total_spent: 0,
      created_at: new Date().toISOString(),
    };
    db.users.push({
      ...fallbackClientUser,
      role: "client",
      profile_status: "active",
      onboarding_completed: true,
      is_active: true,
    });
    db.client_profiles.push(fallbackClientProfile);

    try {
      simulateLiveUnmigratedFinancialSchema = true;
      currentAuthUser = fallbackClientUser;

      // 1. Create ₹5,000 manual UPI top-up order while payment_orders & wallets are PGRST205
      const ordRes = await paymentsActions.createPaymentOrder({
        amount: 5000,
        orderType: "wallet_deposit",
        currency: "INR",
        provider: "manual_upi",
      });
      assert.strictEqual(ordRes.error, null, ordRes.error || "Order creation should succeed via fallback");
      const orderRef = ordRes.data.orderReference;
      assert(orderRef && orderRef.startsWith("ORD-"));

      // 2. Submit UTR verification -> must find the order (no "Payment request not found")
      const utrRes = await paymentsActions.submitUtrVerification({
        orderReference: orderRef,
        utrNumber: "998877665544",
        clientNotes: "Test UTR verification",
      });
      assert.strictEqual(utrRes.error, null, utrRes.error || "UTR submit should succeed");
      assert.strictEqual(utrRes.data.status, "pending_verification");

      // 3. Client billing sees the order in depositOrders and 0 available balance prior to audit
      const beforeWallet = await paymentsActions.getClientWalletData();
      assert.strictEqual(beforeWallet.error, null);
      assert.strictEqual(beforeWallet.data.availableBalance, 0);
      assert(
        beforeWallet.data.depositOrders.some(
          (o) => o.order_reference === orderRef && o.status === "pending_verification"
        )
      );

      // 4. Duplicate UTR on a second order must still be blocked in fallback mode
      const ord2 = await paymentsActions.createPaymentOrder({
        amount: 1000,
        orderType: "wallet_deposit",
        currency: "INR",
        provider: "manual_upi",
      });
      const dupUtr = await paymentsActions.submitUtrVerification({
        orderReference: ord2.data.orderReference,
        utrNumber: "998877665544",
      });
      assert(dupUtr.error && dupUtr.error.includes("Duplicate UTR detected"));

      // 5. Super Admin Finance queue lists the pending order with user email
      const queueRes = await financial.PaymentVerificationService.getPaymentRequests({ limit: 20 });
      const queuedOrder = queueRes.orders.find((o) => o.order_reference === orderRef);
      assert(queuedOrder, "Super Admin queue must list fallback payment order");
      assert.strictEqual(queuedOrder.utr_number, "998877665544");
      assert.strictEqual(queuedOrder.user.email, fallbackClientUser.email);

      // 6. Super Admin approves -> double-entry deposit credits 95% (₹4,750) via live transaction_type enum
      const approveRes = await financial.PaymentVerificationService.reviewPayment({
        orderReference: orderRef,
        action: "approve",
        adminNotes: "Verified test UTR in Super Admin",
        adminId: adminUser.id,
      });
      assert.strictEqual(approveRes.success, true);
      assert.strictEqual(approveRes.walletCredit, 4750);
      assert.strictEqual(approveRes.platformFee, 250);

      // 7. Client Wallet now shows ₹4,750 available balance
      currentAuthUser = fallbackClientUser;
      const afterWallet = await paymentsActions.getClientWalletData();
      assert.strictEqual(afterWallet.data.availableBalance, 4750);
      assert.strictEqual(afterWallet.data.totalDeposited, 5000);
    } finally {
      simulateLiveUnmigratedFinancialSchema = false;
    }
  });

  console.log("\n======================================================================");
  console.log(`  INTEGRATION TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("======================================================================\n");

  if (failed > 0) process.exit(1);
}

runSuite().catch((err) => {
  console.error("Fatal suite error:", err);
  process.exit(1);
});
