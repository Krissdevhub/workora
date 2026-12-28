/**
 * Workora Payment Orders & Milestone Funding Store
 * Uses dedicated `payment_orders` table when present and seamlessly falls back
 * to `transactions` (with `metadata.record_kind = "payment_order"`) when the
 * optional financial tables migration has not yet been applied in Supabase.
 */

export interface StoredPaymentOrder {
  id: string;
  order_reference: string;
  user_id: string;
  order_type: "milestone_funding" | "wallet_deposit" | "contract_funding";
  amount: number;
  amount_minor: number;
  fee_amount: number;
  fee_minor: number;
  net_amount: number;
  net_minor: number;
  currency: string;
  provider: string;
  provider_order_id?: string | null;
  status: string;
  utr_number?: string | null;
  screenshot_url?: string | null;
  verification_notes?: string | null;
  verified_by?: string | null;
  verified_at?: string | null;
  rejection_reason?: string | null;
  milestone_id?: string | null;
  contract_id?: string | null;
  idempotency_key?: string | null;
  payment_id?: string | null;
  signature?: string | null;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at?: string;
  user?: { id: string; email: string; role?: string } | null;
  _storage?: "payment_orders" | "transactions";
}

export function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist")
  );
}

function mapOrderStatusToTxStatus(orderStatus: string): string {
  switch (orderStatus) {
    case "pending_verification":
    case "attempted":
      return "processing";
    case "verified":
    case "paid":
      return "completed";
    case "rejected":
    case "failed":
    case "cancelled":
    case "expired":
      return "failed";
    case "refunded":
      return "reversed";
    case "created":
    default:
      return "pending";
  }
}

function mapTxToOrderRow(tx: any): StoredPaymentOrder {
  const m = tx.metadata || {};
  return {
    id: tx.id,
    order_reference: m.order_reference || tx.reference_id,
    user_id: tx.from_user_id,
    order_type: m.order_type || "wallet_deposit",
    amount: Number(tx.amount || m.amount || 0),
    amount_minor: Number(m.amount_minor || Math.round(Number(tx.amount || 0) * 100)),
    fee_amount: Number(m.fee_amount || 0),
    fee_minor: Number(m.fee_minor || 0),
    net_amount: Number(m.net_amount || tx.amount || 0),
    net_minor: Number(m.net_minor || 0),
    currency: tx.currency || "INR",
    provider: m.provider || "manual_upi",
    provider_order_id: m.provider_order_id || null,
    status: m.order_status || "created",
    utr_number: m.utr_number || null,
    screenshot_url: m.screenshot_url || null,
    verification_notes: m.verification_notes || null,
    verified_by: m.verified_by || null,
    verified_at: m.verified_at || null,
    rejection_reason: m.rejection_reason || null,
    milestone_id: tx.milestone_id || null,
    contract_id: tx.contract_id || null,
    idempotency_key: m.idempotency_key || null,
    payment_id: m.payment_id || null,
    signature: m.signature || null,
    metadata: m,
    created_at: tx.created_at,
    updated_at: tx.updated_at || tx.created_at,
    _storage: "transactions",
  };
}

export async function insertPaymentOrderRecord(
  adminClient: any,
  row: {
    order_reference: string;
    user_id: string;
    order_type: "milestone_funding" | "wallet_deposit" | "contract_funding";
    amount: number;
    amount_minor: number;
    fee_amount: number;
    fee_minor: number;
    net_amount: number;
    net_minor: number;
    currency: string;
    provider: string;
    provider_order_id: string;
    status: string;
    milestone_id: string | null;
    contract_id: string | null;
    idempotency_key: string | null;
    metadata: Record<string, any>;
  }
): Promise<StoredPaymentOrder> {
  const { data: inserted, error } = await adminClient
    .from("payment_orders")
    .insert(row)
    .select()
    .single();

  if (!error && inserted) {
    return { ...inserted, _storage: "payment_orders" };
  }

  if (error && !isMissingTableError(error)) {
    throw new Error(`Could not save payment order: ${error.message}`);
  }

  // Fallback persistence inside live `transactions` table
  const txMetadata = {
    ...(row.metadata || {}),
    record_kind: "payment_order",
    order_reference: row.order_reference,
    order_type: row.order_type,
    amount_minor: row.amount_minor,
    fee_amount: row.fee_amount,
    fee_minor: row.fee_minor,
    net_amount: row.net_amount,
    net_minor: row.net_minor,
    provider: row.provider,
    provider_order_id: row.provider_order_id,
    order_status: row.status,
    idempotency_key: row.idempotency_key || null,
  };

  const { data: txRow, error: txErr } = await adminClient
    .from("transactions")
    .insert({
      reference_id: row.order_reference,
      type: "adjustment",
      status: mapOrderStatusToTxStatus(row.status),
      amount: row.amount,
      currency: row.currency,
      description: `Wallet top-up request (${row.order_reference}) via ${row.provider}`,
      from_user_id: row.user_id,
      to_user_id: row.user_id,
      milestone_id: row.milestone_id,
      contract_id: row.contract_id,
      metadata: txMetadata,
    })
    .select()
    .single();

  if (txErr || !txRow) {
    throw new Error(`Failed to persist payment request: ${txErr?.message || "Database error"}`);
  }

  return mapTxToOrderRow(txRow);
}

export async function findPaymentOrderByIdempotencyKey(
  adminClient: any,
  idempotencyKey: string
): Promise<StoredPaymentOrder | null> {
  const { data, error } = await adminClient
    .from("payment_orders")
    .select("*")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (!error) {
    return data ? { ...data, _storage: "payment_orders" } : null;
  }

  if (!isMissingTableError(error)) {
    return null;
  }

  const { data: txRows = [] } = await adminClient
    .from("transactions")
    .select("*")
    .eq("type", "adjustment")
    .order("created_at", { ascending: false })
    .limit(100);

  const match = (txRows || []).find(
    (t: any) =>
      t.metadata?.record_kind === "payment_order" &&
      t.metadata?.idempotency_key === idempotencyKey
  );
  return match ? mapTxToOrderRow(match) : null;
}

export async function findPaymentOrderByReference(
  adminClient: any,
  orderReference: string,
  userId?: string
): Promise<StoredPaymentOrder | null> {
  let query = adminClient
    .from("payment_orders")
    .select("*")
    .eq("order_reference", orderReference);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();
  if (!error) {
    return data ? { ...data, _storage: "payment_orders" } : null;
  }

  if (!isMissingTableError(error)) {
    return null;
  }

  let txQuery = adminClient
    .from("transactions")
    .select("*")
    .eq("reference_id", orderReference);

  if (userId) {
    txQuery = txQuery.eq("from_user_id", userId);
  }

  const { data: tx } = await txQuery.maybeSingle();
  if (!tx || tx.metadata?.record_kind !== "payment_order") {
    return null;
  }
  return mapTxToOrderRow(tx);
}

export async function findDuplicateUtrOrder(
  adminClient: any,
  cleanUtr: string,
  excludeOrderReference: string
): Promise<StoredPaymentOrder | null> {
  const { data, error } = await adminClient
    .from("payment_orders")
    .select("id, order_reference, status, utr_number")
    .eq("utr_number", cleanUtr)
    .neq("status", "rejected")
    .neq("order_reference", excludeOrderReference)
    .maybeSingle();

  if (!error) {
    return data ? { ...data, _storage: "payment_orders" } : null;
  }

  if (!isMissingTableError(error)) {
    return null;
  }

  const { data: txRows = [] } = await adminClient
    .from("transactions")
    .select("*")
    .eq("type", "adjustment")
    .order("created_at", { ascending: false })
    .limit(200);

  const dup = (txRows || []).find((t: any) => {
    const m = t.metadata || {};
    return (
      m.record_kind === "payment_order" &&
      m.utr_number === cleanUtr &&
      m.order_status !== "rejected" &&
      t.reference_id !== excludeOrderReference
    );
  });

  return dup ? mapTxToOrderRow(dup) : null;
}

export async function updatePaymentOrderRecord(
  adminClient: any,
  order: StoredPaymentOrder,
  patch: Record<string, any>
): Promise<void> {
  if (order._storage !== "transactions") {
    const { error } = await adminClient
      .from("payment_orders")
      .update(patch)
      .eq("id", order.id);

    if (!error) return;
    if (!isMissingTableError(error)) {
      throw new Error(`Failed to update payment order: ${error.message}`);
    }
  }

  const currentMeta = order.metadata || {};
  const nextMeta = {
    ...currentMeta,
    ...(patch.metadata || {}),
    ...(patch.status !== undefined ? { order_status: patch.status } : {}),
    ...(patch.utr_number !== undefined ? { utr_number: patch.utr_number } : {}),
    ...(patch.screenshot_url !== undefined ? { screenshot_url: patch.screenshot_url } : {}),
    ...(patch.verification_notes !== undefined ? { verification_notes: patch.verification_notes } : {}),
    ...(patch.verified_by !== undefined ? { verified_by: patch.verified_by } : {}),
    ...(patch.verified_at !== undefined ? { verified_at: patch.verified_at } : {}),
    ...(patch.rejection_reason !== undefined ? { rejection_reason: patch.rejection_reason } : {}),
    ...(patch.fee_amount !== undefined ? { fee_amount: patch.fee_amount } : {}),
    ...(patch.fee_minor !== undefined ? { fee_minor: patch.fee_minor } : {}),
    ...(patch.net_amount !== undefined ? { net_amount: patch.net_amount } : {}),
    ...(patch.net_minor !== undefined ? { net_minor: patch.net_minor } : {}),
    ...(patch.payment_id !== undefined ? { payment_id: patch.payment_id } : {}),
    ...(patch.signature !== undefined ? { signature: patch.signature } : {}),
  };

  const txPatch: Record<string, any> = {
    metadata: nextMeta,
    updated_at: patch.updated_at || new Date().toISOString(),
  };

  if (patch.status !== undefined) {
    txPatch.status = mapOrderStatusToTxStatus(patch.status);
  }
  if (patch.status === "pending_verification" && patch.utr_number) {
    txPatch.description = `Manual UPI Top-Up (${order.order_reference}) - UTR: ${patch.utr_number} [Pending Audit]`;
  } else if (patch.status === "rejected" && patch.rejection_reason) {
    txPatch.description = `Wallet Top-Up Rejected (${order.order_reference}): ${patch.rejection_reason}`;
  } else if (patch.status === "verified") {
    txPatch.description = `Wallet Top-Up Verified (${order.order_reference}) - UTR: ${nextMeta.utr_number || "DIRECT"}`;
  } else if (patch.status === "refunded") {
    txPatch.description = `Wallet Top-Up Refunded (${order.order_reference})`;
  }

  const { error: txErr } = await adminClient
    .from("transactions")
    .update(txPatch)
    .eq("id", order.id);

  if (txErr) {
    throw new Error(`Failed to update payment request: ${txErr.message}`);
  }
}

export async function listPaymentOrderRecords(
  adminClient: any,
  filters: {
    userId?: string;
    orderType?: string;
    status?: string;
    limit?: number;
    offset?: number;
    includeUser?: boolean;
  } = {}
): Promise<{ orders: StoredPaymentOrder[]; count: number }> {
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;

  let query = adminClient
    .from("payment_orders")
    .select(filters.includeUser ? "*, user:users(id, email, role)" : "*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.orderType) query = query.eq("order_type", filters.orderType);
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status);

  const { data, count, error } = await query;
  if (!error) {
    return {
      orders: (data || []).map((o: any) => ({ ...o, _storage: "payment_orders" })),
      count: count || 0,
    };
  }

  if (!isMissingTableError(error)) {
    return { orders: [], count: 0 };
  }

  let txQuery = adminClient
    .from("transactions")
    .select("*")
    .eq("type", "adjustment")
    .order("created_at", { ascending: false })
    .limit(250);

  if (filters.userId) {
    txQuery = txQuery.eq("from_user_id", filters.userId);
  }

  const { data: txRows = [], error: txErr } = await txQuery;
  if (txErr || !txRows) {
    return { orders: [], count: 0 };
  }

  let mapped = (txRows || [])
    .filter((t: any) => t.metadata?.record_kind === "payment_order")
    .map(mapTxToOrderRow);

  if (filters.orderType) {
    mapped = mapped.filter((o: StoredPaymentOrder) => o.order_type === filters.orderType);
  }
  if (filters.status && filters.status !== "all") {
    mapped = mapped.filter((o: StoredPaymentOrder) => o.status === filters.status);
  }

  const totalCount = mapped.length;
  const sliced = mapped.slice(offset, offset + limit);

  if (filters.includeUser && sliced.length > 0) {
    const userIds = Array.from(new Set(sliced.map((o: StoredPaymentOrder) => o.user_id).filter(Boolean)));
    if (userIds.length > 0) {
      const { data: users = [] } = await adminClient
        .from("users")
        .select("id, email, role")
        .in("id", userIds);
      const userMap = new Map<string, any>((users || []).map((u: any) => [u.id, u]));
      sliced.forEach((o: StoredPaymentOrder) => {
        o.user = userMap.get(o.user_id) || null;
      });
    }
  }

  return { orders: sliced, count: totalCount };
}

/**
 * Fetches completed milestone-funding transactions cleanly without passing invalid enum literals to Postgres `WHERE type = ...`.
 */
export async function fetchCompletedMilestoneFundingTxs(
  adminClient: any,
  scope: { contractId?: string; fromUserId?: string; milestoneId?: string }
): Promise<Array<{ id: string; milestone_id: string | null; reference_id: string | null }>> {
  let query = adminClient
    .from("transactions")
    .select("id, milestone_id, reference_id, type, metadata")
    .eq("status", "completed");

  if (scope.contractId) query = query.eq("contract_id", scope.contractId);
  if (scope.fromUserId) query = query.eq("from_user_id", scope.fromUserId);
  if (scope.milestoneId) query = query.eq("milestone_id", scope.milestoneId);

  const { data: rows = [] } = await query;
  return (rows || []).filter(
    (t: any) => t.type === "milestone_funding" || t.metadata?.ledger_type === "milestone_funding"
  );
}
