/**
 * Chart Price Service
 * 
 * Provides secure price data for frontend chart display only.
 * Does NOT handle trade execution - that uses IC canister prices.
 * 
 * Architecture:
 * Chart Display: Frontend → Backend API → Coinbase
 * Trade Execution: Frontend → IC Canister → Coinbase HTTPS
 */

interface ChartPriceData {
  price: number;
  timestamp: number;
  source: string;
  lastUpdate: string;
  warning?: string;
}

interface ChartPriceListener {
  (price: number): void;
}

class ChartPriceService {
  private listeners: ChartPriceListener[] = [];
  private currentPrice: number = 0;
  private isPolling: boolean = false;
  private pollInterval: NodeJS.Timeout | null = null;
  private backendUrl: string;
  
  constructor() {
    // Configure backend URL - temporarily use localhost for testing
    // TODO: Replace with production domain when deploying backend API
    this.backendUrl = 'http://localhost:3001';
  }

  /**
   * Fetch current chart price from secure backend API
   * This is for chart display only - NOT for trade execution
   */
  async fetchChartPrice(): Promise<number> {
    try {
      const response = await fetch(`${this.backendUrl}/api/chart-price`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        // No credentials needed - public price data
        credentials: 'omit'
      });

      if (!response.ok) {
        throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
      }

      const data: ChartPriceData = await response.json();
      
      // Validate response
      if (!data || typeof data.price !== 'number' || data.price <= 0) {
        throw new Error('Invalid price data from backend');
      }

      // Update current price
      this.currentPrice = data.price;
      
      // Chart price updated
      
      if (data.warning) {
        console.warn(`⚠️ Chart price warning: ${data.warning}`);
      }
      
      return data.price;
      
    } catch (error) {
      console.error('❌ Chart price fetch failed:', error);
      
      // Fallback: Return last known price to keep chart stable
      if (this.currentPrice > 0) {
        // Using last known chart price
        return this.currentPrice;
      }
      
      // No fallback available
      throw error;
    }
  }

  /**
   * Start polling for chart prices
   * Call this once when chart component mounts
   */
  startPolling(): void {
    if (this.isPolling) {
      // Chart price polling already running
      return;
    }

          // Starting chart price polling
    this.isPolling = true;

    // Initial fetch
    this.updatePrice();

    // Poll every 1 second for smooth chart updates
    this.pollInterval = setInterval(() => {
      this.updatePrice();
    }, 1000);
  }

  /**
   * Stop polling for chart prices
   * Call this when chart component unmounts
   */
  stopPolling(): void {
    if (!this.isPolling) {
      return;
    }

          // Stopping chart price polling
    this.isPolling = false;

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  /**
   * Subscribe to chart price updates
   */
  subscribe(listener: ChartPriceListener): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Get current chart price (synchronous)
   */
  getCurrentPrice(): number {
    return this.currentPrice;
  }

  /**
   * Check if service is actively polling
   */
  isActive(): boolean {
    return this.isPolling;
  }

  /**
   * Internal method to update price and notify listeners
   */
  private async updatePrice(): Promise<void> {
    try {
      const price = await this.fetchChartPrice();
      this.notifyListeners(price);
    } catch (error) {
      // Error already logged in fetchChartPrice
      // Keep polling - don't crash the service
    }
  }

  /**
   * Notify all subscribers of price update
   */
  private notifyListeners(price: number): void {
    this.listeners.forEach(listener => {
      try {
        listener(price);
      } catch (error) {
        console.error('❌ Chart price listener error:', error);
      }
    });
  }
}

// Export singleton instance
export const chartPriceService = new ChartPriceService();

// Export types for TypeScript users
export type { ChartPriceData, ChartPriceListener };
