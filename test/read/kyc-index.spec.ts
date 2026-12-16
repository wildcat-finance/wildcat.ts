import { ApolloClient, ApolloLink, InMemoryCache, Observable, Operation } from "@apollo/client";
import { rejects } from "assert";
import { expect } from "chai";
import { Deployments, SupportedChainId } from "../../src/constants";
import {
  getIndexedKycAccountBank,
  getIndexedKycHooksEntitlement,
  getIndexedKycPolicyBanks,
  getKycPolicyCatalogPage,
  getKycPolicyHash,
  KycMasks,
  KycSources
} from "../../src/kyc";

const chainId = SupportedChainId.Mainnet;
const factory = Deployments[chainId].KYCRoleProviderFactory!.toLowerCase();
const registry = Deployments[chainId].KYCRegistry!.toLowerCase();
const wallet = "0x00000000000000000000000000000000000000ab";
const provider = "0x00000000000000000000000000000000000000cd";
const block = { number: 26641642 };

// Exercise the real Apollo documents and variables with records the new deployments don't have yet.
const clientFor = (read: (op: Operation) => Record<string, unknown>) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((op) =>
      Observable.of({
        data: {
          _meta: { block, deployment: "mainnet", hasIndexingErrors: false },
          roleProviderFactories: [
            {
              id: factory,
              deployedAtBlock: "26638503",
              registry: { id: registry, deploymentTarget: true }
            }
          ],
          ...read(op)
        }
      })
    )
  });

describe("indexed KYC reads", () => {
  it("keeps RedStone's source ID separate from the sanctions bit and raw expiring flags", async () => {
    const client = clientFor(({ variables: { account, bank } }) => {
      expect(account).to.equal(registry + "-" + wallet);
      expect(bank).to.equal(account + "-0");
      return {
        kycaccount: { id: account, account: wallet, registered: true },
        kycflagBank: {
          id: bank,
          bank: 0,
          flags: ((1n << 160n) | (1n << 32n)).toString(),
          expiringMask: (1n << 32n).toString(),
          expiries: [{ bit: 32, expiresAt: "100" }],
          lastSourceId: 3
        }
      };
    });
    const { bank } = await getIndexedKycAccountBank(client, { chainId, account: wallet });
    expect(bank?.lastSourceId).to.equal(KycSources.redstone);
    expect(bank?.flags).to.equal(KycMasks.sanctioned | KycMasks.verified);
    expect(bank?.expiringMask).to.equal(KycMasks.verified);
    expect(bank?.expiries[0].expiresAt).to.equal("100");
  });

  it("pins catalogue pagination and rejects an incomplete policy at that snapshot", async () => {
    const policies = [
      { bank: 0, requiredMask: KycMasks.verified, forbiddenMask: KycMasks.sanctioned },
      { bank: 1, requiredMask: 1n, forbiddenMask: 0n }
    ];
    const entry = {
      id: provider,
      address: provider,
      deploymentFactory: { id: factory },
      attachmentEnabled: false,
      policyName: "Two banks",
      policyHash: getKycPolicyHash(policies)
    };
    const client = clientFor(({ operationName, variables }) => {
      if (operationName === "getIndexedKycPolicyBanks") {
        expect(variables.provider).to.equal(provider);
        expect(variables.block).to.deep.equal(block);
        return {
          kycbankPolicies: [
            {
              bank: 0,
              requiredMask: KycMasks.verified.toString(),
              forbiddenMask: KycMasks.sanctioned.toString(),
              provider: entry
            }
          ]
        };
      }
      expect(variables.factory).to.equal(factory);
      if (!variables.afterId) return { roleProviderInstances: [entry] };
      expect(variables.afterId).to.equal(provider);
      expect(variables.block).to.deep.equal(block);
      return { roleProviderInstances: [] };
    });
    const page = await getKycPolicyCatalogPage(client, { chainId, first: 1 });
    expect(page.items[0].attachmentEnabled).to.equal(false);
    const next = await getKycPolicyCatalogPage(client, {
      chainId,
      after: page.pageInfo.nextCursor
    });
    expect(next.items).to.be.empty;
    await rejects(
      getIndexedKycPolicyBanks(client, { chainId, provider, block }),
      /policy hash mismatch/
    );
  });

  it("rejects a hooks authorization belonging to a different borrower", async () => {
    const client = clientFor(({ variables: { borrower, hooks } }) => ({
      kycborrowerAllowance: { id: borrower, borrower: wallet, allowance: "1", usedSlots: "0" },
      kychooksAuthorization: {
        id: hooks,
        hooksInstance: provider,
        borrower: { borrower: registry },
        authorized: true
      }
    }));
    await rejects(
      getIndexedKycHooksEntitlement(client, { chainId, borrower: wallet, hooks: provider }),
      /hooks borrower address mismatch/
    );
  });

  it("checks the snapshot requested by the caller and rejects a conflicting continuation", async () => {
    const client = clientFor(() => ({ roleProviderInstances: [] }));
    await rejects(
      getKycPolicyCatalogPage(client, { chainId, block: { hash: "0xabc" } }),
      /hash mismatch/
    );
    await rejects(
      getKycPolicyCatalogPage(client, { chainId, block: { number: BigInt(block.number + 1) } }),
      /snapshot block mismatch/
    );
    await rejects(
      getKycPolicyCatalogPage(client, {
        chainId,
        block,
        after: { entityId: provider, blockNumber: BigInt(block.number + 1) }
      }),
      /cursor block mismatch/
    );
  });

  it("distinguishes a replay before deployment from an empty catalogue", async () => {
    const client = clientFor(() => ({
      _meta: { block: { number: 26638000 }, hasIndexingErrors: false },
      roleProviderFactories: [],
      roleProviderInstances: []
    }));
    await rejects(getKycPolicyCatalogPage(client, { chainId }), /26638000.*26638503/);
  });
});
