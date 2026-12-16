import { decodeFunctionResult, encodeFunctionData, getAddress, zeroAddress } from "viem";
import { kycRoleProviderFactoryAbi } from "../abi";
import { Deployments, SupportedChainId } from "../config";
import type { AnyHooksInstanceDataStructOutput, RoleProviderDataStructOutput } from "../lens-types";
import type { SignerOrProvider } from "../types";
import { getViemPublicClientFromEthers } from "./ethers-viem";

// Existing Sepolia hooks can still carry policies issued by the previous factory.
const previousSepoliaFactory = "0xA658f9c41a93BE2B2e75C0C759c6ee42777515E8";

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
  const factories =
    chainId === SupportedChainId.Sepolia ? [factory, previousSepoliaFactory] : [factory];
  const method = { abi: kycRoleProviderFactoryAbi, functionName: "isRoleProvider" } as const;
  await Promise.all(
    Array.from(candidates, async ([address, entries]) => {
      const calldata = encodeFunctionData({ ...method, args: [getAddress(address)] });
      let isKycPolicy = false;
      for (const factory of factories) {
        const { data } = await client.call({ to: getAddress(factory), data: calldata });
        // A pinned read before the factory deployed returns empty bytes.
        if (data && data !== "0x" && decodeFunctionResult({ ...method, data })) {
          isKycPolicy = true;
          break;
        }
      }
      for (const entry of entries) entry.isKycPolicy = isKycPolicy;
    })
  );
};
