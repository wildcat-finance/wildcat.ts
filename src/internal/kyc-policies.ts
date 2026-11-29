import { decodeFunctionResult, encodeFunctionData, getAddress, zeroAddress } from "viem";
import { kycRoleProviderFactoryAbi } from "../abi";
import { Deployments, type SupportedChainId } from "../config";
import type { AnyHooksInstanceDataStructOutput, RoleProviderDataStructOutput } from "../lens-types";
import type { SignerOrProvider } from "../types";
import { getViemPublicClientFromEthers } from "./ethers-viem";

/** the lens returns attached addresses. the canonical factory identifies its policies. */
export const identifyKycPolicyProviders = async (
  chainId: SupportedChainId,
  provider: SignerOrProvider,
  instances: readonly AnyHooksInstanceDataStructOutput[]
): Promise<void> => {
  const deployments = Deployments[chainId];
  const factory = deployments?.KYCRoleProviderFactory;
  if (!factory) return;
  const known = [zeroAddress, deployments.KYCRoleProvider, deployments.OpenAccessRoleProvider]
    .filter((address): address is string => !!address)
    .map((address) => address.toLowerCase());
  const candidates = new Map<string, RoleProviderDataStructOutput[]>();
  for (const instance of instances) {
    for (const entry of instance.pullProviders) {
      const address = entry.providerAddress.toLowerCase();
      if (known.includes(address) || ("isManaged" in entry && entry.isManaged)) continue;
      const entries = candidates.get(address) ?? [];
      entries.push(entry);
      candidates.set(address, entries);
    }
  }
  if (!candidates.size) return;
  const client = getViemPublicClientFromEthers(provider);
  const to = getAddress(factory);
  const method = { abi: kycRoleProviderFactoryAbi, functionName: "isRoleProvider" } as const;
  await Promise.all(
    Array.from(candidates, async ([address, entries]) => {
      const { data } = await client.call({
        to,
        data: encodeFunctionData({ ...method, args: [getAddress(address)] })
      });
      // a read pinned before the factory deployed returns empty bytes.
      const isKycPolicy = data && data !== "0x" ? decodeFunctionResult({ ...method, data }) : false;
      for (const entry of entries) entry.isKycPolicy = isKycPolicy;
    })
  );
};
