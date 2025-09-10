// Demo Trading Service - Completely isolated from live trading
// Provides mock trade execution and demo-specific calculations
// Now uses unified calculations for consistency with live mode

import { UnifiedCalculationService, CalculationParameters } from './unifiedCalculationService';

interface DemoTrade {
  id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  expiry: number;
  range: number;
  strikePrice: number;
  entryPrice: number;
  finalPrice?: number; // Added for price-based outcome determination
  payout: number;
  odds: number;
  status: 'pending' | 'executed' | 'expired' | 'won' | 'lost';
  timestamp: number;
}

interface DemoTradeRequest {
  direction: 'CALL' | 'PUT';
  amount: number;
  expiry: number;
  range: number;
  strikePrice: number;
  entryPrice: number;
  finalPrice?: number; // Added for price-based outcome determination
}

type TradeCallback = (trade: DemoTrade) => void;

class DemoTradingService {
  private trades: DemoTrade[] = [];
  private tradeCallback: TradeCallback | null = null;
  private pendingTrades: Map<string, NodeJS.Timeout> = new Map();



  // Execute a demo trade
  async executeTrade(request: DemoTradeRequest): Promise<DemoTrade> {
    const trade: DemoTrade = {
      id: this.generateTradeId(),
      ...request,
      payout: this.calculateDemoPayout(request.direction, request.amount, request.expiry, request.range),
      odds: this.calculateDemoOdds(request.direction, request.expiry, request.range),
      status: 'pending',
      timestamp: Date.now()
    };

    // Add trade to list
    this.trades.push(trade);

    // Simulate trade execution delay (1-3 seconds)
    const executionDelay = 1000 + Math.random() * 2000;
    
    const timeout = setTimeout(() => {
      this.executePendingTrade(trade.id);
    }, executionDelay);

    this.pendingTrades.set(trade.id, timeout);

    // Notify callback immediately
    this.tradeCallback?.(trade);

    return trade;
  }

  // Execute a pending trade
  private executePendingTrade(tradeId: string): void {
    const tradeIndex = this.trades.findIndex(t => t.id === tradeId);
    if (tradeIndex === -1) return;

    const trade = this.trades[tradeIndex];
    trade.status = 'executed';

    // Clear timeout
    this.pendingTrades.delete(tradeId);

    // Schedule trade expiry
    const expiryTimeout = setTimeout(() => {
      this.expireTrade(tradeId);
    }, trade.expiry * 1000);

    this.pendingTrades.set(`expiry-${tradeId}`, expiryTimeout);

    // Notify callback
    this.tradeCallback?.(trade);
  }

  // Expire a trade and determine outcome
  private expireTrade(tradeId: string): void {
    const tradeIndex = this.trades.findIndex(t => t.id === tradeId);
    if (tradeIndex === -1) return;

    const trade = this.trades[tradeIndex];
    
    // Determine trade outcome based on price logic
    const outcome = this.determineTradeOutcome(trade);
    trade.status = outcome;

    // Clear timeout
    this.pendingTrades.delete(`expiry-${tradeId}`);

    // Notify callback
    this.tradeCallback?.(trade);
  }

  // Update final price for trade outcome determination (called from TradingInterface)
  updateTradeFinalPrice(tradeId: string, finalPrice: number): boolean {
    const tradeIndex = this.trades.findIndex(t => t.id === tradeId);
    if (tradeIndex === -1) return false;

    const trade = this.trades[tradeIndex];
    trade.finalPrice = finalPrice;
    
    // Recalculate outcome with final price
    const outcome = this.determineTradeOutcome(trade);
    trade.status = outcome;
    
    // Notify callback of updated trade
    this.tradeCallback?.(trade);
    
    return true;
  }

  // Determine trade outcome (price-based logic - same as live mode)
  private determineTradeOutcome(trade: DemoTrade): 'won' | 'lost' {
    // Use real price logic: CALL wins if final price > strike price, PUT wins if final price < strike price
    if (trade.finalPrice && trade.strikePrice) {
      if (trade.direction === 'CALL') {
        return trade.finalPrice > trade.strikePrice ? 'won' : 'lost';
      } else { // PUT
        return trade.finalPrice < trade.strikePrice ? 'won' : 'lost';
      }
    }
    
    // Fallback to odds-based logic if no final price (should not happen in normal flow)
    const randomValue = Math.random() * 100;
    return randomValue <= trade.odds ? 'won' : 'lost';
  }

  // Calculate demo payout using unified calculation service
  private calculateDemoPayout(direction: 'CALL' | 'PUT', amount: number, expiry: number, range: number): number {
    const params: CalculationParameters = {
      direction,
      amount,
      expiry,
      range
    };
    
    // Use unified calculation service for consistency with live mode
    return UnifiedCalculationService.calculatePayout(params);
  }

  // Calculate demo odds using unified calculation service
  private calculateDemoOdds(direction: 'CALL' | 'PUT', expiry: number, range: number): number {
    const params: CalculationParameters = {
      direction,
      expiry,
      range,
      amount: 1 // Amount not used in odds calculation, but required by interface
    };
    
    // Use unified calculation service for consistency with live mode
    return UnifiedCalculationService.calculateOdds(params);
  }

  // Generate unique trade ID
  private generateTradeId(): string {
    return `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Get all demo trades
  getTrades(): DemoTrade[] {
    return [...this.trades];
  }

  // Get trade by ID
  getTrade(id: string): DemoTrade | undefined {
    return this.trades.find(t => t.id === id);
  }

  // Get pending trades
  getPendingTrades(): DemoTrade[] {
    return this.trades.filter(t => t.status === 'pending');
  }

  // Get active trades
  getActiveTrades(): DemoTrade[] {
    return this.trades.filter(t => t.status === 'executed');
  }

  // Get completed trades
  getCompletedTrades(): DemoTrade[] {
    return this.trades.filter(t => t.status === 'won' || t.status === 'lost');
  }

  // Set trade callback
  setTradeCallback(callback: TradeCallback): void {
    this.tradeCallback = callback;
  }

  // Cancel a pending trade
  cancelTrade(tradeId: string): boolean {
    const timeout = this.pendingTrades.get(tradeId);
    if (timeout) {
      clearTimeout(timeout);
      this.pendingTrades.delete(tradeId);
      
      const tradeIndex = this.trades.findIndex(t => t.id === tradeId);
      if (tradeIndex !== -1) {
        this.trades[tradeIndex].status = 'expired';
        this.tradeCallback?.(this.trades[tradeIndex]);
        return true;
      }
    }
    return false;
  }

  // Reset demo trading service
  reset(): void {
    // Clear all timeouts
    this.pendingTrades.forEach(timeout => clearTimeout(timeout));
    this.pendingTrades.clear();
    
    // Clear trades
    this.trades = [];
  }

  // Get demo trading statistics
  getStats(): {
    totalTrades: number;
    wonTrades: number;
    lostTrades: number;
    winRate: number;
    totalPayout: number;
  } {
    const totalTrades = this.trades.length;
    const wonTrades = this.trades.filter(t => t.status === 'won').length;
    const lostTrades = this.trades.filter(t => t.status === 'lost').length;
    const winRate = totalTrades > 0 ? (wonTrades / totalTrades) * 100 : 0;
    const totalPayout = this.trades
      .filter(t => t.status === 'won')
      .reduce((sum, t) => sum + t.payout, 0);

    return {
      totalTrades,
      wonTrades,
      lostTrades,
      winRate,
      totalPayout
    };
  }
}

export default DemoTradingService;
