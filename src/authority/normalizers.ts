import { IndexedAt, parseFactoryLifecycle, parseHooksKind, parseRoleProviderKind } from "../domain";
import {
  SubgraphAdministratorChangeKind,
  SubgraphHookAdministratorChangeDataFragment,
  SubgraphHookAuthorityDataFragment,
  SubgraphMembershipChangeKind,
  SubgraphProviderMetadataState,
  SubgraphRoleProviderAdministratorChangeDataFragment,
  SubgraphRoleProviderAttachmentDataFragment,
  SubgraphRoleProviderInstanceDataFragment,
  SubgraphRoleProviderMemberDataFragment,
  SubgraphRoleProviderMembershipChangeDataFragment,
  SubgraphRoleProviderRootChangeDataFragment
} from "../gql/graphql";
import {
  AdministratorChange,
  AdministratorChangeKind,
  HookAdministratorChange,
  HookAuthority,
  MembershipChangeKind,
  ProviderMetadataState,
  RoleProviderAdministratorChange,
  RoleProviderAttachment,
  RoleProviderAuthority,
  RoleProviderConfiguration,
  RoleProviderFactoryMetadata,
  RoleProviderMember,
  RoleProviderMembershipChange,
  RoleProviderRootChange
} from "./types";

const indexedAt = (
  blockNumber: string,
  blockTimestamp: string,
  transactionHash: string,
  logIndex: string
): IndexedAt => ({
  blockNumber: BigInt(blockNumber),
  blockTimestamp: BigInt(blockTimestamp),
  transactionHash,
  logIndex: BigInt(logIndex)
});

const optional = <Key extends string>(key: Key, value: string | null | undefined) =>
  value === null || value === undefined ? {} : ({ [key]: value } as Record<Key, string>);

const requiredProviderField = <Value>(
  provider: string,
  field: string,
  value: Value | null | undefined
): Value => {
  if (value === null || value === undefined) {
    throw new Error(`Role provider ${provider} is missing indexed ${field}`);
  }
  return value;
};

const normalizeRoleProviderFactory = (
  data: NonNullable<SubgraphRoleProviderInstanceDataFragment["deploymentFactory"]>
): RoleProviderFactoryMetadata => {
  const kind = parseRoleProviderKind(data.kind);
  return {
    address: data.address,
    kind,
    label: data.label,
    generation: data.generation,
    configuredStartBlock: BigInt(data.configuredStartBlock),
    indexed: data.indexed,
    lifecycle: parseFactoryLifecycle(data.lifecycle),
    configured: data.configured
  };
};

const normalizeRoleProviderConfiguration = (
  data: SubgraphRoleProviderInstanceDataFragment
): RoleProviderConfiguration => {
  const kind = parseRoleProviderKind(data.kind);
  switch (kind) {
    case "access-list":
    case "kyc":
      return { kind };
    case "kyc-policy":
      return {
        kind,
        policyName: requiredProviderField(data.address, "policyName", data.policyName),
        policyHash: requiredProviderField(data.address, "policyHash", data.policyHash),
        attachmentEnabled: requiredProviderField(
          data.address,
          "attachmentEnabled",
          data.attachmentEnabled
        )
      };
    case "merkle":
      return {
        kind,
        root: requiredProviderField(data.address, "root", data.root)
      };
    case "erc20":
      return {
        kind,
        token: requiredProviderField(data.address, "token", data.token),
        minBalance: BigInt(requiredProviderField(data.address, "minBalance", data.minBalance))
      };
    case "erc4626-assets":
      return {
        kind,
        vault: requiredProviderField(data.address, "vault", data.vault),
        minAssets: BigInt(requiredProviderField(data.address, "minAssets", data.minAssets))
      };
    case "erc721":
      return {
        kind,
        token: requiredProviderField(data.address, "token", data.token),
        skipInterfaceCheck: requiredProviderField(
          data.address,
          "skipInterfaceCheck",
          data.skipInterfaceCheck
        )
      };
    case "erc1155":
      return {
        kind,
        token: requiredProviderField(data.address, "token", data.token),
        tokenId: BigInt(requiredProviderField(data.address, "tokenId", data.tokenId)),
        skipInterfaceCheck: requiredProviderField(
          data.address,
          "skipInterfaceCheck",
          data.skipInterfaceCheck
        )
      };
    default:
      return { kind: "unknown" };
  }
};

export const parseProviderMetadataState = (
  state: SubgraphProviderMetadataState | string
): ProviderMetadataState => {
  switch (state) {
    case SubgraphProviderMetadataState.AVAILABLE:
      return "available";
    case SubgraphProviderMetadataState.UNAVAILABLE:
      return "unavailable";
    default:
      return "unknown";
  }
};

export const parseAdministratorChangeKind = (
  kind: SubgraphAdministratorChangeKind | string
): AdministratorChangeKind => {
  switch (kind) {
    case SubgraphAdministratorChangeKind.TRANSFER_REQUESTED:
      return "transfer-requested";
    case SubgraphAdministratorChangeKind.TRANSFER_CANCELLED:
      return "transfer-cancelled";
    case SubgraphAdministratorChangeKind.TRANSFERRED:
      return "transferred";
    default:
      return "unknown";
  }
};

export const parseMembershipChangeKind = (
  kind: SubgraphMembershipChangeKind | string
): MembershipChangeKind => {
  switch (kind) {
    case SubgraphMembershipChangeKind.ADDED:
      return "added";
    case SubgraphMembershipChangeKind.REMOVED:
      return "removed";
    default:
      return "unknown";
  }
};

export const normalizeRoleProviderAttachment = (
  data: SubgraphRoleProviderAttachmentDataFragment
): RoleProviderAttachment => ({
  id: data.id,
  provider: data.providerAddress,
  hooks: data.hooks.address,
  hooksAdministrator: data.hooks.administrator,
  ...optional("hooksPendingAdministrator", data.hooks.pendingAdministrator),
  timeToLive: BigInt(data.timeToLive),
  isPullProvider: data.isPullProvider,
  pullProviderIndex: data.pullProviderIndex,
  isPushProvider: data.isPushProvider,
  pushProviderIndex: data.pushProviderIndex,
  isApproved: data.isApproved
});

export const normalizeHookAuthority = (
  data: SubgraphHookAuthorityDataFragment & {
    providers: SubgraphRoleProviderAttachmentDataFragment[];
  }
): HookAuthority => ({
  id: data.id,
  address: data.address,
  borrower: data.borrower,
  administrator: data.administrator,
  ...optional("pendingAdministrator", data.pendingAdministrator),
  providerMetadataState: parseProviderMetadataState(data.providerMetadataState),
  hooksFactory: data.hooksFactory.address,
  hooksTemplate: {
    address: data.hooksTemplate.address,
    kind: parseHooksKind(data.hooksTemplate.kind),
    version: data.hooksTemplate.version
  },
  providers: data.providers.map(normalizeRoleProviderAttachment)
});

export const normalizeRoleProviderMember = (
  data: SubgraphRoleProviderMemberDataFragment
): RoleProviderMember => ({
  id: data.id,
  account: data.account,
  isMember: data.isMember,
  updatedAt: indexedAt(
    data.updatedAtBlock,
    data.updatedAtTimestamp,
    data.updatedAtTransaction,
    data.updatedAtLogIndex
  )
});

export const normalizeRoleProviderAuthority = (
  data: SubgraphRoleProviderInstanceDataFragment & {
    attachments: SubgraphRoleProviderAttachmentDataFragment[];
    members: SubgraphRoleProviderMemberDataFragment[];
    rootChanges: SubgraphRoleProviderRootChangeDataFragment[];
  }
): RoleProviderAuthority => {
  const { deployedAtBlock, deployedAtTimestamp, deployedAtTransaction, deployedAtLogIndex } = data;
  const configuration = normalizeRoleProviderConfiguration(data);
  const deploymentFactory = data.deploymentFactory
    ? normalizeRoleProviderFactory(data.deploymentFactory)
    : undefined;
  if (deploymentFactory !== undefined && deploymentFactory.kind !== configuration.kind) {
    throw new Error(
      `Role provider ${data.address} kind does not match factory ${deploymentFactory.address}`
    );
  }
  return {
    id: data.id,
    address: data.address,
    ...configuration,
    ...optional("administrator", data.administrator),
    ...optional("pendingAdministrator", data.pendingAdministrator),
    ...optional("deployer", data.deployer),
    ...(deploymentFactory === undefined ? {} : { deploymentFactory }),
    ...optional("salt", data.salt),
    ...(deployedAtBlock != null && deployedAtTimestamp != null && deployedAtTransaction != null
      ? {
          deployedAt: {
            blockNumber: BigInt(deployedAtBlock),
            blockTimestamp: BigInt(deployedAtTimestamp),
            transactionHash: deployedAtTransaction,
            ...(deployedAtLogIndex == null ? {} : { logIndex: BigInt(deployedAtLogIndex) })
          }
        }
      : {}),
    attachments: data.attachments.map(normalizeRoleProviderAttachment),
    members: data.members.map(normalizeRoleProviderMember),
    rootChanges: data.rootChanges.map(normalizeRoleProviderRootChange)
  };
};

type AdministratorChangeData =
  | SubgraphHookAdministratorChangeDataFragment
  | SubgraphRoleProviderAdministratorChangeDataFragment;

const normalizeAdministratorChange = (data: AdministratorChangeData): AdministratorChange => ({
  id: data.id,
  kind: parseAdministratorChangeKind(data.kind),
  ...optional("administrator", data.administrator),
  ...optional("previousAdministrator", data.previousAdministrator),
  ...optional("newAdministrator", data.newAdministrator),
  ...optional("previousPendingAdministrator", data.previousPendingAdministrator),
  ...optional("pendingAdministrator", data.pendingAdministrator),
  ...optional("cancelledPendingAdministrator", data.cancelledPendingAdministrator),
  ...indexedAt(data.blockNumber, data.blockTimestamp, data.transactionHash, data.blockLogIndex)
});

export const normalizeHookAdministratorChange = (
  data: SubgraphHookAdministratorChangeDataFragment
): HookAdministratorChange => ({
  ...normalizeAdministratorChange(data),
  hooks: data.hooks.address
});

export const normalizeRoleProviderAdministratorChange = (
  data: SubgraphRoleProviderAdministratorChangeDataFragment
): RoleProviderAdministratorChange => ({
  ...normalizeAdministratorChange(data),
  provider: data.provider.address
});

export const normalizeRoleProviderMembershipChange = (
  data: SubgraphRoleProviderMembershipChangeDataFragment
): RoleProviderMembershipChange => ({
  id: data.id,
  provider: data.provider.address,
  kind: parseMembershipChangeKind(data.kind),
  account: data.account,
  administrator: data.administrator,
  ...indexedAt(data.blockNumber, data.blockTimestamp, data.transactionHash, data.blockLogIndex)
});

export const normalizeRoleProviderRootChange = (
  data: SubgraphRoleProviderRootChangeDataFragment
): RoleProviderRootChange => ({
  id: data.id,
  provider: data.provider.address,
  administrator: data.administrator,
  previousRoot: data.previousRoot,
  newRoot: data.newRoot,
  ...indexedAt(data.blockNumber, data.blockTimestamp, data.transactionHash, data.blockLogIndex)
});
