import { HttpAgent, Actor } from '@dfinity/agent';
import { LIQUIDITY_POOL_CANISTER_ID, NETWORK_CONFIG } from '../config/canisterConfig';

// Liquidity pool types
export interface LiquidityPool {
  total_liquidity: number;        // in satoshis
  available_liquidity: number;    // in satoshis
  utilized_liquidity: number;     // in satoshis
  utilization_rate: number;
  min_liquidity: number;          // in satoshis
  max_liquidity: number;          // in satoshis
  timestamp: number;
  pool_address: string;
}

export interface LiquidityProvider {
  provider_id: string;
  principal: string;
  provided_amount: number;        // in satoshis
  share_percentage: number;
  last_update: number;
  total_provided: number;         // in satoshis
  total_withdrawn: number;        // in satoshis
}

export interface PayoutRecord {
  id: string;
  trade_id: string;
  user_principal: string;
  amount: number;                 // in satoshis
  status: 'Pending' | 'Processing' | 'Completed' | 'Failed';
  timestamp: number;
  tx_hash?: string;
}

// IDL Factory for liquidity_pool canister
const liquidityPoolIdlFactory = ({ IDL }: any) => {
  const LiquidityPool = IDL.Record({
    'total_liquidity': IDL.Nat64,
    'available_liquidity': IDL.Nat64,
    'utilized_liquidity': IDL.Nat64,
    'utilization_rate': IDL.Float64,
    'min_liquidity': IDL.Nat64,
    'max_liquidity': IDL.Nat64,
    'timestamp': IDL.Nat64,
    'pool_address': IDL.Text,
  });

  const LiquidityProvider = IDL.Record({
    'provider_id': IDL.Text,
    'user_principal': IDL.Text,
    'provided_amount': IDL.Nat64,
    'share_percentage': IDL.Float64,
    'last_update': IDL.Nat64,
    'total_provided': IDL.Nat64,
    'total_withdrawn': IDL.Nat64,
  });

  const PayoutRecord = IDL.Record({
    'id': IDL.Text,
    'trade_id': IDL.Text,
    'user_principal': IDL.Text,
    'amount': IDL.Nat64,
    'status': IDL.Variant({ 'Pending': IDL.Null, 'Processing': IDL.Null, 'Completed': IDL.Null, 'Failed': IDL.Null }),
    'timestamp': IDL.Nat64,
    'tx_hash': IDL.Opt(IDL.Text),
  });

  const PayoutRequest = IDL.Record({
    'trade_id': IDL.Text,
    'user_principal': IDL.Text,
    'amount': IDL.Nat64,
    'trade_amount': IDL.Nat64,
    'timestamp': IDL.Nat64,
  });

  return IDL.Service({
    'add_liquidity': IDL.Func([IDL.Nat64], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'remove_liquidity': IDL.Func([IDL.Nat64], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'get_pool_status': IDL.Func([], [LiquidityPool], ['query']),
    'get_providers': IDL.Func([], [IDL.Vec(LiquidityProvider)], ['query']),
    'get_payouts': IDL.Func([], [IDL.Vec(PayoutRecord)], ['query']),
    'get_user_payouts': IDL.Func([IDL.Text], [IDL.Vec(PayoutRecord)], ['query']),
    'can_accept_trade': IDL.Func([IDL.Nat64], [IDL.Variant({ 'Ok': IDL.Bool, 'Err': IDL.Text })], ['query']),
    'lock_liquidity_for_trade': IDL.Func([IDL.Text, IDL.Nat64], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'release_locked_liquidity': IDL.Func([IDL.Text, IDL.Nat64], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'process_payout': IDL.Func([PayoutRequest], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
  });
};

// Payout request interface for winning trades
export interface PayoutRequest {
  trade_id: string;
  user_principal: string;
  amount: number;
  trade_amount: number;
  timestamp: number;
}

export interface LiquidityPoolService {
  add_liquidity: (amount: bigint) => Promise<{ Ok: string } | { Err: string }>;
  remove_liquidity: (amount: bigint) => Promise<{ Ok: string } | { Err: string }>;
  get_pool_status: () => Promise<LiquidityPool>;
  get_providers: () => Promise<LiquidityProvider[]>;
  get_payouts: () => Promise<PayoutRecord[]>;
  get_user_payouts: (user_principal: string) => Promise<PayoutRecord[]>;
  can_accept_trade: (potential_payout: bigint) => Promise<{ Ok: boolean } | { Err: string }>;
  lock_liquidity_for_trade: (trade_id: string, potential_payout: bigint) => Promise<{ Ok: string } | { Err: string }>;
  release_locked_liquidity: (trade_id: string, locked_amount: bigint) => Promise<{ Ok: string } | { Err: string }>;
  process_payout: (request: PayoutRequest) => Promise<{ Ok: string } | { Err: string }>;
}

export class LiquidityPoolCanisterService {
  private agent: HttpAgent;
  private canisterId: string = LIQUIDITY_POOL_CANISTER_ID;
  private principal: string | null = null;
  private actor: LiquidityPoolService | null = null;

  constructor() {
    this.agent = new HttpAgent({
      host: NETWORK_CONFIG.icHost,
    });
  }

  // Initialize the actor
  private initializeActor(): void {
    if (!this.actor) {
      this.actor = Actor.createActor(liquidityPoolIdlFactory, {
        agent: this.agent,
        canisterId: this.canisterId,
      }) as LiquidityPoolService;
    }
  }

  // Set the authenticated principal
  setPrincipal(principal: string) {
    this.principal = principal;
  }

  // Add liquidity to the pool
  async addLiquidity(amountSats: number): Promise<string> {
    if (!this.principal) {
      throw new Error('No principal set. Please authenticate first.');
    }

    this.initializeActor();

    try {
      // Adding liquidity to real canister

      // Call real liquidity pool canister
      const result = await this.actor!.add_liquidity(BigInt(amountSats)); // ICP agent expects BigInt for nat64

      if ('Ok' in result) {
        // Real liquidity added successfully
        return result.Ok;
      } else {
        console.error('❌ Failed to add liquidity:', result.Err);
        throw new Error(result.Err);
      }

    } catch (error) {
      console.error('❌ Failed to add liquidity:', error);
      throw new Error(`Failed to add liquidity: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Remove liquidity from the pool
  async removeLiquidity(amountSats: number): Promise<string> {
    if (!this.principal) {
      throw new Error('No principal set. Please authenticate first.');
    }

    this.initializeActor();

    try {
      // Removing liquidity from real canister

      // Call real liquidity pool canister
      const result = await this.actor!.remove_liquidity(BigInt(amountSats)); // ICP agent expects BigInt for nat64

      if ('Ok' in result) {
        // Real liquidity removed successfully
        return result.Ok;
      } else {
        console.error('❌ Failed to remove liquidity:', result.Err);
        throw new Error(result.Err);
      }

    } catch (error) {
      console.error('❌ Failed to remove liquidity:', error);
      throw new Error(`Failed to remove liquidity: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get pool status from real canister
  async getPoolStatus(): Promise<LiquidityPool> {
    this.initializeActor();

    try {
      // Getting real pool status from canister

      // Call real liquidity pool canister
      const poolData = await this.actor!.get_pool_status();

      // Real pool status retrieved

      // Convert BigInt values to numbers for frontend
      const poolStatus: LiquidityPool = {
        total_liquidity: Number(poolData.total_liquidity),
        available_liquidity: Number(poolData.available_liquidity),
        utilized_liquidity: Number(poolData.utilized_liquidity),
        utilization_rate: poolData.utilization_rate,
        min_liquidity: Number(poolData.min_liquidity),
        max_liquidity: Number(poolData.max_liquidity),
        timestamp: Number(poolData.timestamp),
        pool_address: poolData.pool_address,
      };

      return poolStatus;

    } catch (error) {
      console.error('❌ Failed to get real pool status:', error);
      throw new Error(`Failed to get pool status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get liquidity providers from real canister
  async getProviders(): Promise<LiquidityProvider[]> {
    this.initializeActor();

    try {
      // Getting real liquidity providers from canister

      // Call real liquidity pool canister
      const providersData = await this.actor!.get_providers();

      // Real providers retrieved

      // Convert BigInt values to numbers for frontend
      const providers: LiquidityProvider[] = providersData.map((provider: any) => ({
        provider_id: provider.provider_id,
        principal: provider.user_principal, // Map user_principal to principal
        provided_amount: Number(provider.provided_amount),
        share_percentage: provider.share_percentage,
        last_update: Number(provider.last_update),
        total_provided: Number(provider.total_provided),
        total_withdrawn: Number(provider.total_withdrawn),
      }));

      return providers;

    } catch (error) {
      console.error('❌ Failed to get real providers:', error);
      throw new Error(`Failed to get providers: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get payout history from real canister
  async getPayouts(): Promise<PayoutRecord[]> {
    this.initializeActor();

    try {
      // Getting real payout history from canister

      // Call real liquidity pool canister
      const payoutsData = await this.actor!.get_payouts();

      // Real payouts retrieved

      // Convert BigInt values and status to frontend format
      const payouts: PayoutRecord[] = payoutsData.map((payout: any) => ({
        id: payout.id,
        trade_id: payout.trade_id,
        user_principal: payout.user_principal,
        amount: Number(payout.amount),
        status: Object.keys(payout.status)[0] as 'Pending' | 'Processing' | 'Completed' | 'Failed',
        timestamp: Number(payout.timestamp),
        tx_hash: payout.tx_hash ? payout.tx_hash[0] : undefined,
      }));

      return payouts;

    } catch (error) {
      console.error('❌ Failed to get real payouts:', error);
      throw new Error(`Failed to get payouts: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get user payouts from real canister
  async getUserPayouts(userPrincipal: string): Promise<PayoutRecord[]> {
    this.initializeActor();

    try {
      // Getting real user payouts from canister

      // Call real liquidity pool canister
      const payoutsData = await this.actor!.get_user_payouts(userPrincipal);

      // Real user payouts retrieved

      // Convert BigInt values and status to frontend format
      const payouts: PayoutRecord[] = payoutsData.map((payout: any) => ({
        id: payout.id,
        trade_id: payout.trade_id,
        user_principal: payout.user_principal,
        amount: Number(payout.amount),
        status: Object.keys(payout.status)[0] as 'Pending' | 'Processing' | 'Completed' | 'Failed',
        timestamp: Number(payout.timestamp),
        tx_hash: payout.tx_hash ? payout.tx_hash[0] : undefined,
      }));

      return payouts;

    } catch (error) {
      console.error('❌ Failed to get real user payouts:', error);
      throw new Error(`Failed to get user payouts: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ENTERPRISE TRADING SAFETY FUNCTIONS

  // Check if liquidity pool can accept a trade with given potential payout
  async canAcceptTrade(potentialPayoutSats: number): Promise<boolean> {
    this.initializeActor();

    try {
      // Checking liquidity pool capacity for trade

      // Call real liquidity pool canister
      const result = await this.actor!.can_accept_trade(BigInt(potentialPayoutSats)); // ICP agent expects BigInt for nat64

      if ('Ok' in result) {
        // Liquidity check result
        return result.Ok;
      } else {
        console.warn('⚠️ Liquidity check failed:', result.Err);
        throw new Error(result.Err);
      }

    } catch (error) {
      console.error('❌ Failed to check liquidity capacity:', error);
      throw new Error(`Liquidity check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Lock liquidity for a trade
  async lockLiquidityForTrade(tradeId: string, potentialPayoutSats: number): Promise<string> {
    this.initializeActor();

    try {
      // Locking liquidity for trade

      // Call real liquidity pool canister
      const result = await this.actor!.lock_liquidity_for_trade(tradeId, BigInt(potentialPayoutSats)); // ICP agent expects BigInt for nat64

      if ('Ok' in result) {
        // Liquidity locked successfully
        return result.Ok;
      } else {
        console.error('❌ Failed to lock liquidity:', result.Err);
        throw new Error(result.Err);
      }

    } catch (error) {
      console.error('❌ Failed to lock liquidity:', error);
      throw new Error(`Failed to lock liquidity: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Release locked liquidity when trade completes (lose or expire)
  async releaseLiquidityForTrade(tradeId: string, lockedAmountSats: number): Promise<string> {
    this.initializeActor();

    try {
      // Releasing locked liquidity for trade

      // Call real liquidity pool canister
      const result = await this.actor!.release_locked_liquidity(tradeId, BigInt(lockedAmountSats)); // ICP agent expects BigInt for nat64

      if ('Ok' in result) {
        // Liquidity released successfully
        return result.Ok;
      } else {
        console.error('❌ Failed to release liquidity:', result.Err);
        throw new Error(result.Err);
      }

    } catch (error) {
      console.error('❌ Failed to release liquidity:', error);
      throw new Error(`Failed to release liquidity: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Convert BTC to satoshis
  btcToSatoshis(btc: number): number {
    return Math.floor(btc * 100000000);
  }

  // Process winning trade payout from liquidity pool
  async processWinningTradePayout(payoutRequest: PayoutRequest): Promise<string> {
    this.initializeActor();

    try {
      // Processing winning trade payout

      // Call real liquidity pool canister - using any to handle Candid type conversion
      const candidPayoutRequest: any = {
        trade_id: payoutRequest.trade_id,
        user_principal: payoutRequest.user_principal,
        amount: BigInt(payoutRequest.amount), // ICP agent expects BigInt for nat64
        trade_amount: BigInt(payoutRequest.trade_amount), // ICP agent expects BigInt for nat64
        timestamp: BigInt(payoutRequest.timestamp), // ICP agent expects BigInt for nat64
      };
      
      const result = await this.actor!.process_payout(candidPayoutRequest);

      if ('Ok' in result) {
        // Winning trade payout processed successfully
        return result.Ok;
      } else {
        console.error('❌ Failed to process winning trade payout:', result.Err);
        throw new Error(result.Err);
      }

    } catch (error) {
      console.error('❌ Failed to process winning trade payout:', error);
      throw new Error(`Failed to process payout: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Convert satoshis to BTC
  satoshisToBtc(satoshis: number): number {
    return satoshis / 100000000;
  }
}

// Export singleton instance
export const liquidityPoolService = new LiquidityPoolCanisterService();
