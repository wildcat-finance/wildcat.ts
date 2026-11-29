import { borrowerIdentityRegistryAbi, wildcatMarketV2Abi, wildcatMarketV2_5Abi } from "../abi";
import { PartialTransaction } from "../types";
import { prepareTransaction } from "../utils";

export const prepareRequestMarketBorrowerTransfer = (
  market: string,
  newBorrower: string
): PartialTransaction =>
  prepareTransaction({
    to: market,
    abi: wildcatMarketV2Abi,
    functionName: "requestBorrowerTransfer",
    args: [newBorrower]
  });

export const prepareCancelMarketBorrowerTransfer = (market: string): PartialTransaction =>
  prepareTransaction({
    to: market,
    abi: wildcatMarketV2Abi,
    functionName: "cancelBorrowerTransfer"
  });

export const prepareAcceptMarketBorrowerTransfer = (market: string): PartialTransaction =>
  prepareTransaction({
    to: market,
    abi: wildcatMarketV2Abi,
    functionName: "acceptBorrowerTransfer"
  });

export type BorrowerTransferLimits = {
  maxAnnualInterestBips: number;
  maxNetDebt: bigint;
  maxTotalDebts: bigint;
};

/** accept a v2.5.10 market within the incoming borrower's APR and underlying debt limits. */
export const prepareAcceptMarketBorrowerTransferWithLimits = (
  market: string,
  limits: BorrowerTransferLimits
): PartialTransaction =>
  prepareTransaction({
    to: market,
    abi: wildcatMarketV2_5Abi,
    functionName: "acceptBorrowerTransferWithLimits",
    args: [limits.maxAnnualInterestBips, limits.maxNetDebt, limits.maxTotalDebts]
  });

export const prepareRequestBorrowerAccountPrincipalTransfer = (
  registry: string,
  account: string,
  newPrincipal: string
): PartialTransaction =>
  prepareTransaction({
    to: registry,
    abi: borrowerIdentityRegistryAbi,
    functionName: "requestBorrowerAccountPrincipalTransfer",
    args: [account, newPrincipal]
  });

export const prepareCancelBorrowerAccountPrincipalTransfer = (
  registry: string,
  account: string
): PartialTransaction =>
  prepareTransaction({
    to: registry,
    abi: borrowerIdentityRegistryAbi,
    functionName: "cancelBorrowerAccountPrincipalTransfer",
    args: [account]
  });

export const prepareAcceptBorrowerAccountPrincipalTransfer = (
  registry: string,
  account: string
): PartialTransaction =>
  prepareTransaction({
    to: registry,
    abi: borrowerIdentityRegistryAbi,
    functionName: "acceptBorrowerAccountPrincipalTransfer",
    args: [account]
  });
