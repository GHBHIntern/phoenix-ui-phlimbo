import { describe, expect, it } from 'vitest';
import { approvalWithHeadroom } from './approvalAmount';

describe('approvalWithHeadroom', () => {
  it('adds the headroom', () => {
    expect(approvalWithHeadroom(1_000_000n, 100)).toBe(1_010_000n);
  });
  it('rounds up, never down', () => {
    expect(approvalWithHeadroom(1n, 100)).toBe(2n);
    expect(approvalWithHeadroom(101n, 100)).toBe(103n);
  });
  it('is the exact amount at zero headroom', () => {
    expect(approvalWithHeadroom(123_456n, 0)).toBe(123_456n);
  });
  it('never approves anything for a zero or negative amount', () => {
    expect(approvalWithHeadroom(0n, 100)).toBe(0n);
    expect(approvalWithHeadroom(-5n, 100)).toBe(0n);
  });
  it('rejects a bad headroom', () => {
    expect(() => approvalWithHeadroom(1n, -1)).toThrow();
    expect(() => approvalWithHeadroom(1n, 1.5)).toThrow();
  });
});
