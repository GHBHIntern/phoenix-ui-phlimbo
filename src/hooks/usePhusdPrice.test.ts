import { describe, expect, it } from 'vitest';
import { phusdPriceFromReserves } from './usePhusdPrice';

const PH = '0x00000000000000000000000000000000000000A1';
const SUSDS = '0x00000000000000000000000000000000000000B2';
const E18 = 10n ** 18n;

describe('phusdPriceFromReserves', () => {
  it('prices phUSD as sUSDS reserve / phUSD reserve x USDS per sUSDS, phUSD as token0', () => {
    // 36,000 phUSD against 28,000 sUSDS at 1.10 USDS per share
    const price = phusdPriceFromReserves([36_000n * E18, 28_000n * E18, 0], PH, PH, (11n * E18) / 10n);
    expect(price).toBeCloseTo((28_000 / 36_000) * 1.1, 9);
  });

  it('orients the reserves by token0 when phUSD is token1', () => {
    const price = phusdPriceFromReserves([28_000n * E18, 36_000n * E18, 0], SUSDS, PH, (11n * E18) / 10n);
    expect(price).toBeCloseTo((28_000 / 36_000) * 1.1, 9);
  });

  it('compares token0 case-insensitively', () => {
    const price = phusdPriceFromReserves([E18, E18, 0], PH.toLowerCase(), PH, E18);
    expect(price).toBe(1);
  });

  it('returns null, never a number, when the price is unknown', () => {
    expect(phusdPriceFromReserves(undefined, PH, PH, E18)).toBeNull();
    expect(phusdPriceFromReserves([E18, E18, 0], undefined, PH, E18)).toBeNull();
    expect(phusdPriceFromReserves([E18, E18, 0], PH, undefined, E18)).toBeNull();
    expect(phusdPriceFromReserves([E18, E18, 0], PH, PH, undefined)).toBeNull();
    expect(phusdPriceFromReserves([0n, E18, 0], PH, PH, E18)).toBeNull();
    expect(phusdPriceFromReserves([E18, 0n, 0], PH, PH, E18)).toBeNull();
    expect(phusdPriceFromReserves([E18, E18, 0], PH, PH, 0n)).toBeNull();
  });
});
