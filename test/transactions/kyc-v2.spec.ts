import { expect } from "chai";
import { utils, type providers } from "ethers";
import { decodeFunctionData, encodeFunctionResult, getAddress, type Hex } from "viem";
import {
  getKycPolicyHash,
  prepareAttachKycPolicy,
  prepareAuthorizeKycHooks,
  prepareRegisterKycLender,
  prepareSyncKycFlags,
  prepareDeployKycPolicy,
  prepareReclaimKycClosedMarkets,
  KycMasks,
  KycSources,
  KycBanks,
  kycRegistryAbi,
  kycRoleProviderFactoryAbi,
  iOpenTermHooksAbi,
  getDeploymentAddress,
  SupportedChainId
} from "../../src";
import { identifyKycPolicyProviders } from "../../src/internal/kyc-policies";
import { roleProvidersFromLensData } from "../../src/access/utils";
import type { AnyHooksInstanceDataStructOutput } from "../../src/lens-types";

const addr = (suffix: number) => getAddress("0x" + suffix.toString(16).padStart(40, "0"));
const hooks = addr(1),
  factory = addr(2),
  provider = addr(3),
  marketFactory = addr(4),
  lender = addr(5);
const policies = [
  {
    bank: KycBanks.core,
    requiredMask: KycMasks.verified | KycMasks.sourceWildcat,
    forbiddenMask: KycMasks.allRestrictions
  },
  { bank: KycBanks.countries, requiredMask: 1n << 255n, forbiddenMask: 0n }
];

describe("KYC v2 policy and registry transactions", () => {
  it("matches Solidity policy identity and preserves 256-bit masks", () => {
    const expected = utils.defaultAbiCoder.encode(
      ["tuple(uint16 bank,uint256 requiredMask,uint256 forbiddenMask)[]"],
      [policies]
    );
    expect(getKycPolicyHash(policies)).to.equal(utils.keccak256(expected));
    const tx = prepareDeployKycPolicy(factory, "Verified", policies);
    expect(tx.to).to.equal(factory);
    expect(
      decodeFunctionData({ abi: kycRoleProviderFactoryAbi, data: tx.data as Hex })
    ).to.deep.equal({
      functionName: "deployRoleProvider",
      args: ["Verified", policies]
    });
  });

  it("attaches an existing policy with the factory's dynamic tuple and exact claim indices", () => {
    const closedMarketsToReclaim = [
      { hooksInstance: addr(8), marketIndex: 2n ** 60n + 7n },
      { hooksInstance: addr(9), marketIndex: 0n }
    ];
    const tx = prepareAttachKycPolicy(hooks, factory, {
      hooksFactory: marketFactory,
      provider,
      targetApprovedMarketCount: 2,
      closedMarketsToReclaim
    });
    const bytes = utils.defaultAbiCoder.encode(
      ["tuple(address,address,uint32,tuple(address,uint256)[])"],
      [
        [
          marketFactory,
          provider,
          2,
          closedMarketsToReclaim.map((x) => [x.hooksInstance, x.marketIndex])
        ]
      ]
    );
    expect(tx.to).to.equal(hooks);
    expect(decodeFunctionData({ abi: iOpenTermHooksAbi, data: tx.data as Hex })).to.deep.equal({
      functionName: "createRoleProvider",
      args: [factory, 0, bytes]
    });
    const authorize = prepareAuthorizeKycHooks(
      factory,
      marketFactory,
      hooks,
      2,
      closedMarketsToReclaim
    );
    expect(
      decodeFunctionData({ abi: kycRoleProviderFactoryAbi, data: authorize.data as Hex })
    ).to.deep.equal({
      functionName: "authorizeHooks",
      args: [marketFactory, hooks, 2, closedMarketsToReclaim]
    });
    expect(
      decodeFunctionData({
        abi: kycRoleProviderFactoryAbi,
        data: prepareReclaimKycClosedMarkets(factory, closedMarketsToReclaim).data as Hex
      }).args
    ).to.deep.equal([closedMarketsToReclaim]);
  });

  it("encodes wallet registration and keeper updates with inclusive expiries", () => {
    expect(
      decodeFunctionData({
        abi: kycRegistryAbi,
        data: prepareRegisterKycLender(factory).data as Hex
      }).functionName
    ).to.equal("register");
    const replacements = [
      { account: lender, bank: 0, flags: KycMasks.verified, sourceId: KycSources.wildcat }
    ];
    const updates = [
      {
        account: lender,
        bank: 0,
        setMask: KycMasks.sourceWildcat,
        clearMask: KycMasks.locked,
        sourceId: KycSources.wildcat
      }
    ];
    const expiries = [{ account: lender, bank: 0, bit: 129, expiresAt: 4294967295 }];
    expect(
      decodeFunctionData({
        abi: kycRegistryAbi,
        data: prepareSyncKycFlags(factory, { replacements, updates, expiries }).data as Hex
      })
    ).to.deep.equal({ functionName: "syncFlags", args: [replacements, updates, expiries] });
  });

  it("identifies canonical policies once per address in a batch and preserves other providers", async () => {
    const chain = SupportedChainId.Sepolia;
    const pilot = getDeploymentAddress(chain, "KYCRoleProvider");
    const attached = (addresses: string[]) =>
      ({
        pullProviders: addresses.map((providerAddress, i) => ({
          providerAddress,
          timeToLive: 0,
          pullProviderIndex: i,
          pushProviderIndex: 0xffffff
        })),
        pushProviders: []
      } as unknown as AnyHooksInstanceDataStructOutput);
    const instances = [attached([provider, lender, pilot]), attached([provider])];
    const queried: string[] = [];
    const rpc = {
      send: async (method: string, [call]: [{ to: string; data: Hex }]) => {
        expect(method).to.equal("eth_call");
        expect(call.to.toLowerCase()).to.equal(
          getDeploymentAddress(chain, "KYCRoleProviderFactory").toLowerCase()
        );
        const { args } = decodeFunctionData({ abi: kycRoleProviderFactoryAbi, data: call.data });
        const address = String(args![0]);
        queried.push(address);
        return encodeFunctionResult({
          abi: kycRoleProviderFactoryAbi,
          functionName: "isRoleProvider",
          result: address === provider
        });
      }
    } as unknown as providers.Provider;
    await identifyKycPolicyProviders(chain, rpc, instances);
    const historic = attached([provider]);
    await identifyKycPolicyProviders(
      chain,
      { send: async () => "0x" } as unknown as providers.Provider,
      [historic]
    );
    expect(roleProvidersFromLensData(chain, historic)[0].kind).to.equal("unknown");
    expect(queried).to.have.members([provider, lender]);
    expect(roleProvidersFromLensData(chain, instances[0]).map((x) => x.kind)).to.deep.equal([
      "kyc-policy",
      "unknown",
      "kyc"
    ]);
    expect(roleProvidersFromLensData(chain, instances[1])[0].kind).to.equal("kyc-policy");
  });
});
