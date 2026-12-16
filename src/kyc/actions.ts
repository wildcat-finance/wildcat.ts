import { iOpenTermHooksAbi, kycRegistryAbi, kycRoleProviderFactoryAbi } from "../abi";
import type { PreparedTransaction } from "../types";
import { prepareTransaction } from "../utils/viem-encoding";
import {
  encodeKycPolicyAttachment,
  type KycBankPolicy,
  type KycBankReplacement,
  type KycBankUpdate,
  type KycBitExpiry,
  type KycClosedMarketClaim,
  type KycPolicyAttachment
} from "./policy";

export const prepareRegisterKycLender = (registry: string): PreparedTransaction =>
  prepareTransaction({ to: registry, abi: kycRegistryAbi, functionName: "register" });

export const prepareSetKycKeeper = (
  registry: string,
  keeper: string,
  allowed: boolean
): PreparedTransaction =>
  prepareTransaction({
    to: registry,
    abi: kycRegistryAbi,
    functionName: "setKeeper",
    args: [keeper, allowed]
  });

/** the registry applies replacements, masked updates, then inclusive bit expiries in one transaction. */
export const prepareSyncKycFlags = (
  registry: string,
  {
    replacements = [],
    updates = [],
    expiries = []
  }: {
    replacements?: readonly KycBankReplacement[];
    updates?: readonly KycBankUpdate[];
    expiries?: readonly KycBitExpiry[];
  }
): PreparedTransaction =>
  prepareTransaction({
    to: registry,
    abi: kycRegistryAbi,
    functionName: "syncFlags",
    args: [replacements, updates, expiries]
  });

export const prepareDeployKycPolicy = (
  factory: string,
  name: string,
  policies: readonly KycBankPolicy[]
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "deployRoleProvider",
    args: [name, policies]
  });

export const prepareSetKycBorrowerAllowance = (
  factory: string,
  borrower: string,
  allowance: number
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "setBorrowerAllowance",
    args: [borrower, allowance]
  });

export const prepareSetKycHooksFactory = (
  factory: string,
  hooksFactory: string,
  allowed: boolean
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "setHooksFactory",
    args: [hooksFactory, allowed]
  });

export const prepareSetKycProviderAttachmentEnabled = (
  factory: string,
  policy: string,
  enabled: boolean
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "setProviderAttachmentEnabled",
    args: [policy, enabled]
  });

export const prepareSetKycSlotReclamationEnabled = (
  factory: string,
  enabled: boolean
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "setSlotReclamationEnabled",
    args: [enabled]
  });

/** attach an existing policy and authorize the deployed hooks instance in the same call. */
export const prepareAttachKycPolicy = (
  hooks: string,
  policyFactory: string,
  inputs: KycPolicyAttachment,
  timeToLive = 0
): PreparedTransaction =>
  prepareTransaction({
    to: hooks,
    abi: iOpenTermHooksAbi,
    functionName: "createRoleProvider",
    args: [policyFactory, timeToLive, encodeKycPolicyAttachment(inputs)]
  });

export const prepareAuthorizeKycHooks = (
  factory: string,
  hooksFactory: string,
  hooks: string,
  targetApprovedMarketCount: number,
  closedMarketsToReclaim: readonly KycClosedMarketClaim[] = []
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "authorizeHooks",
    args: [hooksFactory, hooks, targetApprovedMarketCount, closedMarketsToReclaim]
  });

export const prepareReduceKycUnusedSlots = (
  factory: string,
  hooks: string,
  newApprovedMarketCount: number
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "reduceUnusedSlots",
    args: [hooks, newApprovedMarketCount]
  });

export const prepareMigrateKycHooksBorrower = (
  factory: string,
  hooks: string
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "migrateHooksBorrower",
    args: [hooks]
  });

export const prepareReclaimKycClosedMarkets = (
  factory: string,
  claims: readonly KycClosedMarketClaim[]
): PreparedTransaction =>
  prepareTransaction({
    to: factory,
    abi: kycRoleProviderFactoryAbi,
    functionName: "reclaimClosedMarkets",
    args: [claims]
  });
