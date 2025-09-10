export const idlFactory = ({ IDL }) => {
  const PayoutRecord = IDL.Record({
    'id' : IDL.Text,
    'status' : IDL.Variant({
      'Failed' : IDL.Null,
      'Processing' : IDL.Null,
      'Completed' : IDL.Null,
      'Pending' : IDL.Null,
    }),
    'trade_id' : IDL.Text,
    'user_principal' : IDL.Text,
    'timestamp' : IDL.Nat64,
    'tx_hash' : IDL.Opt(IDL.Text),
    'amount' : IDL.Nat64,
  });
  const LiquidityPool = IDL.Record({
    'utilization_rate' : IDL.Float64,
    'available_liquidity' : IDL.Nat64,
    'utilized_liquidity' : IDL.Nat64,
    'total_liquidity' : IDL.Nat64,
    'timestamp' : IDL.Nat64,
    'max_liquidity' : IDL.Nat64,
    'min_liquidity' : IDL.Nat64,
    'pool_address' : IDL.Text,
  });
  const LiquidityProvider = IDL.Record({
    'user_principal' : IDL.Text,
    'provided_amount' : IDL.Nat64,
    'provider_id' : IDL.Text,
    'share_percentage' : IDL.Float64,
    'total_provided' : IDL.Nat64,
    'last_update' : IDL.Nat64,
    'total_withdrawn' : IDL.Nat64,
  });
  const PayoutRequest = IDL.Record({
    'trade_id' : IDL.Text,
    'user_principal' : IDL.Text,
    'trade_amount' : IDL.Nat64,
    'timestamp' : IDL.Nat64,
    'amount' : IDL.Nat64,
  });
  return IDL.Service({
    'add_liquidity' : IDL.Func(
        [IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_deposit_liquidity' : IDL.Func(
        [IDL.Nat64, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_reset_pool' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_set_minimum_liquidity' : IDL.Func(
        [IDL.Nat64, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_set_pool_address' : IDL.Func(
        [IDL.Text, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_set_principal' : IDL.Func(
        [IDL.Text, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'can_accept_trade' : IDL.Func(
        [IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Bool, 'Err' : IDL.Text })],
        ['query'],
      ),
    'complete_payout' : IDL.Func(
        [IDL.Text, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'emergency_freeze' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'get_admin' : IDL.Func([], [IDL.Opt(IDL.Text)], ['query']),
    'get_ckbtc_balance' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Nat, 'Err' : IDL.Text })],
        [],
      ),
    'get_payout_by_id' : IDL.Func(
        [IDL.Text],
        [IDL.Opt(PayoutRecord)],
        ['query'],
      ),
    'get_payout_status' : IDL.Func(
        [IDL.Text],
        [IDL.Opt(PayoutRecord)],
        ['query'],
      ),
    'get_payouts' : IDL.Func([], [IDL.Vec(PayoutRecord)], ['query']),
    'get_platform_treasury_canister' : IDL.Func(
        [],
        [IDL.Opt(IDL.Text)],
        ['query'],
      ),
    'get_pool_status' : IDL.Func([], [LiquidityPool], ['query']),
    'get_providers' : IDL.Func([], [IDL.Vec(LiquidityProvider)], ['query']),
    'get_user_payouts' : IDL.Func(
        [IDL.Text],
        [IDL.Vec(PayoutRecord)],
        ['query'],
      ),
    'initialize_ckbtc_ledger' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'instant_payout_to_user' : IDL.Func(
        [IDL.Text, IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'is_admin' : IDL.Func([IDL.Text], [IDL.Bool], ['query']),
    'lock_liquidity_for_trade' : IDL.Func(
        [IDL.Text, IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'process_payout' : IDL.Func(
        [PayoutRequest],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'release_locked_liquidity' : IDL.Func(
        [IDL.Text, IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'remove_liquidity' : IDL.Func(
        [IDL.Nat64],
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
    'sync_pool_with_ckbtc' : IDL.Func(
        [],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'transfer_ckbtc_from_pool' : IDL.Func(
        [IDL.Text, IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'transfer_ckbtc_to_pool' : IDL.Func(
        [IDL.Nat64],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
  });
};
export const init = ({ IDL }) => { return []; };
