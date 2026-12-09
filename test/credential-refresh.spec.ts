import { expect } from "chai";
import { BigNumber, providers } from "ethers";
import * as constantsModule from "../src/constants";
import { Market } from "../src/market";
import { DepositStatus, MarketAccount, QueueWithdrawalStatus } from "../src/account";
import { BasicLenderData } from "../src/gql/getActiveLendersByMarket";
import { MarketDataV2StructOutput } from "../src/typechain";

const provider = new providers.JsonRpcProvider();
const NullProviderIndex = BigNumber.from(2).pow(24).sub(1).toNumber();

const makeAddress = (suffix: number): string => {
  return `0x${suffix.toString(16).padStart(40, "0")}`;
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
  useOnSetProtocolFeeBips: false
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
      allowTermReduction: false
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

const makeLenderAccountData = (lender: string) => ({
  lender,
  scaledBalance: BigNumber.from(25),
  normalizedBalance: BigNumber.from(50),
  underlyingBalance: BigNumber.from(75),
  underlyingApproval: BigNumber.from(100),
  isBlockedFromDeposits: false,
  lastProvider: {
    providerAddress: makeAddress(20),
    pullProviderIndex: 0,
    pushProviderIndex: NullProviderIndex,
    timeToLive: 3_600
  },
  canRefresh: true,
  lastApprovalTimestamp: 1_700_000_000,
  isKnownLender: true
});

describe("Live refreshable credentials", () => {
  it("expires a cached 60-second pull credential without another lens read", () => {
    const chainId = constantsModule.SupportedChainId.Sepolia;
    const marketData = makeFactoryBackedMarketData(
      constantsModule.getDeploymentAddress(chainId, "HooksFactory")
    );
    marketData.hooksConfig.flags.useOnDeposit = true;
    marketData.hooksConfig.flags.useOnQueueWithdrawal = true;
    marketData.hooksConfig.depositRequiresAccess = true;
    const market = Market.fromMarketDataV2(chainId, provider, marketData);
    const lender = makeLenderAccountData(makeAddress(44));
    lender.lastProvider.timeToLive = 60;
    lender.isKnownLender = false;

    const originalNow = Date.now;
    let elapsed = 59;
    Date.now = () => (lender.lastApprovalTimestamp + elapsed) * 1000;
    try {
      const account = MarketAccount.fromLenderAccountData(market, lender);
      const basicLender = new BasicLenderData({
        market,
        address: lender.lender,
        scaledBalance: lender.scaledBalance,
        addedTimestamp: lender.lastApprovalTimestamp
      });
      basicLender.updateWith(lender);
      const deposit = market.underlyingToken.getAmount(1);
      const withdrawal = market.marketToken.getAmount(1);

      expect(account.previewDeposit(deposit).status).to.equal(DepositStatus.Ready);
      expect(account.previewQueueWithdrawal(withdrawal).status).to.equal(
        QueueWithdrawalStatus.Ready
      );
      expect(basicLender.canDeposit).to.equal(true);
      expect(basicLender.canWithdraw).to.equal(true);

      elapsed = 60;
      expect(account.hasValidCredential).to.equal(true);
      elapsed = 61;
      expect(account.previewDeposit(deposit).status).to.equal(DepositStatus.RequiresAccess);
      expect(account.previewQueueWithdrawal(withdrawal).status).to.equal(
        QueueWithdrawalStatus.RequiresAccess
      );
      expect(basicLender.canDeposit).to.equal(false);
      expect(basicLender.canWithdraw).to.equal(false);
    } finally {
      Date.now = originalNow;
    }
  });

  it("accepts live refreshable zero-TTL credentials without trusting indexed refresh flags", () => {
    const account = makeAddress(44);
    const hooksFactory = constantsModule.getDeploymentAddress(
      constantsModule.SupportedChainId.Sepolia,
      "HooksFactory"
    );
    const marketData = makeFactoryBackedMarketData(hooksFactory);
    marketData.hooksConfig.flags.useOnDeposit = true;
    marketData.hooksConfig.depositRequiresAccess = true;
    const market = Market.fromMarketDataV2(
      constantsModule.SupportedChainId.Sepolia,
      provider,
      marketData
    );

    const lenderData = {
      ...makeLenderAccountData(account),
      lastProvider: {
        ...makeLenderAccountData(account).lastProvider,
        timeToLive: 0
      },
      lastApprovalTimestamp: Math.floor(Date.now() / 1000) - 1,
      isKnownLender: false
    };
    const credential = {
      canRefresh: true,
      isBlockedFromDeposits: false,
      lastApprovalTimestamp: lenderData.lastApprovalTimestamp,
      lastProvider: {
        providerAddress: lenderData.lastProvider.providerAddress,
        timeToLive: 0,
        isPullProvider: true,
        pullProviderIndex: 0,
        isPushProvider: false,
        pushProviderIndex: NullProviderIndex,
        isApproved: true
      }
    };
    const marketAccount = MarketAccount.fromMarketDataOnly(market, account, false, {
      credential,
      isKnownLender: false
    });
    const directlyHydratedAccount = MarketAccount.fromLenderAccountData(market, lenderData);
    const basicLender = new BasicLenderData({
      market,
      address: account,
      scaledBalance: lenderData.scaledBalance,
      addedTimestamp: lenderData.lastApprovalTimestamp,
      credential
    });

    expect(marketAccount.stateSource).to.equal("indexed");
    expect(marketAccount.hasValidCredential).to.equal(false);
    expect(marketAccount.depositAvailability).to.equal(DepositStatus.RequiresAccess);
    expect(basicLender.hasValidCredential).to.equal(false);
    expect(basicLender.canDeposit).to.equal(false);
    expect(directlyHydratedAccount.stateSource).to.equal("live");
    expect(directlyHydratedAccount.hasValidCredential).to.equal(true);
    expect(directlyHydratedAccount.depositAvailability).to.equal(DepositStatus.Ready);

    marketAccount.updateWith(lenderData);
    basicLender.updateWith(lenderData);

    expect(marketAccount.stateSource).to.equal("live");
    expect(marketAccount.hasValidCredential).to.equal(true);
    expect(marketAccount.depositAvailability).to.equal(DepositStatus.Ready);
    expect(basicLender.hasValidCredential).to.equal(true);
    expect(basicLender.canDeposit).to.equal(true);

    const nonRefreshableData = { ...lenderData, canRefresh: false };
    marketAccount.updateWith(nonRefreshableData);
    basicLender.updateWith(nonRefreshableData);

    expect(marketAccount.hasValidCredential).to.equal(false);
    expect(marketAccount.depositAvailability).to.equal(DepositStatus.RequiresAccess);
    expect(basicLender.hasValidCredential).to.equal(false);
    expect(basicLender.canDeposit).to.equal(false);

    const blockedData = { ...lenderData, isBlockedFromDeposits: true };
    marketAccount.updateWith(blockedData);
    basicLender.updateWith(blockedData);

    expect(marketAccount.hasValidCredential).to.equal(true);
    expect(marketAccount.depositAvailability).to.equal(DepositStatus.Blocked);
    expect(basicLender.hasValidCredential).to.equal(true);
    expect(basicLender.canDeposit).to.equal(false);
  });
});
