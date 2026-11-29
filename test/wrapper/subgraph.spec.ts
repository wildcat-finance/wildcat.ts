import { ApolloClient, DocumentNode, NormalizedCacheObject } from "@apollo/client";
import { expect } from "chai";
import { rejects } from "assert";
import { providers } from "ethers";
import { print } from "graphql";
import { decodeFunctionData, encodeFunctionResult, ExecutionRevertedError, type Abi } from "viem";
import {
  hooksFactoryV2_5Abi,
  wildcat4626WrapperFactoryAbi,
  wildcatMarketV2Abi,
  wildcatMarketV2_5Abi
} from "../../src/abi";
import { getDeploymentAddress, SupportedChainId } from "../../src/constants";
import { Market } from "../../src/market";
import { Token } from "../../src/token";
import {
  GetIndexedTokenWrapperActivityDocument,
  GetTokenWrapperForMarketDocument,
  SubgraphTokenWrapperData,
  TokenWrapper,
  WrapperDeploymentStatus,
  WrapperFactory
} from "../../src/wrapper";

const provider = new providers.JsonRpcProvider();

type FakeRpcCall = {
  to?: string;
  data?: `0x${string}`;
};

class FakeViemProvider {
  calls: FakeRpcCall[] = [];
  private readonly getResponse: (call: FakeRpcCall) => string;

  constructor(getResponse: (call: FakeRpcCall) => string) {
    this.getResponse = getResponse;
  }

  async send(method: string, params: unknown[] = []): Promise<unknown> {
    if (method === "eth_chainId") return "0xaa36a7";
    if (method !== "eth_call") throw new Error(`Unexpected RPC method: ${method}`);
    const call = params[0] as FakeRpcCall;
    this.calls.push(call);
    return this.getResponse(call);
  }
}

const token = (address: string, name: string, symbol: string) => ({
  __typename: "Token" as const,
  id: address.toLowerCase(),
  address,
  name,
  symbol,
  decimals: 18,
  isMock: false
});

const makeWrapperData = (): SubgraphTokenWrapperData => {
  const marketAddress = "0x4000000000000000000000000000000000000004";
  const address = "0x5000000000000000000000000000000000000005";
  return {
    id: address,
    address,
    marketAddress,
    marketToken: token(marketAddress, "Market", "MKT"),
    token: token(address, "Wrapper", "WMKT"),
    factory: {
      id: "0x2000000000000000000000000000000000000002",
      address: "0x2000000000000000000000000000000000000002"
    }
  };
};

describe("TokenWrapper subgraph hydration", () => {
  for (const [generation, factory] of [
    ["v2.5.3", "0x31D8D5564Ce11f764E74beca5B4e8d363046949f"],
    ["v2.5.5", "0x1986DF1c77d25670e8D55865B83C5fFeD00e0134"],
    ["v2.5.7", "0xCf2338947eeE38b7D82E187698339B3E67E67CBf"]
  ] as const) {
    it(`finds ${generation} wrappers and blocks new deployments through that factory`, async () => {
      const market = "0x4c02b9e4e699b9ec5f984510946656ea3c80d5a5";
      const address = "0x4a8e8baecd16e871ce6633d5b285fef20c044d88";
      const data: SubgraphTokenWrapperData = {
        id: address,
        address,
        marketAddress: market,
        marketToken: token(market, "UAT2 M1 Dai Dai Stablecoin", "u2M1DAI"),
        token: token(address, "u2M1DAI [4626 Vault Shares]", "v-u2M1DAI"),
        factory: { id: factory.toLowerCase(), address: factory }
      };
      const client = {
        query: async () => ({ data: { market: { id: market, tokenWrapper: data } } })
      } as unknown as ApolloClient<NormalizedCacheObject>;
      const rpc = new FakeViemProvider((call) => {
        expect(call.to).to.equal(market);
        const { functionName } = decodeFunctionData({ abi: wildcatMarketV2Abi, data: call.data! });
        if (functionName === "wrapperFactory") {
          return encodeFunctionResult({ abi: wildcatMarketV2Abi, functionName, result: factory });
        }
        if (functionName === "registeredWrapper") {
          return encodeFunctionResult({ abi: wildcatMarketV2Abi, functionName, result: address });
        }
        throw new Error(`Unexpected function: ${functionName}`);
      });
      const signerOrProvider = rpc as unknown as providers.Provider;

      const wrapper = await TokenWrapper.fromMarketWithSubgraph(client, {
        chainId: SupportedChainId.Sepolia,
        signerOrProvider,
        market
      });
      expect(wrapper?.address).to.equal(address);
      expect(wrapper?.symbol).to.equal("v-u2M1DAI");
      expect(rpc.calls).to.have.length(0);
      expect(
        (
          await WrapperFactory.getWrapperForMarket(
            SupportedChainId.Sepolia,
            signerOrProvider,
            market
          )
        )?.toLowerCase()
      ).to.equal(address);
      const capability = await WrapperFactory.getDeploymentCapability(
        SupportedChainId.Sepolia,
        signerOrProvider,
        market
      );
      expect(capability.status).to.equal(WrapperDeploymentStatus.UnsupportedFactory);
      await rejects(
        WrapperFactory.populateCreateWrapper(SupportedChainId.Sepolia, signerOrProvider, market),
        { name: "UnsupportedWrapperFactoryError" }
      );
    });
  }

  for (const field of ["rootMarket", "parentMarket", "marketToken", "shareToken"] as const) {
    it(`rejects a different ${field} without a factory fallback`, async () => {
      const wrapper = makeWrapperData();
      const requestedMarket = wrapper.marketAddress;
      const otherAddress = "0x9000000000000000000000000000000000000009";
      const data = { market: { id: requestedMarket, tokenWrapper: wrapper } };
      if (field === "rootMarket") data.market.id = otherAddress;
      if (field === "parentMarket") wrapper.marketAddress = otherAddress;
      if (field === "marketToken") wrapper.marketToken.address = otherAddress;
      if (field === "shareToken") wrapper.token.address = otherAddress;
      let queryCount = 0;
      const client = {
        query: async () => {
          queryCount++;
          return { data };
        }
      } as unknown as ApolloClient<NormalizedCacheObject>;
      const rpc = new FakeViemProvider(() => {
        throw Error("Unexpected RPC call");
      });

      await rejects(
        TokenWrapper.fromMarketWithSubgraph(client, {
          chainId: SupportedChainId.Sepolia,
          signerOrProvider: rpc as unknown as providers.Provider,
          market: requestedMarket
        }),
        /Subgraph wrapper .* address mismatch/
      );

      expect(queryCount).to.equal(1);
      expect(rpc.calls).to.have.lengthOf(0);
    });
  }

  it("accepts a matching indexed wrapper without live reads", async () => {
    const data = makeWrapperData();
    const client = {
      query: async () => ({
        data: { market: { id: data.marketAddress.toUpperCase(), tokenWrapper: data } }
      })
    } as unknown as ApolloClient<NormalizedCacheObject>;
    const rpc = new FakeViemProvider(() => {
      throw Error("Unexpected RPC call");
    });

    const wrapper = await TokenWrapper.fromMarketWithSubgraph(client, {
      chainId: SupportedChainId.Sepolia,
      signerOrProvider: rpc as unknown as providers.Provider,
      market: data.marketAddress
    });

    expect(wrapper?.address).to.equal(data.address);
    expect(rpc.calls).to.have.lengthOf(0);
  });

  it("hydrates static wrapper metadata without live contract reads", () => {
    const marketAddress = "0x4000000000000000000000000000000000000004";
    const wrapperAddress = "0x5000000000000000000000000000000000000005";
    const data: SubgraphTokenWrapperData = {
      id: wrapperAddress.toLowerCase(),
      address: wrapperAddress,
      marketAddress,
      marketToken: token(marketAddress, "Mock Market", "mMOCK"),
      token: token(wrapperAddress, "Wrapped Mock Market", "wmMOCK"),
      factory: {
        id: "0x2000000000000000000000000000000000000002",
        address: "0x2000000000000000000000000000000000000002"
      },
      deployedEvent: {
        blockNumber: 1,
        blockTimestamp: 2,
        transactionHash: "0x1234"
      }
    };

    const wrapper = TokenWrapper.fromSubgraphData(SupportedChainId.Sepolia, provider, data);

    expect(wrapper.address).to.equal(wrapperAddress);
    expect(wrapper.marketAddress).to.equal(marketAddress);
    expect(wrapper.marketToken.address).to.equal(marketAddress);
    expect(wrapper.marketToken.symbol).to.equal("mMOCK");
    expect(wrapper.shareToken.address).to.equal(wrapperAddress);
    expect(wrapper.shareToken.symbol).to.equal("wmMOCK");
    expect(wrapper.name).to.equal("Wrapped Mock Market");
    expect(wrapper.symbol).to.equal("wmMOCK");
    expect(print(GetTokenWrapperForMarketDocument)).not.to.include("principalBasis");
  });

  it("hydrates indexed wrapper deposits, withdrawals, transfers, and token sweeps", async () => {
    const marketAddress = "0x4000000000000000000000000000000000000004";
    const wrapperAddress = "0x5000000000000000000000000000000000000005";
    const account = "0x6000000000000000000000000000000000000006";
    const receiver = "0x7000000000000000000000000000000000000007";
    const wrapper = new TokenWrapper({
      chainId: SupportedChainId.Sepolia,
      provider,
      address: wrapperAddress,
      marketAddress,
      marketToken: new Token(
        SupportedChainId.Sepolia,
        marketAddress,
        "Mock Market",
        "mMOCK",
        6,
        false,
        provider
      ),
      shareToken: new Token(
        SupportedChainId.Sepolia,
        wrapperAddress,
        "Wrapped Mock Market",
        "wmMOCK",
        6,
        false,
        provider
      )
    });
    const calls: Array<{ query: DocumentNode; variables?: Record<string, unknown> }> = [];
    const event = {
      blockNumber: "10",
      blockTimestamp: "20",
      transactionHash: "0x1234",
      blockLogIndex: "2"
    };
    const client = {
      query: async (args: { query: DocumentNode; variables?: Record<string, unknown> }) => {
        calls.push(args);
        return {
          data: {
            wildcat4626Wrapper: {
              id: wrapperAddress,
              deposits: [
                {
                  id: "deposit-later",
                  account: { address: account },
                  caller: account,
                  assets: "111",
                  shares: "112",
                  principalBasisAmount: "113",
                  marketTransfer: null,
                  ...event,
                  blockNumber: "11",
                  blockLogIndex: "1"
                },
                {
                  id: "deposit",
                  account: { address: account },
                  caller: account,
                  assets: "101",
                  shares: "102",
                  principalBasisAmount: "103",
                  marketTransfer: { id: "market-transfer-deposit" },
                  ...event
                }
              ],
              withdrawals: [
                {
                  id: "withdrawal",
                  account: { address: account },
                  caller: account,
                  receiver,
                  assets: "201",
                  shares: "202",
                  principalBasisAmount: "203",
                  marketTransfer: { id: "market-transfer-withdrawal" },
                  ...event
                }
              ],
              transfers: [
                {
                  id: "transfer",
                  fromAddress: account,
                  toAddress: receiver,
                  from: { address: account },
                  to: { address: receiver },
                  shares: "302",
                  principalBasisAmount: "303",
                  ...event
                }
              ],
              tokenSweeps: [
                {
                  id: "tokens-swept",
                  token: marketAddress,
                  receiver,
                  amount: "401",
                  principalBasisAmount: "403",
                  marketTransfer: { id: "market-transfer-sweep" },
                  ...event
                }
              ]
            }
          }
        };
      }
    } as unknown as ApolloClient<NormalizedCacheObject>;

    const activity = await wrapper.getIndexedActivity(client, {
      first: 10,
      skip: 2,
      fetchPolicy: "network-only"
    });

    expect(calls[0].query).to.equal(GetIndexedTokenWrapperActivityDocument);
    expect(print(calls[0].query).match(/orderBy: blockNumber/g)).to.have.lengthOf(4);
    expect(calls[0].variables).to.deep.equal({
      wrapper: wrapperAddress,
      first: 10,
      skip: 2
    });
    expect(activity?.deposits[0]).to.include({
      kind: "deposit",
      account,
      principalBasisAmount: 103n,
      marketTransfer: "market-transfer-deposit",
      blockNumber: 10n,
      logIndex: 2n
    });
    expect(activity?.deposits[0].assets.raw).to.equal(101n);
    expect(activity?.deposits.map(({ id }) => id)).to.deep.equal(["deposit", "deposit-later"]);
    expect(activity?.withdrawals[0].shares.raw).to.equal(202n);
    expect(activity?.transfers[0]).to.include({
      fromAccount: account,
      toAccount: receiver,
      principalBasisAmount: 303n
    });
    expect(activity?.tokenSweeps[0]).to.include({
      kind: "tokens-swept",
      amount: 401n,
      principalBasisAmount: 403n
    });
  });

  it("quotes indexed wrapper interest against the current share balance", async () => {
    const marketAddress = "0x4000000000000000000000000000000000000004";
    const wrapperAddress = "0x5000000000000000000000000000000000000005";
    const account = "0x6000000000000000000000000000000000000006";
    const marketToken = new Token(
      SupportedChainId.Sepolia,
      marketAddress,
      "Mock Market",
      "mMOCK",
      6,
      false,
      provider
    );
    const shareToken = new Token(
      SupportedChainId.Sepolia,
      wrapperAddress,
      "Wrapped Mock Market",
      "wmMOCK",
      6,
      false,
      provider
    );
    const underlyingToken = new Token(
      SupportedChainId.Sepolia,
      "0x7000000000000000000000000000000000000007",
      "USD Coin",
      "USDC",
      6,
      false,
      provider
    );
    const wrapper = new TokenWrapper({
      chainId: SupportedChainId.Sepolia,
      provider,
      address: wrapperAddress,
      marketAddress,
      marketToken,
      shareToken
    });
    wrapper.shareToken.balanceOf = async () => wrapper.shareToken.getAmount(100n);

    const calls: Array<{ query: DocumentNode; variables?: Record<string, unknown> }> = [];
    const client = {
      query: async (args: { query: DocumentNode; variables?: Record<string, unknown> }) => {
        calls.push(args);
        return {
          data: {
            wildcat4626Wrapper: {
              id: wrapperAddress,
              accounts: [
                {
                  address: account,
                  shares: "100",
                  principalBasis: "100",
                  updatedAtBlock: "10",
                  updatedAtTimestamp: "20",
                  updatedAtTransaction: "0x1234",
                  updatedAtLogIndex: "2"
                }
              ]
            }
          }
        };
      }
    } as unknown as ApolloClient<NormalizedCacheObject>;
    const market = {
      address: marketAddress,
      underlyingToken,
      scaleFactor: (11n * 10n ** 27n) / 10n,
      stateSource: "live"
    } as Market;

    const quote = await wrapper.getInterestOnlyWithdrawalQuote(client, market, {
      account: account.toUpperCase(),
      fetchPolicy: "network-only",
      quotedAtTimestamp: 30
    });

    expect(calls[0].variables).to.deep.equal({
      wrapper: wrapperAddress,
      account
    });
    expect(quote?.status).to.equal("ready");
    expect(quote?.position).to.deep.equal({ kind: "wrapper", address: wrapperAddress });
    expect(quote?.principalBasis.raw).to.equal(100n);
    expect(quote?.availableInterest.raw).to.equal(10n);
    expect(quote?.basisIndexedAt).to.deep.equal({
      blockNumber: 10n,
      blockTimestamp: 20n,
      transactionHash: "0x1234",
      logIndex: 2n
    });
  });

  it("does not query principal basis from legacy production subgraphs", async () => {
    const marketAddress = "0x4000000000000000000000000000000000000004";
    const wrapperAddress = "0x5000000000000000000000000000000000000005";
    const marketToken = new Token(
      SupportedChainId.Mainnet,
      marketAddress,
      "Mock Market",
      "mMOCK",
      6,
      false,
      provider
    );
    const wrapper = new TokenWrapper({
      chainId: SupportedChainId.Mainnet,
      provider,
      address: wrapperAddress,
      marketAddress,
      marketToken,
      shareToken: new Token(
        SupportedChainId.Mainnet,
        wrapperAddress,
        "Wrapped Mock Market",
        "wmMOCK",
        6,
        false,
        provider
      )
    });
    const client = {
      query: async () => {
        throw new Error("legacy principal-basis query should not run");
      }
    } as unknown as ApolloClient<NormalizedCacheObject>;

    expect(await wrapper.getIndexedAccount(client, { account: wrapperAddress })).to.equal(
      undefined
    );
    expect(await wrapper.getIndexedActivity(client)).to.equal(undefined);
  });
});

describe("WrapperFactory wrapper discovery", () => {
  it("prefers a wrapper registered directly on a V2.5 market", async () => {
    const market = "0x4000000000000000000000000000000000000004";
    const wrapper = "0x5000000000000000000000000000000000000005";
    const rpc = new FakeViemProvider((call) => {
      const decoded = decodeFunctionData({
        abi: wildcatMarketV2Abi as Abi,
        data: call.data!
      });
      expect(call.to).to.equal(market);
      expect(decoded.functionName).to.equal("registeredWrapper");
      return encodeFunctionResult({
        abi: wildcatMarketV2Abi as Abi,
        functionName: "registeredWrapper",
        result: wrapper
      });
    });

    expect(
      await WrapperFactory.getWrapperForMarket(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      )
    ).to.equal(wrapper);
    expect(rpc.calls).to.have.length(1);
  });

  it("falls back to the wrapper-factory facade for pre-V2.5 markets", async () => {
    const market = "0x4000000000000000000000000000000000000004";
    const wrapper = "0x5000000000000000000000000000000000000005";
    const factory = getDeploymentAddress(SupportedChainId.Sepolia, "Wildcat4626WrapperFactory");
    const rpc = new FakeViemProvider((call) => {
      if (call.to === market) throw new Error("registeredWrapper is unavailable");
      const decoded = decodeFunctionData({
        abi: wildcat4626WrapperFactoryAbi as Abi,
        data: call.data!
      });
      expect(call.to).to.equal(factory);
      expect(decoded.functionName).to.equal("wrapperForMarket");
      return encodeFunctionResult({
        abi: wildcat4626WrapperFactoryAbi as Abi,
        functionName: "wrapperForMarket",
        result: wrapper
      });
    });

    expect(
      await WrapperFactory.getWrapperForMarket(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      )
    ).to.equal(wrapper);
    expect(rpc.calls.map((call) => call.to)).to.deep.equal([market, factory]);
  });
});

describe("WrapperFactory deployment routing", () => {
  for (const configuredFactory of [
    getDeploymentAddress(SupportedChainId.Sepolia, "Wildcat4626WrapperFactory"),
    "0xF45bf6d89A34003226EbE388B0291798F534dE9F"
  ]) {
    it(`requires the hooks factory to approve the market's wrapper factory ${configuredFactory}`, async () => {
      const market = "0x4000000000000000000000000000000000000004";
      const hooksFactory = "0x3000000000000000000000000000000000000003";
      let approved = true;
      const rpc = new FakeViemProvider((call) => {
        if (call.to === hooksFactory) {
          const { functionName, args } = decodeFunctionData({
            abi: hooksFactoryV2_5Abi,
            data: call.data!
          });
          expect(functionName).to.equal("isApprovedNukeProtectionFactory");
          expect(args).to.deep.equal([configuredFactory]);
          return encodeFunctionResult({
            abi: hooksFactoryV2_5Abi,
            functionName: "isApprovedNukeProtectionFactory",
            result: approved
          });
        }
        expect(call.to).to.equal(market);
        const decoded = decodeFunctionData({ abi: wildcatMarketV2_5Abi, data: call.data! });
        if (decoded.functionName === "factory") {
          return encodeFunctionResult({
            abi: wildcatMarketV2_5Abi,
            functionName: "factory",
            result: hooksFactory
          });
        }
        expect(decoded.functionName).to.equal("wrapperFactory");
        return encodeFunctionResult({
          abi: wildcatMarketV2Abi as Abi,
          functionName: "wrapperFactory",
          result: configuredFactory
        });
      });

      const capability = await WrapperFactory.getDeploymentCapability(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      );
      expect(capability).to.deep.equal({
        status: WrapperDeploymentStatus.Ready,
        factoryAddress: configuredFactory,
        routing: "market"
      });

      const transaction = await WrapperFactory.populateCreateWrapper(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      );
      expect(transaction.to).to.equal(configuredFactory);
      approved = false;
      expect(
        await WrapperFactory.getDeploymentCapability(
          SupportedChainId.Sepolia,
          rpc as unknown as providers.Provider,
          market
        )
      ).to.deep.equal({
        status: WrapperDeploymentStatus.ProtectionNotApproved,
        factoryAddress: configuredFactory,
        hooksFactoryAddress: hooksFactory
      });
      await rejects(
        WrapperFactory.populateCreateWrapper(
          SupportedChainId.Sepolia,
          rpc as unknown as providers.Provider,
          market
        ),
        /has not approved/
      );
    });
  }

  it("uses the configured generation-routing facade for pre-V2.5 markets", async () => {
    const market = "0x4000000000000000000000000000000000000004";
    const configuredFactory = getDeploymentAddress(
      SupportedChainId.Sepolia,
      "Wildcat4626WrapperFactory"
    );
    const rpc = new FakeViemProvider((call) => {
      expect(call.to).to.equal(market);
      return "0x";
    });

    const capability = await WrapperFactory.getDeploymentCapability(
      SupportedChainId.Sepolia,
      rpc as unknown as providers.Provider,
      market
    );
    expect(capability).to.deep.equal({
      status: WrapperDeploymentStatus.Ready,
      factoryAddress: configuredFactory,
      routing: "legacy-facade"
    });
  });

  it("recognizes the empty execution revert returned by legacy markets", async () => {
    const market = "0x4000000000000000000000000000000000000004";
    const configuredFactory = getDeploymentAddress(
      SupportedChainId.Sepolia,
      "Wildcat4626WrapperFactory"
    );
    const rpc = new FakeViemProvider(() => {
      throw new ExecutionRevertedError();
    });

    expect(
      await WrapperFactory.getDeploymentCapability(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      )
    ).to.deep.equal({
      status: WrapperDeploymentStatus.Ready,
      factoryAddress: configuredFactory,
      routing: "legacy-facade"
    });
  });

  it("refuses a V2.5 market bound to an unsupported wrapper factory", async () => {
    const market = "0x4000000000000000000000000000000000000004";
    const marketFactory = "0x6000000000000000000000000000000000000006";
    const configuredFactory = getDeploymentAddress(
      SupportedChainId.Sepolia,
      "Wildcat4626WrapperFactory"
    );
    const rpc = new FakeViemProvider((call) => {
      const decoded = decodeFunctionData({
        abi: wildcatMarketV2Abi as Abi,
        data: call.data!
      });
      expect(call.to).to.equal(market);
      expect(decoded.functionName).to.equal("wrapperFactory");
      return encodeFunctionResult({
        abi: wildcatMarketV2Abi as Abi,
        functionName: "wrapperFactory",
        result: marketFactory
      });
    });

    expect(
      await WrapperFactory.getDeploymentCapability(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      )
    ).to.deep.equal({
      status: WrapperDeploymentStatus.UnsupportedFactory,
      marketFactoryAddress: marketFactory,
      supportedFactoryAddresses: [configuredFactory, "0xF45bf6d89A34003226EbE388B0291798F534dE9F"]
    });

    let failure: unknown;
    try {
      await WrapperFactory.populateCreateWrapper(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      );
    } catch (error) {
      failure = error;
    }

    expect(failure).to.be.instanceOf(Error);
    expect((failure as Error).name).to.equal("UnsupportedWrapperFactoryError");
    expect((failure as Error).message).to.include(market);
    expect((failure as Error).message).to.include(marketFactory);
    expect((failure as Error).message).to.include(configuredFactory);
    expect(rpc.calls).to.have.length(2);
  });

  it("does not turn an RPC failure into legacy-facade routing", async () => {
    const market = "0x4000000000000000000000000000000000000004";
    const rpc = new FakeViemProvider(() => {
      throw new Error("RPC unavailable");
    });

    let failure: unknown;
    try {
      await WrapperFactory.populateCreateWrapper(
        SupportedChainId.Sepolia,
        rpc as unknown as providers.Provider,
        market
      );
    } catch (error) {
      failure = error;
    }

    expect(failure).to.be.instanceOf(Error);
    expect((failure as Error).name).not.to.equal("UnsupportedWrapperFactoryError");
    expect((failure as Error).message).to.include("RPC unavailable");
    expect(rpc.calls).to.have.length(1);
  });

  it("reports chains without a configured wrapper factory", async () => {
    const rpc = new FakeViemProvider(() => {
      throw new Error("wrapperFactory should not be queried");
    });

    expect(
      await WrapperFactory.getDeploymentCapability(
        SupportedChainId.PlasmaMainnet,
        rpc as unknown as providers.Provider,
        "0x4000000000000000000000000000000000000004"
      )
    ).to.deep.equal({ status: WrapperDeploymentStatus.FactoryUnavailable });
    expect(rpc.calls).to.have.length(0);
  });
});
