export const idlFactory = ({ IDL }) => {
  const PriceAuditRecord = IDL.Record({
    'validator_principal' : IDL.Text,
    'source' : IDL.Text,
    'hash' : IDL.Text,
    'previous_hash' : IDL.Text,
    'timestamp' : IDL.Nat64,
    'price' : IDL.Float64,
  });
  const CircuitBreaker = IDL.Record({
    'max_delay_seconds' : IDL.Nat64,
    'failure_count' : IDL.Nat32,
    'max_failures' : IDL.Nat32,
    'triggered' : IDL.Bool,
    'last_price_update' : IDL.Nat64,
  });
  const ConnectionStatus = IDL.Record({
    'error_count' : IDL.Nat32,
    'connection_health' : IDL.Float64,
    'last_sequence' : IDL.Nat64,
    'latency_ms' : IDL.Nat32,
    'uptime_seconds' : IDL.Nat64,
    'is_connected' : IDL.Bool,
    'last_update' : IDL.Nat64,
    'data_freshness_seconds' : IDL.Nat64,
  });
  const AggregatedPrice = IDL.Record({
    'volatility' : IDL.Float64,
    'source' : IDL.Text,
    'volume_24h' : IDL.Float64,
    'high_24h' : IDL.Float64,
    'timestamp' : IDL.Nat64,
    'low_24h' : IDL.Float64,
    'price' : IDL.Float64,
    'confidence' : IDL.Float64,
    'last_update' : IDL.Nat64,
    'trade_count' : IDL.Nat64,
  });
  const PriceFeedConfig = IDL.Record({
    'primary_source' : IDL.Text,
    'max_price_delay_seconds' : IDL.Nat64,
    'fallback_sources' : IDL.Vec(IDL.Text),
    'max_failures_before_trigger' : IDL.Nat32,
    'circuit_breaker_enabled' : IDL.Bool,
  });
  const PriceData = IDL.Record({
    'ask' : IDL.Float64,
    'bid' : IDL.Float64,
    'trade_id' : IDL.Opt(IDL.Text),
    'source' : IDL.Text,
    'volume_24h' : IDL.Float64,
    'high_24h' : IDL.Float64,
    'timestamp' : IDL.Nat64,
    'low_24h' : IDL.Float64,
    'price' : IDL.Float64,
    'confidence' : IDL.Float64,
    'sequence' : IDL.Nat64,
  });
  const TimerStatus = IDL.Record({
    'is_safe' : IDL.Bool,
    'desired_delay' : IDL.Nat64,
    'current_time' : IDL.Nat64,
    'time_until_overflow' : IDL.Nat64,
    'max_allowed_delay' : IDL.Nat64,
  });
  const HttpResponse = IDL.Record({
    'status' : IDL.Nat,
    'body' : IDL.Vec(IDL.Nat8),
    'headers' : IDL.Vec(IDL.Tuple(IDL.Text, IDL.Text)),
  });
  const TransformArgs = IDL.Record({
    'context' : IDL.Vec(IDL.Nat8),
    'response' : HttpResponse,
  });
  const WebSocketPriceUpdate = IDL.Record({
    'trade_id' : IDL.Text,
    'source' : IDL.Text,
    'side' : IDL.Text,
    'size' : IDL.Float64,
    'timestamp' : IDL.Nat64,
    'price' : IDL.Float64,
    'sequence' : IDL.Nat64,
  });
  return IDL.Service({
    'calculate_volatility' : IDL.Func([], [IDL.Float64], ['query']),
    'fetch_coinbase_spot_price' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Float64, 'Err' : IDL.Text })],
        [],
      ),
    'get_audit_trail' : IDL.Func([], [IDL.Vec(PriceAuditRecord)], ['query']),
    'get_circuit_breaker_status' : IDL.Func([], [CircuitBreaker], ['query']),
    'get_connection_status' : IDL.Func([], [ConnectionStatus], ['query']),
    'get_current_price' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : AggregatedPrice, 'Err' : IDL.Text })],
        ['query'],
      ),
    'get_price_feed_config' : IDL.Func([], [PriceFeedConfig], ['query']),
    'get_price_feed_status' : IDL.Func([], [IDL.Bool], ['query']),
    'get_price_history' : IDL.Func([], [IDL.Vec(PriceData)], ['query']),
    'get_timer_status' : IDL.Func([], [TimerStatus], ['query']),
    'pause_price_feed' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'reset_circuit_breaker' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'resume_price_feed' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'transform_coinbase_response' : IDL.Func(
        [TransformArgs],
        [HttpResponse],
        ['query'],
      ),
    'trigger_circuit_breaker' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'update_live_price_from_websocket' : IDL.Func(
        [WebSocketPriceUpdate],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'update_price_data' : IDL.Func(
        [PriceData],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
  });
};
export const init = ({ IDL }) => { return []; };
