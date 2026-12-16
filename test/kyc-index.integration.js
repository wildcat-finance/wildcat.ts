// Read-only release checks against the built package and the two public indexers.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { ApolloClient, InMemoryCache } = require("@apollo/client");
const sdk = require("..");

const { Mainnet, Sepolia, PlasmaMainnet, PlasmaTestnet } = sdk.SupportedChainId;
const networks = new Map([
  [Mainnet, "mainnet/v2.0.32"],
  [Sepolia, "sepolia/v2.1.10"],
  [PlasmaMainnet, "plasma-mainnet/v2.0.32"],
  [PlasmaTestnet, "plasma-testnet/v2.0.32"]
]);

for (const host of ["goldsky", "hinterlight"]) {
  const clientFor = (chainId) =>
    host === "goldsky"
      ? sdk.getSubgraphClient(chainId)
      : new ApolloClient({
          uri: "https://graph.hinterlight.net/" + networks.get(chainId),
          cache: new InMemoryCache()
        });

  for (const [chainId, network] of networks) {
    test(`${host} ${network} has the active deployment and supports pinned reads`, async () => {
      const client = clientFor(chainId);
      const page = await sdk.getKycPolicyCatalogPage(client, { chainId });
      const block = { number: page.indexedAt.blockNumber };
      const { HooksFactory: hooks, KYCRegistry: account } = sdk.Deployments[chainId];
      const bank = await sdk.getIndexedKycAccountBank(client, { chainId, account, block });
      const slots = await sdk.getIndexedKycHooksEntitlement(client, {
        chainId,
        borrower: account,
        hooks,
        block
      });
      assert.equal(bank.indexedAt.blockNumber, block.number);
      assert.equal(slots.indexedAt.blockNumber, block.number);
    });
  }

  test(`${host} rejects the other Plasma chain despite identical addresses`, async () => {
    await assert.rejects(
      sdk.getKycPolicyCatalogPage(clientFor(PlasmaTestnet), { chainId: PlasmaMainnet }),
      /KYC deployment mismatch/
    );
  });

  test(`${host} keeps the two Sepolia deployments separate`, async () => {
    const client = clientFor(Sepolia);
    const block = { number: 12348275 };
    const options = { chainId: Sepolia, block };
    const factory = "0xa658f9c41a93be2b2e75c0c759c6ee42777515e8";
    const registry = "0x14cf89a3ab6d624236fc10b6c8148e5a845861d2";
    const wallet = "0xf01d00e06efe26272caf01c79c71a46a8ff22601";
    const hooks = "0xee3876853c291560e75bba4be3d11475146d8052";
    const historical = async (query, variables) =>
      (await client.query({ query, variables: { ...variables, block }, fetchPolicy: "no-cache" }))
        .data;

    const current = await sdk.getKycPolicyCatalogPage(client, options);
    assert.deepEqual(current.items, []);
    const { roleProviderInstances } = await historical(sdk.GetKycPolicyCatalogDocument, {
      factory
    });
    assert.equal(roleProviderInstances.length, 6);
    for (const provider of roleProviderInstances) {
      const result = await sdk.getIndexedKycPolicyBanks(client, {
        ...options,
        provider: provider.id
      });
      assert.equal(result.factory, factory);
      assert.equal(sdk.getKycPolicyHash(result.policies), provider.policyHash);
    }

    const account = registry + "-" + wallet;
    const oldBank = await historical(sdk.GetKycAccountBankDocument, {
      account,
      bank: account + "-0"
    });
    assert.equal(oldBank.kycaccount.registered, true);
    assert.equal(oldBank.kycflagBank.bank, 0);
    const currentBank = await sdk.getIndexedKycAccountBank(client, { ...options, account: wallet });
    assert.equal(currentBank.account, undefined);
    assert.equal(currentBank.bank, undefined);

    const oldHooks = await historical(sdk.GetKycHooksEntitlementDocument, {
      borrower: factory + "-" + wallet,
      hooks: factory + "-" + hooks
    });
    assert.equal(oldHooks.kychooksAuthorization.authorized, true);
    const currentHooks = await sdk.getIndexedKycHooksEntitlement(client, {
      ...options,
      borrower: wallet,
      hooks
    });
    assert.equal(currentHooks.authorization, undefined);
    assert.equal(currentHooks.allowance, undefined);
  });
}
