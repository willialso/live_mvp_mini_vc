import { Actor, HttpAgent } from '@dfinity/agent';
import { CANISTER_CONFIG } from '../config/canisterConfig';

// Define the result types for backend calls
export type Result<T, E> = { Ok: T } | { Err: E };

// Define PlatformTreasury type
export interface PlatformTreasury {
  admin_funds: bigint;
  platform_revenue: bigint;
  platform_expenses: bigint;
  emergency_reserve: bigint;
  total_processed: bigint;
  created_at: bigint;
  last_updated: bigint;
}

// Define TreasuryTransaction type
export interface TreasuryTransaction {
  id: string;
  transaction_type: { AdminDeposit: null } | { AdminWithdrawal: null } | { PlatformRevenue: null } | { PlatformExpense: null } | { EmergencyReserve: null } | { LiquidityTransfer: null };
  amount: bigint;
  timestamp: bigint;
  tx_hash: [] | [string];
  status: { Pending: null } | { Processing: null } | { Completed: null } | { Failed: null };
  description: string;
  admin_principal: string;
}

// Define request types
export interface AdminDepositRequest {
  amount_e8s: bigint;
  admin_secret: string;
  description: string;
}

export interface AdminWithdrawalRequest {
  amount_e8s: bigint;
  destination_address: string;
  admin_secret: string;
  description: string;
}

export interface RevenueCollectionRequest {
  amount_e8s: bigint;
  source: string;
  description: string;
}

// Define the interface for the platform_treasury canister
export interface PlatformTreasuryService {
  get_treasury_status: () => Promise<PlatformTreasury>;
  get_treasury_balance: () => Promise<bigint>;
  get_available_funds: () => Promise<bigint>;
  admin_deposit_funds: (request: AdminDepositRequest) => Promise<Result<string, string>>;
  admin_withdraw_funds: (request: AdminWithdrawalRequest) => Promise<Result<string, string>>;
  collect_platform_revenue: (request: RevenueCollectionRequest) => Promise<Result<string, string>>;
  record_platform_expense: (amount_e8s: bigint, description: string) => Promise<Result<string, string>>;
  add_emergency_reserve: (amount_e8s: bigint, admin_secret: string) => Promise<Result<string, string>>;
  use_emergency_reserve: (amount_e8s: bigint, admin_secret: string, description: string) => Promise<Result<string, string>>;
  get_transaction_history: () => Promise<TreasuryTransaction[]>;
  get_transaction_by_id: (transaction_id: string) => Promise<[] | [TreasuryTransaction]>;
  get_transactions_by_type: (transaction_type: any) => Promise<TreasuryTransaction[]>;
  set_admin: (new_admin: string) => Promise<Result<null, string>>;
  set_admin_secret: (new_secret: string, current_secret: string) => Promise<Result<null, string>>;
  get_admin: () => Promise<[] | [string]>;
  emergency_freeze: (admin_secret: string) => Promise<Result<null, string>>;
  emergency_reset: (admin_secret: string) => Promise<Result<null, string>>;
}

// Create the IDL factory for the platform_treasury canister
const platformTreasuryIdlFactory = ({ IDL }: { IDL: any }) => {
  const PlatformTreasury = IDL.Record({
    'admin_funds': IDL.Nat64,
    'platform_revenue': IDL.Nat64,
    'platform_expenses': IDL.Nat64,
    'emergency_reserve': IDL.Nat64,
    'total_processed': IDL.Nat64,
    'created_at': IDL.Nat64,
    'last_updated': IDL.Nat64,
  });

  const TreasuryTransaction = IDL.Record({
    'id': IDL.Text,
    'transaction_type': IDL.Variant({
      'AdminDeposit': IDL.Null,
      'AdminWithdrawal': IDL.Null,
      'PlatformRevenue': IDL.Null,
      'PlatformExpense': IDL.Null,
      'EmergencyReserve': IDL.Null,
      'LiquidityTransfer': IDL.Null,
    }),
    'amount': IDL.Nat64,
    'timestamp': IDL.Nat64,
    'tx_hash': IDL.Opt(IDL.Text),
    'status': IDL.Variant({
      'Pending': IDL.Null,
      'Processing': IDL.Null,
      'Completed': IDL.Null,
      'Failed': IDL.Null,
    }),
    'description': IDL.Text,
    'admin_principal': IDL.Text,
  });

  const AdminDepositRequest = IDL.Record({
    'amount_e8s': IDL.Nat64,
    'admin_secret': IDL.Text,
    'description': IDL.Text,
  });

  const AdminWithdrawalRequest = IDL.Record({
    'amount_e8s': IDL.Nat64,
    'destination_address': IDL.Text,
    'admin_secret': IDL.Text,
    'description': IDL.Text,
  });

  const RevenueCollectionRequest = IDL.Record({
    'amount_e8s': IDL.Nat64,
    'source': IDL.Text,
    'description': IDL.Text,
  });

  return IDL.Service({
    'get_treasury_status': IDL.Func([], [PlatformTreasury], ['query']),
    'get_treasury_balance': IDL.Func([], [IDL.Nat64], ['query']),
    'get_available_funds': IDL.Func([], [IDL.Nat64], ['query']),
    'admin_deposit_funds': IDL.Func([AdminDepositRequest], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'admin_withdraw_funds': IDL.Func([AdminWithdrawalRequest], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'collect_platform_revenue': IDL.Func([RevenueCollectionRequest], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'record_platform_expense': IDL.Func([IDL.Nat64, IDL.Text], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'add_emergency_reserve': IDL.Func([IDL.Nat64, IDL.Text], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'use_emergency_reserve': IDL.Func([IDL.Nat64, IDL.Text, IDL.Text], [IDL.Variant({ 'Ok': IDL.Text, 'Err': IDL.Text })], []),
    'get_transaction_history': IDL.Func([], [IDL.Vec(TreasuryTransaction)], ['query']),
    'get_transaction_by_id': IDL.Func([IDL.Text], [IDL.Opt(TreasuryTransaction)], ['query']),
    'get_transactions_by_type': IDL.Func([IDL.Variant({
      'AdminDeposit': IDL.Null,
      'AdminWithdrawal': IDL.Null,
      'PlatformRevenue': IDL.Null,
      'PlatformExpense': IDL.Null,
      'EmergencyReserve': IDL.Null,
      'LiquidityTransfer': IDL.Null,
    })], [IDL.Vec(TreasuryTransaction)], ['query']),
    'set_admin': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'set_admin_secret': IDL.Func([IDL.Text, IDL.Text], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'get_admin': IDL.Func([], [IDL.Opt(IDL.Text)], ['query']),
    'emergency_freeze': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'emergency_reset': IDL.Func([IDL.Text], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
  });
};

export class PlatformTreasuryServiceClass {
  private agent: HttpAgent;
  private actor: PlatformTreasuryService | null = null;
  private canisterId = CANISTER_CONFIG.PLATFORM_TREASURY;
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

  private initializeActor() {
    if (!this.identity) {
      throw new Error('Identity not set');
    }

    this.actor = Actor.createActor<PlatformTreasuryService>(platformTreasuryIdlFactory, {
      agent: this.agent,
      canisterId: this.canisterId,
    });
  }

  // Treasury Management
  async getTreasuryStatus(): Promise<PlatformTreasury> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_treasury_status();
  }

  async getTreasuryBalance(): Promise<bigint> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_treasury_balance();
  }

  async getAvailableFunds(): Promise<bigint> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_available_funds();
  }

  // Admin Deposit Management
  async adminDepositFunds(request: AdminDepositRequest): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.admin_deposit_funds(request);
  }

  async adminWithdrawFunds(request: AdminWithdrawalRequest): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.admin_withdraw_funds(request);
  }

  // Platform Revenue Management
  async collectPlatformRevenue(request: RevenueCollectionRequest): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.collect_platform_revenue(request);
  }

  async recordPlatformExpense(amountE8s: bigint, description: string): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.record_platform_expense(amountE8s, description);
  }

  // Emergency Reserve Management
  async addEmergencyReserve(amountE8s: bigint, adminSecret: string): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.add_emergency_reserve(amountE8s, adminSecret);
  }

  async useEmergencyReserve(amountE8s: bigint, adminSecret: string, description: string): Promise<Result<string, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.use_emergency_reserve(amountE8s, adminSecret, description);
  }

  // Transaction Management
  async getTransactionHistory(): Promise<TreasuryTransaction[]> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_transaction_history();
  }

  async getTransactionById(transactionId: string): Promise<[] | [TreasuryTransaction]> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_transaction_by_id(transactionId);
  }

  async getTransactionsByType(transactionType: any): Promise<TreasuryTransaction[]> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_transactions_by_type(transactionType);
  }

  // Admin Management
  async setAdmin(newAdmin: string): Promise<Result<null, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.set_admin(newAdmin);
  }

  async setAdminSecret(newSecret: string, currentSecret: string): Promise<Result<null, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.set_admin_secret(newSecret, currentSecret);
  }

  async getAdmin(): Promise<[] | [string]> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.get_admin();
  }

  // Emergency Controls
  async emergencyFreeze(adminSecret: string): Promise<Result<null, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.emergency_freeze(adminSecret);
  }

  async emergencyReset(adminSecret: string): Promise<Result<null, string>> {
    if (!this.actor) {
      throw new Error('Platform Treasury service not initialized');
    }
    return await this.actor.emergency_reset(adminSecret);
  }
}

// Export singleton instance
export const platformTreasuryService = new PlatformTreasuryServiceClass();
