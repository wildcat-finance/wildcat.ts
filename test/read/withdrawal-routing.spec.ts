import { expect } from "chai";
import { BigNumber, providers } from "ethers";
import { decodeFunctionData, encodeFunctionResult, type Abi } from "viem";
import { marketLensV2_5Abi } from "../../src/abi";
import * as constantsModule from "../../src/constants";
import { Market } from "../../src/market";
import { WithdrawalBatch, BatchStatus } from "../../src/withdrawal-batch";
import { LenderWithdrawalStatus } from "../../src/withdrawal-status";
import { MarketDataV2StructOutput } from "../../src/lens-types";

const provider = new providers.JsonRpcProvider();

const makeAddress = (suffix: number): string => {
  return `0x${suffix.toString(16).padStart(40, "0")}`;
};

type FakeRpcCall = {
  to?: string;
  data?: string;
};

class FakeViemProvider {
  calls: FakeRpcCall[] = [];
  private readonly getResponse: (call: FakeRpcCall) => string;

  constructor(getResponse: (call: FakeRpcCall) => string) {
    this.getResponse = getResponse;
  }

  async send(method: string, params: unknown[] = []): Promise<unknown> {
    if (method === "eth_chainId") {
      return "0xaa36a7";
    }
    if (method !== "eth_call") {
      throw new Error(`Unexpected RPC method: ${method}`);
    }

    const call = params[0] as FakeRpcCall;
    this.calls.push(call);
    return this.getResponse(call);
  }
}

const toViemResult = (value: unknown): unknown => {
  if (BigNumber.isBigNumber(value)) {
    return BigInt(value.toString());
  }
  if (Array.isArray(value)) {
    return value.map(toViemResult);
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toViemResult(entry)])
    );
  }
  return value;
};

const encodeLensResult = (abi: Abi, functionName: string, result: unknown): `0x${string}` => {
  return encodeFunctionResult({
    abi,
    functionName,
    result: toViemResult(result)
  });
};

const decodeLensCall = (abi: Abi, call: FakeRpcCall) => {
  return decodeFunctionData({
    abi,
    data: call.data as `0x${string}`
  });
};

const makeTokenMetadata = (suffix: number, name: string, symbol: string) => ({
  token: makeAddress(suffix),
  name,
  symbol,
  decimals: BigNumber.from(18),
  isMock: false
});

const makeHooksFlags = () => ({
  useOnDeposit: false,
  useOnQueueWithdrawal: false,
  useOnExecuteWithdrawal: false,
  useOnTransfer: false,
  useOnBorrow: false,
  useOnRepay: false,
  useOnCloseMarket: false,
  useOnNukeFromOrbit: false,
  useOnSetMaxTotalSupply: false,
  useOnSetAnnualInterestAndReserveRatioBips: false,
  useOnSetProtocolFeeBips: false,
  useOnExecutePendingAnnualInterestBipsReduction: false
});

const makeFactoryBackedMarketData = (hooksFactory: string): MarketDataV2StructOutput => {
  const originationFeeToken = makeTokenMetadata(6, "Origination Token", "ORIG");
  const marketToken = makeTokenMetadata(7, "Hooks Market", "HMKT");
  const underlyingToken = makeTokenMetadata(8, "Mock USD", "mUSD");
  const hooksFlags = makeHooksFlags();

  return {
    marketToken,
    underlyingToken,
    hooksFactory,
    borrower: makeAddress(9),
    hooksConfig: {
      hooksAddress: makeAddress(10),
      flags: hooksFlags,
      kind: 1,
      transferRequiresAccess: false,
      depositRequiresAccess: false,
      minimumDeposit: BigNumber.from(0),
      transfersDisabled: false,
      allowForceBuyBacks: false,
      withdrawalRequiresAccess: false,
      fixedTermEndTime: 0,
      allowClosureBeforeTerm: false,
      allowTermReduction: false,
      firstWithdrawalWindowStart: 0,
      periodDuration: 0,
      withdrawalWindowDuration: 0,
      periodicTermClosed: false
    },
    withdrawalBatchDuration: BigNumber.from(86_400),
    feeRecipient: makeAddress(11),
    delinquencyFeeBips: BigNumber.from(100),
    delinquencyGracePeriod: BigNumber.from(86_400),
    hooks: {
      hooksAddress: makeAddress(10),
      borrower: makeAddress(9),
      name: "OpenTermHooksInstance",
      kind: 1,
      hooksTemplate: {
        hooksTemplate: makeAddress(12),
        fees: {
          feeRecipient: makeAddress(11),
          protocolFeeBips: 25,
          originationFeeToken,
          originationFeeAmount: BigNumber.from(0),
          borrowerOriginationFeeBalance: BigNumber.from(0),
          borrowerOriginationFeeApproval: BigNumber.from(0)
        },
        exists: true,
        enabled: true,
        index: 0,
        name: "OpenTermHooks",
        totalMarkets: BigNumber.from(1)
      },
      constraints: {
        minimumDelinquencyGracePeriod: 0,
        maximumDelinquencyGracePeriod: 90 * 86_400,
        minimumReserveRatioBips: 0,
        maximumReserveRatioBips: 10_000,
        minimumDelinquencyFeeBips: 0,
        maximumDelinquencyFeeBips: 10_000,
        minimumWithdrawalBatchDuration: 0,
        maximumWithdrawalBatchDuration: 365 * 86_400,
        minimumAnnualInterestBips: 0,
        maximumAnnualInterestBips: 10_000
      },
      deploymentFlags: {
        optional: hooksFlags,
        required: hooksFlags
      },
      pullProviders: [],
      pushProviders: [],
      totalMarkets: BigNumber.from(1)
    },
    temporaryReserveRatio: false,
    originalAnnualInterestBips: BigNumber.from(1_200),
    originalReserveRatioBips: BigNumber.from(1_000),
    temporaryReserveRatioExpiry: BigNumber.from(0),
    isClosed: false,
    protocolFeeBips: BigNumber.from(25),
    reserveRatioBips: BigNumber.from(1_000),
    annualInterestBips: BigNumber.from(1_200),
    scaleFactor: BigNumber.from(10).pow(27),
    totalSupply: BigNumber.from(1_000),
    maxTotalSupply: BigNumber.from(10_000),
    scaledTotalSupply: BigNumber.from(1_000),
    totalAssets: BigNumber.from(1_100),
    lastAccruedProtocolFees: BigNumber.from(10),
    normalizedUnclaimedWithdrawals: BigNumber.from(0),
    scaledPendingWithdrawals: BigNumber.from(0),
    pendingWithdrawalExpiry: BigNumber.from(0),
    isDelinquent: false,
    timeDelinquent: BigNumber.from(0),
    lastInterestAccruedTimestamp: BigNumber.from(1_700_000_000),
    unpaidWithdrawalBatchExpiries: [],
    coverageLiquidity: BigNumber.from(100)
  };
};

const makeWithdrawalBatchData = (status: BatchStatus = BatchStatus.Unpaid) => ({
  expiry: 1_700_000_123,
  status,
  scaledTotalAmount: BigNumber.from(100),
  scaledAmountBurned: BigNumber.from(60),
  normalizedAmountPaid: BigNumber.from(40),
  normalizedTotalAmount: BigNumber.from(70)
});

const makeWithdrawalBatchLenderStatus = (lender: string) => ({
  lender,
  scaledAmount: BigNumber.from(25),
  normalizedAmountWithdrawn: BigNumber.from(10),
  normalizedAmountOwed: BigNumber.from(15),
  availableWithdrawalAmount: BigNumber.from(5)
});

describe("Withdrawal read routing", () => {
  for (const activePendingBatch of [false, true]) {
    it(`keeps a legacy closed-market batch ${
      activePendingBatch ? "pending" : "executable after early closure"
    }`, () => {
      const chainId = constantsModule.SupportedChainId.Mainnet;
      const data = makeFactoryBackedMarketData(
        constantsModule.getDeploymentAddress(chainId, "HooksFactoryStandard")
      );
      const expiry = Math.floor(Date.now() / 1000) + 86_400;
      data.isClosed = true;
      data.pendingWithdrawalExpiry = BigNumber.from(activePendingBatch ? expiry : 0);
      const market = Market.fromMarketDataV2(chainId, provider, data);
      const batch = WithdrawalBatch.fromWithdrawalBatchData(
        market,
        {
          ...makeWithdrawalBatchData(BatchStatus.Pending),
          expiry,
          scaledTotalAmount: BigNumber.from(100),
          scaledAmountBurned: BigNumber.from(100),
          normalizedAmountPaid: BigNumber.from(100),
          normalizedTotalAmount: BigNumber.from(100)
        },
        false
      );
      const withdrawal = LenderWithdrawalStatus.fromWithdrawalBatchLenderStatus(market, batch, {
        ...makeWithdrawalBatchLenderStatus(makeAddress(30)),
        scaledAmount: BigNumber.from(100),
        normalizedAmountWithdrawn: BigNumber.from(0)
      });
      expect(withdrawal.availableWithdrawalAmount.raw).to.equal(100n);
      expect(withdrawal.isExecutable).to.equal(!activePendingBatch);
      batch.applyLensUpdate(
        {
          ...makeWithdrawalBatchData(BatchStatus.Pending),
          expiry,
          scaledTotalAmount: BigNumber.from(100),
          scaledAmountBurned: BigNumber.from(100),
          normalizedAmountPaid: BigNumber.from(100),
          normalizedTotalAmount: BigNumber.from(100)
        },
        false
      );
      expect(withdrawal.isExecutable).to.equal(!activePendingBatch);
    });
  }

  it("distinguishes a concluded closed-market batch from an executable withdrawal", () => {
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactoryStandard"
    );
    const marketData = makeFactoryBackedMarketData(hooksFactory);
    marketData.isClosed = true;
    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      provider,
      marketData
    );
    const batch = WithdrawalBatch.fromWithdrawalBatchData(
      market,
      makeWithdrawalBatchData(BatchStatus.Pending),
      true
    );
    const lender = makeAddress(30);
    const withdrawal = LenderWithdrawalStatus.fromWithdrawalBatchLenderStatus(market, batch, {
      ...makeWithdrawalBatchLenderStatus(lender),
      normalizedAmountWithdrawn: BigNumber.from(5)
    });

    expect(withdrawal.isConcluded).to.equal(true);
    expect(withdrawal.availableWithdrawalAmount.raw.toString()).to.equal("5");
    expect(withdrawal.isExecutable).to.equal(false);

    batch.applyLensUpdate(makeWithdrawalBatchData(BatchStatus.Expired), true);

    expect(withdrawal.isExecutable).to.equal(true);
  });

  it("keeps executed amounts and clamps paid and total lender shares independently", () => {
    const chainId = constantsModule.SupportedChainId.Sepolia;
    const market = Market.fromMarketDataV2(
      chainId,
      provider,
      makeFactoryBackedMarketData(
        constantsModule.getDeploymentAddress(chainId, "HooksFactoryStandard")
      )
    );
    const lender = makeAddress(30);
    const status = {
      __typename: "LenderWithdrawalStatus" as const,
      id: "claim",
      account: { __typename: "LenderAccount" as const, address: lender },
      requestsCount: 1,
      executionsCount: 1,
      totalNormalizedRequests: "10",
      scaledAmount: "25",
      normalizedAmountWithdrawn: "11",
      isCompleted: true
    };
    for (const [total, burned, expected] of [
      [40, 100, 0],
      [64, 60, 5]
    ] as const) {
      const batch = WithdrawalBatch.fromWithdrawalBatchData(
        market,
        {
          ...makeWithdrawalBatchData(),
          scaledAmountBurned: BigNumber.from(burned),
          normalizedTotalAmount: BigNumber.from(total)
        },
        true
      );
      const indexed = LenderWithdrawalStatus.fromSubgraphLenderWithdrawalStatus(
        market,
        batch,
        status
      );
      const live = LenderWithdrawalStatus.fromWithdrawalBatchLenderStatus(market, batch, {
        ...makeWithdrawalBatchLenderStatus(lender),
        normalizedAmountWithdrawn: BigNumber.from(11),
        normalizedAmountOwed: BigNumber.from(expected),
        availableWithdrawalAmount: BigNumber.from(0)
      });
      for (const claim of [indexed, live]) {
        expect(claim.availableWithdrawalAmount.raw).to.equal(0n);
        expect(claim.normalizedAmountWithdrawn.raw).to.equal(11n);
        expect(claim.normalizedAmountOwed.raw).to.equal(BigInt(expected));
      }
      expect(live.isCompleted).to.equal(burned === 100);
    }
    const empty = WithdrawalBatch.fromWithdrawalBatchData(
      market,
      {
        ...makeWithdrawalBatchData(),
        scaledTotalAmount: BigNumber.from(0),
        scaledAmountBurned: BigNumber.from(0),
        normalizedTotalAmount: BigNumber.from(0),
        normalizedAmountPaid: BigNumber.from(0)
      },
      true
    );
    const absent = LenderWithdrawalStatus.fromSubgraphLenderWithdrawalStatus(market, empty, {
      ...status,
      scaledAmount: "0",
      normalizedAmountWithdrawn: "0"
    });
    expect([
      absent.normalizedAmountOwed.raw,
      absent.availableWithdrawalAmount.raw,
      absent.normalizedUnpaidAmount.raw
    ]).to.deep.equal([0n, 0n, 0n]);
  });

  it("treats fully claimed future-expiry batches as completed after market closure", () => {
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactoryStandard"
    );
    const marketData = makeFactoryBackedMarketData(hooksFactory);
    marketData.isClosed = true;
    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      provider,
      marketData
    );
    const batch = WithdrawalBatch.fromWithdrawalBatchData(
      market,
      {
        ...makeWithdrawalBatchData(BatchStatus.Complete),
        expiry: Math.floor(Date.now() / 1000) + 3_600,
        scaledAmountBurned: BigNumber.from(100),
        normalizedAmountPaid: BigNumber.from(100),
        normalizedTotalAmount: BigNumber.from(100)
      },
      true
    );
    const lenderStatus = {
      ...makeWithdrawalBatchLenderStatus(makeAddress(31)),
      normalizedAmountWithdrawn: BigNumber.from(25),
      normalizedAmountOwed: BigNumber.from(0)
    };
    const withdrawal = LenderWithdrawalStatus.fromWithdrawalBatchLenderStatus(
      market,
      batch,
      lenderStatus
    );

    expect(batch.effectiveStatus).to.equal(BatchStatus.Complete);
    expect(withdrawal.isCompleted).to.equal(true);

    withdrawal.isCompleted = false;
    withdrawal.updateWith(lenderStatus);

    expect(withdrawal.isCompleted).to.equal(true);
  });

  it("preserves the explicit V2.5 Expired status on lens updates", () => {
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactoryStandard"
    );
    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      provider,
      makeFactoryBackedMarketData(hooksFactory)
    );
    const batch = WithdrawalBatch.fromWithdrawalBatchData(
      market,
      makeWithdrawalBatchData(BatchStatus.Pending),
      true
    );

    batch.applyLensUpdate(makeWithdrawalBatchData(BatchStatus.Expired), true);

    expect(batch.status).to.equal(BatchStatus.Expired);
    expect(batch.isPendingExpired).to.equal(true);
  });

  it("maps the legacy lens status value 1 to Unpaid rather than Expired", () => {
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactoryStandard"
    );
    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      provider,
      makeFactoryBackedMarketData(hooksFactory)
    );

    const batch = WithdrawalBatch.fromWithdrawalBatchData(
      market,
      makeWithdrawalBatchData(1 as BatchStatus)
    );

    expect(batch.status).to.equal(BatchStatus.Unpaid);
  });

  it("uses the latest lens for V2 withdrawal batch reads", async () => {
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactoryStandard"
    );
    const lensAddress = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "MarketLensV2_5"
    );
    const marketData = makeFactoryBackedMarketData(hooksFactory);
    const marketAddress = marketData.marketToken.token;
    const viemProvider = new FakeViemProvider((call) => {
      const decoded = decodeLensCall(marketLensV2_5Abi as Abi, call);

      expect(call.to).to.equal(lensAddress);
      expect(decoded.functionName).to.equal("getWithdrawalBatchData");
      expect((decoded.args as [string, number])[0].toLowerCase()).to.equal(marketAddress);
      expect((decoded.args as [string, number])[1]).to.equal(1_700_000_123);

      return encodeLensResult(
        marketLensV2_5Abi as Abi,
        "getWithdrawalBatchData",
        makeWithdrawalBatchData()
      );
    });

    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      viemProvider as unknown as providers.Provider,
      marketData
    );

    const batch = await WithdrawalBatch.getWithdrawalBatch(market, 1_700_000_123);

    expect(batch.market).to.equal(market);
    expect(batch.expiry).to.equal(1_700_000_123);
    expect(batch.status).to.equal(BatchStatus.Unpaid);
  });

  it("uses the latest lens for V2 lender withdrawal reads", async () => {
    const lender = makeAddress(30);
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactoryStandard"
    );
    const lensAddress = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "MarketLensV2_5"
    );
    const marketData = makeFactoryBackedMarketData(hooksFactory);
    const marketAddress = marketData.marketToken.token;
    const viemProvider = new FakeViemProvider((call) => {
      const decoded = decodeLensCall(marketLensV2_5Abi as Abi, call);

      expect(call.to).to.equal(lensAddress);
      expect(decoded.functionName).to.equal("getWithdrawalBatchDataWithLenderStatus");
      expect((decoded.args as [string, number, string])[0].toLowerCase()).to.equal(marketAddress);
      expect((decoded.args as [string, number, string])[1]).to.equal(1_700_000_123);
      expect((decoded.args as [string, number, string])[2].toLowerCase()).to.equal(lender);

      return encodeLensResult(marketLensV2_5Abi as Abi, "getWithdrawalBatchDataWithLenderStatus", {
        batch: makeWithdrawalBatchData(),
        lenderStatus: makeWithdrawalBatchLenderStatus(lender)
      });
    });

    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      viemProvider as unknown as providers.Provider,
      marketData
    );

    const withdrawal = await LenderWithdrawalStatus.getWithdrawalForLender(
      market,
      1_700_000_123,
      lender
    );

    expect(withdrawal.market).to.equal(market);
    expect(withdrawal.lender).to.equal(lender);
    expect(withdrawal.normalizedAmountOwed.raw.toString()).to.equal("15");
  });
});
