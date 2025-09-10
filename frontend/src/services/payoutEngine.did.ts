import { IDL } from '@dfinity/candid';

export interface PayoutRequest {
  tradeId: string;
  principal: string;
  amount: number;
  payout: number;
}

export interface PayoutResult {
  id: string;
  tradeId: string;
  principal: string;
  amount: number;
  payout: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  timestamp: number;
  txHash?: string;
}

export interface PayoutEngineService {
  process_payout: (request: PayoutRequest) => Promise<PayoutResult>;
  get_user_payouts: (principal: string) => Promise<PayoutResult[]>;
  get_payout_by_id: (payoutId: string) => Promise<PayoutResult | null>;
  get_payout_status: (payoutId: string) => Promise<string>;
}

export const idlFactory: IDL.InterfaceFactory = ({ IDL }) => {
  const PayoutRequest = IDL.Record({
    tradeId: IDL.Text,
    principal: IDL.Text,
    amount: IDL.Nat64,
    payout: IDL.Nat64,
  });

  const PayoutResult = IDL.Record({
    id: IDL.Text,
    tradeId: IDL.Text,
    principal: IDL.Text,
    amount: IDL.Nat64,
    payout: IDL.Nat64,
    status: IDL.Variant({ PENDING: IDL.Null, PROCESSING: IDL.Null, COMPLETED: IDL.Null, FAILED: IDL.Null }),
    timestamp: IDL.Nat64,
    txHash: IDL.Opt(IDL.Text),
  });

  return IDL.Service({
    process_payout: IDL.Func([PayoutRequest], [PayoutResult], ['oneway']),
    get_user_payouts: IDL.Func([IDL.Text], [IDL.Vec(PayoutResult)], ['query']),
    get_payout_by_id: IDL.Func([IDL.Text], [IDL.Opt(PayoutResult)], ['query']),
    get_payout_status: IDL.Func([IDL.Text], [IDL.Text], ['query']),
  });
};
