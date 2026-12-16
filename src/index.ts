import { MarketAccount } from "./account";
import { Token } from "./token";
import { Market } from "./market";
import { TokenFactory } from "./mockerc20factory";
import { WithdrawalBatch } from "./withdrawal-batch";
import { LenderWithdrawalStatus } from "./withdrawal-status";
import { MarketController } from "./controller";

export * from "./account";
export * from "./access";
export * from "./analytics";
export * from "./abi";
export * from "./collateral";
export * from "./constants";
export * from "./controller";
export * from "./market";
export * from "./market-default";
export * from "./mockerc20factory";
export * from "./periodic-settlement";
export * from "./token";
export * from "./types";
export * from "./withdrawal-batch";
export * from "./withdrawal-status";
export * from "./utils";
export * as typechain from "./typechain";
export * from "./gql";
export * from "./kyc";
export * from "./indexed-pagination";
export * from "./wrapper";

export const { getMarket, getMarkets, getAllMarkets, getMarketsCount, getPaginatedMarkets } =
  Market;

export const { getWithdrawalBatch } = WithdrawalBatch;

export const { getWithdrawalForLender } = LenderWithdrawalStatus;

export const {
  getMarketAccount,
  getMarketAccountsForLender,
  refreshLenderAccountState,
  getAllMarketAccountsForLender,
  getPaginatedMarketAccounts
} = MarketAccount;

export const { getTokenData, getTokensData } = Token;

export const { deployToken, populateDeployToken, getNextTokenAddress } = TokenFactory;

export const { getController } = MarketController;
