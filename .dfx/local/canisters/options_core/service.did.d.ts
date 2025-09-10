import type { Principal } from '@dfinity/principal';
import type { ActorMethod } from '@dfinity/agent';
import type { IDL } from '@dfinity/candid';

export interface Config {
  'platform_fee_rate' : number,
  'min_expiry_minutes' : bigint,
  'paper_trading_enabled' : boolean,
  'max_trade_amount' : number,
  'max_expiry_hours' : bigint,
  'min_trade_amount' : number,
}
export interface LiquidityPoolStatus {
  'utilization_rate' : number,
  'available_liquidity' : bigint,
  'utilized_liquidity' : bigint,
  'total_liquidity' : bigint,
  'timestamp' : bigint,
  'max_liquidity' : bigint,
  'min_liquidity' : bigint,
  'pool_address' : string,
}
export interface MarketData {
  'volatility' : number,
  'last_updated' : bigint,
  'current_price' : number,
  'price_history' : Array<number>,
}
export interface Metrics {
  'losing_trades' : bigint,
  'last_updated' : bigint,
  'total_trades' : bigint,
  'win_rate' : number,
  'total_volume' : number,
  'average_payout' : number,
  'winning_trades' : bigint,
}
export interface OptionTrade {
  'id' : string,
  'status' : string,
  'option_type' : string,
  'strike_price' : number,
  'premium' : number,
  'is_paper_trade' : boolean,
  'payout_timestamp' : [] | [bigint],
  'created_at' : bigint,
  'user_id' : string,
  'current_price' : number,
  'expiry_time' : bigint,
  'amount' : number,
  'payout' : [] | [number],
}
export interface TradeRequest {
  'option_type' : string,
  'strike_price' : number,
  'is_paper_trade' : boolean,
  'user_id' : string,
  'expiry_time' : bigint,
  'use_ckbtc' : boolean,
  'amount' : number,
}
export interface _SERVICE {
  'execute_option' : ActorMethod<
    [string],
    { 'Ok' : number } |
      { 'Err' : string }
  >,
  'get_admin' : ActorMethod<[], [] | [string]>,
  'get_all_options' : ActorMethod<[], Array<OptionTrade>>,
  'get_config' : ActorMethod<[], Config>,
  'get_market_data' : ActorMethod<[], MarketData>,
  'get_metrics' : ActorMethod<[], Metrics>,
  'get_option' : ActorMethod<[string], [] | [OptionTrade]>,
  'get_user_options' : ActorMethod<[string], Array<OptionTrade>>,
  'place_option_verified' : ActorMethod<
    [TradeRequest],
    { 'Ok' : string } |
      { 'Err' : string }
  >,
  'set_admin' : ActorMethod<[string], { 'Ok' : null } | { 'Err' : string }>,
  'set_platform_treasury_canister' : ActorMethod<
    [string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'set_user_wallet_canister' : ActorMethod<
    [string],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'update_market_data' : ActorMethod<
    [number, number],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
