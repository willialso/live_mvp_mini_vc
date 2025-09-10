export const idlFactory = ({ IDL }) => {
  return IDL.Service({
    'add_transaction' : IDL.Func([IDL.Text], [IDL.Text], []),
    'check_ckbtc_balance' : IDL.Func([IDL.Text], [IDL.Text], []),
    'create_user_wallet' : IDL.Func([], [IDL.Text], []),
    'generate_btc_deposit_address' : IDL.Func([IDL.Text], [IDL.Text], []),
    'get_admin' : IDL.Func([], [IDL.Text], []),
    'get_all_wallets' : IDL.Func([], [IDL.Text], []),
    'get_transaction_by_id' : IDL.Func([IDL.Text], [IDL.Text], []),
    'get_transaction_history' : IDL.Func([], [IDL.Text], []),
    'get_user_wallet' : IDL.Func([], [IDL.Text], []),
    'get_user_wallet_by_principal' : IDL.Func([IDL.Text], [IDL.Text], []),
    'get_wallet_count' : IDL.Func([], [IDL.Nat64], []),
    'set_admin' : IDL.Func([IDL.Text], [IDL.Text], []),
    'sync_ckbtc_balance' : IDL.Func([], [IDL.Text], []),
    'update_platform_balance' : IDL.Func([IDL.Nat64, IDL.Text], [IDL.Text], []),
  });
};
export const init = ({ IDL }) => { return []; };
