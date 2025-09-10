import type { Principal } from '@dfinity/principal';
import type { ActorMethod } from '@dfinity/agent';
import type { IDL } from '@dfinity/candid';

export interface _SERVICE {
  'add_transaction' : ActorMethod<[string], string>,
  'check_ckbtc_balance' : ActorMethod<[string], string>,
  'create_user_wallet' : ActorMethod<[], string>,
  'generate_btc_deposit_address' : ActorMethod<[string], string>,
  'get_admin' : ActorMethod<[], string>,
  'get_all_wallets' : ActorMethod<[], string>,
  'get_transaction_by_id' : ActorMethod<[string], string>,
  'get_transaction_history' : ActorMethod<[], string>,
  'get_user_wallet' : ActorMethod<[], string>,
  'get_user_wallet_by_principal' : ActorMethod<[string], string>,
  'get_wallet_count' : ActorMethod<[], bigint>,
  'set_admin' : ActorMethod<[string], string>,
  'sync_ckbtc_balance' : ActorMethod<[], string>,
  'update_platform_balance' : ActorMethod<[bigint, string], string>,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
