export const idlFactory = ({ IDL }) => {
  const AdminDepositRequest = IDL.Record({
    'admin_secret' : IDL.Text,
    'description' : IDL.Text,
    'amount_e8s' : IDL.Nat64,
  });
  const AdminWithdrawalRequest = IDL.Record({
    'destination_address' : IDL.Text,
    'admin_secret' : IDL.Text,
    'description' : IDL.Text,
    'amount_e8s' : IDL.Nat64,
  });
  const RevenueCollectionRequest = IDL.Record({
    'source' : IDL.Text,
    'description' : IDL.Text,
    'amount_e8s' : IDL.Nat64,
  });
  const TreasuryTransaction = IDL.Record({
    'id' : IDL.Text,
    'status' : IDL.Variant({
      'Failed' : IDL.Null,
      'Processing' : IDL.Null,
      'Completed' : IDL.Null,
      'Pending' : IDL.Null,
    }),
    'transaction_type' : IDL.Variant({
      'AdminDeposit' : IDL.Null,
      'AdminWithdrawal' : IDL.Null,
      'EmergencyReserve' : IDL.Null,
      'PlatformRevenue' : IDL.Null,
      'PlatformExpense' : IDL.Null,
      'LiquidityTransfer' : IDL.Null,
    }),
    'description' : IDL.Text,
    'timestamp' : IDL.Nat64,
    'tx_hash' : IDL.Opt(IDL.Text),
    'amount' : IDL.Nat64,
    'admin_principal' : IDL.Text,
  });
  const PlatformTreasury = IDL.Record({
    'admin_funds' : IDL.Nat64,
    'platform_expenses' : IDL.Nat64,
    'platform_revenue' : IDL.Nat64,
    'last_updated' : IDL.Nat64,
    'created_at' : IDL.Nat64,
    'total_processed' : IDL.Nat64,
    'emergency_reserve' : IDL.Nat64,
  });
  return IDL.Service({
    'add_emergency_reserve' : IDL.Func(
        [IDL.Nat64, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_deposit_funds' : IDL.Func(
        [AdminDepositRequest],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'admin_withdraw_funds' : IDL.Func(
        [AdminWithdrawalRequest],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'collect_platform_revenue' : IDL.Func(
        [RevenueCollectionRequest],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'emergency_freeze' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'emergency_reset' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'get_admin' : IDL.Func([], [IDL.Opt(IDL.Text)], []),
    'get_available_funds' : IDL.Func([], [IDL.Nat64], []),
    'get_transaction_by_id' : IDL.Func(
        [IDL.Text],
        [IDL.Opt(TreasuryTransaction)],
        [],
      ),
    'get_transaction_history' : IDL.Func(
        [],
        [IDL.Vec(TreasuryTransaction)],
        [],
      ),
    'get_transactions_by_type' : IDL.Func(
        [
          IDL.Variant({
            'AdminDeposit' : IDL.Null,
            'AdminWithdrawal' : IDL.Null,
            'EmergencyReserve' : IDL.Null,
            'PlatformRevenue' : IDL.Null,
            'PlatformExpense' : IDL.Null,
            'LiquidityTransfer' : IDL.Null,
          }),
        ],
        [IDL.Vec(TreasuryTransaction)],
        [],
      ),
    'get_treasury_balance' : IDL.Func([], [IDL.Nat64], []),
    'get_treasury_status' : IDL.Func([], [PlatformTreasury], []),
    'record_platform_expense' : IDL.Func(
        [IDL.Nat64, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
    'set_admin' : IDL.Func(
        [IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'set_admin_secret' : IDL.Func(
        [IDL.Text, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'use_emergency_reserve' : IDL.Func(
        [IDL.Nat64, IDL.Text, IDL.Text],
        [IDL.Variant({ 'Ok' : IDL.Text, 'Err' : IDL.Text })],
        [],
      ),
  });
};
export const init = ({ IDL }) => { return []; };
