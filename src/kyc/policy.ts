import {
  encodeAbiParameters,
  getAddress,
  keccak256,
  parseAbiParameters,
  type Address,
  type Hex
} from "viem";

export const KycBanks = { core: 0, countries: 1 } as const;

/** BankUpdated event source IDs, independent of the flags stored in each bank. */
export const KycSources = { wildcat: 1, soma: 2, redstone: 3 } as const;

export const KycMasks = {
  blacklisted: 1n << 0n,
  locked: 1n << 1n,
  paused: 1n << 2n,
  unknownRestriction: 1n << 3n,
  allRestrictions: 0xffff_ffffn,
  verified: 1n << 32n,
  retail: 1n << 33n,
  accredited: 1n << 34n,
  institutional: 1n << 35n,
  countryUS: 1n << 64n,
  countryNonUS: 1n << 65n,
  sourceSoma: 1n << 128n,
  sourceWildcat: 1n << 129n,
  sanctioned: 1n << 160n
} as const;

export type KycBankPolicy = { bank: number; requiredMask: bigint; forbiddenMask: bigint };
export type KycBankReplacement = {
  account: Address;
  bank: number;
  flags: bigint;
  sourceId: number;
};
export type KycBankUpdate = {
  account: Address;
  bank: number;
  setMask: bigint;
  clearMask: bigint;
  sourceId: number;
};
export type KycBitExpiry = { account: Address; bank: number; bit: number; expiresAt: number };
export type KycClosedMarketClaim = { hooksInstance: Address; marketIndex: bigint };
export type KycPolicyAttachment = {
  hooksFactory: Address;
  provider: Address;
  targetApprovedMarketCount: number;
  closedMarketsToReclaim?: readonly KycClosedMarketClaim[];
};

const policyParameters = parseAbiParameters(
  "(uint16 bank, uint256 requiredMask, uint256 forbiddenMask)[] policies"
);
const attachmentParameters = parseAbiParameters(
  "(address hooksFactory, address provider, uint32 targetApprovedMarketCount, (address hooksInstance, uint256 marketIndex)[] closedMarketsToReclaim) inputs"
);

/** the factory keys each policy by its ordered bank masks. the display name is independent. */
export const getKycPolicyHash = (policies: readonly KycBankPolicy[]): Hex =>
  keccak256(encodeAbiParameters(policyParameters, [policies]));

export const encodeKycPolicyAttachment = (inputs: KycPolicyAttachment): Hex =>
  encodeAbiParameters(attachmentParameters, [
    {
      hooksFactory: getAddress(inputs.hooksFactory),
      provider: getAddress(inputs.provider),
      targetApprovedMarketCount: inputs.targetApprovedMarketCount,
      closedMarketsToReclaim: (inputs.closedMarketsToReclaim ?? []).map((claim) => ({
        hooksInstance: getAddress(claim.hooksInstance),
        marketIndex: claim.marketIndex
      }))
    }
  ]);
