/**
 * UNIFIED CALCULATION SERVICE
 * 
 * Provides consistent payout and odds calculations for both demo and live modes.
 * This service ensures modularity for future price logic updates.
 * 
 * Architecture:
 * - Single source of truth for all calculations
 * - Easy to update algorithms without breaking existing code
 * - Consistent logic between demo and live modes
 * - Future-ready for complex price-based algorithms
 */

export interface CalculationParameters {
  direction: 'CALL' | 'PUT';
  amount: number; // USD amount
  expiry: number; // seconds
  range: number; // percentage
  marketData?: {
    volatility?: number;
    currentPrice?: number;
    marketTrend?: 'bullish' | 'bearish' | 'neutral';
  };
}

export interface CalculationResult {
  payout: number;
  odds: number;
  winProbability: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export class UnifiedCalculationService {
  
  /**
   * Calculate unified payout for both demo and live modes
   * 
   * @param params - Trade parameters
   * @returns Calculated payout amount
   */
  static calculatePayout(params: CalculationParameters): number {
    const { direction, amount, expiry, range, marketData } = params;
    
    // Base payout calculation (1:1 ratio)
    const baseMultiplier = 1.0;
    
    // Range adjustment (larger range = higher payout potential)
    // 1% range = 1.01x, 5% range = 1.05x, 10% range = 1.10x
    const rangeMultiplier = 1 + (range / 100);
    
    // Time adjustment (longer expiry = higher payout potential)
    // 5s = 1.0x, 10s = 1.05x, 15s = 1.075x, 60s = 1.1x
    const timeMultiplier = 1 + (expiry / 60) * 0.1;
    
    // Direction adjustment (CALL slightly higher due to Bitcoin's upward bias)
    const directionMultiplier = direction === 'CALL' ? 1.02 : 0.98;
    
    // Market data adjustments (future enhancement)
    let marketMultiplier = 1.0;
    if (marketData) {
      if (marketData.volatility) {
        // Higher volatility = higher payout potential
        marketMultiplier *= (1 + (marketData.volatility - 0.5) * 0.2);
      }
      
      if (marketData.marketTrend) {
        // Trend alignment bonus
        if ((direction === 'CALL' && marketData.marketTrend === 'bullish') ||
            (direction === 'PUT' && marketData.marketTrend === 'bearish')) {
          marketMultiplier *= 1.05; // 5% bonus for trend alignment
        }
      }
    }
    
    // Calculate final payout
    const payout = amount * baseMultiplier * rangeMultiplier * timeMultiplier * directionMultiplier * marketMultiplier;
    
    // Round to 2 decimal places for consistency
    return Math.round(payout * 100) / 100;
  }
  
  /**
   * Calculate unified odds for both demo and live modes
   * 
   * @param params - Trade parameters
   * @returns Calculated win probability (0-100)
   */
  static calculateOdds(params: CalculationParameters): number {
    const { direction, expiry, range, marketData } = params;
    
    // Base odds start at 50% (fair market)
    const baseOdds = 50;
    
    // Range adjustment (larger range = higher odds of winning)
    // 1% range = 51%, 5% range = 55%, 10% range = 60%
    const rangeAdjustment = Math.min(range / 20, 1) * 10;
    
    // Time adjustment (longer expiry = slightly higher odds due to more time for price movement)
    // 5s = 50%, 10s = 51.5%, 15s = 52.25%, 60s = 53%
    const timeAdjustment = Math.min(expiry / 60, 1) * 3;
    
    // Direction adjustment (CALL slightly higher due to Bitcoin's historical upward bias)
    const directionAdjustment = direction === 'CALL' ? 1 : -1;
    
    // Market data adjustments (future enhancement)
    let marketAdjustment = 0;
    if (marketData) {
      if (marketData.volatility) {
        // Higher volatility = slightly lower odds (more unpredictable)
        marketAdjustment -= (marketData.volatility - 0.5) * 2;
      }
      
      if (marketData.marketTrend) {
        // Trend alignment bonus
        if ((direction === 'CALL' && marketData.marketTrend === 'bullish') ||
            (direction === 'PUT' && marketData.marketTrend === 'bearish')) {
          marketAdjustment += 2; // 2% bonus for trend alignment
        }
      }
    }
    
    // Calculate final odds
    const finalOdds = baseOdds + rangeAdjustment + timeAdjustment + directionAdjustment + marketAdjustment;
    
    // Ensure odds are within realistic bounds (40% to 70%)
    return Math.max(40, Math.min(70, Math.round(finalOdds)));
  }
  
  /**
   * Calculate win probability (same as odds, but as decimal)
   * 
   * @param params - Trade parameters
   * @returns Win probability as decimal (0.0 to 1.0)
   */
  static calculateWinProbability(params: CalculationParameters): number {
    return this.calculateOdds(params) / 100;
  }
  
  /**
   * Calculate risk level based on trade parameters
   * 
   * @param params - Trade parameters
   * @returns Risk level assessment
   */
  static calculateRiskLevel(params: CalculationParameters): 'low' | 'medium' | 'high' {
    const { expiry, range } = params;
    
    // Risk factors
    const timeRisk = expiry <= 5 ? 3 : expiry <= 10 ? 2 : 1; // Shorter time = higher risk
    const rangeRisk = range <= 2 ? 1 : range <= 5 ? 2 : 3; // Smaller range = lower risk
    
    const totalRisk = timeRisk + rangeRisk;
    
    if (totalRisk <= 3) return 'low';
    if (totalRisk <= 5) return 'medium';
    return 'high';
  }
  
  /**
   * Get complete calculation result
   * 
   * @param params - Trade parameters
   * @returns Complete calculation result
   */
  static calculateAll(params: CalculationParameters): CalculationResult {
    const payout = this.calculatePayout(params);
    const odds = this.calculateOdds(params);
    const winProbability = this.calculateWinProbability(params);
    const riskLevel = this.calculateRiskLevel(params);
    
    return {
      payout,
      odds,
      winProbability,
      riskLevel
    };
  }
  
  /**
   * Validate calculation parameters
   * 
   * @param params - Trade parameters to validate
   * @throws Error if parameters are invalid
   */
  static validateParameters(params: CalculationParameters): void {
    const { amount, expiry, range } = params;
    
    if (amount <= 0 || amount > 1000) {
      throw new Error('Amount must be between 0.01 and 1000 USD');
    }
    
    if (![5, 10, 15].includes(expiry)) {
      throw new Error('Expiry must be 5, 10, or 15 seconds');
    }
    
    if (range <= 0 || range > 50) {
      throw new Error('Range must be between 0.1% and 50%');
    }
    
    if (params.direction !== 'CALL' && params.direction !== 'PUT') {
      throw new Error('Direction must be CALL or PUT');
    }
  }
}
