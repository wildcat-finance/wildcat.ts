import { ApolloClient, NormalizedCacheObject } from "@apollo/client";
import { utils } from "ethers";
import {
  normalizeAnalyticsMetadata,
  normalizeAnalyticsPageRequest,
  toAnalyticsPage
} from "../analytics/pagination";
import { AnalyticsPage, AnalyticsPageRequest, AnalyticsQueryMetadata } from "../analytics/types";
import { getDeploymentAddress, SupportedChainId } from "../constants";
import {
  GetKycAccountBankDocument,
  GetKycHooksEntitlementDocument,
  GetKycPolicyBanksDocument,
  GetKycPolicyCatalogDocument,
  SubgraphBlock_Height,
  SubgraphGetKycAccountBankQuery,
  SubgraphGetKycAccountBankQueryVariables,
  SubgraphGetKycHooksEntitlementQuery,
  SubgraphGetKycHooksEntitlementQueryVariables,
  SubgraphGetKycPolicyBanksQuery,
  SubgraphGetKycPolicyBanksQueryVariables,
  SubgraphGetKycPolicyCatalogQuery,
  SubgraphGetKycPolicyCatalogQueryVariables,
  SubgraphKycSnapshotFragment
} from "../gql/graphql";
import { assertMatchingAddress } from "../internal/read-identity";
import { assert } from "../utils/assert";
import { getKycPolicyHash, KycBankPolicy, KycBanks } from "./policy";

type Client = ApolloClient<NormalizedCacheObject>;
type Snapshot = { chainId: SupportedChainId; block?: SubgraphBlock_Height };

// Both Plasma deployments have identical addresses. Check the creation block as well.
// v2-protocol Lender_Registry, deployments/<network>/kyc-v2.json
const factoryBlocks: Partial<Record<SupportedChainId, number>> = {
  [SupportedChainId.Mainnet]: 26638503,
  [SupportedChainId.Sepolia]: 12345449,
  [SupportedChainId.PlasmaMainnet]: 40393635,
  [SupportedChainId.PlasmaTestnet]: 41531014
};

const deploymentFor = (chainId: SupportedChainId) => {
  const factoryBlock = factoryBlocks[chainId];
  assert(factoryBlock !== undefined, `No KYC deployment on chain ${chainId}`);
  return {
    chainId,
    factoryBlock,
    factory: getDeploymentAddress(chainId, "KYCRoleProviderFactory").toLowerCase(),
    registry: getDeploymentAddress(chainId, "KYCRegistry").toLowerCase()
  };
};

const snapshot = (
  data: SubgraphKycSnapshotFragment,
  target: ReturnType<typeof deploymentFor>,
  block?: SubgraphBlock_Height
): AnalyticsQueryMetadata => {
  const meta = normalizeAnalyticsMetadata(data._meta);
  assert(!meta.hasIndexingErrors, "KYC subgraph has indexing errors");
  if (block?.number != null) {
    assert(meta.blockNumber === block.number, "KYC snapshot block mismatch");
  }
  assert(
    meta.blockNumber >= target.factoryBlock,
    `Chain ${target.chainId} indexed at block ${meta.blockNumber}, KYC factory deployed at block ${target.factoryBlock}`
  );
  assert(data.roleProviderFactories.length === 1, "Expected one indexed KYC deployment target");
  const [factory] = data.roleProviderFactories;
  assertMatchingAddress(factory.id, target.factory, "KYC factory");
  assertMatchingAddress(factory.registry.id, target.registry, "KYC registry");
  assert(
    factory.registry.deploymentTarget && factory.deployedAtBlock === String(target.factoryBlock),
    "KYC deployment mismatch"
  );
  return meta;
};

const addressId = (address: string): string => utils.getAddress(address).toLowerCase();

export type IndexedKycPolicy = SubgraphGetKycPolicyCatalogQuery["roleProviderInstances"][number];

/** Policies deployed by the configured factory, including disabled policies. */
export async function getKycPolicyCatalogPage(
  client: Client,
  { chainId, ...request }: AnalyticsPageRequest & { chainId: SupportedChainId }
): Promise<AnalyticsPage<IndexedKycPolicy>> {
  const target = deploymentFor(chainId);
  const { first, afterId, block } = normalizeAnalyticsPageRequest(request);
  const { data } = await client.query<
    SubgraphGetKycPolicyCatalogQuery,
    SubgraphGetKycPolicyCatalogQueryVariables
  >({
    query: GetKycPolicyCatalogDocument,
    variables: { factory: target.factory, first, afterId, block },
    fetchPolicy: "no-cache",
    errorPolicy: "none"
  });
  snapshot(data, target, block);
  let previous = afterId;
  for (const row of data.roleProviderInstances) {
    assertMatchingAddress(row.deploymentFactory?.id, target.factory, "KYC policy factory");
    assertMatchingAddress(row.id, row.address, "KYC policy");
    assert(row.id > previous, "KYC policy IDs must advance");
    previous = row.id;
  }
  return toAnalyticsPage(data.roleProviderInstances, first, data._meta);
}

/** Read an explicit provider, including an older attachment. Verify the complete ordered policy. */
export async function getIndexedKycPolicyBanks(
  client: Client,
  { chainId, provider, block }: Snapshot & { provider: string }
): Promise<{ indexedAt: AnalyticsQueryMetadata; factory: string; policies: KycBankPolicy[] }> {
  const target = deploymentFor(chainId);
  const id = addressId(provider);
  const policies: KycBankPolicy[] = [];
  const first = 1000;
  let indexedAt: AnalyticsQueryMetadata | undefined;
  let policy: SubgraphGetKycPolicyBanksQuery["kycbankPolicies"][number]["provider"] | undefined;
  for (;;) {
    const { data } = await client.query<
      SubgraphGetKycPolicyBanksQuery,
      SubgraphGetKycPolicyBanksQueryVariables
    >({
      query: GetKycPolicyBanksDocument,
      variables: { provider: id, first, skip: policies.length, block },
      fetchPolicy: "no-cache",
      errorPolicy: "none"
    });
    const page = snapshot(data, target, block);
    indexedAt ??= page;
    block = { number: indexedAt.blockNumber };
    for (const row of data.kycbankPolicies) {
      assertMatchingAddress(row.provider.id, id, "KYC policy provider");
      policy ??= row.provider;
      assert(
        policy.policyHash === row.provider.policyHash &&
          policy.deploymentFactory?.id === row.provider.deploymentFactory?.id,
        "KYC policy changed during pagination"
      );
      assert(
        row.bank > (policies[policies.length - 1]?.bank ?? -1) && row.bank <= 65535,
        "KYC policy banks must advance in uint16 order"
      );
      policies.push({
        bank: row.bank,
        requiredMask: BigInt(row.requiredMask),
        forbiddenMask: BigInt(row.forbiddenMask)
      });
    }
    if (data.kycbankPolicies.length < first) break;
  }
  assert(policy?.deploymentFactory != null, "KYC policy is missing from the index");
  assert(getKycPolicyHash(policies) === policy.policyHash, "Indexed KYC policy hash mismatch");
  return { indexedAt, factory: policy.deploymentFactory.id, policies };
}

type Account = NonNullable<SubgraphGetKycAccountBankQuery["kycaccount"]>;
type Bank = NonNullable<SubgraphGetKycAccountBankQuery["kycflagBank"]>;

export type IndexedKycAccountBank = {
  indexedAt: AnalyticsQueryMetadata;
  account?: Account;
  bank?: Omit<Bank, "flags" | "expiringMask"> & { flags: bigint; expiringMask: bigint };
};

/** Raw stored flags and expiries. Registration alone does not establish verification. */
export async function getIndexedKycAccountBank(
  client: Client,
  { chainId, account, bank = KycBanks.core, block }: Snapshot & { account: string; bank?: number }
): Promise<IndexedKycAccountBank> {
  assert(Number.isInteger(bank) && bank >= 0 && bank <= 65535, "Invalid KYC bank");
  const target = deploymentFor(chainId);
  const wallet = addressId(account);
  const accountId = target.registry + "-" + wallet;
  const bankId = accountId + "-" + bank;
  const { data } = await client.query<
    SubgraphGetKycAccountBankQuery,
    SubgraphGetKycAccountBankQueryVariables
  >({
    query: GetKycAccountBankDocument,
    variables: { account: accountId, bank: bankId, block },
    fetchPolicy: "no-cache",
    errorPolicy: "none"
  });
  const indexedAt = snapshot(data, target, block);
  const { kycaccount: lender, kycflagBank: row } = data;
  if (lender) {
    assert(lender.id === accountId, "KYC account ID mismatch");
    assertMatchingAddress(lender.account, wallet, "KYC account");
  }
  if (row) {
    assert(lender != null && row.id === bankId && row.bank === bank, "KYC bank mismatch");
  }
  return {
    indexedAt,
    account: lender ?? undefined,
    bank: row
      ? { ...row, flags: BigInt(row.flags), expiringMask: BigInt(row.expiringMask) }
      : undefined
  };
}

export type IndexedKycHooksEntitlement = {
  indexedAt: AnalyticsQueryMetadata;
  allowance?: NonNullable<SubgraphGetKycHooksEntitlementQuery["kycborrowerAllowance"]>;
  authorization?: NonNullable<SubgraphGetKycHooksEntitlementQuery["kychooksAuthorization"]>;
};

/** Read the borrower's allowance and hooks authorization together at one indexed block. */
export async function getIndexedKycHooksEntitlement(
  client: Client,
  { chainId, borrower, hooks, block }: Snapshot & { borrower: string; hooks: string }
): Promise<IndexedKycHooksEntitlement> {
  const target = deploymentFor(chainId);
  const wallet = addressId(borrower);
  const instance = addressId(hooks);
  const borrowerId = target.factory + "-" + wallet;
  const hooksId = target.factory + "-" + instance;
  const { data } = await client.query<
    SubgraphGetKycHooksEntitlementQuery,
    SubgraphGetKycHooksEntitlementQueryVariables
  >({
    query: GetKycHooksEntitlementDocument,
    variables: { borrower: borrowerId, hooks: hooksId, block },
    fetchPolicy: "no-cache",
    errorPolicy: "none"
  });
  const indexedAt = snapshot(data, target, block);
  const { kycborrowerAllowance: allowance, kychooksAuthorization: authorization } = data;
  if (allowance) {
    assert(allowance.id === borrowerId, "KYC allowance ID mismatch");
    assertMatchingAddress(allowance.borrower, wallet, "KYC borrower");
  }
  if (authorization) {
    assert(allowance != null && authorization.id === hooksId, "KYC authorization mismatch");
    assertMatchingAddress(authorization.hooksInstance, instance, "KYC hooks");
    assertMatchingAddress(authorization.borrower.borrower, wallet, "KYC hooks borrower");
  }
  return {
    indexedAt,
    allowance: allowance ?? undefined,
    authorization: authorization ?? undefined
  };
}
