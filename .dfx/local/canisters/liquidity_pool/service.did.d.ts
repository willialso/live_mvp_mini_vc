import type { Principal } from '@dfinity/principal';
import type { ActorMethod } from '@dfinity/agent';
import type { IDL } from '@dfinity/candid';

export interface LiquidityPool {
  'utilization_rate' : number,
  'available_liquidity' : bigint,
  'utilized_liquidity' : bigint,
  'total_liquidity' : bigint,
  'timestamp' : bigint,
  'max_liquidity' : bigint,
  'min_liquidity' : bigint,
  'pool_address' : string,
}
export interface LiquidityProvider {
  'user_principal' : string,
  'provided_amount' : bigint,
  'provider_id' : string,
  'share_percentage' : number,
  'total_provided' : bigint,
  'last_update' : bigint,
  'total_withdrawn' : bigint,
}
export interface PayoutRecord {
  'id' : string,
  'status' : { 'Failed' : null } |
    { 'Processing' : null } |
    { 'Completed' : null } |
    { 'Pending' : null },
  'trade_id' : string,
  'user_principal' : string,
  'timestamp' : bigint,
  'tx_hash' : [] | [string],
  'amount' : bigint,
}
export interface PayoutRequest {
  'trade_id' : string,
  'user_principal' : string,
  'trade_amount' : bigint,
  'timestamp' : bigint,
  'amount' : bigint,
}
export interface _SERVICE {
  'add_liquidity' : ActorMethod<
    [bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_deposit_liquidity' : ActorMethod<
    [bigint, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_reset_pool' : ActorMethod<
    [string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_set_minimum_liquidity' : ActorMethod<
    [bigint, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_set_pool_address' : ActorMethod<
    [string, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'admin_set_principal' : ActorMethod<
    [string, string],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'can_accept_trade' : ActorMethod<
    [bigint],
    { 'Ok' : boolean } |
      { 'Err' : string }
  >,
  'complete_payout' : ActorMethod<
    [string, string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'emergency_freeze' : ActorMethod<[], { 'Ok' : null } | { 'Err' : string }>,
  'get_admin' : ActorMethod<[], [] | [string]>,
  'get_ckbtc_balance' : ActorMethod<[], { 'Ok' : bigint } | { 'Err' : string }>,
  'get_payout_by_id' : ActorMethod<[string], [] | [PayoutRecord]>,
  'get_payout_status' : ActorMethod<[string], [] | [PayoutRecord]>,
  'get_payouts' : ActorMethod<[], Array<PayoutRecord>>,
  'get_platform_treasury_canister' : ActorMethod<[], [] | [string]>,
  'get_pool_status' : ActorMethod<[], LiquidityPool>,
  'get_providers' : ActorMethod<[], Array<LiquidityProvider>>,
  'get_user_payouts' : ActorMethod<[string], Array<PayoutRecord>>,
  'initialize_ckbtc_ledger' : ActorMethod<
    [],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'instant_payout_to_user' : ActorMethod<
    [string, bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'is_admin' : ActorMethod<[string], boolean>,
  'lock_liquidity_for_trade' : ActorMethod<
    [string, bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'process_payout' : ActorMethod<
    [PayoutRequest],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'release_locked_liquidity' : ActorMethod<
    [string, bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'remove_liquidity' : ActorMethod<
    [bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'set_admin' : ActorMethod<[string], { 'Ok' : null } | { 'Err' : string }>,
  'set_platform_treasury_canister' : ActorMethod<
    [string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'sync_pool_with_ckbtc' : ActorMethod<
    [],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'transfer_ckbtc_from_pool' : ActorMethod<
    [string, bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'transfer_ckbtc_to_pool' : ActorMethod<
    [bigint],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
