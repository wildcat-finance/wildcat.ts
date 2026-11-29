import type { Abi, Address } from "viem";
import { marketLensAbi, marketLensV2Abi, marketLensV2_5Abi } from "../abi";
import { getDeploymentAddress, getLatestLensDeploymentName, SupportedChainId } from "../constants";
import type {
  CompatibleMarketDataV2_5,
  ControllerDataStructOutput,
  FactoryScopedHooksTemplateDataV2_5StructOutput,
  HooksDataForBorrowerStructOutput,
  HooksDataForBorrowerV2_5StructOutput,
  HooksInstanceDataV2_5StructOutput,
  FullMarketDataWithLenderStatusV2_5StructOutput,
  LenderAccountDataStructOutput,
  LenderAccountDataV2_5StructOutput,
  MarketDataStructOutput,
  MarketDataBaseV2_5StructOutput,
  MarketDataV2_5StructOutput,
  MarketDataV2StructOutput,
  MarketDataWithLenderStatusStructOutput,
  MarketDataWithLenderStatusV2_5StructOutput,
  MarketDataWithLenderStatusV2StructOutput,
  MarketLiveDataV2_5StructOutput,
  MarketLiveDataWithLenderStatusV2_5StructOutput,
  MarketLenderStatusStructOutput,
  WithdrawalBatchDataStructOutput,
  WithdrawalBatchDataV2_5StructOutput,
  WithdrawalBatchDataWithLenderStatusStructOutput,
  WithdrawalBatchDataWithLenderStatusV2_5StructOutput
} from "../lens-types";
import { MarketReadError } from "../market-read-error";
import { toNumber } from "../utils/bigint";
import type { SignerOrProvider } from "../types";
import { getViemPublicClientFromEthers } from "./ethers-viem";
import { readViemContract } from "./viem-read";
import { identifyKycPolicyProviders } from "./kyc-policies";
import {
  assertMatchingAddress,
  assertReadIdentity,
  ReadIdentityMismatchError
} from "./read-identity";

type MarketIdentityData =
  | { marketToken: { token: string } }
  | { market: { marketToken: { token: string } } | string };

const assertMarketIdentity = (data: MarketIdentityData, market: string): void => {
  const base = "market" in data ? data.market : data;
  assertMatchingAddress(
    typeof base === "string" ? base : base.marketToken.token,
    market,
    "Live market"
  );
};

const assertLenderIdentity = (data: { lender: string }, account: string): void => {
  assertMatchingAddress(data.lender, account, "Live lender");
};

const assertMarketAccountIdentity = (
  data: { market: MarketIdentityData; lenderStatus: { lender: string } },
  market: string,
  account: string
): void => {
  assertMarketIdentity(data.market, market);
  assertLenderIdentity(data.lenderStatus, account);
};

const assertBatchIdentity = <Result>(
  data: readonly Result[],
  markets: readonly string[],
  validate: (result: Result, market: string) => void,
  context = "Live market"
): void => {
  assertReadIdentity(data.length === markets.length, `${context} result count mismatch`);
  data.forEach((result, index) => validate(result, markets[index]));
};

const readMarketLens = async <Result>(
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  deploymentName: "MarketLens" | "MarketLensV2" | "MarketLensV2_5",
  abi: Abi,
  functionName: string,
  args: readonly unknown[],
  validate?: (result: Result) => void
): Promise<Result> => {
  const result = await readViemContract<Result>(
    getViemPublicClientFromEthers(provider),
    getDeploymentAddress(chainId, deploymentName),
    abi,
    functionName,
    args
  );
  validate?.(result);
  return result;
};

const getLatestLensTarget = (
  chainId: SupportedChainId
): { deploymentName: "MarketLensV2" | "MarketLensV2_5"; abi: Abi } => {
  const deploymentName = getLatestLensDeploymentName(chainId);
  return {
    deploymentName,
    abi: deploymentName === "MarketLensV2_5" ? (marketLensV2_5Abi as Abi) : (marketLensV2Abi as Abi)
  };
};

const readLatestMarketLens = <Result>(
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  functionName: string,
  args: readonly unknown[],
  validate?: (result: Result) => void
): Promise<Result> => {
  const { deploymentName, abi } = getLatestLensTarget(chainId);
  return readMarketLens<Result>(
    chainId,
    provider,
    deploymentName,
    abi,
    functionName,
    args,
    validate
  );
};

const getCompatibleMarketDataV2_5 = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
): Promise<MarketDataBaseV2_5StructOutput> => {
  return readMarketLens<MarketDataBaseV2_5StructOutput>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getMarketData",
    [market as Address],
    (data) => assertMarketIdentity(data, market)
  );
};

const withLenderStatusV2_5 = (
  market: MarketDataBaseV2_5StructOutput | MarketDataV2_5StructOutput,
  lenderStatus: LenderAccountDataV2_5StructOutput
): MarketDataWithLenderStatusV2_5StructOutput | FullMarketDataWithLenderStatusV2_5StructOutput => {
  if ("market" in market) {
    return { market, lenderStatus };
  }
  return { market, lenderStatus };
};

export const getLegacyMarketData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
): Promise<MarketDataStructOutput> => {
  return readMarketLens<MarketDataStructOutput>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getMarketData",
    [market as Address],
    (data) => assertMarketIdentity(data, market)
  );
};

export const getLegacyMarketsData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
): Promise<MarketDataStructOutput[]> => {
  return readMarketLens<MarketDataStructOutput[]>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getMarketsData",
    [markets as Address[]],
    (data) => assertBatchIdentity(data, markets, assertMarketIdentity)
  );
};

export const getLegacyControllerDataForBorrower = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  borrower: string
): Promise<ControllerDataStructOutput> => {
  return readMarketLens<ControllerDataStructOutput>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getControllerDataForBorrower",
    [borrower as Address]
  );
};

export const getV2MarketData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
): Promise<MarketDataV2StructOutput> => {
  return readMarketLens<MarketDataV2StructOutput>(
    chainId,
    provider,
    "MarketLensV2",
    marketLensV2Abi as Abi,
    "getMarketData",
    [market as Address],
    (data) => assertMarketIdentity(data, market)
  );
};

export const getV2MarketsData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
): Promise<MarketDataV2StructOutput[]> => {
  return readMarketLens<MarketDataV2StructOutput[]>(
    chainId,
    provider,
    "MarketLensV2",
    marketLensV2Abi as Abi,
    "getMarketsData",
    [markets as Address[]],
    (data) => assertBatchIdentity(data, markets, assertMarketIdentity)
  );
};

export const getUnifiedMarketDataV2 = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
): Promise<MarketDataV2_5StructOutput> => {
  return readMarketLens<MarketDataV2_5StructOutput>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getMarketDataV2",
    [market as Address],
    (data) => assertMarketIdentity(data, market)
  );
};

export const getUnifiedMarketsDataV2 = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
): Promise<MarketDataV2_5StructOutput[]> => {
  return readMarketLens<MarketDataV2_5StructOutput[]>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getMarketsDataV2",
    [markets as Address[]],
    (data) => assertBatchIdentity(data, markets, assertMarketIdentity)
  );
};

/** Preserve the configured lens's hooks schema for markets predating identity getters. */
const readLatestFullMarketDataV2 = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
): Promise<MarketDataV2_5StructOutput | CompatibleMarketDataV2_5> => {
  try {
    return await getUnifiedMarketDataV2(chainId, provider, market);
  } catch (cause) {
    if (cause instanceof ReadIdentityMismatchError) throw cause;
    try {
      const base = await getCompatibleMarketDataV2_5(chainId, provider, market);
      const hooksKind = toNumber(base.hooksConfig.kind);
      if (![1, 2, 3].includes(hooksKind)) {
        throw new Error(
          `Unknown hooks kind: ${base.hooks.hooksTemplate.name}, version #${hooksKind}`
        );
      }
      // The base tuple omits revolving fields. Read them with the accrued live state,
      // so a historical revolving market cannot silently become a standard market.
      const [live] = await getUnifiedMarketsLiveDataV2(chainId, provider, [market]);
      const { market: _market, ...liveFields } = live;
      void _market;
      return { ...base, ...liveFields };
    } catch (fallbackError) {
      if (fallbackError instanceof ReadIdentityMismatchError) throw fallbackError;
      throw new MarketReadError(
        `Unable to read market ${market} on chain ${chainId} through the configured V2.5 lens`,
        cause,
        fallbackError
      );
    }
  }
};

const getLatestFullMarketDataV2 = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
) => {
  const data = await readLatestFullMarketDataV2(chainId, provider, market);
  await identifyKycPolicyProviders(chainId, provider, [
    ("market" in data ? data.market : data).hooks
  ]);
  return data;
};

export const getFullMarketDataV2 = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string
): Promise<MarketDataV2StructOutput | MarketDataV2_5StructOutput | CompatibleMarketDataV2_5> => {
  return getLatestLensDeploymentName(chainId) === "MarketLensV2_5"
    ? getLatestFullMarketDataV2(chainId, provider, market)
    : getV2MarketData(chainId, provider, market);
};

const readLatestFullMarketsDataV2 = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
): Promise<Array<MarketDataV2_5StructOutput | CompatibleMarketDataV2_5>> => {
  try {
    return await getUnifiedMarketsDataV2(chainId, provider, markets);
  } catch (cause) {
    if (cause instanceof ReadIdentityMismatchError) throw cause;
    if (markets.length === 0) throw cause;
    try {
      // Recover individually so one historical market does not downgrade the whole batch.
      // Sequential recovery also avoids an unbounded burst of RPCs on the failure path.
      const results = [];
      for (const market of markets) {
        results.push(await readLatestFullMarketDataV2(chainId, provider, market));
      }
      return results;
    } catch (fallbackError) {
      if (fallbackError instanceof ReadIdentityMismatchError) throw fallbackError;
      throw new MarketReadError(
        `Unable to read market batch on chain ${chainId} through the configured V2.5 lens`,
        cause,
        fallbackError
      );
    }
  }
};

const getLatestFullMarketsDataV2 = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
) => {
  const data = await readLatestFullMarketsDataV2(chainId, provider, markets);
  await identifyKycPolicyProviders(
    chainId,
    provider,
    data.map((entry) => ("market" in entry ? entry.market : entry).hooks)
  );
  return data;
};

/** Broad V2 reads without constructing objects that would discard indexed context. */
export const getFullMarketsDataV2 = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
): Promise<
  Array<MarketDataV2StructOutput | MarketDataV2_5StructOutput | CompatibleMarketDataV2_5>
> => {
  return getLatestLensDeploymentName(chainId) === "MarketLensV2_5"
    ? getLatestFullMarketsDataV2(chainId, provider, markets)
    : getV2MarketsData(chainId, provider, markets);
};

export const getUnifiedMarketsLiveDataV2 = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  markets: string[]
): Promise<MarketLiveDataV2_5StructOutput[]> => {
  return readMarketLens<MarketLiveDataV2_5StructOutput[]>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getMarketsLiveDataV2",
    [markets as Address[]],
    (data) => assertBatchIdentity(data, markets, assertMarketIdentity)
  );
};

export const getUnifiedMarketsLiveDataWithLenderStatusV2 = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  markets: string[]
): Promise<MarketLiveDataWithLenderStatusV2_5StructOutput[]> => {
  return readMarketLens<MarketLiveDataWithLenderStatusV2_5StructOutput[]>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getMarketsLiveDataWithLenderStatusV2",
    [account as Address, markets as Address[]],
    (data) =>
      assertBatchIdentity(data, markets, (entry, market) =>
        assertMarketAccountIdentity(entry, market, account)
      )
  );
};

export const getV2HooksDataForBorrower = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  borrower: string
): Promise<HooksDataForBorrowerStructOutput> => {
  return readMarketLens<HooksDataForBorrowerStructOutput>(
    chainId,
    provider,
    "MarketLensV2",
    marketLensV2Abi as Abi,
    "getHooksDataForBorrower",
    [borrower as Address]
  );
};

export const getV2_5FactoryScopedHooksDataForBorrower = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  hooksFactory: string,
  borrower: string
): Promise<HooksDataForBorrowerV2_5StructOutput> => {
  const data = await readMarketLens<HooksDataForBorrowerV2_5StructOutput>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getHooksDataForBorrower",
    [hooksFactory as Address, borrower as Address]
  );
  await identifyKycPolicyProviders(chainId, provider, data.hooksInstances);
  return data;
};

export const getV2_5AggregatedHooksTemplatesForBorrowerWithFactory = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  borrower: string
): Promise<FactoryScopedHooksTemplateDataV2_5StructOutput[]> => {
  return readMarketLens<FactoryScopedHooksTemplateDataV2_5StructOutput[]>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getAggregatedHooksTemplatesForBorrowerWithFactory",
    [borrower as Address]
  );
};

export const getV2_5FactoryScopedHooksInstancesForBorrower = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  hooksFactory: string,
  borrower: string
): Promise<HooksInstanceDataV2_5StructOutput[]> => {
  const data = await readMarketLens<HooksInstanceDataV2_5StructOutput[]>(
    chainId,
    provider,
    "MarketLensV2_5",
    marketLensV2_5Abi as Abi,
    "getHooksInstancesForBorrower",
    [hooksFactory as Address, borrower as Address]
  );
  await identifyKycPolicyProviders(chainId, provider, data);
  return data;
};

export const getLegacyMarketLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  market: string
): Promise<MarketLenderStatusStructOutput> => {
  return readMarketLens<MarketLenderStatusStructOutput>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getMarketLenderStatus",
    [account as Address, market as Address],
    (data) => assertLenderIdentity(data, account)
  );
};

export const getLegacyMarketsLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  markets: string[]
): Promise<MarketLenderStatusStructOutput[]> => {
  return readMarketLens<MarketLenderStatusStructOutput[]>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getMarketsLenderStatus",
    [account as Address, markets as Address[]],
    (data) =>
      assertBatchIdentity(
        data,
        markets,
        (status) => assertLenderIdentity(status, account),
        "Live lender"
      )
  );
};

export const getLatestLenderAccountData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  market: string
): Promise<LenderAccountDataStructOutput | LenderAccountDataV2_5StructOutput> => {
  return readLatestMarketLens<LenderAccountDataStructOutput | LenderAccountDataV2_5StructOutput>(
    chainId,
    provider,
    "getLenderAccountData",
    [account as Address, market as Address],
    (data) => assertLenderIdentity(data, account)
  );
};

export const getLatestLenderAccountsData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  markets: string[]
): Promise<Array<LenderAccountDataStructOutput | LenderAccountDataV2_5StructOutput>> => {
  const { deploymentName, abi } = getLatestLensTarget(chainId);
  const batchLenderAccountAbi = abi.filter(
    (item) =>
      item.type === "function" &&
      item.name === "getLenderAccountData" &&
      item.inputs[1]?.type === "address[]"
  ) as Abi;
  return readMarketLens<Array<LenderAccountDataStructOutput | LenderAccountDataV2_5StructOutput>>(
    chainId,
    provider,
    deploymentName,
    batchLenderAccountAbi,
    "getLenderAccountData",
    [account as Address, markets as Address[]],
    (data) =>
      assertBatchIdentity(
        data,
        markets,
        (status) => assertLenderIdentity(status, account),
        "Live lender"
      )
  );
};

export const getLatestMarketDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  market: string
): Promise<
  | MarketDataWithLenderStatusV2StructOutput
  | MarketDataWithLenderStatusV2_5StructOutput
  | FullMarketDataWithLenderStatusV2_5StructOutput
> => {
  if (getLatestLensDeploymentName(chainId) === "MarketLensV2_5") {
    return Promise.all([
      getLatestFullMarketDataV2(chainId, provider, market),
      getLatestLenderAccountData(chainId, provider, account, market)
    ]).then(([marketData, lenderStatus]) =>
      withLenderStatusV2_5(marketData, lenderStatus as LenderAccountDataV2_5StructOutput)
    );
  }
  return readLatestMarketLens<
    MarketDataWithLenderStatusV2StructOutput | MarketDataWithLenderStatusV2_5StructOutput
  >(
    chainId,
    provider,
    "getMarketDataWithLenderStatus",
    [account as Address, market as Address],
    (data) => assertMarketAccountIdentity(data, market, account)
  );
};

export const getLatestMarketsDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  markets: string[]
): Promise<
  Array<
    | MarketDataWithLenderStatusV2StructOutput
    | MarketDataWithLenderStatusV2_5StructOutput
    | FullMarketDataWithLenderStatusV2_5StructOutput
  >
> => {
  if (getLatestLensDeploymentName(chainId) === "MarketLensV2_5") {
    return Promise.all([
      getLatestFullMarketsDataV2(chainId, provider, markets),
      getLatestLenderAccountsData(chainId, provider, account, markets)
    ]).then(([marketData, lenderStatuses]) => {
      return marketData.map((market, index) =>
        withLenderStatusV2_5(market, lenderStatuses[index] as LenderAccountDataV2_5StructOutput)
      );
    });
  }
  return readLatestMarketLens<
    Array<MarketDataWithLenderStatusV2StructOutput | MarketDataWithLenderStatusV2_5StructOutput>
  >(
    chainId,
    provider,
    "getMarketsDataWithLenderStatus",
    [account as Address, markets as Address[]],
    (data) =>
      assertBatchIdentity(data, markets, (entry, market) =>
        assertMarketAccountIdentity(entry, market, account)
      )
  );
};

export const getLegacyMarketDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  market: string
): Promise<MarketDataWithLenderStatusStructOutput> => {
  return readMarketLens<MarketDataWithLenderStatusStructOutput>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getMarketDataWithLenderStatus",
    [account as Address, market as Address],
    (data) => assertMarketAccountIdentity(data, market, account)
  );
};

export const getLegacyMarketsDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  markets: string[]
): Promise<MarketDataWithLenderStatusStructOutput[]> => {
  return readMarketLens<MarketDataWithLenderStatusStructOutput[]>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getMarketsDataWithLenderStatus",
    [account as Address, markets as Address[]],
    (data) =>
      assertBatchIdentity(data, markets, (entry, market) =>
        assertMarketAccountIdentity(entry, market, account)
      )
  );
};

export const getLegacyAllMarketsDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string
): Promise<MarketDataWithLenderStatusStructOutput[]> => {
  return readMarketLens<MarketDataWithLenderStatusStructOutput[]>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getAllMarketsDataWithLenderStatus",
    [account as Address],
    (data) => data.forEach((entry) => assertLenderIdentity(entry.lenderStatus, account))
  );
};

export const getLegacyPaginatedMarketsDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  account: string,
  start: number,
  count: number
): Promise<MarketDataWithLenderStatusStructOutput[]> => {
  return readMarketLens<MarketDataWithLenderStatusStructOutput[]>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getPaginatedMarketsDataWithLenderStatus",
    [account as Address, BigInt(start), BigInt(count)],
    (data) => data.forEach((entry) => assertLenderIdentity(entry.lenderStatus, account))
  );
};

export const getLatestWithdrawalBatchData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string,
  expiry: number
): Promise<WithdrawalBatchDataStructOutput | WithdrawalBatchDataV2_5StructOutput> => {
  return readLatestMarketLens<
    WithdrawalBatchDataStructOutput | WithdrawalBatchDataV2_5StructOutput
  >(chainId, provider, "getWithdrawalBatchData", [market as Address, expiry]);
};

export const getLegacyWithdrawalBatchData = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string,
  expiry: number
): Promise<WithdrawalBatchDataStructOutput> => {
  return readMarketLens<WithdrawalBatchDataStructOutput>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getWithdrawalBatchData",
    [market as Address, expiry]
  );
};

export const getLatestWithdrawalBatchDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string,
  expiry: number,
  lender: string
): Promise<
  | WithdrawalBatchDataWithLenderStatusStructOutput
  | WithdrawalBatchDataWithLenderStatusV2_5StructOutput
> => {
  return readLatestMarketLens<
    | WithdrawalBatchDataWithLenderStatusStructOutput
    | WithdrawalBatchDataWithLenderStatusV2_5StructOutput
  >(chainId, provider, "getWithdrawalBatchDataWithLenderStatus", [
    market as Address,
    expiry,
    lender as Address
  ]);
};

export const getLegacyWithdrawalBatchDataWithLenderStatus = (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  market: string,
  expiry: number,
  lender: string
): Promise<WithdrawalBatchDataWithLenderStatusStructOutput> => {
  return readMarketLens<WithdrawalBatchDataWithLenderStatusStructOutput>(
    chainId,
    provider,
    "MarketLens",
    marketLensAbi as Abi,
    "getWithdrawalBatchDataWithLenderStatus",
    [market as Address, expiry, lender as Address]
  );
};
