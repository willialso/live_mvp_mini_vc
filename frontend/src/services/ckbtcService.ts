import { HttpAgent } from '@dfinity/agent';
import { optionsCoreService } from './optionsCoreService';
import { userWalletService } from './userWalletService';

// ckBTC Integration Actor - removed unused imports
// Note: We'll create the ckBTC integration actor directly without IDL for now

// Basic ckBTC types
export interface CkBtcWallet {
  principal: string;
  btcAddress: string;
  balance: number; // in satoshis
  createdAt: number;
  lastActivity: number;
}

export interface DepositRecord {
  id: string;
  btcAmount: number;
  ckbtcAmount: number;
  btcAddress: string;
  txHash: string;
  status: 'Pending' | 'Confirmed' | 'Failed';
  createdAt: number;
  confirmedAt?: number;
}

export interface WithdrawalRecord {
  id: string;
  ckbtcAmount: number;
  btcAmount: number;
  destinationAddress: string;
  status: 'Pending' | 'Processing' | 'Completed' | 'Failed';
  createdAt: number;
  completedAt?: number;
  txHash?: string;
}

export class CkBtcService {
  private agent: HttpAgent;
  private principal: string | null = null;
  private ckbtcIntegrationActor: any;

  constructor() {
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
    });
    
    // For now, we'll call the ckBTC integration through the options core
    // This will be properly implemented with the correct IDL later
    this.ckbtcIntegrationActor = null;
  }

  // Set the authenticated principal
  setPrincipal(principal: string) {
    this.principal = principal;
  }

  // Load existing wallet or create a new one
  async loadOrCreateWallet(): Promise<CkBtcWallet> {
    if (!this.principal) {
      throw new Error('No principal set. Please authenticate first.');
    }

    try {
      // First, try to get existing wallet from User Wallet service
      const existingResult = await userWalletService.getUserWallet();
      
      if ('Ok' in existingResult && existingResult.Ok) {
        // Existing wallet found - convert to CkBtcWallet format
        const existingWallet: CkBtcWallet = {
          principal: this.principal,
          btcAddress: existingResult.Ok.deposit_address,
          balance: Number(existingResult.Ok.ckbtc_balance),
          createdAt: Number(existingResult.Ok.created_at),
          lastActivity: Number(existingResult.Ok.last_activity),
        };

        // Store in localStorage for persistence
        this.saveWallet(existingWallet);
        
        console.log('✅ Existing wallet loaded:', existingWallet.btcAddress);
        return existingWallet;
      }

      // No existing wallet found - create new one
      console.log('🔍 No existing wallet found, creating new wallet...');
      const createResult = await userWalletService.createUserWallet();
      
      if ('Err' in createResult) {
        throw new Error(createResult.Err);
      }

      const newWallet: CkBtcWallet = {
        principal: this.principal,
        btcAddress: createResult.Ok.deposit_address,
        balance: Number(createResult.Ok.ckbtc_balance),
        createdAt: Number(createResult.Ok.created_at),
        lastActivity: Number(createResult.Ok.last_activity),
      };

      // Store in localStorage for persistence
      this.saveWallet(newWallet);
      
      console.log('✅ New wallet created:', newWallet.btcAddress);
      return newWallet;
    } catch (error) {
      console.error('❌ Failed to load or create wallet:', error);
      throw new Error(`Wallet operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Create a new ckBTC wallet for the user (legacy method - use loadOrCreateWallet instead)
  async createWallet(): Promise<CkBtcWallet> {
    return this.loadOrCreateWallet();
  }

  // Get the user's ckBTC wallet
  async getWallet(): Promise<CkBtcWallet | null> {
    if (!this.principal) {
      return null;
    }

    // Try to load from localStorage first
    const savedWallet = this.loadWallet();
    if (savedWallet && savedWallet.principal === this.principal) {
      return savedWallet;
    }

    return null;
  }

  // Get ckBTC balance from real ckBTC ledger via User Wallet service
  // Real-time balance sync method
  async syncBalanceWithBackend(): Promise<number> {
    try {
      if (!this.principal) {
        throw new Error('Service not initialized');
      }
      
      // Sync balance with backend using userWalletService
      const result = await userWalletService.syncCkBtcBalance();
      if ('Err' in result) {
        throw new Error(result.Err);
      }
      const syncedBalance = result.Ok;
      
      // Convert e8s to BTC
      const btcBalance = Number(syncedBalance) / 100_000_000;
      
      console.log('✅ Balance synced with backend:', btcBalance, 'BTC');
      return btcBalance;
      
    } catch (error) {
      console.error('❌ Failed to sync balance with backend:', error);
      throw error;
    }
  }

  async getBalance(): Promise<number> {
    if (!this.principal) {
      console.error('❌ No principal set for balance check');
      return 0;
    }

    try {
      // First sync with backend
      await this.syncBalanceWithBackend();
      
      // Then get the synced balance
      console.log('🔍 Checking real ckBTC balance for principal:', this.principal);
      
      // Get real balance from User Wallet service (which queries ckBTC ledger)
      const result = await userWalletService.checkCkBtcBalance(this.principal);
      
      if ('Err' in result) {
        throw new Error(result.Err);
      }

      const realBalance = Number(result.Ok) / 100_000_000; // Convert e8s to BTC
      
      console.log('🔍 Backend balance response:', realBalance);
      
      // Update localStorage wallet with real balance
      const wallet = await this.getWallet();
      if (wallet) {
        const balanceInSats = Math.floor(realBalance * 100_000_000); // Convert BTC to satoshis
        wallet.balance = balanceInSats;
        wallet.lastActivity = Date.now();
        this.saveWallet(wallet);
      }
      
      console.log('✅ Real ckBTC balance retrieved:', realBalance);
      return realBalance;
    } catch (error) {
      console.error('❌ Failed to get real ckBTC balance:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        principal: this.principal
      });
      console.warn('⚠️ Backend connection failed - returning 0 balance for mainnet integrity');
      
      // For mainnet integrity: Return 0 instead of potentially stale test data
      // This ensures no fake balances are shown when backend is unavailable
      return 0;
    }
  }

  // Request a deposit address from real ckBTC minter via User Wallet service
  async getDepositAddress(): Promise<string> {
    if (!this.principal) {
      throw new Error('No principal set. Please authenticate first.');
    }

    try {
      // First, ensure wallet exists (load existing or create new)
      const wallet = await this.loadOrCreateWallet();
      
      // Return the deposit address from the wallet
      if (wallet.btcAddress) {
        console.log('✅ Using existing deposit address:', wallet.btcAddress);
        return wallet.btcAddress;
      }

      // If wallet exists but no address, generate one
      console.log('🔍 Generating new deposit address for existing wallet...');
      const result = await userWalletService.generateBtcDepositAddress(this.principal);
      
      if ('Err' in result) {
        throw new Error(result.Err);
      }

      const btcAddress = result.Ok;
      
      // Update the wallet with the new address
      wallet.btcAddress = btcAddress;
      wallet.lastActivity = Date.now();
      this.saveWallet(wallet);
      
      console.log('✅ New deposit address generated:', btcAddress);
      return btcAddress;
    } catch (error) {
      console.error('❌ Failed to get real deposit address:', error);
      throw new Error(`Unable to generate Bitcoin deposit address: ${error instanceof Error ? error.message : 'Please try again'}`);
    }
  }


  // Withdraw BTC via ckBTC minter
  async withdrawBtc(destinationAddress: string, amountSats: number): Promise<string> {
    if (!this.principal) {
      throw new Error('No principal set. Please authenticate first.');
    }

    const wallet = await this.getWallet();
    if (!wallet) {
      throw new Error('No wallet found. Please create a wallet first.');
    }

    if (amountSats > wallet.balance) {
      throw new Error('Insufficient balance');
    }

    if (!this.isValidBtcAddress(destinationAddress)) {
      throw new Error('Invalid Bitcoin address');
    }

    try {
      console.log('🔍 Initiating Bitcoin withdrawal via ckBTC minter...');
      
      // Convert satoshis to BTC
      const amountBtc = amountSats / 100_000_000;
      
      // Call backend to withdraw Bitcoin via ckBTC minter
      const txHash = await optionsCoreService.withdrawBitcoin(this.principal, destinationAddress, amountBtc);
      
      // Update wallet balance
      wallet.balance -= amountSats;
      wallet.lastActivity = Date.now();
      this.saveWallet(wallet);
      
      console.log('✅ Bitcoin withdrawal initiated:', txHash);
      return txHash;
    } catch (error) {
      console.error('❌ Failed to withdraw Bitcoin:', error);
      throw new Error(`Bitcoin withdrawal failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Check for new deposits and update balance via ckBTC minter
  async checkDeposits(): Promise<DepositRecord[]> {
    if (!this.principal) {
      return [];
    }

    try {
      const startTime = Date.now();
      console.log('🔍 Checking for new Bitcoin deposits via ckBTC minter...');
      
      // Call backend to monitor Bitcoin deposits and mint ckBTC
      const mintedAmount = await optionsCoreService.monitorBitcoinDeposits(this.principal);
      
      const checkTime = Date.now() - startTime;
      console.log(`⏱️ Deposit check completed in ${checkTime}ms`);
      
      if (mintedAmount > 0) {
        console.log('✅ New Bitcoin deposit detected and ckBTC minted:', mintedAmount);
        
        // Update wallet with new balance
        const wallet = await this.getWallet();
        if (wallet) {
          wallet.balance = Math.floor(mintedAmount * 100_000_000);
          wallet.lastActivity = Date.now();
          this.saveWallet(wallet);
        }
        
        // Create a deposit record
        const depositRecord: DepositRecord = {
          id: `deposit_${Date.now()}`,
          btcAmount: Math.floor(mintedAmount * 100_000_000), // Convert to satoshis
          ckbtcAmount: Math.floor(mintedAmount * 100_000_000),
          btcAddress: wallet?.btcAddress || 'Unknown',
          txHash: 'ckBTC-Minted',
          status: 'Confirmed',
          createdAt: Date.now(),
          confirmedAt: Date.now(),
        };
        
        return [depositRecord];
      }
      
      return [];
    } catch (error) {
      console.error('❌ Failed to check for deposits:', error);
      return [];
    }
  }

  // Get withdrawal history
  async getWithdrawalHistory(): Promise<WithdrawalRecord[]> {
    // In production, this would query the ckBTC minter canister
    // For now, return empty array
    return [];
  }

  // Helper methods
  private generateBtcAddress(principal: string): string {
    // Generate a deterministic Bitcoin address based on the principal
    // This is a simplified version - in production, use proper key derivation
    const hash = this.sha256(principal);
    const addressBytes = hash.slice(0, 20);
    
    // Create a simple address format for demo purposes
    const address = `bc1${principal.slice(0, 8)}${Array.from(addressBytes.slice(0, 8)).map(b => b.toString(16).padStart(2, '0')).join('')}`;
    
    return address;
  }

  private isValidBtcAddress(address: string): boolean {
    // Basic Bitcoin address validation for demo purposes
    return address.startsWith('bc1') || address.startsWith('1') || address.startsWith('3');
  }

  private sha256(data: string | Uint8Array): Uint8Array {
    // Simplified SHA256 implementation
    // In production, use a proper crypto library
    const encoder = new TextEncoder();
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    
    // This is a mock implementation - replace with real SHA256
    const hash = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      hash[i] = bytes[i % bytes.length] ^ i;
    }
    
    return hash;
  }



  // Public method for external access (used by WalletPersistence)
  saveWallet(wallet: CkBtcWallet): void {
    try {
      localStorage.setItem(`ckbtc_wallet_${wallet.principal}`, JSON.stringify(wallet));
    } catch (error) {
      console.warn('Failed to save wallet to localStorage:', error);
    }
  }

  // Public method for external access (used by WalletPersistence)
  loadWallet(): CkBtcWallet | null {
    if (!this.principal) {
      return null;
    }

    try {
      const data = localStorage.getItem(`ckbtc_wallet_${this.principal}`);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.warn('Failed to load wallet from localStorage:', error);
    }
    
    return null;
  }

  // Public method to clear wallet data (used by WalletPersistence)
  clearWalletData(): void {
    if (!this.principal) {
      return;
    }

    try {
      localStorage.removeItem(`ckbtc_wallet_${this.principal}`);
              // Cleared wallet data for mainnet integrity
    } catch (error) {
      console.warn('Failed to clear wallet data from localStorage:', error);
    }
  }

  // Clear all test data for mainnet deployment
  clearAllTestData(): void {
    try {
      const keys = Object.keys(localStorage);
      const walletKeys = keys.filter(key => key.startsWith('ckbtc_wallet_'));
      
      walletKeys.forEach(key => {
        localStorage.removeItem(key);
        // Cleared test wallet data
      });
      
              // All test wallet data cleared for mainnet integrity
    } catch (error) {
      console.warn('Failed to clear test data:', error);
    }
  }
}

// Export singleton instance
export const ckBtcService = new CkBtcService();
