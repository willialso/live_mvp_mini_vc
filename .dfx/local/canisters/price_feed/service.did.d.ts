import type { Principal } from '@dfinity/principal';
import type { ActorMethod } from '@dfinity/agent';
import type { IDL } from '@dfinity/candid';

export interface AggregatedPrice {
  'volatility' : number,
  'source' : string,
  'volume_24h' : number,
  'high_24h' : number,
  'timestamp' : bigint,
  'low_24h' : number,
  'price' : number,
  'confidence' : number,
  'last_update' : bigint,
  'trade_count' : bigint,
}
export interface CircuitBreaker {
  'max_delay_seconds' : bigint,
  'failure_count' : number,
  'max_failures' : number,
  'triggered' : boolean,
  'last_price_update' : bigint,
}
export interface ConnectionStatus {
  'error_count' : number,
  'connection_health' : number,
  'last_sequence' : bigint,
  'latency_ms' : number,
  'uptime_seconds' : bigint,
  'is_connected' : boolean,
  'last_update' : bigint,
  'data_freshness_seconds' : bigint,
}
export interface HttpResponse {
  'status' : bigint,
  'body' : Uint8Array | number[],
  'headers' : Array<[string, string]>,
}
export interface PriceAuditRecord {
  'validator_principal' : string,
  'source' : string,
  'hash' : string,
  'previous_hash' : string,
  'timestamp' : bigint,
  'price' : number,
}
export interface PriceData {
  'ask' : number,
  'bid' : number,
  'trade_id' : [] | [string],
  'source' : string,
  'volume_24h' : number,
  'high_24h' : number,
  'timestamp' : bigint,
  'low_24h' : number,
  'price' : number,
  'confidence' : number,
  'sequence' : bigint,
}
export interface PriceFeedConfig {
  'primary_source' : string,
  'max_price_delay_seconds' : bigint,
  'fallback_sources' : Array<string>,
  'max_failures_before_trigger' : number,
  'circuit_breaker_enabled' : boolean,
}
export interface TimerStatus {
  'is_safe' : boolean,
  'desired_delay' : bigint,
  'current_time' : bigint,
  'time_until_overflow' : bigint,
  'max_allowed_delay' : bigint,
}
export interface TransformArgs {
  'context' : Uint8Array | number[],
  'response' : HttpResponse,
}
export interface WebSocketPriceUpdate {
  'trade_id' : string,
  'source' : string,
  'side' : string,
  'size' : number,
  'timestamp' : bigint,
  'price' : number,
  'sequence' : bigint,
}
export interface _SERVICE {
  'calculate_volatility' : ActorMethod<[], number>,
  'fetch_coinbase_spot_price' : ActorMethod<
    [],
    { 'Ok' : number } |
      { 'Err' : string }
  >,
  'get_audit_trail' : ActorMethod<[], Array<PriceAuditRecord>>,
  'get_circuit_breaker_status' : ActorMethod<[], CircuitBreaker>,
  'get_connection_status' : ActorMethod<[], ConnectionStatus>,
  'get_current_price' : ActorMethod<
    [],
    { 'Ok' : AggregatedPrice } |
      { 'Err' : string }
  >,
  'get_price_feed_config' : ActorMethod<[], PriceFeedConfig>,
  'get_price_feed_status' : ActorMethod<[], boolean>,
  'get_price_history' : ActorMethod<[], Array<PriceData>>,
  'get_timer_status' : ActorMethod<[], TimerStatus>,
  'pause_price_feed' : ActorMethod<[], { 'Ok' : null } | { 'Err' : string }>,
  'reset_circuit_breaker' : ActorMethod<
    [],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'resume_price_feed' : ActorMethod<[], { 'Ok' : null } | { 'Err' : string }>,
  'transform_coinbase_response' : ActorMethod<[TransformArgs], HttpResponse>,
  'trigger_circuit_breaker' : ActorMethod<
    [],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'update_live_price_from_websocket' : ActorMethod<
    [WebSocketPriceUpdate],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'update_price_data' : ActorMethod<
    [PriceData],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
