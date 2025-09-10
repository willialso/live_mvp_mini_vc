/**
 * REAL-TIME COINBASE EXCHANGE WEBSOCKET PRICE FEED CLIENT
 * 
 * Architecture:
 * 1. Chart Display: Direct Coinbase Exchange WebSocket (wss://ws-feed.exchange.coinbase.com)
 * 2. Trade Execution: IC Canister HTTPS outcalls (REST API for audit trail)
 * 3. Real-Time Speed: Sub-second WebSocket updates for professional trading
 * 
 * Professional trading data with real-time WebSocket feeds
 * NO authentication required - Coinbase Exchange public WebSocket
 */

import { HttpAgent, Actor } from '@dfinity/agent';
import { CANISTER_CONFIG } from '../config/canisterConfig';

// Price data interfaces
export interface PricePoint {
  price: number;
  timestamp: number;
}



export interface PriceFeedData {
  price: number;
  history: PricePoint[];
  connected: boolean;
  status: string;
  lastUpdate: number;
}

export interface PriceUpdate {
  price: number;
  history: PricePoint[];
  connected: boolean;
  status: string;
  lastUpdate: number;
}

// REAL-TIME PRICE FEED CLIENT - COINBASE EXCHANGE WEBSOCKET
class PriceFeedCanisterClient {
  private websocket: WebSocket | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectInterval: NodeJS.Timeout | null = null;
  private currentPrice: number = 0;
  private tradePrice: number = 0;
  private priceHistory: PricePoint[] = [];
  private connected: boolean = false;
  private status: string = 'Connecting...';
  private lastUpdate: number = 0;
  private actor: any = null;
  private updateCallback: ((update: PriceUpdate) => void) | null = null;

  constructor() {
    // Real-Time Coinbase Exchange WebSocket Client initialized
    this.initializeActor();
    this.startCoinbaseWebSocket();
  }

  /**
   * Initialize IC actor for trade prices only
   */
  private async initializeActor(identity?: any): Promise<void> {
    try {
      const agent = new HttpAgent({
        host: 'https://ic0.app',
        identity: identity, // Use authenticated identity if provided
      });

      if (process.env.NODE_ENV === 'development') {
        await agent.fetchRootKey();
      }

      // Minimal IDL for trade price only
      const idlFactory = ({ IDL }: any) => {
        const AggregatedPrice = IDL.Record({
          'price': IDL.Float64,
          'timestamp': IDL.Nat64,
          'volatility': IDL.Float64,
          'confidence': IDL.Float64,
          'source': IDL.Text,
          'volume_24h': IDL.Float64,
          'high_24h': IDL.Float64,
          'low_24h': IDL.Float64,
          'trade_count': IDL.Nat64,
          'last_update': IDL.Nat64,
        });
        
        return IDL.Service({
          'get_current_price': IDL.Func([], [IDL.Variant({
            'Ok': AggregatedPrice,
            'Err': IDL.Text
          })], ['query']),
        });
      };

      this.actor = Actor.createActor(idlFactory, {
        agent,
        canisterId: CANISTER_CONFIG.PRICE_FEED, // ✅ USE ACTUAL MAINNET CANISTER
      });

      // IC Canister actor initialized for trade prices
    } catch (error) {
      console.error('❌ Failed to initialize IC actor:', error);
    }
  }

  /**
   * Start real-time Coinbase Exchange WebSocket for chart data
   */
  private startCoinbaseWebSocket(): void {
          // Starting Coinbase Exchange WebSocket for real-time chart data
    this.connectWebSocket();
  }

  /**
   * Connect to Coinbase Exchange WebSocket for real-time price updates
   */
  private connectWebSocket(): void {
    try {
      // Close existing connection if any
      if (this.websocket) {
        this.websocket.close();
      }
      
      // Connect to Coinbase Exchange WebSocket
      this.websocket = new WebSocket('wss://ws-feed.exchange.coinbase.com');
      
      this.websocket.onopen = () => {
        // Connected to Coinbase Exchange WebSocket
        this.connected = true;
        this.status = 'Connected to Coinbase Exchange WebSocket';
        this.reconnectAttempts = 0;
        
        // Subscribe to BTC-USD ticker
        const subscribeMessage = {
          type: 'subscribe',
          product_ids: ['BTC-USD'],
          channels: ['ticker']
        };
        
        this.websocket?.send(JSON.stringify(subscribeMessage));
        // Subscribed to BTC-USD real-time ticker
      };
      
      this.websocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'ticker' && data.product_id === 'BTC-USD') {
            const btcPrice = parseFloat(data.price);
            
            if (!isNaN(btcPrice) && btcPrice > 0) {
              // Update display data
              this.currentPrice = btcPrice;
              this.lastUpdate = Date.now();
              
              // Add to price history for chart
              this.priceHistory.push({
                timestamp: this.lastUpdate,
                price: btcPrice,
              });
              
              // Keep only last 100 points for chart performance
              if (this.priceHistory.length > 100) {
                this.priceHistory.shift();
              }
              
              // Real-time price from WebSocket
              
              // Trigger update callback if set
              if (this.updateCallback) {
                this.updateCallback({
                  price: this.currentPrice,
                  history: this.priceHistory,
                  connected: this.connected,
                  status: this.status,
                  lastUpdate: this.lastUpdate,
                });
              }
            }
          }
        } catch (error) {
          console.error('❌ Error processing WebSocket message:', error);
        }
      };
      
      this.websocket.onclose = () => {
        // WebSocket connection closed
        this.connected = false;
        this.status = 'WebSocket Disconnected';
        
        // Trigger callback with disconnected state
        if (this.updateCallback) {
          this.updateCallback({
            price: this.currentPrice,
            history: this.priceHistory,
            connected: this.connected,
            status: this.status,
            lastUpdate: this.lastUpdate,
          });
        }
        
        // Attempt to reconnect
        this.attemptReconnect();
      };
      
      this.websocket.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        this.connected = false;
        this.status = 'WebSocket Error';
      };
      
    } catch (error) {
      console.error('❌ Failed to connect to WebSocket:', error);
      this.connected = false;
      this.status = 'WebSocket Connection Failed';
      this.attemptReconnect();
    }
  }
  
  /**
   * Attempt to reconnect WebSocket with exponential backoff
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      this.status = 'WebSocket Connection Failed (Max Retries)';
      return;
    }
    
    this.reconnectAttempts++;
    const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff
    
            // Attempting to reconnect WebSocket
    
    this.reconnectInterval = setTimeout(() => {
      this.connectWebSocket();
    }, delay);
  }

  /**
   * Fetch trade price from IC Canister for trade execution
   */
  private async fetchTradePrice(): Promise<void> {
    if (!this.actor) return;

    try {
      const result = await this.actor.get_current_price();
      
      if ('Ok' in result) {
        this.tradePrice = result.Ok.price;
        // TRADE Price from IC canister (audit trail)
      } else {
        console.error('❌ IC Canister error:', result.Err);
      }
    } catch (error) {
      console.error('❌ Failed to fetch trade price from IC canister:', error);
    }
  }

  /**
   * Get current chart price (from WebSocket service)
   */
  getChartPrice(): number {
    return this.currentPrice;
  }

  /**
   * Get trade price (from IC canister)
   */
  async getTradePrice(): Promise<number> {
    await this.fetchTradePrice();
    return this.tradePrice;
  }

  /**
   * Set authenticated identity and reinitialize actor
   */
  setIdentity(identity: any): void {
    this.initializeActor(identity);
  }

  /**
   * Get current price feed data for chart display
   */
  getCurrentPriceData(): PriceFeedData {
    return {
      price: this.currentPrice,
      history: this.priceHistory,
      connected: this.connected,
      status: this.status,
      lastUpdate: this.lastUpdate,
    };
  }

  /**
   * Get current status for initial state
   */
  getStatus(): PriceUpdate {
    return {
      price: this.currentPrice,
      history: this.priceHistory,
      connected: this.connected,
      status: this.status,
      lastUpdate: this.lastUpdate,
    };
  }

  /**
   * Set update callback for real-time price updates
   */
  setUpdateCallback(callback: (update: PriceUpdate) => void): void {
    this.updateCallback = callback;
  }

  /**
   * Remove update callback
   */
  removeUpdateCallback(): void {
    this.updateCallback = null;
  }

  /**
   * Disconnect and cleanup
   */
  disconnect(): void {
    // Close WebSocket connection
    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }
    
    // Clear reconnection timer
    if (this.reconnectInterval) {
      clearTimeout(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    
    this.updateCallback = null;
    this.connected = false;
    this.reconnectAttempts = 0;
          // Real-Time Coinbase WebSocket client disconnected
  }
}

// Export singleton instance
const priceFeedCanisterClient = new PriceFeedCanisterClient();
export default priceFeedCanisterClient;
export { priceFeedCanisterClient };






