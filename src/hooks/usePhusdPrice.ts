import { useReadContract } from 'wagmi';
import { erc4626Abi, type Address } from 'viem';
import { useContractAddresses } from '../contexts/ContractAddressContext';
import { liveAddress } from '../lib/liveAddress';
import { uniV2PairAbi } from '../lib/uniboostPoolMath';

const WAD = 10n ** 18n;

/** Matches the 12 s heartbeat the previous price hook polled on. */
const REFRESH_INTERVAL_MS = 12_000;

export interface UsePhusdPriceResult {
  price: number | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
}

/**
 * phUSD spot price in USD from the phUSD/sUSDS Uniswap V2 pair reserves.
 *
 * `sUsdsPerShare` is `sUSDS.convertToAssets(1e18)`: USDS per sUSDS share, with
 * USDS taken as $1. Returns `null` whenever the price cannot be established
 * (missing reads, an empty side, or a pair whose token0 is neither token), so
 * a caller can never mistake "unknown" for a number.
 */
export function phusdPriceFromReserves(
  reserves: readonly [bigint, bigint, ...unknown[]] | undefined,
  token0: string | undefined,
  phUsd: string | undefined,
  sUsdsPerShare: bigint | undefined,
): number | null {
  if (!reserves || !token0 || !phUsd || sUsdsPerShare === undefined) return null;
  const phUsdIsToken0 = token0.toLowerCase() === phUsd.toLowerCase();
  const rPh = phUsdIsToken0 ? reserves[0] : reserves[1];
  const rS = phUsdIsToken0 ? reserves[1] : reserves[0];
  if (rPh <= 0n || rS <= 0n || sUsdsPerShare <= 0n) return null;
  // Both tokens are 18-decimal, so the reserve ratio is already phUSD in sUSDS.
  return (Number(rS) / Number(rPh)) * (Number(sUsdsPerShare) / Number(WAD));
}

/**
 * phUSD market price, read from the pool phUSD actually trades in: the
 * phUSD/sUSDS Uniswap V2 pair (`PhusdSusdsPair`, the Market tab's pool).
 *
 * This replaces the old `useBalancerPrice` hook, which read the Balancer V3 pool. Liquidity
 * left that pool at the 2026-10-23 UniPoolerV2 cutover, so its leftover
 * reserves no longer track the market and the price it reported was stale.
 *
 * Addresses come from the address book, so the hook also works on Anvil and
 * Sepolia. While `PhusdSusdsPair`, `PhUSD` or `SUSDS` is missing or the zero
 * address every read is disabled and `price` is `null`.
 *
 * This is a spot price off live reserves. It is fine for display, APY maths
 * and the annihilation price gate, which all tolerated the same property of
 * the Balancer read, but it must never size a transaction's slippage floor.
 */
export function usePhusdPrice(): UsePhusdPriceResult {
  const { addresses } = useContractAddresses();
  const pairRaw = liveAddress(addresses?.PhusdSusdsPair);
  const phUsd = liveAddress(addresses?.PhUSD);
  const susds = liveAddress(addresses?.SUSDS);
  const enabled = !!pairRaw && !!phUsd && !!susds;
  const pair: Address | undefined = enabled ? pairRaw : undefined;

  const {
    data: reserves,
    isLoading: isLoadingReserves,
    isError: isErrorReserves,
    error: errorReserves,
  } = useReadContract({
    address: pair,
    abi: uniV2PairAbi,
    functionName: 'getReserves',
    query: { enabled, refetchInterval: REFRESH_INTERVAL_MS },
  });

  // token0 is immutable on a V2 pair: read it once, never poll it.
  const {
    data: token0,
    isLoading: isLoadingToken0,
    isError: isErrorToken0,
    error: errorToken0,
  } = useReadContract({
    address: pair,
    abi: uniV2PairAbi,
    functionName: 'token0',
    query: { enabled, staleTime: Infinity },
  });

  const {
    data: sUsdsPerShare,
    isLoading: isLoadingSusds,
    isError: isErrorSusds,
    error: errorSusds,
  } = useReadContract({
    address: susds,
    abi: erc4626Abi,
    functionName: 'convertToAssets',
    args: [WAD],
    query: { enabled, refetchInterval: REFRESH_INTERVAL_MS },
  });

  const price = enabled
    ? phusdPriceFromReserves(
        reserves as readonly [bigint, bigint, number] | undefined,
        token0 as string | undefined,
        phUsd,
        typeof sUsdsPerShare === 'bigint' ? sUsdsPerShare : undefined,
      )
    : null;

  return {
    price,
    isLoading: isLoadingReserves || isLoadingToken0 || isLoadingSusds,
    isError: isErrorReserves || isErrorToken0 || isErrorSusds,
    error: (errorReserves || errorToken0 || errorSusds) as Error | null,
  };
}

export default usePhusdPrice;
