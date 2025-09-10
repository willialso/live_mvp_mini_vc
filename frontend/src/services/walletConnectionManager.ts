import { ckBtcService } from './ckbtcService';
import { tradingService } from './tradingService';
import { liquidityPoolService } from './liquidityPoolService';
import { optionsCoreService } from './optionsCoreService';
import { priceFeedCanisterClient } from './priceFeedCanisterClient';
import { ckBtcTransferService } from './ckbtcTransferService';
import { userWalletService } from './userWalletService';
import { platformTreasuryService } from './platformTreasuryService';

// Error types for consistent error handling
export enum WalletErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  SERVICE_INITIALIZATION_ERROR = 'SERVICE_INITIALIZATION_ERROR',
  WALLET_CREATION_ERROR = 'WALLET_CREATION_ERROR',
  WALLET_LOAD_ERROR = 'WALLET_LOAD_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

// Unified wallet data structure
export interface UnifiedWalletData {
  principal: string;
  btcAddress: string;
  balance: number; // Always in satoshis
  lastConnected: number;
  walletType: string;
  version: number; // For future migrations
}

// Connection result interface
export interface WalletConnectionResult {
  success: boolean;
  wallet?: UnifiedWalletData;
  tradingData?: {
    positions: any[];
    history: any[];
  };
  balance?: number; // In BTC
  error?: string;
  errorType?: WalletErrorType;
}



export class WalletConnectionManager {
  private static instance: WalletConnectionManager;
  private connectionPromise: Promise<WalletConnectionResult> | null = null;
  private isInitializing = false;

  static getInstance(): WalletConnectionManager {
    if (!WalletConnectionManager.instance) {
      WalletConnectionManager.instance = new WalletConnectionManager();
    }
    return WalletConnectionManager.instance;
  }

  async connectWallet(principal: string, identity: any): Promise<WalletConnectionResult> {
    // Deduplicate connection attempts
    if (this.connectionPromise) {
      // Connection already in progress, reusing promise
      return this.connectionPromise;
    }

    if (this.isInitializing) {
      // Services already initializing, waiting
      return this.connectionPromise!;
    }

    this.connectionPromise = this.performConnection(principal, identity);
    
    try {
      const result = await this.connectionPromise;
      return result;
    } finally {
      this.connectionPromise = null;
      this.isInitializing = false;
    }
  }

  private async performConnection(principal: string, identity: any): Promise<WalletConnectionResult> {
    // Starting wallet connection process
    this.isInitializing = true;

    try {
      // Step 1: Initialize all services atomically
      await this.initializeAllServices(principal, identity);
      
      // Step 2: Load or create wallet
      const wallet = await this.loadOrCreateWallet(principal);
      
      // Step 3: Loading trading data
      const tradingData = await this.loadTradingData();
      
      // Wallet connection completed successfully
      
      return {
        success: true,
        wallet,
        tradingData,
        balance: wallet.balance / 100000000 // Convert satoshis to BTC
      };
    } catch (error) {
      const errorType = this.classifyError(error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      console.error('❌ Wallet connection failed:', { errorType, errorMessage, error });
      
      return {
        success: false,
        error: errorMessage,
        errorType
      };
    }
  }

  private async initializeAllServices(principal: string, identity: any): Promise<void> {
        const services = [
          { name: 'ckBTC', init: () => ckBtcService.setPrincipal(principal) },
          { name: 'Trading', init: () => tradingService.setIdentity(identity) },
          { name: 'Liquidity Pool', init: () => liquidityPoolService.setPrincipal(principal) },
          { name: 'Options Core', init: () => optionsCoreService.setIdentity(identity) },
          { name: 'Price Feed', init: () => priceFeedCanisterClient.setIdentity(identity) },
          { name: 'ckBTC Transfer', init: () => {
            ckBtcTransferService.setPrincipal(principal);
            ckBtcTransferService.setIdentity(identity); // CRITICAL FIX: Set identity for HttpAgent
          }},
          { name: 'User Wallet', init: () => userWalletService.setIdentity(identity) },
          { name: 'Platform Treasury', init: () => platformTreasuryService.setIdentity(identity) }
        ];

    const initPromises = services.map(async (service) => {
      try {
        service.init();
        // Service initialized
        return { success: true, serviceName: service.name };
      } catch (error) {
        console.error(`❌ Failed to initialize ${service.name} service:`, error);
        return { 
          success: false, 
          serviceName: service.name, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        };
      }
    });

    const results = await Promise.all(initPromises);
    const failedServices = results.filter(result => !result.success);

    if (failedServices.length > 0) {
      const errorMessage = `Failed to initialize services: ${failedServices.map(s => s.serviceName).join(', ')}`;
      throw new Error(errorMessage);
    }

    // Note: User account management removed - handled by separate canisters
    // User Wallet canister manages user accounts and balances
    console.log('✅ Wallet connection services initialized successfully');
  }

  private async loadOrCreateWallet(principal: string): Promise<UnifiedWalletData> {
    try {
      // Use the improved loadOrCreateWallet method from ckBtcService
      const wallet = await ckBtcService.loadOrCreateWallet();
      
      if (!wallet) {
        throw new Error('Failed to load or create wallet');
      }

      console.log('✅ Wallet loaded/created successfully:', wallet.btcAddress);
      return this.convertToUnifiedFormat(wallet);
    } catch (error) {
      console.error('❌ Wallet load/create failed:', error);
      throw new Error(`Wallet operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async loadTradingData(): Promise<{ positions: any[]; history: any[] }> {
    try {
      const [positions, history] = await Promise.all([
        tradingService.getActivePositions(),
        tradingService.getTradeHistory()
      ]);
      
      // Trading data loaded
      return { positions, history };
    } catch (error) {
      console.error('❌ Failed to load trading data:', error);
      // Return empty arrays instead of throwing to avoid breaking wallet connection
      return { positions: [], history: [] };
    }
  }

  private convertToUnifiedFormat(ckBtcWallet: any): UnifiedWalletData {
    return {
      principal: ckBtcWallet.principal,
      btcAddress: ckBtcWallet.btcAddress,
      balance: ckBtcWallet.balance, // Already in satoshis
      lastConnected: Date.now(),
      walletType: 'ckbtc',
      version: 1
    };
  }

  private classifyError(error: any): WalletErrorType {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      
      if (message.includes('network') || message.includes('connection') || message.includes('fetch')) {
        return WalletErrorType.NETWORK_ERROR;
      }
      
      if (message.includes('service') || message.includes('initialization')) {
        return WalletErrorType.SERVICE_INITIALIZATION_ERROR;
      }
      
      if (message.includes('wallet') && message.includes('create')) {
        return WalletErrorType.WALLET_CREATION_ERROR;
      }
      
      if (message.includes('wallet') && message.includes('load')) {
        return WalletErrorType.WALLET_LOAD_ERROR;
      }
      
      if (message.includes('auth') || message.includes('principal')) {
        return WalletErrorType.AUTHENTICATION_ERROR;
      }
    }
    
    return WalletErrorType.UNKNOWN_ERROR;
  }

  // Public method to get error message for UI
  getErrorMessage(errorType: WalletErrorType): string {
    switch (errorType) {
      case WalletErrorType.NETWORK_ERROR:
        return 'Network connection issue. Please check your internet and try again.';
      case WalletErrorType.SERVICE_INITIALIZATION_ERROR:
        return 'Service initialization failed. Please refresh and try again.';
      case WalletErrorType.WALLET_CREATION_ERROR:
        return 'Wallet creation failed. Please try again or contact support.';
      case WalletErrorType.WALLET_LOAD_ERROR:
        return 'Failed to load wallet. Please try again.';
      case WalletErrorType.AUTHENTICATION_ERROR:
        return 'Authentication failed. Please try again.';
      default:
        return 'An unexpected error occurred. Please try again.';
    }
  }

  // Method to check if connection is in progress
  isConnecting(): boolean {
    return this.connectionPromise !== null || this.isInitializing;
  }

  // Method to clear connection state (for testing or error recovery)
  clearConnectionState(): void {
    this.connectionPromise = null;
    this.isInitializing = false;
  }
}

// Export singleton instance
export const walletConnectionManager = WalletConnectionManager.getInstance();
