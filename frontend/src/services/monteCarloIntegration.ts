import { Principal } from '@dfinity/principal';

// Types matching the canister interface
export interface MarketData {
  current_price: number;
  volatility: number;
  trend: number;
  timestamp: bigint;
}

export interface TradingParams {
  strike_range: number;
  expiry_seconds: number;
  bet_amount: number;
  direction: string;
}

export interface LegacyResult {
  odds: number;
  premium: number;
  payout: number;
  calculation_method: string;
}

export interface MonteCarloResult {
  probability: number;
  odds_percentage: number;
  confidence_interval: [number, number];
  simulation_count: number;
  execution_time_ms: bigint;
}

export interface IntegratedResult {
  final_odds: number;
  final_premium: number;
  final_payout: number;
  legacy_result: LegacyResult | null;
  monte_carlo_result: MonteCarloResult | null;
  integration_mode: 'Legacy' | 'MonteCarlo' | 'Hybrid' | 'Shadow';
  confidence_score: number;
  timestamp: bigint;
  success: boolean;
  error_message: string | null;
}

export interface ComparisonData {
  legacy_odds: number;
  mc_odds: number;
  odds_difference: number;
  legacy_premium: number;
  mc_premium: number;
  premium_difference: number;
  legacy_payout: number;
  mc_payout: number;
  payout_difference: number;
  recommendation: string;
}

export interface IntegrationConfig {
  monte_carlo_canister_id: string;
  price_feed_canister_id: string;
  options_core_canister_id: string;
  integration_mode: 'Legacy' | 'MonteCarlo' | 'Hybrid' | 'Shadow';
  shadow_mode_enabled: boolean;
  fallback_enabled: boolean;
}

class MonteCarloIntegration {
  private canisterId: string;
  private isConnected: boolean = false;
  private onResultUpdate: ((result: IntegratedResult) => void) | null = null;
  private onComparisonUpdate: ((comparison: ComparisonData[]) => void) | null = null;

  constructor() {
    // Monte Carlo Integration canister ID
    this.canisterId = 'iqenv-saaaa-aaaaj-a2f6a-cai';
  }

  public async connect(): Promise<boolean> {
    try {
      // Connecting to Monte Carlo Integration canister
      
      // Test connection by getting config
      const config = await this.getIntegrationConfig();
      // Monte Carlo Integration connected
      
      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('❌ Failed to connect to Monte Carlo Integration:', error);
      this.isConnected = false;
      return false;
    }
  }

  public async calculateIntegratedOdds(
    marketData: MarketData,
    tradingParams: TradingParams
  ): Promise<IntegratedResult | null> {
    if (!this.isConnected) {
      console.warn('⚠️ Monte Carlo Integration not connected');
      return null;
    }

    try {
      // Calculating integrated odds

      const response = await fetch(`https://${this.canisterId}.icp0.io/calculate_integrated_odds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/cbor',
        },
        body: this.encodeCandidArgs([
          {
            current_price: marketData.current_price,
            volatility: marketData.volatility,
            trend: marketData.trend,
            timestamp: marketData.timestamp,
          },
          {
            strike_range: tradingParams.strike_range,
            expiry_seconds: tradingParams.expiry_seconds,
            bet_amount: tradingParams.bet_amount,
            direction: tradingParams.direction,
          }
        ])
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await this.decodeCandidResponse<IntegratedResult>(response);
      
      // Integrated odds calculated

      // Notify listeners
      if (this.onResultUpdate) {
        this.onResultUpdate(result);
      }

      return result;
    } catch (error) {
      console.error('❌ Failed to calculate integrated odds:', error);
      return null;
    }
  }

  public async getIntegrationConfig(): Promise<IntegrationConfig> {
    try {
      const response = await fetch(`https://${this.canisterId}.icp0.io/get_integration_config`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await this.decodeCandidResponse<IntegrationConfig>(response);
    } catch (error) {
      console.error('❌ Failed to get integration config:', error);
      throw error;
    }
  }

  public async getComparisonHistory(): Promise<ComparisonData[]> {
    try {
      const response = await fetch(`https://${this.canisterId}.icp0.io/get_comparison_history`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const history = await this.decodeCandidResponse<ComparisonData[]>(response);
      
      // Notify listeners
      if (this.onComparisonUpdate) {
        this.onComparisonUpdate(history);
      }
      
      return history;
    } catch (error) {
      console.error('❌ Failed to get comparison history:', error);
      return [];
    }
  }

  public async getIntegrationStats(): Promise<string> {
    try {
      const response = await fetch(`https://${this.canisterId}.icp0.io/get_integration_stats`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await this.decodeCandidResponse<string>(response);
    } catch (error) {
      console.error('❌ Failed to get integration stats:', error);
      return 'Failed to get stats';
    }
  }

  public async updateIntegrationConfig(config: IntegrationConfig): Promise<boolean> {
    try {
      const response = await fetch(`https://${this.canisterId}.icp0.io/update_integration_config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/cbor',
        },
        body: this.encodeCandidArgs([config])
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await this.decodeCandidResponse<boolean>(response);
      // Integration config updated
      return result;
    } catch (error) {
      console.error('❌ Failed to update integration config:', error);
      return false;
    }
  }

  // Event listeners
  public setResultUpdateCallback(callback: (result: IntegratedResult) => void) {
    this.onResultUpdate = callback;
  }

  public setComparisonUpdateCallback(callback: (comparison: ComparisonData[]) => void) {
    this.onComparisonUpdate = callback;
  }

  // Helper methods for Candid encoding/decoding
  private encodeCandidArgs(args: any[]): ArrayBuffer {
    // Simplified Candid encoding - in production, use proper Candid library
    const encoder = new TextEncoder();
    return encoder.encode(JSON.stringify(args)).buffer;
  }

  private async decodeCandidResponse<T>(response: Response): Promise<T> {
    // Simplified Candid decoding - in production, use proper Candid library
    const text = await response.text();
    return JSON.parse(text) as T;
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  public disconnect() {
    this.isConnected = false;
    this.onResultUpdate = null;
    this.onComparisonUpdate = null;
    // Disconnected from Monte Carlo Integration
  }
}

export default MonteCarloIntegration;



