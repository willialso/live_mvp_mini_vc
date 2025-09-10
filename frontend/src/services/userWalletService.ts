import { Actor, HttpAgent } from '@dfinity/agent';
import { CANISTER_CONFIG } from '../config/canisterConfig';

// Define the result types for backend calls
export type Result<T, E> = { Ok: T } | { Err: E };

// Define UserWallet type
export interface UserWallet {
  principal: string;
  ckbtc_balance: number;
  platform_balance: number;
  deposit_address: string;
  total_deposited: number;
  total_withdrawn: number;
  total_trades: number;
  total_winnings: number;
  created_at: number;
  last_activity: number;
}

// Define Transaction type
export interface Transaction {
  id: string;
  transaction_type: { Deposit: null } | { Withdrawal: null } | { Trade: null } | { Payout: null } | { Fee: null };
  amount: number;
  timestamp: number;
  tx_hash: [] | [string];
  status: { Pending: null } | { Processing: null } | { Completed: null } | { Failed: null };
  description: string;
}

// Define the interface for the user_wallet canister - CORRECT INTERFACE
export interface UserWalletService {
  create_user_wallet: () => Promise<Result<UserWallet, string>>;
  get_user_wallet: () => Promise<Result<UserWallet, string>>;
  get_user_wallet_by_principal: (principal: string) => Promise<Result<UserWallet, string>>;
  sync_ckbtc_balance: () => Promise<Result<bigint, string>>;
  update_platform_balance: (amount: bigint, operation: string) => Promise<Result<bigint, string>>;
  add_transaction: (transaction: string) => Promise<Result<string, string>>;
  get_transaction_history: () => Promise<Result<string[], string>>;
  get_transaction_by_id: (transaction_id: string) => Promise<Result<string, string>>;
  generate_btc_deposit_address: (user_principal: string) => Promise<Result<string, string>>;
  check_ckbtc_balance: (user_principal: string) => Promise<Result<bigint, string>>;
  set_admin: (new_admin: string) => Promise<Result<null, string>>;
  get_admin: () => Promise<[] | [string]>;
  get_all_wallets: () => Promise<Result<UserWallet[], string>>;
  get_wallet_count: () => Promise<bigint>;
}

// Create the IDL factory for the user_wallet canister - CORRECT INTERFACE
const userWalletIdlFactory = ({ IDL }: { IDL: any }) => {
  const UserWallet = IDL.Record({
    'principal': IDL.Text,
    'ckbtc_balance': IDL.Nat64,
    'platform_balance': IDL.Nat64,
    'deposit_address': IDL.Text,
    'total_deposited': IDL.Nat64,
    'total_withdrawn': IDL.Nat64,
    'total_trades': IDL.Nat64,
    'total_winnings': IDL.Nat64,
    'created_at': IDL.Nat64,
    'last_activity': IDL.Nat64,
  });

  return IDL.Service({
    'create_user_wallet': IDL.Func([], [IDL.Variant({ 'Ok': UserWallet, 'Err': IDL.Text })], []),
    'get_user_wallet': IDL.Func([], [IDL.Variant({ 'Ok': UserWallet, 'Err': IDL.Text })], ['query']),
    'get_user_wallet_by_principal': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': UserWallet, 'Err': IDL.Text })], ['query']),
    'sync_ckbtc_balance': IDL.Func([], [IDL.Variant({ 'Ok': IDL.Nat64, 'Err': IDL.Text })], []),
    'update_platform_balance': IDL.Func([IDL.Nat64, IDL.Text], [IDL.Variant({ 'Ok': IDL.Nat64, 'Err': IDL.Text })], []),
    'add_transaction': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'get_transaction_history': IDL.Func([], [IDL.Variant({ 'Ok': IDL.Vec(IDL.Text), 'Err': IDL.Text })], ['query']),
    'get_transaction_by_id': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], ['query']),
    'generate_btc_deposit_address': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'check_ckbtc_balance': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Nat64, 'Err': IDL.Text })], []),
    'set_admin': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'get_admin': IDL.Func([], [IDL.Opt(IDL.Text)], ['query']),
    'get_all_wallets': IDL.Func([], [IDL.Variant({ 'Ok': IDL.Vec(UserWallet), 'Err': IDL.Text })], ['query']),
    'get_wallet_count': IDL.Func([], [IDL.Nat64], ['query']),
  });
};

export class UserWalletServiceClass {
  private agent: HttpAgent;
  private actor: UserWalletService | null = null;
  private canisterId = CANISTER_CONFIG.USER_WALLET;
  private identity: any = null;

  constructor() {
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
    });
  }

  // Set the authenticated identity
  setIdentity(identity: any) {
    this.identity = identity;
    if (this.identity) {
      this.agent.replaceIdentity(this.identity);
      this.initializeActor();
    }
  }

  // Set the principal for the service
  setPrincipal(principal: string) {
    // Principal is handled by the identity
  }

  private initializeActor() {
    if (!this.identity) {
      throw new Error('Identity not set');
    }

    this.actor = Actor.createActor<UserWalletService>(userWalletIdlFactory, {
      agent: this.agent,
      canisterId: this.canisterId,
    });
  }

  // User Wallet Management
  async createUserWallet(): Promise<Result<UserWallet, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.create_user_wallet();
  }

  async getUserWallet(): Promise<Result<UserWallet, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_user_wallet();
  }

  async getUserWalletByPrincipal(principal: string): Promise<Result<UserWallet, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_user_wallet_by_principal(principal);
  }

  // Balance Management
  async syncCkBtcBalance(): Promise<Result<bigint, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.sync_ckbtc_balance();
  }

  async updatePlatformBalance(amount: bigint, operation: string): Promise<Result<bigint, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.update_platform_balance(amount, operation);
  }

  // Transaction Management
  async addTransaction(transaction: Transaction): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.add_transaction(JSON.stringify(transaction));
  }

  async getTransactionHistory(): Promise<Result<string[], string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_transaction_history();
  }

  async getTransactionById(transactionId: string): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_transaction_by_id(transactionId);
  }

  // ckBTC Integration
  async generateBtcDepositAddress(userPrincipal: string): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.generate_btc_deposit_address(userPrincipal);
  }

  async checkCkBtcBalance(userPrincipal: string): Promise<Result<bigint, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.check_ckbtc_balance(userPrincipal);
  }

  // Admin Functions
  async setAdmin(newAdmin: string): Promise<Result<null, string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.set_admin(newAdmin);
  }

  async getAdmin(): Promise<[] | [string]> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_admin();
  }

  async getAllWallets(): Promise<Result<UserWallet[], string>> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_all_wallets();
  }

  async getWalletCount(): Promise<bigint> {
    if (!this.actor) {
      throw new Error('User Wallet service not initialized');
    }
    return await this.actor.get_wallet_count();
  }
}

// Export singleton instance
export const userWalletService = new UserWalletServiceClass();
