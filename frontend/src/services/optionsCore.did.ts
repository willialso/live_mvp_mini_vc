import { IDL } from '@dfinity/candid';

export interface TradeRequest {
  direction: 'CALL' | 'PUT';
  amount: number;
  expiry: number;
  range: number;
  entryPrice: number;
  strikePrice: number;
  principal: string;
}

export interface TradeResult {
  id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  expiry: number;
  range: number;
  entryPrice: number;
  strikePrice: number;
  payout: number;
  result: 'WIN' | 'LOSS' | 'PENDING';
  timestamp: number;
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'FAILED';
  principal: string;
  txHash?: string;
}

export interface Position {
  id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  entryPrice: number;
  strikePrice: number;
  expiry: number;
  timeRemaining: number;
  payout: number;
  status: 'ACTIVE' | 'EXPIRED';
  principal: string;
}

export interface OptionsCoreService {
  place_option: (request: any) => Promise<any>; // Backend TradeRequest -> TradeResponse
  place_option_verified: (request: any) => Promise<any>; // Enhanced verified trade placement
  get_user_options: (principal: string) => Promise<any[]>; // Get user's options
  get_option: (optionId: string) => Promise<any[]>; // Get specific option
  get_option_with_audit: (optionId: string) => Promise<any[]>; // Get option with audit trail
  get_verification_status: () => Promise<any>; // Get HTTPS verification status
  get_user_audit_trail: (principal: string) => Promise<any[]>; // Get user's audit trail
  settle_expired_options: () => Promise<any>; // Settle expired options
  settle_option: (optionId: string) => Promise<any>; // Settle individual option
  check_ckbtc_balance: (principal: string) => Promise<any>; // Check balance
  deduct_ckbtc_balance: (principal: string, amount: number) => Promise<any>; // Deduct balance
  add_ckbtc_balance: (principal: string, amount: number) => Promise<any>; // Add balance
  monitor_bitcoin_deposits: (userId: string) => Promise<any>; // Monitor Bitcoin deposits
  withdraw_bitcoin: (userId: string, destinationAddress: string, amount: number) => Promise<any>; // Withdraw Bitcoin
  generate_btc_deposit_address: (userId: string) => Promise<any>; // Generate Bitcoin deposit address
}

export const idlFactory: IDL.InterfaceFactory = ({ IDL }) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const TradeRequest = IDL.Record({
    direction: IDL.Variant({ CALL: IDL.Null, PUT: IDL.Null }),
    amount: IDL.Nat64,
    expiry: IDL.Nat32,
    range: IDL.Nat32,
    entryPrice: IDL.Float64,
    strikePrice: IDL.Float64,
    principal: IDL.Text,
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const TradeResult = IDL.Record({
    id: IDL.Text,
    direction: IDL.Variant({ CALL: IDL.Null, PUT: IDL.Null }),
    amount: IDL.Nat64,
    expiry: IDL.Nat32,
    range: IDL.Nat32,
    entryPrice: IDL.Float64,
    strikePrice: IDL.Float64,
    payout: IDL.Nat64,
    result: IDL.Variant({ WIN: IDL.Null, LOSS: IDL.Null, PENDING: IDL.Null }),
    timestamp: IDL.Nat64,
    status: IDL.Variant({ PENDING: IDL.Null, ACTIVE: IDL.Null, COMPLETED: IDL.Null, FAILED: IDL.Null }),
    principal: IDL.Text,
    txHash: IDL.Opt(IDL.Text),
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const Position = IDL.Record({
    id: IDL.Text,
    direction: IDL.Variant({ CALL: IDL.Null, PUT: IDL.Null }),
    amount: IDL.Nat64,
    entryPrice: IDL.Float64,
    strikePrice: IDL.Float64,
    expiry: IDL.Nat32,
    timeRemaining: IDL.Nat32,
    payout: IDL.Nat64,
    status: IDL.Variant({ ACTIVE: IDL.Null, EXPIRED: IDL.Null }),
    principal: IDL.Text,
  });

  return IDL.Service({
    place_option: IDL.Func([IDL.Record({
      option_type: IDL.Variant({ Call: IDL.Null, Put: IDL.Null }),
      strike_price: IDL.Float64,
      amount: IDL.Float64,
      expiry_time: IDL.Nat64,
      is_paper_trade: IDL.Bool,
      use_ckbtc: IDL.Bool,
    })], [IDL.Variant({
      Ok: IDL.Record({
        success: IDL.Bool,
        option_id: IDL.Opt(IDL.Text),
        message: IDL.Text,
        premium: IDL.Float64,
        payout_multiplier: IDL.Float64,
        odds: IDL.Float64,
        is_paper_trade: IDL.Bool,
      }),
      Err: IDL.Text,
    })], []),
    place_option_verified: IDL.Func([IDL.Record({
      user_id: IDL.Text,
      option_type: IDL.Text,
      strike_price: IDL.Float64,
      amount: IDL.Float64,
      expiry_time: IDL.Nat64,
      is_paper_trade: IDL.Bool,
      use_ckbtc: IDL.Bool,
    })], [IDL.Variant({
      Ok: IDL.Text,
      Err: IDL.Text,
    })], []),
    get_user_options: IDL.Func([IDL.Text], [IDL.Vec(IDL.Record({
      id: IDL.Text,
      user_id: IDL.Text,
      option_type: IDL.Variant({ Call: IDL.Null, Put: IDL.Null }),
      strike_price: IDL.Float64,
      current_price: IDL.Float64,
      amount: IDL.Float64,
      expiry_time: IDL.Nat64,
      status: IDL.Variant({ Active: IDL.Null, Expired: IDL.Null, Settled: IDL.Null }),
      created_at: IDL.Nat64,
      is_paper_trade: IDL.Bool,
    }))], ['query']),
    get_option: IDL.Func([IDL.Text], [IDL.Opt(IDL.Record({
      id: IDL.Text,
      user_id: IDL.Text,
      option_type: IDL.Variant({ Call: IDL.Null, Put: IDL.Null }),
      strike_price: IDL.Float64,
      current_price: IDL.Float64,
      amount: IDL.Float64,
      expiry_time: IDL.Nat64,
      status: IDL.Variant({ Active: IDL.Null, Expired: IDL.Null, Settled: IDL.Null }),
      created_at: IDL.Nat64,
      is_paper_trade: IDL.Bool,
    }))], ['query']),
    get_option_with_audit: IDL.Func([IDL.Text], [IDL.Opt(IDL.Record({
      trade_id: IDL.Text,
      user_principal: IDL.Text,
      entry_price: IDL.Float64,
      strike_price: IDL.Float64,
      expiry_time: IDL.Nat64,
      trade_direction: IDL.Variant({ Call: IDL.Null, Put: IDL.Null }),
      amount_sats: IDL.Nat64,
      timestamp_start: IDL.Nat64,
      price_source: IDL.Text,
      verification_hash: IDL.Text,
      canister_price: IDL.Float64,
      external_price: IDL.Float64,
      price_difference_percent: IDL.Float64,
      trade_status: IDL.Variant({ Active: IDL.Null, Expired: IDL.Null, Settled: IDL.Null }),
      final_settlement_price: IDL.Opt(IDL.Float64),
      trade_outcome: IDL.Opt(IDL.Variant({ Won: IDL.Null, Lost: IDL.Null, Pending: IDL.Null })),
      payout_amount: IDL.Opt(IDL.Float64),
      timestamp_settlement: IDL.Opt(IDL.Nat64),
    }))], ['query']),
    get_verification_status: IDL.Func([], [IDL.Record({
      enabled: IDL.Bool,
      last_check: IDL.Nat64,
      source: IDL.Text,
      tolerance_percent: IDL.Float64,
      max_age_seconds: IDL.Nat64,
    })], ['query']),
    get_user_audit_trail: IDL.Func([IDL.Text], [IDL.Vec(IDL.Record({
      trade_id: IDL.Text,
      user_principal: IDL.Text,
      entry_price: IDL.Float64,
      strike_price: IDL.Float64,
      expiry_time: IDL.Nat64,
      trade_direction: IDL.Variant({ Call: IDL.Null, Put: IDL.Null }),
      amount_sats: IDL.Nat64,
      timestamp_start: IDL.Nat64,
      price_source: IDL.Text,
      verification_hash: IDL.Text,
      canister_price: IDL.Float64,
      external_price: IDL.Float64,
      price_difference_percent: IDL.Float64,
      trade_status: IDL.Variant({ Active: IDL.Null, Expired: IDL.Null, Settled: IDL.Null }),
      final_settlement_price: IDL.Opt(IDL.Float64),
      trade_outcome: IDL.Opt(IDL.Variant({ Won: IDL.Null, Lost: IDL.Null, Pending: IDL.Null })),
      payout_amount: IDL.Opt(IDL.Float64),
      timestamp_settlement: IDL.Opt(IDL.Nat64),
    }))], ['query']),
    settle_expired_options: IDL.Func([], [IDL.Variant({ Ok: IDL.Null, Err: IDL.Text })], []),
    settle_option: IDL.Func([IDL.Text], [IDL.Variant({ Ok: IDL.Text, Err: IDL.Text })], []),
    check_ckbtc_balance: IDL.Func([IDL.Text], [IDL.Variant({ Ok: IDL.Float64, Err: IDL.Text })], []),
    deduct_ckbtc_balance: IDL.Func([IDL.Text, IDL.Float64], [IDL.Variant({ Ok: IDL.Bool, Err: IDL.Text })], []),
    add_ckbtc_balance: IDL.Func([IDL.Text, IDL.Float64], [IDL.Variant({ Ok: IDL.Bool, Err: IDL.Text })], []),
    monitor_bitcoin_deposits: IDL.Func([IDL.Text], [IDL.Variant({ Ok: IDL.Float64, Err: IDL.Text })], []),
    withdraw_bitcoin: IDL.Func([IDL.Text, IDL.Text, IDL.Float64], [IDL.Variant({ Ok: IDL.Text, Err: IDL.Text })], []),
    generate_btc_deposit_address: IDL.Func([IDL.Text], [IDL.Variant({ Ok: IDL.Text, Err: IDL.Text })], []),
  });
};
