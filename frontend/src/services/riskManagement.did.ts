import { IDL } from '@dfinity/candid';

export interface RiskCheck {
  principal: string;
  tradeAmount: number;
  currentBalance: number;
  openPositions: number;
  maxPositionSize: number;
  maxDailyLoss: number;
  dailyLoss: number;
}

export interface RiskResult {
  approved: boolean;
  reason?: string;
  maxAllowedAmount: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  warnings: string[];
}

export interface RiskLimits {
  maxPositionSize: number;
  maxDailyLoss: number;
  maxOpenPositions: number;
  minBalance: number;
}

export interface RiskManagementService {
  check_trade_risk: (check: RiskCheck) => Promise<RiskResult>;
  get_user_risk_limits: (principal: string) => Promise<RiskLimits>;
  update_risk_limits: (principal: string, limits: RiskLimits) => Promise<void>;
  get_risk_metrics: (principal: string) => Promise<RiskCheck>;
}

export const idlFactory: IDL.InterfaceFactory = ({ IDL }) => {
  const RiskCheck = IDL.Record({
    principal: IDL.Text,
    tradeAmount: IDL.Nat64,
    currentBalance: IDL.Nat64,
    openPositions: IDL.Nat32,
    maxPositionSize: IDL.Nat64,
    maxDailyLoss: IDL.Nat64,
    dailyLoss: IDL.Nat64,
  });

  const RiskResult = IDL.Record({
    approved: IDL.Bool,
    reason: IDL.Opt(IDL.Text),
    maxAllowedAmount: IDL.Nat64,
    riskLevel: IDL.Variant({ LOW: IDL.Null, MEDIUM: IDL.Null, HIGH: IDL.Null }),
    warnings: IDL.Vec(IDL.Text),
  });

  const RiskLimits = IDL.Record({
    maxPositionSize: IDL.Nat64,
    maxDailyLoss: IDL.Nat64,
    maxOpenPositions: IDL.Nat32,
    minBalance: IDL.Nat64,
  });

  return IDL.Service({
    check_trade_risk: IDL.Func([RiskCheck], [RiskResult], ['query']),
    get_user_risk_limits: IDL.Func([IDL.Text], [RiskLimits], ['query']),
    update_risk_limits: IDL.Func([IDL.Text, RiskLimits], [], ['oneway']),
    get_risk_metrics: IDL.Func([IDL.Text], [RiskCheck], ['query']),
  });
};
