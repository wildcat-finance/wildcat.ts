<h1 align="center">wildcat sdk</h1>

> TypeScript SDK for interacting with Wildcat markets, controllers, and managing our onchain state

## Table of Contents

1. [Overview](#overview)
2. [3.1 Compatibility](#31-compatibility)
3. [Analytics Reads](#analytics-reads)
4. [Wrapper Discovery](#wrapper-discovery)
5. [Market Default Status](#market-default-status)
6. [Development Workflow](#development-workflow)
7. [App Integration Testing](#app-integration-testing)
8. [Releases](#releases)
9. [Branch Strategy](#branch-strategy)

## Overview

`wildcat.ts` exposes typed helpers for working with Wildcat markets: querying controllers, inspecting market state, and managing lender or borrower activity. The SDK bundles contract typings, GraphQL fragments, utilities, deployment addresses and subgraph URLs. Callers supply RPC providers. [The main app](https://github.com/wildcat-finance/wildcat-app-v2/blob/989ae639d5f1160ac0a9d8c0a90609643d716a77/package.json#L40) is the consumer.

The most likely scenario for working in this repo is while also working on app side. Theres a section below specifically on _how_ to manage this as a local dependency.

For local development inside this repo run `yarn build` (or `npm run build`) to compile TypeScript output before linking or publishing

## 3.1 Compatibility

SDK `3.1.23-beta` added the KYC v2 contract ABIs, flag constants and Ethereum
Sepolia addresses. `3.1.24-beta` fixes previews that stayed `Ready` after a
pull credential with a positive TTL expired. The KYC address types now work with
viem's `encodeFunctionData`. [3.1.24-beta release notes](./docs/V3_1_24_KYC.md)

The 3.1 SDK uses these V2.0/V2.1 subgraphs by default.

| Chain            | Subgraph                 |
| ---------------- | ------------------------ |
| Ethereum mainnet | `mainnet/v2.0.31`        |
| Ethereum Sepolia | `sepolia/v2.1.9`         |
| Plasma mainnet   | `plasma-mainnet/v2.0.31` |
| Plasma testnet   | `plasma-testnet/v2.0.31` |
| Ink Sepolia      | `ink-sepolia/v2.1.9`     |

Ethereum Sepolia supports periodic-term hooks. Ink Sepolia's V2.1.9 schema also
contains those fields, but its deployed protocol has only legacy open/fixed-term
hooks. SDK helpers select legacy-compatible GraphQL documents for Ink and the
V2.0 chains. Consumers constructing raw queries
should use the exported `*DocumentForChain` selectors for those operations.

Ink mainnet is not enabled. See the [Ink integration note](./docs/V3_1_20_INK_SEPOLIA.md)
and [mock-token factory patch](./docs/V3_1_21_INK_MOCK_TOKENS.md) for deployment scope
and validation. Callers still supply their own RPC provider.

This release family does not target the clean V2.5 subgraph schema. V2.5
consumers belong on SDK `3.2.x`.

`SetAprStatus.AprChangeExpired` is the one additive status that requires a
consumer update when upgrading from `3.1.4-beta.4`: exhaustive status maps must
add an expired-proposal message. That is the only source change found by
compiling the current `wildcat-app-v2` checkout against this package.

## Analytics Reads

The `3.1.17` analytics API exposes the additive V2.0.30/V2.1.8 protocol,
borrower, lender, market, price, and withdrawal-reliability entities:

```ts
import {
  SupportedChainId,
  getProtocolAnalyticsStats,
  getSubgraphClient
} from "@wildcatfi/wildcat-sdk";

const client = getSubgraphClient(SupportedChainId.Mainnet);
const { indexedAt, value } = await getProtocolAnalyticsStats(client);
```

Paginated reads return a cursor pinned to the first indexed block so later
pages cannot drift as the subgraph advances. USD `BigDecimal` values remain
strings to preserve precision. Check the accompanying completeness flags, and
treat `Market.totalDebtUSD === null` as unavailable pricing rather than zero
debt.

## Wrapper Discovery

SDK `3.1.18` adds indexed ERC-4626 wrapper discovery for registered markets:

```ts
import { getSubgraphClient, getWrappedMarketsPage, SupportedChainId } from "@wildcatfi/wildcat-sdk";

const client = getSubgraphClient(SupportedChainId.Mainnet);
const page = await getWrappedMarketsPage(client, { first: 100 });
for (const { id: market, tokenWrapper } of page.items) {
  console.log(market, tokenWrapper.address, tokenWrapper.factory.address);
}
// Continue with { first: 100, after: page.pageInfo.nextCursor } when present.
```

Pages include token metadata, deployment provenance and `indexedAt` metadata.
Continuation cursors pin reads to the same indexed block. These queries make no
RPC requests; an empty result during replay does not establish that no wrappers
exist on-chain. `getTokenWrapperDataForMarket` reads a single market, and
`TokenWrapper.fromSubgraphData` hydrates the existing ethers wrapper. The optional
`TokenWrapper.fromMarketWithSubgraph` convenience method defaults to factory RPC
fallback; set `fallbackToFactory: false` for strictly indexed reads.

See [the v3.1.18 release note](./docs/V3_1_18_WRAPPER_DISCOVERY.md) for complete
pagination, fallback behavior, verification and release commands.

## Market Default Status

SDK `3.1.22` backports the `3.2.x` default-status reader:

```ts
import {
  getMarketDefaultStatus,
  getSubgraphClient,
  SupportedChainId
} from "@wildcatfi/wildcat-sdk";

const chainId = SupportedChainId.Mainnet;
const status = await getMarketDefaultStatus(getSubgraphClient(chainId), {
  market: { address, chainId, lastInterestAccruedTimestamp }
});
```

A market defaults when one uninterrupted delinquency run lasts 90 days past the
remaining grace period. The helper replays block-pinned subgraph history, so a
default stays recorded after cure or closure. `isDefaulted: undefined` means the
history could not be established, not that the market is healthy. Pass the
subgraph client for the market's own chain.

The same release fixes `LenderWithdrawalStatus.isCompleted` for withdrawals
claimed in full after a market closed early. See
[the v3.1.22 release note](./docs/V3_1_22_DEFAULT_STATUS.md) for the 3.1
differences, side effects and validation.

## Development Workflow

- **Code generation**: run `yarn codegen` (or `npm run codegen`) whenever contracts in `contracts/` or GraphQL fragments in `gql/` change. This invokes:
  - `yarn codegen:gql` → rebuilds typed gql
  - `yarn codegen:typechain` → regenerates typeChain bindings and exports
- **Build**: `yarn build` (or `npm run build`) outputs the package defined by `tsconfig.prod.json`.

## App Integration Testing

To validate SDK changes against `wildcat-app-v2`:

1. Run `npm pack` (or `yarn npm pack`) in this repository to produce a local tarball in the project root.
2. in the [app](https://github.com/wildcat-finance/wildcat-app-v2) repo, update `package.json` to point to the new `.tgz` file (e.g. `"@wildcatfi/wildcat-sdk": "file:../wildcat.ts/wildcatfi-wildcat-sdk-3.0.54-beta.tgz"`).
3. Reinstall dependencies in the app (`npm install` or use the provided reinstall script with the appropriate environment variables configured).

## Releases

Publish the tested 3.1.x prerelease tarball with the npm dist-tag `beta-3.1`.
Use `latest` for stable 3.1.x releases and `beta` for V2.5 SDK prereleases
(3.2.x). [3.1.24-beta publish instructions](./docs/V3_1_24_KYC.md#package-and-publish)

## Branch Strategy

- `main`: latest supported release branch. Publish production npm releases (`npm publish` or `yarn npm publish`).
- `develop`: integration branch for the 3.1.x maintenance line.
- Feature branches should merge into `develop` via pull request, then graduate to `main` for release once validated.
