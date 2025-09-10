export const idlFactory = ({ IDL }) => {
  const OptionTrade = IDL.Record({
    'id' : IDL.Text,
    'status' : IDL.Text,
    'option_type' : IDL.Text,
    'strike_price' : IDL.Float64,
    'premium' : IDL.Float64,
    'is_paper_trade' : IDL.Bool,
    'payout_timestamp' : IDL.Opt(IDL.Nat64),
    'created_at' : IDL.Nat64,
    'user_id' : IDL.Text,
    'current_price' : IDL.Float64,
    'expiry_time' : IDL.Nat64,
    'amount' : IDL.Float64,
    'payout' : IDL.Opt(IDL.Float64),
  });
  const Config = IDL.Record({
    'platform_fee_rate' : IDL.Float64,
    'min_expiry_minutes' : IDL.Nat64,
    'paper_trading_enabled' : IDL.Bool,
    'max_trade_amount' : IDL.Float64,
    'max_expiry_hours' : IDL.Nat64,
    'min_trade_amount' : IDL.Float64,
  });
  const MarketData = IDL.Record({
    'volatility' : IDL.Float64,
    'last_updated' : IDL.Nat64,
    'current_price' : IDL.Float64,
    'price_history' : IDL.Vec(IDL.Float64),
  });
  const Metrics = IDL.Record({
    'losing_trades' : IDL.Nat64,
    'last_updated' : IDL.Nat64,
    'total_trades' : IDL.Nat64,
    'win_rate' : IDL.Float64,
    'total_volume' : IDL.Float64,
    'average_payout' : IDL.Float64,
    'winning_trades' : IDL.Nat64,
  });
  const TradeRequest = IDL.Record({
    'option_type' : IDL.Text,
    'strike_price' : IDL.Float64,
    'is_paper_trade' : IDL.Bool,
    'user_id' : IDL.Text,
    'expiry_time' : IDL.Nat64,
    'use_ckbtc' : IDL.Bool,
    'amount' : IDL.Float64,
  });
  return IDL.Service({
    'execute_option' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Float64, 'Err' : IDL.Text })],
        [],
      ),
    'get_admin' : IDL.Func([], [IDL.Opt(IDL.Text)], ['query']),
    'get_all_options' : IDL.Func([], [IDL.Vec(OptionTrade)], ['query']),
    'get_config' : IDL.Func([], [Config], ['query']),
    'get_market_data' : IDL.Func([], [MarketData], ['query']),
    'get_metrics' : IDL.Func([], [Metrics], ['query']),
    'get_option' : IDL.Func([IDL.Text], [IDL.Opt(OptionTrade)], ['query']),
    'get_user_options' : IDL.Func(
        [IDL.Text],
        [IDL.Vec(OptionTrade)],
        ['query'],
      ),
    'place_option_verified' : IDL.Func(
        [TradeRequest],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'set_admin' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'set_platform_treasury_canister' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'set_user_wallet_canister' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'update_market_data' : IDL.Func(
        [IDL.Float64, IDL.Float64],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
  });
};
export const init = ({ IDL }) => { return []; };
