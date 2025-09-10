import { Actor, HttpAgent } from '@dfinity/agent';
import { Principal } from '@dfinity/principal';
import { optionsCoreIdlFactory } from './optionsCoreService';
import { liquidityPoolService } from './liquidityPoolService';

// Simple IDL factories for admin and liquidity pool canisters
const liquidityPoolIdlFactory = ({ IDL }: any) => {
  const LiquidityPool = IDL.Record({
    'total_liquidity': IDL.Nat64,
    'available_liquidity': IDL.Nat64,
    'utilized_liquidity': IDL.Nat64,
    'utilization_rate': IDL.Float64,
    'min_liquidity': IDL.Nat64,
    'max_liquidity': IDL.Nat64,
    'timestamp': IDL.Nat64,
    'pool_address': IDL.Text,
  });

  const PayoutRecord = IDL.Record({
    'id': IDL.Text,
    'trade_id': IDL.Text,
    'user_principal': IDL.Text,
    'amount': IDL.Nat64,
    'status': IDL.Variant({
      'Pending': IDL.Null,
      'Processing': IDL.Null,
      'Completed': IDL.Null,
      'Failed': IDL.Null,
    }),
    'timestamp': IDL.Nat64,
    'tx_hash': IDL.Opt(IDL.Text),
  });

  return IDL.Service({
    'get_pool_status': IDL.Func([], [LiquidityPool], ['query']),
    'get_payouts': IDL.Func([], [IDL.Vec(PayoutRecord)], ['query']),
    'get_providers': IDL.Func([], [IDL.Vec(IDL.Record({
      'provider_id': IDL.Text,
      'amount': IDL.Nat64,
      'timestamp': IDL.Nat64,
    }))], ['query']),
  });
};

const adminIdlFactory = ({ IDL }: any) => {
  const SystemStatus = IDL.Variant({
    'Healthy': IDL.Null,
    'Warning': IDL.Null,
    'Critical': IDL.Null,
    'Maintenance': IDL.Null,
  });

  const AdminConfig = IDL.Record({
    'admin_principal': IDL.Principal,
    'platform_fee_rate': IDL.Float64,
    'min_bet_amount': IDL.Float64,
    'max_bet_amount': IDL.Float64,
    'max_total_exposure': IDL.Float64,
    'circuit_breaker_enabled': IDL.Bool,
    'maintenance_mode': IDL.Bool,
  });

  const AuditLog = IDL.Record({
    'action': IDL.Text,
    'user': IDL.Text,
    'details': IDL.Text,
    'timestamp': IDL.Nat64,
  });

  return IDL.Service({
    'is_admin': IDL.Func([IDL.Principal], [IDL.Bool], ['query']),
    'get_admin_config': IDL.Func([], [AdminConfig], ['query']),
    'get_system_health': IDL.Func([], [SystemStatus], ['query']),
    'get_system_metrics': IDL.Func([], [IDL.Record({
      'total_trades': IDL.Nat64,
      'total_volume': IDL.Float64,
      'active_users': IDL.Nat64,
      'platform_fees': IDL.Float64,
      'system_health': SystemStatus,
      'last_update': IDL.Nat64,
    })], ['query']),
    'get_audit_log': IDL.Func([IDL.Nat64], [IDL.Vec(AuditLog)], ['query']),
    'set_maintenance_mode': IDL.Func([IDL.Bool], [IDL.Bool], []),
    'emergency_freeze': IDL.Func([], [IDL.Bool], []),
  });
};

// Types for admin data
export interface SystemStatus {
  status: 'Healthy' | 'Warning' | 'Critical' | 'Maintenance';
  memory_usage: number;
  cpu_usage: number;
  active_connections: number;
  error_rate: number;
  last_health_check: number;
}

export interface SystemMetrics {
  total_trades: number;
  total_volume: number;
  active_users: number;
  platform_fees: number;
  system_health: SystemStatus;
  last_update: number;
}

export interface AdminConfig {
  admin_principal: string;
  platform_fee_rate: number;
  min_bet_amount: number;
  max_bet_amount: number;
  max_total_exposure: number;
  circuit_breaker_enabled: boolean;
  maintenance_mode: boolean;
}

export interface AuditLog {
  action: string;
  user: string;
  details: string;
  timestamp: number;
}

export interface LiquidityPool {
  total_liquidity: number;
  available_liquidity: number;
  utilized_liquidity: number;
  utilization_rate: number;
  timestamp: number;
  pool_address: string;
  min_liquidity: number;
  max_liquidity: number;
}

export interface TradeRecord {
  id: string;
  user_id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  strike_price: number;
  entry_price: number;
  expiry_time: number;
  status: 'active' | 'won' | 'lost' | 'expired';
  payout: number;
  timestamp: number;
}

export interface PriceTick {
  price: number;
  timestamp: number;
  source: string;
}

// Admin canister interface
export interface AdminCanister {
  get_admin_config: () => Promise<AdminConfig>;
  get_system_metrics: () => Promise<SystemMetrics>;
  get_system_health: () => Promise<SystemStatus>;
  get_audit_log: (limit?: number) => Promise<AuditLog[]>;
  is_maintenance_mode: () => Promise<boolean>;
  is_admin: (principal: Principal) => Promise<boolean>;
  set_maintenance_mode: (enabled: boolean) => Promise<{ Ok: null } | { Err: string }>;
  update_config: (config: AdminConfig) => Promise<{ Ok: null } | { Err: string }>;
  emergency_freeze: () => Promise<{ Ok: null } | { Err: string }>;
}

// Options core canister interface for trade data
export interface OptionsCoreCanister {
  get_metrics: () => Promise<{
    total_trades: number;
    winning_trades: number;
    losing_trades: number;
    total_volume: number;
    average_payout: number;
    current_volatility: number;
    win_rate: number;
    hit_rate: number;
    current_streak: number;
    max_streak: number;
  }>;
  get_user_audit_trail: (user_principal: string) => Promise<{
    Ok: Array<{
      trade_id: string;
      user_principal: string;
      entry_price: number;
      strike_price: number;
      expiry_time: number;
      trade_direction: 'Call' | 'Put';
      amount_sats: number;
      timestamp_start: number;
      price_source: string;
      verification_hash: string;
      canister_price: number;
      external_price: number;
      price_difference_percent: number;
      trade_status: string;
      final_settlement_price: number;
      trade_outcome: string;
      payout_amount: number;
      timestamp_settlement: number;
    }>;
    Err: string;
  }>;
  get_market_data: () => Promise<{
    current_price: number;
    volatility: number;
    timestamp: number;
    win_rate: number;
    hit_rate: number;
    current_streak: number;
    max_streak: number;
  }>;
  get_user_options: (user_principal: string) => Promise<Array<{
    id: string;
    user_id: string;
    option_type: 'Call' | 'Put';
    strike_price: number;
    entry_price: number;
    current_price: number;
    amount: number;
    expiry_time: number;
    status: 'Active' | 'Expired' | 'Settled';
    created_at: number;
    is_paper_trade: boolean;
    price_source: string;
    verification_hash: string;
    price_verification_timestamp: number;
    final_settlement_price?: number;
    trade_outcome?: string;
    payout_amount?: number;
    settlement_timestamp?: number;
  }>>;
  // Note: get_user_balance removed - handled by User Wallet canister
}

// Liquidity pool canister interface
export interface LiquidityPoolCanister {
  get_pool_status: () => Promise<{
    total_liquidity: string;
    available_liquidity: string;
    utilized_liquidity: string;
    utilization_rate: number;
    timestamp: string;
    pool_address: string;
    min_liquidity: string;
    max_liquidity: string;
  }>;
  get_providers: () => Promise<Array<{
    provider_id: string;
    amount: number;
    timestamp: number;
  }>>;
  get_payouts: () => Promise<Array<{
    payout_id: string;
    user_id: string;
    amount: number;
    status: string;
    timestamp: number;
  }>>;
}

class AdminService {
  private adminActor: AdminCanister | null = null;
  private optionsCoreActor: OptionsCoreCanister | null = null;
  private liquidityPoolActor: LiquidityPoolCanister | null = null;
  private agent: HttpAgent | null = null;

  constructor() {
    this.initializeAgent();
  }

  private initializeAgent() {
    try {
      this.agent = new HttpAgent({
        host: 'https://ic0.app',
        identity: undefined, // Will be set when user connects
      });
    } catch (error) {
      console.error('Failed to initialize admin agent:', error);
    }
  }

  async initializeActors(identity: any) {
    if (!this.agent) {
      this.initializeAgent();
    }

    if (!this.agent) {
      throw new Error('Failed to initialize agent');
    }

    this.agent.replaceIdentity(identity);

    try {
      // Initialize admin canister actor
      this.adminActor = Actor.createActor<AdminCanister>(
        adminIdlFactory,
        {
          agent: this.agent,
          canisterId: 'bznjq-zyaaa-aaaah-ari5a-cai', // Admin canister ID - FIXED
        }
      );

      // Initialize options core canister actor
      this.optionsCoreActor = Actor.createActor<OptionsCoreCanister>(
        optionsCoreIdlFactory,
        {
          agent: this.agent,
          canisterId: 'b6mpe-uaaaa-aaaah-ari5q-cai', // Options core canister ID
        }
      );

      // Initialize liquidity pool canister actor
      this.liquidityPoolActor = Actor.createActor<LiquidityPoolCanister>(
        liquidityPoolIdlFactory,
        {
          agent: this.agent,
          canisterId: 'zhyhr-kyaaa-aaaag-auf5q-cai', // Liquidity pool canister ID
        }
      );
    } catch (error) {
      console.error('Failed to initialize admin actors:', error);
      throw error;
    }
  }

  // Admin functions
  async isAdmin(principal: Principal): Promise<boolean> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      return await this.adminActor.is_admin(principal);
    } catch (error) {
      console.error('Failed to check admin status:', error);
      
      // ✅ SAFE: Handle canister not found error specifically
      if (error instanceof Error && error.message.includes('canister_not_found')) {
        console.log('🔍 Admin canister not found - returning safe default');
        return false; // Safe default for non-existent canister
      }
      
      return false; // Safe default for any other error
    }
  }

  async getAdminConfig(): Promise<AdminConfig> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      return await this.adminActor.get_admin_config();
    } catch (error) {
      console.error('Failed to get admin config:', error);
      throw error;
    }
  }

  async getSystemMetrics(): Promise<SystemMetrics> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      return await this.adminActor.get_system_metrics();
    } catch (error) {
      console.error('Failed to get system metrics:', error);
      throw error;
    }
  }

  async getSystemHealth(): Promise<SystemStatus> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      return await this.adminActor.get_system_health();
    } catch (error) {
      console.error('Failed to get system health:', error);
      throw error;
    }
  }

  async getAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      return await this.adminActor.get_audit_log(limit);
    } catch (error) {
      console.error('Failed to get audit logs:', error);
      throw error;
    }
  }

  async isMaintenanceMode(): Promise<boolean> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      return await this.adminActor.is_maintenance_mode();
    } catch (error) {
      console.error('Failed to check maintenance mode:', error);
      return false;
    }
  }

  async setMaintenanceMode(enabled: boolean): Promise<boolean> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      const result = await this.adminActor.set_maintenance_mode(enabled);
      return 'Ok' in result;
    } catch (error) {
      console.error('Failed to set maintenance mode:', error);
      return false;
    }
  }

  async updateConfig(config: AdminConfig): Promise<boolean> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      const result = await this.adminActor.update_config(config);
      return 'Ok' in result;
    } catch (error) {
      console.error('Failed to update config:', error);
      return false;
    }
  }

  async emergencyFreeze(): Promise<boolean> {
    if (!this.adminActor) {
      throw new Error('Admin actor not initialized');
    }

    try {
      const result = await this.adminActor.emergency_freeze();
      return 'Ok' in result;
    } catch (error) {
      console.error('Failed to activate emergency freeze:', error);
      return false;
    }
  }

  // Options core functions
  async getTradingMetrics(): Promise<any> {
    if (!this.optionsCoreActor) {
      throw new Error('Options core actor not initialized');
    }

    try {
      return await this.optionsCoreActor.get_metrics();
    } catch (error) {
      console.error('Failed to get trading metrics:', error);
      throw error;
    }
  }

  async getMarketData(): Promise<any> {
    if (!this.optionsCoreActor) {
      throw new Error('Options core actor not initialized');
    }

    try {
      return await this.optionsCoreActor.get_market_data();
    } catch (error) {
      console.error('Failed to get market data:', error);
      throw error;
    }
  }

  async getUserAuditTrail(userPrincipal: string): Promise<any> {
    if (!this.optionsCoreActor) {
      throw new Error('Options core actor not initialized');
    }

    try {
      const result = await this.optionsCoreActor.get_user_audit_trail(userPrincipal);
      if ('Ok' in result) {
        return result.Ok;
      } else {
        throw new Error('Failed to get user audit trail');
      }
    } catch (error) {
      console.error('Failed to get user audit trail:', error);
      throw error;
    }
  }

  // Liquidity pool functions
  async getLiquidityPoolStatus(): Promise<LiquidityPool> {
    try {
      // Use the existing working liquidity pool service
      const poolData = await liquidityPoolService.getPoolStatus();
      
      return {
        total_liquidity: poolData.total_liquidity,
        available_liquidity: poolData.available_liquidity,
        utilized_liquidity: poolData.utilized_liquidity,
        utilization_rate: poolData.utilization_rate,
        min_liquidity: poolData.min_liquidity,
        max_liquidity: poolData.max_liquidity,
        timestamp: poolData.timestamp,
        pool_address: poolData.pool_address,
      };
    } catch (error) {
      console.error('Failed to get liquidity pool status:', error);
      throw error;
    }
  }

  async getLiquidityProviders(): Promise<any[]> {
    if (!this.liquidityPoolActor) {
      throw new Error('Liquidity pool actor not initialized');
    }

    try {
      return await this.liquidityPoolActor.get_providers();
    } catch (error) {
      console.error('Failed to get liquidity providers:', error);
      throw error;
    }
  }

  async getPayouts(): Promise<any[]> {
    try {
      // Use the existing working liquidity pool service
      const payouts = await liquidityPoolService.getPayouts();
      return payouts;
    } catch (error) {
      console.error('Failed to get payouts:', error);
      throw error;
    }
  }

  // Get real trade data from options_core
  async getRealTrades(): Promise<any[]> {
    if (!this.optionsCoreActor) {
      throw new Error('Options core actor not initialized');
    }

    try {
      // Get all user options (trades) - this is a simplified approach
      // In a real implementation, you'd want a method to get all trades across all users
      const trades = await this.optionsCoreActor.get_user_options("admin");
      return trades;
    } catch (error) {
      console.error('Failed to get real trades:', error);
      throw error;
    }
  }

  // Note: getRealUserBalance method removed - use User Wallet canister instead

  // Utility functions
  formatTimestamp(timestamp: number): string {
    return new Date(timestamp).toLocaleString();
  }

  formatBTC(amount: number): string {
    return `${amount.toFixed(8)} BTC`;
  }

  formatUSD(amount: number): string {
    return `$${amount.toLocaleString()}`;
  }
}

// Export singleton instance
export const adminService = new AdminService();
export default adminService;
