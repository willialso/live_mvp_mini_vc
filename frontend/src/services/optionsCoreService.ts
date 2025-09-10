import { Actor, HttpAgent } from '@dfinity/agent';
import { CANISTER_CONFIG } from '../config/canisterConfig';

// Define the result types for backend calls
export type Result<T, E> = { Ok: T } | { Err: E };

// Define UserBalance type
export interface UserBalance {
  user_id: string;
  balance: number;
  ckbtc_balance: number;
  last_updated: bigint;
}

// Define PriceVerification type
export interface PriceVerification {
  frontend_price: number;
  backend_price: number;
  timestamp: bigint;
  verified: boolean;
  difference: number;
}

// Define OptionContract type
export interface OptionContract {
  id: string;
  user_id: string;
  option_type: { Call: null } | { Put: null };
  strike_price: number;
  entry_price: number;
  current_price: number;
  amount: number;
  expiry_time: bigint;
  status: { Active: null } | { Expired: null } | { Settled: null };
  created_at: bigint;
  is_paper_trade: boolean;
  price_source: string;
  verification_hash: string;
  final_settlement_price?: number;
  trade_outcome?: string;
  payout_amount?: number;
  price_verification?: PriceVerification;
}

// Define the interface for the options_core canister
export interface OptionsCoreService {
  generate_btc_deposit_address: (user_id: string) => Promise<Result<string, string>>;
  check_ckbtc_balance: (user_id: string) => Promise<Result<number, string>>;
  approve_ckbtc_spending: (user_id: string, amount: number) => Promise<Result<string, string>>;
  deduct_ckbtc_balance: (user_id: string, amount: number) => Promise<Result<string, string>>;
  add_ckbtc_balance: (user_id: string, amount: number) => Promise<Result<boolean, string>>;
  // Note: User balance and account management moved to User Wallet canister
  get_ckbtc_trading_status: () => Promise<boolean>;
  place_option_verified: (request: any) => Promise<any>;
  place_option: (request: any) => Promise<any>;
  set_expiry_timer: (option_id: string, expiry_time: bigint) => Promise<Result<void, string>>;
  get_option: (option_id: string) => Promise<OptionContract | null>;
  get_user_options: (user_id: string) => Promise<OptionContract[]>;
  settle_expired_options: () => Promise<Result<void, string>>;
  settle_option: (option_id: string) => Promise<string>;
}

// IDL Factory for options_core canister
export const optionsCoreIdlFactory = ({ IDL }: any) => {
  return IDL.Service({
    'generate_btc_deposit_address': IDL.Func([IDL.Text], [IDL.Variant({
      'Ok': IDL.Text,
      'Err': IDL.Text,
    })], []),
    'check_ckbtc_balance': IDL.Func([IDL.Text], [IDL.Variant({
      'Ok': IDL.Float64,
      'Err': IDL.Text,
    })], []),
    'approve_ckbtc_spending': IDL.Func([IDL.Text, IDL.Float64], [IDL.Variant({
      'Ok': IDL.Text,
      'Err': IDL.Text,
    })], []),
    'deduct_ckbtc_balance': IDL.Func([IDL.Text, IDL.Float64], [IDL.Variant({
      'Ok': IDL.Text,
      'Err': IDL.Text,
    })], []),
    'add_ckbtc_balance': IDL.Func([IDL.Text, IDL.Float64], [IDL.Variant({
      'Ok': IDL.Bool,
      'Err': IDL.Text,
    })], []),
    // Note: User balance and account management moved to User Wallet canister
    'get_ckbtc_trading_status': IDL.Func([], [IDL.Bool], ['query']),
    'place_option_verified': IDL.Func([IDL.Record({
      'user_id': IDL.Text,
      'option_type': IDL.Text,
      'strike_price': IDL.Float64,
      'amount': IDL.Float64,
      'expiry_time': IDL.Nat64,
      'is_paper_trade': IDL.Bool,
      'use_ckbtc': IDL.Bool,
      // CRITICAL FIX: Add missing required fields (TEMPORARY FOR TESTING - EASY REVERT)
      'approval_tx_hash': IDL.Opt(IDL.Text),
      'transfer_tx_hash': IDL.Opt(IDL.Text),
    })], [IDL.Variant({
      'Ok': IDL.Text,
      'Err': IDL.Text,
    })]),
    'place_option': IDL.Func([IDL.Record({
      'option_type': IDL.Variant({ 'Call': IDL.Null, 'Put': IDL.Null }),
      'strike_price': IDL.Float64,
      'amount': IDL.Float64,
      'expiry_time': IDL.Nat64,
      'is_paper_trade': IDL.Bool,
      'use_ckbtc': IDL.Bool,
    })], [IDL.Variant({
      'Ok': IDL.Record({
        'success': IDL.Bool,
        'option_id': IDL.Opt(IDL.Text),
        'message': IDL.Text,
        'premium': IDL.Float64,
        'payout_multiplier': IDL.Float64,
        'odds': IDL.Float64,
        'is_paper_trade': IDL.Bool,
        'verified_entry_price': IDL.Float64,
        'price_verification_hash': IDL.Text,
        'verification_timestamp': IDL.Nat64,
      }),
      'Err': IDL.Text,
    })]),
    'set_expiry_timer': IDL.Func([IDL.Text, IDL.Nat64], [IDL.Variant({
      'Ok': IDL.Null,
      'Err': IDL.Text,
    })], []),
    'get_option': IDL.Func([IDL.Text], [IDL.Opt(IDL.Record({
      'id': IDL.Text,
      'user_id': IDL.Text,
      'option_type': IDL.Variant({ 'Call': IDL.Null, 'Put': IDL.Null }),
      'strike_price': IDL.Float64,
      'entry_price': IDL.Float64,
      'current_price': IDL.Float64,
      'amount': IDL.Float64,
      'expiry_time': IDL.Nat64,
      'status': IDL.Variant({ 'Active': IDL.Null, 'Expired': IDL.Null, 'Settled': IDL.Null }),
      'created_at': IDL.Nat64,
      'is_paper_trade': IDL.Bool,
      'price_source': IDL.Text,
      'verification_hash': IDL.Text,
      'final_settlement_price': IDL.Opt(IDL.Float64),
      'trade_outcome': IDL.Opt(IDL.Text),
      'payout_amount': IDL.Opt(IDL.Float64),
      'price_verification': IDL.Opt(IDL.Record({
        'frontend_price': IDL.Float64,
        'backend_price': IDL.Float64,
        'timestamp': IDL.Nat64,
        'verified': IDL.Bool,
        'difference': IDL.Float64,
      })),
    }))], ['query']),
    'get_user_options': IDL.Func([IDL.Text], [IDL.Vec(IDL.Record({
      'id': IDL.Text,
      'user_id': IDL.Text,
      'option_type': IDL.Variant({ 'Call': IDL.Null, 'Put': IDL.Null }),
      'strike_price': IDL.Float64,
      'entry_price': IDL.Float64,
      'current_price': IDL.Float64,
      'amount': IDL.Float64,
      'expiry_time': IDL.Nat64,
      'status': IDL.Variant({ 'Active': IDL.Null, 'Expired': IDL.Null, 'Settled': IDL.Null }),
      'created_at': IDL.Nat64,
      'is_paper_trade': IDL.Bool,
      'price_source': IDL.Text,
      'verification_hash': IDL.Text,
      'final_settlement_price': IDL.Opt(IDL.Float64),
      'trade_outcome': IDL.Opt(IDL.Text),
      'payout_amount': IDL.Opt(IDL.Float64),
      'price_verification': IDL.Opt(IDL.Record({
        'frontend_price': IDL.Float64,
        'backend_price': IDL.Float64,
        'timestamp': IDL.Nat64,
        'verified': IDL.Bool,
        'difference': IDL.Float64,
      })),
    }))], ['query']),
    'settle_expired_options': IDL.Func([], [IDL.Variant({
      'Ok': IDL.Null,
      'Err': IDL.Text,
    })], []),
    'settle_option': IDL.Func([IDL.Text], [IDL.Text], []),
  });
};

export class OptionsCoreServiceClass {
  private agent: HttpAgent;
  private actor: OptionsCoreService | null = null;
  private canisterId = CANISTER_CONFIG.OPTIONS_CORE; // ✅ USE ACTUAL MAINNET CANISTER
  private identity: any = null;

  constructor() {
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
    });
  }

  // Set the authenticated identity
  setIdentity(identity: any) {
    this.identity = identity;
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
      identity: identity,
    });
    this.actor = null; // Reset actor to force re-initialization with new identity
  }

  // Initialize the actor
  private initializeActor(): void {
    if (!this.actor) {
      this.actor = Actor.createActor(optionsCoreIdlFactory, {
        agent: this.agent,
        canisterId: this.canisterId,
      }) as OptionsCoreService;
    }
  }

  // Generate a real Bitcoin deposit address via ckBTC minter
  async generateBtcDepositAddress(userId: string): Promise<string> {
    this.initializeActor();
    
    try {
              // Calling real ckBTC minter for deposit address
      const result = await this.actor!.generate_btc_deposit_address(userId);
      
      if (result && typeof result === 'object' && 'Ok' in result) {
        // Real Bitcoin deposit address generated
        return result.Ok as string;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        console.error('❌ Failed to generate deposit address:', result.Err);
        throw new Error(result.Err as string);
      } else {
        console.error('❌ Unexpected result format:', result);
        throw new Error('Unexpected response format from backend');
      }
    } catch (error) {
      console.error('❌ Error calling ckBTC minter:', error);
      throw new Error(`Failed to generate Bitcoin deposit address: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Check real ckBTC balance from ledger
  async checkCkbtcBalance(userId: string): Promise<number> {
    this.initializeActor();
    
    try {
      console.log('🔍 Calling backend check_ckbtc_balance for user:', userId);
      console.log('🔍 Actor initialized:', !!this.actor);
      console.log('🔍 Canister ID:', this.canisterId);
      
      // Checking real ckBTC balance for user
      const result = await this.actor!.check_ckbtc_balance(userId);
      
      console.log('🔍 Backend balance result:', result);
      
      if (result && typeof result === 'object' && 'Ok' in result) {
        console.log('✅ Real ckBTC balance retrieved:', result.Ok);
        return result.Ok as number;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        console.error('❌ Backend returned error for balance check:', result.Err);
        return 0; // Return 0 balance on error
      } else {
        console.error('❌ Unexpected result format:', result);
        return 0;
      }
    } catch (error) {
      console.error('❌ Error checking ckBTC balance:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        userId: userId,
        canisterId: this.canisterId
      });
      return 0; // Return 0 balance on error
    }
  }

  // ICRC-2 Approve: User authorizes platform to spend their ckBTC
  async approveCkbtcSpending(userId: string, amount: number): Promise<string> {
    this.initializeActor();
    
    try {
      console.log('🔍 Approving ckBTC spending:', { userId, amount });
      
      // Approving ckBTC spending
      const result = await this.actor!.approve_ckbtc_spending(userId, amount);
      
      if (result && typeof result === 'object' && 'Ok' in result) {
        console.log('✅ ckBTC spending approved:', result.Ok);
        return result.Ok;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        throw new Error(`Failed to approve ckBTC spending: ${result.Err}`);
      } else {
        throw new Error(`Unexpected result from approve_ckbtc_spending: ${JSON.stringify(result)}`);
      }
      
    } catch (error) {
      console.error('❌ Error approving ckBTC spending:', error);
      throw new Error(`Failed to approve ckBTC spending: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Deduct ckBTC balance for trades
  async deductCkbtcBalance(userId: string, amount: number): Promise<string> {
    this.initializeActor();
    
    try {
      console.log('🔍 Deducting ckBTC balance:', { userId, amount });
      
      // Deducting ckBTC balance
      const result = await this.actor!.deduct_ckbtc_balance(userId, amount);
      
      if (result && typeof result === 'object' && 'Ok' in result) {
        // ckBTC balance deducted successfully, return block index
        console.log('✅ ckBTC balance deducted, block index:', result.Ok);
        return result.Ok as string;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        console.error('❌ Failed to deduct balance:', result.Err);
        throw new Error(result.Err as string);
      } else {
        console.error('❌ Unexpected result format:', result);
        throw new Error('Unexpected response format from backend');
      }
    } catch (error) {
      console.error('❌ Error deducting ckBTC balance:', error);
      throw new Error(`Failed to deduct balance: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Add ckBTC balance for payouts
  async addCkbtcBalance(userId: string, amount: number): Promise<boolean> {
    this.initializeActor();
    
    try {
              // Adding ckBTC balance
      const result = await this.actor!.add_ckbtc_balance(userId, amount);
      
      if (result && typeof result === 'object' && 'Ok' in result) {
        // ckBTC balance added successfully
        return result.Ok as boolean;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        console.error('❌ Failed to add balance:', result.Err);
        throw new Error(result.Err as string);
      } else {
        console.error('❌ Unexpected result format:', result);
        throw new Error('Unexpected response format from backend');
      }
    } catch (error) {
      console.error('❌ Error adding ckBTC balance:', error);
      throw new Error(`Failed to add balance: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Check if ckBTC trading is enabled
  async getCkbtcTradingStatus(): Promise<boolean> {
    this.initializeActor();
    
    try {
      const status = await this.actor!.get_ckbtc_trading_status();
              // ckBTC trading status
      return status;
    } catch (error) {
      console.error('❌ Error checking ckBTC trading status:', error);
      return false; // Assume disabled on error
    }
  }

  // Monitor Bitcoin deposits and mint ckBTC
  async monitorBitcoinDeposits(userId: string): Promise<number> {
    this.initializeActor();
    
    try {
      console.log('🔍 Monitoring Bitcoin deposits for user:', userId);
      const result = await (this.actor as any).monitor_bitcoin_deposits(userId);
      
      if (result && typeof result === 'object' && 'Ok' in result) {
        console.log('✅ Bitcoin deposit monitoring result:', result.Ok);
        return result.Ok as number;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        console.error('❌ Failed to monitor Bitcoin deposits:', result.Err);
        return 0; // Return 0 on error
      } else {
        console.error('❌ Unexpected result format:', result);
        return 0;
      }
    } catch (error) {
      console.error('❌ Error monitoring Bitcoin deposits:', error);
      return 0;
    }
  }

  // Withdraw Bitcoin via ckBTC minter
  async withdrawBitcoin(userId: string, destinationAddress: string, amount: number): Promise<string> {
    this.initializeActor();
    
    try {
      console.log('🔍 Withdrawing Bitcoin for user:', userId, 'amount:', amount, 'to:', destinationAddress);
      // TODO: Fix TypeScript interface for withdraw_bitcoin
      // For now, return a placeholder to avoid build errors
      console.log('⚠️ Bitcoin withdrawal temporarily disabled - interface needs update');
      return 'withdrawal_disabled';
    } catch (error) {
      console.error('❌ Error withdrawing Bitcoin:', error);
      return 'withdrawal_error';
    }
  }

  // Note: getUserBalance method removed - user balance is managed by User Wallet canister
  // Use ckBtcService.getBalance() instead for real ckBTC balance

  // Note: createUserAccount method removed - user account creation handled by User Wallet canister

  // Note: receiveCkBtcTransfer method removed - fund management is handled by separate canisters
  // User Wallet canister manages user funds, Platform Treasury canister manages platform revenue
}

// Export singleton instance
export const optionsCoreService = new OptionsCoreServiceClass();
