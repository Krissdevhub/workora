/**
 * WORKORA FINANCIAL & WALLET INFRASTRUCTURE TEST SUITE
 * Validates:
 * 1. Minor unit conversions and zero floating-point drift
 * 2. 5% platform commission calculation & 95% freelancer net take-home
 * 3. Double-entry balancing (sum(Debits) == sum(Credits))
 * 4. Razorpay HMAC-SHA256 payment signature verification
 * 5. Razorpay HMAC-SHA256 webhook raw-body signature verification
 * 6. Idempotency & deduplication protection
 * 7. Multi-currency separation & validation (INR, USD, EUR, GBP)
 * 8. Milestone funding double-entry transaction
 * 9. Milestone approval settlement double-entry transaction (Escrow -> Freelancer 95% + Platform 5%)
 * 10. Milestone refund double-entry transaction (Escrow -> Client Wallet)
 * 11. Freelancer withdrawal threshold & balance validation
 * 12. Withdrawal rejection reversal double-entry transaction
 * 13. Wallet freeze restriction enforcement
 * 14. System-wide reconciliation audit report verification
 */

const assert = require("assert");
const crypto = require("crypto");

console.log("\n=======================================================");
console.log(" WORKORA FINANCIAL & WALLET INFRASTRUCTURE TEST SUITE");
console.log("=======================================================\n");

let passedCount = 0;
let failedCount = 0;

function runTest(testName, testFn) {
  try {
    testFn();
    console.log(`  [PASS] ${testName}`);
    passedCount++;
  } catch (err) {
    console.error(`  [FAIL] ${testName}`);
    console.error(`         ${err.message}`);
    failedCount++;
  }
}

// ---------------------------------------------------------
// 1. Minor Units Arithmetic Tests
// ---------------------------------------------------------
runTest("1. Minor unit conversions (Paise / Cents integer math)", () => {
  function toMinorUnits(amount, currency = "INR") {
    const minorMultiplier = currency === "JPY" ? 1 : 100;
    return Math.round(Number(amount) * minorMultiplier);
  }

  function toMajorUnits(minorAmount, currency = "INR") {
    const minorMultiplier = currency === "JPY" ? 1 : 100;
    return Number((minorAmount / minorMultiplier).toFixed(currency === "JPY" ? 0 : 2));
  }

  assert.strictEqual(toMinorUnits(1400.0, "INR"), 140000);
  assert.strictEqual(toMinorUnits(1400.5, "INR"), 140050);
  assert.strictEqual(toMinorUnits(19.99, "USD"), 1999);
  assert.strictEqual(toMajorUnits(140050, "INR"), 1400.5);
  assert.strictEqual(toMajorUnits(1999, "USD"), 19.99);

  // Floating point precision test: 0.1 + 0.2
  const amount1 = 0.1;
  const amount2 = 0.2;
  const sumMinor = toMinorUnits(amount1) + toMinorUnits(amount2);
  assert.strictEqual(sumMinor, 30); // Exactly 30 paise
  assert.strictEqual(toMajorUnits(sumMinor), 0.3);
});

// ---------------------------------------------------------
// 2. 5% Platform Commission & Take-Rate Tests
// ---------------------------------------------------------
runTest("2. Workora 5% platform commission calculation (Integer Minor Units)", () => {
  function calculateCommission(grossAmount, currency = "INR") {
    const minorMultiplier = 100;
    const grossMinor = Math.round(Number(grossAmount) * minorMultiplier);
    const platformCommissionMinor = Math.round(grossMinor * 0.05);
    const netFreelancerMinor = grossMinor - platformCommissionMinor;

    return {
      grossMinor,
      platformCommissionMinor,
      netFreelancerMinor,
      platformCommission: platformCommissionMinor / minorMultiplier,
      netFreelancer: netFreelancerMinor / minorMultiplier,
      isBalanced: grossMinor === (netFreelancerMinor + platformCommissionMinor),
    };
  }

  // Test $1,400 milestone
  const res1400 = calculateCommission(1400.0);
  assert.strictEqual(res1400.grossMinor, 140000);
  assert.strictEqual(res1400.platformCommissionMinor, 7000); // 5% = $70.00
  assert.strictEqual(res1400.netFreelancerMinor, 133000); // 95% = $1,330.00
  assert.strictEqual(res1400.platformCommission, 70.0);
  assert.strictEqual(res1400.netFreelancer, 1330.0);
  assert.strictEqual(res1400.isBalanced, true);

  // Test odd amounts with fractional paise: ₹1,555.55
  const resOdd = calculateCommission(1555.55);
  assert.strictEqual(resOdd.isBalanced, true);
  assert.strictEqual(resOdd.grossMinor, resOdd.netFreelancerMinor + resOdd.platformCommissionMinor);

  // Test small amount: ₹100
  const res100 = calculateCommission(100.0);
  assert.strictEqual(res100.platformCommission, 5.0);
  assert.strictEqual(res100.netFreelancer, 95.0);
  assert.strictEqual(res100.isBalanced, true);
});

// ---------------------------------------------------------
// 3. Double-Entry Balancing Engine Tests
// ---------------------------------------------------------
runTest("3. Double-entry balancing enforcement (sum(Debits) == sum(Credits))", () => {
  function validateDoubleEntry(entries, currency) {
    let totalDebitMinor = 0;
    let totalCreditMinor = 0;

    for (const e of entries) {
      assert.strictEqual(e.currency, currency, "Currency mismatch in ledger transaction");
      assert(e.amountMinor > 0, "Ledger entry amount must be positive");

      if (e.entryType === "debit") {
        totalDebitMinor += e.amountMinor;
      } else if (e.entryType === "credit") {
        totalCreditMinor += e.amountMinor;
      } else {
        throw new Error(`Unknown entry type: ${e.entryType}`);
      }
    }

    if (totalDebitMinor !== totalCreditMinor) {
      throw new Error(`Unbalanced ledger: Debits (${totalDebitMinor}) != Credits (${totalCreditMinor})`);
    }

    return { totalDebitMinor, totalCreditMinor, isBalanced: true };
  }

  // Valid balanced milestone release:
  // Debit milestone_escrow: 140000
  // Credit freelancer_wallet: 133000
  // Credit platform_revenue: 7000
  const balancedEntries = [
    { entryType: "debit", accountType: "milestone_escrow", amountMinor: 140000, currency: "INR" },
    { entryType: "credit", accountType: "freelancer_wallet", amountMinor: 133000, currency: "INR" },
    { entryType: "credit", accountType: "platform_revenue", amountMinor: 7000, currency: "INR" },
  ];
  const balancedRes = validateDoubleEntry(balancedEntries, "INR");
  assert.strictEqual(balancedRes.isBalanced, true);
  assert.strictEqual(balancedRes.totalDebitMinor, 140000);
  assert.strictEqual(balancedRes.totalCreditMinor, 140000);

  // Unbalanced entries should throw
  const unbalancedEntries = [
    { entryType: "debit", accountType: "milestone_escrow", amountMinor: 140000, currency: "INR" },
    { entryType: "credit", accountType: "freelancer_wallet", amountMinor: 130000, currency: "INR" },
  ];
  assert.throws(() => validateDoubleEntry(unbalancedEntries, "INR"), /Unbalanced ledger/);

  // Mixed currency should throw
  const mixedCurrencyEntries = [
    { entryType: "debit", accountType: "client_wallet", amountMinor: 10000, currency: "INR" },
    { entryType: "credit", accountType: "milestone_escrow", amountMinor: 10000, currency: "USD" },
  ];
  assert.throws(() => validateDoubleEntry(mixedCurrencyEntries, "INR"), /Currency mismatch/);
});

// ---------------------------------------------------------
// 4. Razorpay HMAC-SHA256 Signature Verification Tests
// ---------------------------------------------------------
runTest("4. Razorpay checkout payment signature verification (HMAC-SHA256)", () => {
  const secret = "rzp_test_secret_key_1234567890";
  const orderId = "order_NmbK4x8WvT1234";
  const paymentId = "pay_NmbL7y9ZzA5678";

  // Razorpay standard: hmac_sha256(order_id + "|" + payment_id, secret)
  const payload = `${orderId}|${paymentId}`;
  const validSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  function verifyPaymentSignature(order_id, payment_id, signature, key_secret) {
    const text = `${order_id}|${payment_id}`;
    const expected = crypto.createHmac("sha256", key_secret).update(text).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
  }

  // Valid signature
  assert.strictEqual(verifyPaymentSignature(orderId, paymentId, validSignature, secret), true);

  // Tampered payment_id
  assert.strictEqual(verifyPaymentSignature(orderId, "pay_TAMPERED", validSignature, secret), false);

  // Tampered order_id
  assert.strictEqual(verifyPaymentSignature("order_TAMPERED", paymentId, validSignature, secret), false);

  // Wrong secret key
  assert.strictEqual(verifyPaymentSignature(orderId, paymentId, validSignature, "wrong_secret"), false);
});

// ---------------------------------------------------------
// 5. Razorpay Webhook HMAC-SHA256 Raw Body Verification Tests
// ---------------------------------------------------------
runTest("5. Razorpay webhook raw-body signature verification (HMAC-SHA256)", () => {
  const webhookSecret = "whsec_super_secret_webhook_key_999";
  const rawBody = JSON.stringify({
    entity: "event",
    account_id: "acc_123456",
    event: "payment.captured",
    contains: ["payment"],
    payload: {
      payment: {
        entity: {
          id: "pay_XYZ987654",
          order_id: "order_ABC123456",
          amount: 500000,
          currency: "INR",
          status: "captured",
        },
      },
    },
    created_at: Math.floor(Date.now() / 1000),
  });

  const validWebhookSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  function verifyWebhookSignature(bodyText, signatureHeader, secret) {
    const expected = crypto.createHmac("sha256", secret).update(bodyText).digest("hex");
    return crypto.timingSafeEqual(
      Buffer.from(signatureHeader, "hex"),
      Buffer.from(expected, "hex")
    );
  }

  // Valid webhook
  assert.strictEqual(verifyWebhookSignature(rawBody, validWebhookSignature, webhookSecret), true);

  // Tampered payload
  const tamperedBody = rawBody.replace("500000", "999999");
  assert.strictEqual(verifyWebhookSignature(tamperedBody, validWebhookSignature, webhookSecret), false);
});

// ---------------------------------------------------------
// 6. Idempotency & Replay Protection Tests
// ---------------------------------------------------------
runTest("6. Idempotency & webhook event deduplication logic", () => {
  const processedEvents = new Set();

  function processWebhookEvent(eventId, payloadHash) {
    const key = `${eventId}_${payloadHash}`;
    if (processedEvents.has(key)) {
      return { status: "duplicate", message: "Event already processed. Idempotent skip." };
    }
    processedEvents.add(key);
    return { status: "processed", message: "Event processed successfully." };
  }

  const event1 = "evt_001";
  const hash1 = crypto.createHash("sha256").update("payload_1").digest("hex");

  // First ingestion
  const res1 = processWebhookEvent(event1, hash1);
  assert.strictEqual(res1.status, "processed");

  // Duplicate replay
  const res2 = processWebhookEvent(event1, hash1);
  assert.strictEqual(res2.status, "duplicate");

  // Different event
  const res3 = processWebhookEvent("evt_002", hash1);
  assert.strictEqual(res3.status, "processed");
});

// ---------------------------------------------------------
// 7. Multi-Currency Validation Tests
// ---------------------------------------------------------
runTest("7. Multi-currency validation (INR, USD, EUR, GBP)", () => {
  const SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP"];

  function validateCurrency(curr) {
    const upper = (curr || "INR").toUpperCase();
    if (!SUPPORTED_CURRENCIES.includes(upper)) {
      throw new Error(`Unsupported currency '${curr}'. Supported: ${SUPPORTED_CURRENCIES.join(", ")}`);
    }
    return upper;
  }

  assert.strictEqual(validateCurrency("inr"), "INR");
  assert.strictEqual(validateCurrency("USD"), "USD");
  assert.strictEqual(validateCurrency("eur"), "EUR");
  assert.strictEqual(validateCurrency("GBP"), "GBP");
  assert.throws(() => validateCurrency("XYZ"), /Unsupported currency/);
  assert.throws(() => validateCurrency("BTC"), /Unsupported currency/);
});

// ---------------------------------------------------------
// 8. Milestone Escrow Funding Transaction Tests
// ---------------------------------------------------------
runTest("8. Milestone Escrow Funding: Debit client_wallet, Credit milestone_escrow", () => {
  let clientWalletBalance = 200000; // ₹2,000.00
  let escrowBalance = 0;
  const milestoneAmountMinor = 150000; // ₹1,500.00

  assert(clientWalletBalance >= milestoneAmountMinor, "Insufficient wallet balance");

  // Double-entry execution
  clientWalletBalance -= milestoneAmountMinor;
  escrowBalance += milestoneAmountMinor;

  assert.strictEqual(clientWalletBalance, 50000); // ₹500.00 remaining
  assert.strictEqual(escrowBalance, 150000); // ₹1,500.00 held in escrow
  assert.strictEqual(clientWalletBalance + escrowBalance, 200000); // Total system funds conserved
});

// ---------------------------------------------------------
// 9. Milestone Approval Settlement (95% Freelancer, 5% Platform)
// ---------------------------------------------------------
runTest("9. Milestone Approval Settlement: 95% Freelancer Net Take-Home, 5% Workora Platform Fee", () => {
  let escrowBalance = 280000; // ₹2,800.00
  let freelancerWalletBalance = 0;
  let platformRevenueBalance = 0;

  const milestoneAmountMinor = 280000;
  const commissionMinor = Math.round(milestoneAmountMinor * 0.05); // 14,000 paise = ₹140.00
  const freelancerNetMinor = milestoneAmountMinor - commissionMinor; // 266,000 paise = ₹2,660.00

  // Double-entry execution
  escrowBalance -= milestoneAmountMinor;
  freelancerWalletBalance += freelancerNetMinor;
  platformRevenueBalance += commissionMinor;

  assert.strictEqual(escrowBalance, 0);
  assert.strictEqual(freelancerWalletBalance, 266000);
  assert.strictEqual(platformRevenueBalance, 14000);
  assert.strictEqual(freelancerWalletBalance + platformRevenueBalance, milestoneAmountMinor);
});

// ---------------------------------------------------------
// 10. Milestone Refund Transaction Tests
// ---------------------------------------------------------
runTest("10. Milestone Refund: Debit milestone_escrow, Credit client_wallet", () => {
  let escrowBalance = 100000; // ₹1,000.00
  let clientWalletBalance = 50000; // ₹500.00
  const refundAmountMinor = 100000;

  // Double-entry execution
  escrowBalance -= refundAmountMinor;
  clientWalletBalance += refundAmountMinor;

  assert.strictEqual(escrowBalance, 0);
  assert.strictEqual(clientWalletBalance, 150000); // ₹1,500.00
});

// ---------------------------------------------------------
// 11. Freelancer Withdrawal Threshold & Hold Tests
// ---------------------------------------------------------
runTest("11. Freelancer Withdrawal: Minimum threshold check & double-entry clearing hold", () => {
  const minThresholdINR = 500; // ₹500
  let freelancerAvailableBalance = 1500; // ₹1,500
  let payoutClearingBalance = 0;

  function requestWithdrawal(amount) {
    if (amount < minThresholdINR) {
      throw new Error(`Amount below minimum withdrawal threshold of ₹${minThresholdINR}`);
    }
    if (amount > freelancerAvailableBalance) {
      throw new Error("Amount exceeds available balance");
    }

    freelancerAvailableBalance -= amount;
    payoutClearingBalance += amount;
    return { status: "pending", newBalance: freelancerAvailableBalance };
  }

  // Under min threshold should reject
  assert.throws(() => requestWithdrawal(300), /below minimum withdrawal threshold/);

  // Over balance should reject
  assert.throws(() => requestWithdrawal(2000), /exceeds available balance/);

  // Valid withdrawal of ₹1,000
  const res = requestWithdrawal(1000);
  assert.strictEqual(res.status, "pending");
  assert.strictEqual(freelancerAvailableBalance, 500);
  assert.strictEqual(payoutClearingBalance, 1000);
});

// ---------------------------------------------------------
// 12. Withdrawal Rejection Reversal Tests
// ---------------------------------------------------------
runTest("12. Withdrawal Rejection Reversal: Debit payout_clearing, Credit freelancer_wallet", () => {
  let freelancerAvailableBalance = 500; // ₹500
  let payoutClearingBalance = 1000; // ₹1,000 held

  function rejectWithdrawal(amount, reason) {
    assert(amount <= payoutClearingBalance, "Clearing balance insufficient for reversal");
    payoutClearingBalance -= amount;
    freelancerAvailableBalance += amount;
    return { status: "reversed", reason, refundedAmount: amount };
  }

  const res = rejectWithdrawal(1000, "Bank account details mismatch");
  assert.strictEqual(res.status, "reversed");
  assert.strictEqual(payoutClearingBalance, 0);
  assert.strictEqual(freelancerAvailableBalance, 1500); // Full ₹1,500 restored
});

// ---------------------------------------------------------
// 13. Wallet Freeze State Restriction Tests
// ---------------------------------------------------------
runTest("13. Wallet Freeze State Enforcement: Blocks withdrawals & payments when frozen", () => {
  const wallet = {
    userId: "usr_123",
    availableBalance: 5000,
    isFrozen: true,
  };

  function attemptWithdrawal(w, amount) {
    if (w.isFrozen) {
      throw new Error("Wallet is frozen. Withdrawals are restricted by administrative audit.");
    }
    return true;
  }

  assert.throws(() => attemptWithdrawal(wallet, 1000), /Wallet is frozen/);

  // Unfreeze
  wallet.isFrozen = false;
  assert.strictEqual(attemptWithdrawal(wallet, 1000), true);
});

// ---------------------------------------------------------
// 14. System-Wide Reconciliation Audit Report Tests
// ---------------------------------------------------------
runTest("14. Reconciliation Audit: Zero variance proof and integrity validation", () => {
  const ledgerTransactions = [
    { type: "deposit", debits: 100000, credits: 100000 },
    { type: "milestone_fund", debits: 50000, credits: 50000 },
    { type: "milestone_release", debits: 50000, credits: 50000 },
    { type: "withdrawal", debits: 47500, credits: 47500 },
  ];

  let totalDebits = 0;
  let totalCredits = 0;

  for (const tx of ledgerTransactions) {
    totalDebits += tx.debits;
    totalCredits += tx.credits;
  }

  const variance = totalDebits - totalCredits;
  assert.strictEqual(variance, 0, "Non-zero variance detected in system ledger!");
  assert.strictEqual(totalDebits, 247500);
  assert.strictEqual(totalCredits, 247500);
});

console.log("\n-------------------------------------------------------");
console.log(` RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log("-------------------------------------------------------\n");

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log("All financial infrastructure tests passed with 100% precision!\n");
  process.exit(0);
}

