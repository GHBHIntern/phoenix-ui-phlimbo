/**
 * Approval sizing.
 *
 * The app approves the amount a transaction is about to spend, never
 * `maxUint256`. An unlimited allowance stays live after the transaction and
 * hands the spender contract (or anyone who compromises it, or a spoofed
 * front end reusing it) the wallet's whole balance of that token. An exact
 * allowance is consumed by the transaction it was granted for.
 */

/**
 * `amount` plus `headroomBps`, rounded up.
 *
 * For the few flows whose cost drifts upward between the approval and the
 * spend (the Yield Funnel's payment grows as yield accrues). The headroom
 * keeps the follow-up transaction from failing on a few wei, while the
 * allowance stays bounded at a small multiple of the real cost.
 */
export function approvalWithHeadroom(amount: bigint, headroomBps: number): bigint {
  if (amount <= 0n) return 0n;
  if (!Number.isInteger(headroomBps) || headroomBps < 0) {
    throw new Error('headroomBps must be a non-negative integer');
  }
  const scaled = amount * BigInt(10_000 + headroomBps);
  return (scaled + 9_999n) / 10_000n;
}
