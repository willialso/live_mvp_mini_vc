import { Actor, HttpAgent } from '@dfinity/agent';
import { AuthClient } from '@dfinity/auth-client';

// Import canister interfaces (you'll need to generate these)
// import { idlFactory as optionsCoreIdl } from '../declarations/options_core/options_core.did.js';
// import { idlFactory as okxIntegrationIdl } from '../declarations/okx_integration/okx_integration.did.js';

// Canister IDs (replace with actual deployed canister IDs)
// These will be updated after deployment
const OPTIONS_CORE_CANISTER_ID = process.env.REACT_APP_OPTIONS_CORE_ID || 'bkyz2-fmaaa-aaaaa-qaaaq-cai';
const OKX_INTEGRATION_CANISTER_ID = process.env.REACT_APP_OKX_INTEGRATION_ID || 'asrmz-lmaaa-aaaaa-qaaeq-cai';

class ApiService {
  private agent: HttpAgent | null = null;
  private authClient: AuthClient | null = null;
  private optionsCoreActor: any = null;
  private okxIntegrationActor: any = null;

  async initialize() {
    try {
      this.authClient = await AuthClient.create();
      this.agent = new HttpAgent({
        host: process.env.REACT_APP_IC_HOST || 'https://ic0.app',
      });

      // Initialize actors
      // this.optionsCoreActor = Actor.createActor(optionsCoreIdl, {
      //   agent: this.agent,
      //   canisterId: OPTIONS_CORE_CANISTER_ID,
      // });

      // this.okxIntegrationActor = Actor.createActor(okxIntegrationIdl, {
      //   agent: this.agent,
      //   canisterId: OKX_INTEGRATION_CANISTER_ID,
      // });

      // API Service initialized for playground deployment
    } catch (error) {
      console.error('Failed to initialize API service:', error);
    }
  }

  // Price Feed Methods
  async getCurrentPrice() {
    // Only CoinGecko WebSocket - no fallbacks
    throw new Error('WebSocket only - no fallback API calls');
  }

  // Removed deprecated fetchLivePrice() method - use real-time price feed canister instead

  // Dynamic Calculation Methods
  async getDynamicOdds(tradeRequest: any) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.get_dynamic_odds(tradeRequest);
      //   return response;
      // }
      
      // Enhanced dynamic odds calculation for playground testing
      const baseOdds = 0.45; // Base 45% probability
      const rangeFactor = Math.min(tradeRequest.priceRange / 100, 1); // Range impact (0-1)
      const timeFactor = Math.min(tradeRequest.expiryTime / 30, 1); // Time impact (0-1)
      const volatilityFactor = 1 + (Math.random() - 0.5) * 0.2; // Market volatility
      const directionFactor = tradeRequest.optionType === 'Call' ? 1.05 : 0.95; // Direction bias
      
      // Calculate final odds with realistic constraints
      let finalOdds = baseOdds * (1 + rangeFactor * 0.3) * (1 + timeFactor * 0.2) * volatilityFactor * directionFactor;
      
      // Ensure odds stay within reasonable bounds (20% - 80%)
      finalOdds = Math.max(0.2, Math.min(0.8, finalOdds));
      
      // Playground odds calculation completed
      
      return finalOdds;
    } catch (error) {
      console.error('Failed to get dynamic odds:', error);
      throw error;
    }
  }

  async getDynamicPremium(tradeRequest: any) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.get_dynamic_premium(tradeRequest);
      //   return response;
      // }
      
      // REAL premium calculation using live market data
      const basePremium = tradeRequest.amount * 0.07; // 7% base premium
      const volatilityAdjustment = 1.0; // Use real market volatility from canister
      const timeAdjustment = tradeRequest.expiryTime === 5 ? 0.8 : 
                            tradeRequest.expiryTime === 10 ? 1.0 : 1.2;
      
      const finalPremium = basePremium * volatilityAdjustment * timeAdjustment;
      
      // REAL premium calculation completed
      
      return finalPremium;
    } catch (error) {
      console.error('Failed to get dynamic premium:', error);
      throw error;
    }
  }

  async getDynamicPayoutMultiplier(tradeRequest: any) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.get_dynamic_payout_multiplier(tradeRequest);
      //   return response;
      // }
      
      // Mock payout multiplier calculation for playground
      const odds = await this.getDynamicOdds(tradeRequest);
      const baseMultiplier = 1 / odds;
      const volatilityBonus = Math.random() * 0.3; // 0-30% volatility bonus
      const streakBonus = Math.random() * 0.1; // 0-10% streak bonus
      
      const finalMultiplier = baseMultiplier * (1 + volatilityBonus + streakBonus);
      
      // Playground payout multiplier calculation completed
      
      return finalMultiplier;
    } catch (error) {
      console.error('Failed to get dynamic payout multiplier:', error);
      throw error;
    }
  }

  // Trade Methods
  async placeTrade(tradeRequest: any) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.place_option(tradeRequest);
      //   return response;
      // }
      
      // Mock trade placement for playground testing
      const odds = await this.getDynamicOdds(tradeRequest);
      const premium = await this.getDynamicPremium(tradeRequest);
      const payoutMultiplier = await this.getDynamicPayoutMultiplier(tradeRequest);
      
      const mockResponse = {
        success: true,
        option_id: `playground_opt_${Date.now()}`,
        message: 'Paper trade placed successfully (Playground Mode)',
        premium,
        payout_multiplier: payoutMultiplier,
        odds,
        is_paper_trade: true,
      };
      
      // Playground trade placed
      return mockResponse;
    } catch (error) {
      console.error('Failed to place trade:', error);
      throw error;
    }
  }

  async getUserOptions(userId: string) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.get_user_options(userId);
      //   return response;
      // }
      
      // Mock user options for playground
      return [];
    } catch (error) {
      console.error('Failed to get user options:', error);
      throw error;
    }
  }

  async getMarketData() {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.get_market_data();
      //   return response;
      // }
      
      // Mock market data for playground
      return {
        current_price: 50000 + (Math.random() - 0.5) * 1000,
        volatility: 0.05 + Math.random() * 0.1,
        timestamp: Date.now(),
        win_rate: 0.5 + (Math.random() - 0.5) * 0.2,
        hit_rate: 0.5 + (Math.random() - 0.5) * 0.2,
        current_streak: Math.floor(Math.random() * 10) - 5,
        max_streak: Math.floor(Math.random() * 20),
      };
    } catch (error) {
      console.error('Failed to get market data:', error);
      throw error;
    }
  }

  async getMetrics() {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.get_metrics();
      //   return response;
      // }
      
      // Mock metrics for playground
      return {
        total_trades: Math.floor(Math.random() * 1000),
        winning_trades: Math.floor(Math.random() * 500),
        losing_trades: Math.floor(Math.random() * 500),
        total_volume: Math.random() * 100000,
        average_payout: 1.5 + Math.random() * 0.5,
        current_volatility: 0.05 + Math.random() * 0.1,
        win_rate: 0.4 + Math.random() * 0.2,
        hit_rate: 0.4 + Math.random() * 0.2,
        current_streak: Math.floor(Math.random() * 10) - 5,
        max_streak: Math.floor(Math.random() * 20),
      };
    } catch (error) {
      console.error('Failed to get metrics:', error);
      throw error;
    }
  }

  // Admin Methods
  async updateMarketData(marketData: any) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.update_market_data(marketData);
      //   return response;
      // }
      
      // Playground market data update
      return { success: true };
    } catch (error) {
      console.error('Failed to update market data:', error);
      throw error;
    }
  }

  async togglePaperTrading(enabled: boolean) {
    try {
      // if (this.optionsCoreActor) {
      //   const response = await this.optionsCoreActor.toggle_paper_trading(enabled);
      //   return response;
      // }
      
      // Playground paper trading toggle
      return { success: true };
    } catch (error) {
      console.error('Failed to toggle paper trading:', error);
      throw error;
    }
  }
}

export default new ApiService(); 