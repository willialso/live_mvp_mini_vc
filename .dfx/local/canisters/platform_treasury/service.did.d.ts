import type { Principal } from '@dfinity/principal';
import type { ActorMethod } from '@dfinity/agent';
import type { IDL } from '@dfinity/candid';

export interface AdminDepositRequest {
  'admin_secret' : string,
  'description' : string,
  'amount_e8s' : bigint,
}
export interface AdminWithdrawalRequest {
  'destination_address' : string,
  'admin_secret' : string,
  'description' : string,
  'amount_e8s' : bigint,
}
export interface PlatformTreasury {
  'admin_funds' : bigint,
  'platform_expenses' : bigint,
  'platform_revenue' : bigint,
  'last_updated' : bigint,
  'created_at' : bigint,
  'total_processed' : bigint,
  'emergency_reserve' : bigint,
}
export interface RevenueCollectionRequest {
  'source' : string,
  'description' : string,
  'amount_e8s' : bigint,
}
export interface TreasuryTransaction {
  'id' : string,
  'status' : { 'Failed' : null } |
    { 'Processing' : null } |
    { 'Completed' : null } |
    { 'Pending' : null },
  'transaction_type' : { 'AdminDeposit' : null } |
    { 'AdminWithdrawal' : null } |
    { 'EmergencyReserve' : null } |
    { 'PlatformRevenue' : null } |
    { 'PlatformExpense' : null } |
    { 'LiquidityTransfer' : null },
  'description' : string,
  'timestamp' : bigint,
  'tx_hash' : [] | [string],
  'amount' : bigint,
  'admin_principal' : string,
}
export interface _SERVICE {
  'add_emergency_reserve' : ActorMethod<
    [bigint, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_deposit_funds' : ActorMethod<
    [AdminDepositRequest],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_withdraw_funds' : ActorMethod<
    [AdminWithdrawalRequest],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'collect_platform_revenue' : ActorMethod<
    [RevenueCollectionRequest],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'emergency_freeze' : ActorMethod<
    [string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'emergency_reset' : ActorMethod<
    [string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'get_admin' : ActorMethod<[], [] | [string]>,
  'get_available_funds' : ActorMethod<[], bigint>,
  'get_transaction_by_id' : ActorMethod<[string], [] | [TreasuryTransaction]>,
  'get_transaction_history' : ActorMethod<[], Array<TreasuryTransaction>>,
  'get_transactions_by_type' : ActorMethod<
    [
      { 'AdminDeposit' : null } |
        { 'AdminWithdrawal' : null } |
        { 'EmergencyReserve' : null } |
        { 'PlatformRevenue' : null } |
        { 'PlatformExpense' : null } |
        { 'LiquidityTransfer' : null },
    ],
    Array<TreasuryTransaction>
  >,
  'get_treasury_balance' : ActorMethod<[], bigint>,
  'get_treasury_status' : ActorMethod<[], PlatformTreasury>,
  'record_platform_expense' : ActorMethod<
    [bigint, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'set_admin' : ActorMethod<[string], { 'Ok' : null } | { 'Err' : string }>,
  'set_admin_secret' : ActorMethod<
    [string, string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'use_emergency_reserve' : ActorMethod<
    [bigint, string, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
