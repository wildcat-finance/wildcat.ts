import { ApolloClient, NormalizedCacheObject } from "@apollo/client";
import { getAddress } from "viem";
import { normalizeIndexedPageRequest, toIndexedPage } from "../analytics/pagination";
import { IndexedPage, IndexedPageRequest, IndexedQueryMetadata } from "../analytics/types";
import { normalizeIndexedQueryMetadata } from "../analytics/normalizers";
import {
  getDeploymentAddress,
  getSubgraphClientChainId,
  getSubgraphClientSchemaFamily,
  SupportedChainId
} from "../config";
import type { SubgraphBlock_Height } from "../gql/graphql";
import {
  GetIndexedKycAccountBankDocument,
  GetIndexedKycHooksEntitlementDocument,
  GetIndexedKycPolicyBanksDocument,
  GetIndexedKycPolicyCatalogDocument,
  SubgraphGetIndexedKycAccountBankQuery,
  SubgraphGetIndexedKycAccountBankQueryVariables,
  SubgraphGetIndexedKycHooksEntitlementQuery,
  SubgraphGetIndexedKycHooksEntitlementQueryVariables,
  SubgraphGetIndexedKycPolicyBanksQuery,
  SubgraphGetIndexedKycPolicyBanksQueryVariables,
  SubgraphGetIndexedKycPolicyCatalogQuery,
  SubgraphGetIndexedKycPolicyCatalogQueryVariables,
  SubgraphKycSnapshotFragment
} from "../gql/kyc";
import { assertMatchingAddress } from "../internal/read-identity";
import { assert } from "../utils/assert";
import { getKycPolicyHash, KycBankPolicy, KycBanks } from "./policy";

type Client = ApolloClient<NormalizedCacheObject>;
type KycBlock = Omit<SubgraphBlock_Height, "number"> & { number?: number | bigint };
type Snapshot = { chainId: SupportedChainId; block?: KycBlock; signal?: AbortSignal };

// Indexed cursors use bigint, while GraphQL Block_height.number is an Int.
const graphBlock = (block?: KycBlock): SubgraphBlock_Height | undefined => {
  if (!block) return;
  const { number, ...rest } = block;
  if (number === undefined) return rest;
  const height = Number(number);
  assert(Number.isSafeInteger(height) && height >= 0 && height <= 0x7fffffff, "Invalid KYC block");
  return { ...rest, number: height };
};

// Both Plasma deployments have identical addresses. Check the creation block as well.
// v2-protocol Lender_Registry, deployments/<network>/kyc-v2.json
const factoryBlocks: Record<SupportedChainId, number> = {
  [SupportedChainId.Mainnet]: 26638503,
  [SupportedChainId.Sepolia]: 12345449,
  [SupportedChainId.PlasmaMainnet]: 40393635,
  [SupportedChainId.PlasmaTestnet]: 41531014
};

const deploymentFor = (client: Client, chainId: SupportedChainId) => {
  const clientChain = getSubgraphClientChainId(client);
  assert(
    clientChain === undefined || clientChain === chainId,
    "KYC deployment mismatch: wrong chain"
  );
  assert(
    getSubgraphClientSchemaFamily(client) !== "v2.5",
    "Use getKycSubgraphClient for indexed KYC reads on Sepolia"
  );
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
): IndexedQueryMetadata => {
  const meta = normalizeIndexedQueryMetadata(data._meta);
  assert(!meta.hasIndexingErrors, "KYC subgraph has indexing errors");
  if (block?.number != null) {
    assert(meta.blockNumber === BigInt(block.number), "KYC snapshot block mismatch");
  }
  if (block?.hash != null) {
    assert(
      meta.blockHash?.toLowerCase() === block.hash.toLowerCase(),
      "KYC snapshot hash mismatch"
    );
  }
  if (block?.number_gte != null) {
    assert(
      meta.blockNumber >= BigInt(block.number_gte),
      "KYC subgraph is behind the requested block"
    );
  }
  assert(
    meta.blockNumber >= BigInt(target.factoryBlock),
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

const addressId = (address: string): string => getAddress(address).toLowerCase();

export type IndexedKycPolicy =
  SubgraphGetIndexedKycPolicyCatalogQuery["roleProviderInstances"][number];

/** Policies deployed by the configured factory, including disabled policies. */
export async function getKycPolicyCatalogPage(
  client: Client,
  { chainId, block: requestedBlock, signal, ...request }: IndexedPageRequest & Snapshot
): Promise<IndexedPage<IndexedKycPolicy>> {
  const target = deploymentFor(client, chainId);
  const { first, afterId, block: cursor } = normalizeIndexedPageRequest(request);
  const block = graphBlock(requestedBlock) ?? cursor;
  if (cursor) assert(block?.number === cursor.number, "KYC cursor block mismatch");
  const { data } = await client.query<
    SubgraphGetIndexedKycPolicyCatalogQuery,
    SubgraphGetIndexedKycPolicyCatalogQueryVariables
  >({
    query: GetIndexedKycPolicyCatalogDocument,
    variables: { factory: target.factory, first, afterId, block },
    context: signal ? { fetchOptions: { signal } } : undefined,
    fetchPolicy: "no-cache",
    errorPolicy: "none"
  });
  const indexedAt = snapshot(data, target, block);
  let previous = afterId;
  for (const row of data.roleProviderInstances) {
    assertMatchingAddress(row.deploymentFactory?.id, target.factory, "KYC policy factory");
    assertMatchingAddress(row.id, row.address, "KYC policy");
    assert(row.id > previous, "KYC policy IDs must advance");
    previous = row.id;
  }
  return toIndexedPage(data.roleProviderInstances, first, indexedAt);
}

/** Read an explicit provider, including an older attachment. Verify the complete ordered policy. */
export async function getIndexedKycPolicyBanks(
  client: Client,
  { chainId, provider, block: requestedBlock, signal }: Snapshot & { provider: string }
): Promise<{ indexedAt: IndexedQueryMetadata; factory: string; policies: KycBankPolicy[] }> {
  const target = deploymentFor(client, chainId);
  let block = graphBlock(requestedBlock);
  const id = addressId(provider);
  const policies: KycBankPolicy[] = [];
  const first = 1000;
  let indexedAt: IndexedQueryMetadata | undefined;
  let policy:
    | SubgraphGetIndexedKycPolicyBanksQuery["kycbankPolicies"][number]["provider"]
    | undefined;
  for (;;) {
    const { data } = await client.query<
      SubgraphGetIndexedKycPolicyBanksQuery,
      SubgraphGetIndexedKycPolicyBanksQueryVariables
    >({
      query: GetIndexedKycPolicyBanksDocument,
      variables: { provider: id, first, skip: policies.length, block },
      context: signal ? { fetchOptions: { signal } } : undefined,
      fetchPolicy: "no-cache",
      errorPolicy: "none"
    });
    const page = snapshot(data, target, block);
    if (indexedAt) {
      assert(
        page.deployment === indexedAt.deployment && page.blockHash === indexedAt.blockHash,
        "KYC snapshot changed during pagination"
      );
    }
    indexedAt ??= page;
    block = { number: Number(indexedAt.blockNumber) };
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

type Account = NonNullable<SubgraphGetIndexedKycAccountBankQuery["kycaccount"]>;
type Bank = NonNullable<SubgraphGetIndexedKycAccountBankQuery["kycflagBank"]>;

export type IndexedKycAccountBank = {
  indexedAt: IndexedQueryMetadata;
  account?: Account;
  bank?: Omit<Bank, "flags" | "expiringMask"> & { flags: bigint; expiringMask: bigint };
};

/** Raw stored flags and expiries. Registration alone does not establish verification. */
export async function getIndexedKycAccountBank(
  client: Client,
  {
    chainId,
    account,
    bank = KycBanks.core,
    block: requestedBlock,
    signal
  }: Snapshot & { account: string; bank?: number }
): Promise<IndexedKycAccountBank> {
  assert(Number.isInteger(bank) && bank >= 0 && bank <= 65535, "Invalid KYC bank");
  const target = deploymentFor(client, chainId);
  const block = graphBlock(requestedBlock);
  const wallet = addressId(account);
  const accountId = target.registry + "-" + wallet;
  const bankId = accountId + "-" + bank;
  const { data } = await client.query<
    SubgraphGetIndexedKycAccountBankQuery,
    SubgraphGetIndexedKycAccountBankQueryVariables
  >({
    query: GetIndexedKycAccountBankDocument,
    variables: { account: accountId, bank: bankId, block },
    context: signal ? { fetchOptions: { signal } } : undefined,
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
  indexedAt: IndexedQueryMetadata;
  allowance?: NonNullable<SubgraphGetIndexedKycHooksEntitlementQuery["kycborrowerAllowance"]>;
  authorization?: NonNullable<SubgraphGetIndexedKycHooksEntitlementQuery["kychooksAuthorization"]>;
};

/** Read the borrower's allowance and hooks authorization together at one indexed block. */
export async function getIndexedKycHooksEntitlement(
  client: Client,
  {
    chainId,
    borrower,
    hooks,
    block: requestedBlock,
    signal
  }: Snapshot & { borrower: string; hooks: string }
): Promise<IndexedKycHooksEntitlement> {
  const target = deploymentFor(client, chainId);
  const block = graphBlock(requestedBlock);
  const wallet = addressId(borrower);
  const instance = addressId(hooks);
  const borrowerId = target.factory + "-" + wallet;
  const hooksId = target.factory + "-" + instance;
  const { data } = await client.query<
    SubgraphGetIndexedKycHooksEntitlementQuery,
    SubgraphGetIndexedKycHooksEntitlementQueryVariables
  >({
    query: GetIndexedKycHooksEntitlementDocument,
    variables: { borrower: borrowerId, hooks: hooksId, block },
    context: signal ? { fetchOptions: { signal } } : undefined,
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
