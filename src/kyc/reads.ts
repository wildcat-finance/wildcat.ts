import { getAddress, zeroAddress } from "viem";
import { kycRegistryAbi, kycRoleProviderV2Abi, kycRoleProviderFactoryAbi } from "../abi";
import { getViemPublicClientFromEthers } from "../internal/ethers-viem";
import type { SignerOrProvider } from "../types";
import { getKycPolicyHash, type KycBankPolicy } from "./policy";

/** reuse the canonical policy if these masks have already been deployed. */
export const findKycPolicyProvider = async (
  provider: SignerOrProvider,
  factory: string,
  policies: readonly KycBankPolicy[]
) => {
  const address = await getViemPublicClientFromEthers(provider).readContract({
    address: getAddress(factory),
    abi: kycRoleProviderFactoryAbi,
    functionName: "policyProvider",
    args: [getKycPolicyHash(policies)]
  });
  return address === zeroAddress ? undefined : address;
};

export const getKycPolicyBanks = (provider: SignerOrProvider, policy: string) =>
  getViemPublicClientFromEthers(provider).readContract({
    address: getAddress(policy),
    abi: kycRoleProviderV2Abi,
    functionName: "policies"
  });

export const meetsKycPolicy = (provider: SignerOrProvider, policy: string, account: string) =>
  getViemPublicClientFromEthers(provider).readContract({
    address: getAddress(policy),
    abi: kycRoleProviderV2Abi,
    functionName: "meetsPolicy",
    args: [getAddress(account)]
  });

/** query as the hooks instance so its slot authorization is part of the result. */
export const getKycPolicyCredential = (
  provider: SignerOrProvider,
  policy: string,
  hooks: string,
  account: string
) =>
  getViemPublicClientFromEthers(provider).readContract({
    account: getAddress(hooks),
    address: getAddress(policy),
    abi: kycRoleProviderV2Abi,
    functionName: "getCredential",
    args: [getAddress(account)]
  });

export const getKycLenderBank = async (
  provider: SignerOrProvider,
  registry: string,
  account: string,
  bank: number
) => {
  const client = getViemPublicClientFromEthers(provider);
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });
  const contract = { address: getAddress(registry), abi: kycRegistryAbi, blockNumber } as const;
  const wallet = getAddress(account);
  const [registered, flags, expiringMask] = await Promise.all([
    client.readContract({ ...contract, functionName: "isRegistered", args: [wallet] }),
    client.readContract({ ...contract, functionName: "getFlags", args: [wallet, bank] }),
    client.readContract({ ...contract, functionName: "getExpiringMask", args: [wallet, bank] })
  ]);
  const bits: number[] = [];
  for (let bit = 0, mask = expiringMask; mask !== 0n; bit++, mask >>= 1n) {
    if (mask & 1n) bits.push(bit);
  }
  const expiries = await Promise.all(
    bits.map(async (bit) => ({
      bit,
      expiresAt: await client.readContract({
        ...contract,
        functionName: "getBitExpiry",
        args: [wallet, bank, bit]
      })
    }))
  );
  return { blockNumber, registered, flags, expiringMask, expiries };
};

export const getKycBorrowerAllowance = async (
  provider: SignerOrProvider,
  factory: string,
  borrower: string
) => {
  const client = getViemPublicClientFromEthers(provider);
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });
  const contract = {
    address: getAddress(factory),
    abi: kycRoleProviderFactoryAbi,
    blockNumber
  } as const;
  const wallet = getAddress(borrower);
  const [allowance, usedSlots] = await Promise.all([
    client.readContract({ ...contract, functionName: "borrowerAllowance", args: [wallet] }),
    client.readContract({ ...contract, functionName: "usedSlots", args: [wallet] })
  ]);
  return { blockNumber, allowance, usedSlots };
};

export const getKycHooksAuthorization = async (
  provider: SignerOrProvider,
  factory: string,
  hooks: string
) => {
  const client = getViemPublicClientFromEthers(provider);
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });
  const contract = {
    address: getAddress(factory),
    abi: kycRoleProviderFactoryAbi,
    blockNumber
  } as const;
  const instance = getAddress(hooks);
  const [authorization, overage] = await Promise.all([
    client.readContract({ ...contract, functionName: "getHooksAuthorization", args: [instance] }),
    client.readContract({ ...contract, functionName: "getHooksOverage", args: [instance] })
  ]);
  return {
    ...authorization,
    blockNumber,
    overage,
    authorized: authorization.approvedMarketCount > authorization.reclaimedMarketCount
  };
};
