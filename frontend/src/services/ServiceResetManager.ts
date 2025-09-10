/**
 * SERVICE RESET MANAGER
 * Provides targeted, non-disruptive state cleanup for smooth transitions
 * 
 * Architecture: Surgical cleanup without full app restart
 * Benefits: Professional UX, memory efficiency, preserved connections
 */

import { priceFeedCanisterClient } from './priceFeedCanisterClient';
import { ckBtcService } from './ckbtcService';
import { walletConnectionManager } from './walletConnectionManager';
import { SessionOnlyStorage } from './sessionOnlyStorage';

export class ServiceResetManager {
  /**
   * LEVEL 1: Mode Transition Reset
   * Clears demo/live specific state while preserving connections
   * Used for: Demo ↔ Live mode switching
   */
  static resetForModeTransition(): void {
    try {
      // Starting mode transition reset
      
      // Clear connection state (but not active connections)
      walletConnectionManager.clearConnectionState();
      // Wallet connection state cleared
      
      // Clear session-only data (user preferences, etc.)
      SessionOnlyStorage.clear();
      // Session storage cleared
      
      // Mode transition reset complete
    } catch (error) {
      console.error('❌ Mode transition reset failed:', error);
      // Non-critical - continue with transition
    }
  }

  /**
   * LEVEL 2: Landing Transition Reset  
   * Comprehensive cleanup for returning to landing page
   * Used for: Trading → Landing page transitions
   */
  static resetForLandingTransition(): void {
    try {
      // Starting landing transition reset
      
      // First do mode transition cleanup
      this.resetForModeTransition();
      
      // Stop price feed polling (but allow graceful reconnection)
      priceFeedCanisterClient.disconnect();
      // Price feed disconnected
      
      // Clear wallet data cache
      ckBtcService.clearWalletData();
      // Wallet data cache cleared
      
      // Landing transition reset complete
    } catch (error) {
      console.error('❌ Landing transition reset failed:', error);
      // Non-critical - continue with transition
    }
  }

  /**
   * LEVEL 3: Demo State Reset
   * Specialized cleanup for demo trading state
   * Used for: Demo mode cleanup and reset
   */
  static resetDemoState(): void {
    try {
      // Starting demo state reset
      
      // Clear demo-specific session data
      SessionOnlyStorage.removeItem('demo_balance');
      SessionOnlyStorage.removeItem('demo_trades');
      SessionOnlyStorage.removeItem('demo_settings');
      SessionOnlyStorage.removeItem('demo_mode');
      // Demo session data cleared
      
      // Demo state reset complete
    } catch (error) {
      console.error('❌ Demo state reset failed:', error);
      // Non-critical - continue with transition
    }
  }

  /**
   * LEVEL 4: Authentication Reset
   * Handles auth-specific cleanup (used with AuthContext.disconnect())
   * Used for: Wallet disconnection scenarios
   */
  static resetAuthenticationState(): void {
    try {
      // Starting authentication reset
      
      // Clear wallet connection state
      walletConnectionManager.clearConnectionState();
      
      // Clear wallet data
      ckBtcService.clearWalletData();
      
      // Clear auth-related session data
      SessionOnlyStorage.removeItem('ic_principal');
      SessionOnlyStorage.removeItem('wallet_address');
      
      // Authentication state cleared
      // Authentication reset complete
    } catch (error) {
      console.error('❌ Authentication reset failed:', error);
      // Non-critical - continue with transition
    }
  }

  /**
   * UTILITY: Comprehensive Reset
   * Nuclear option - full state cleanup (still no page refresh)
   * Used for: Error recovery scenarios
   */
  static resetAllServices(): void {
    try {
      // Starting comprehensive service reset
      
      // All cleanup levels
      this.resetForLandingTransition();
      this.resetDemoState();
      this.resetAuthenticationState();
      
      // Comprehensive reset complete
    } catch (error) {
      console.error('❌ Comprehensive reset failed:', error);
      // Last resort: suggest page refresh
      console.warn('⚠️ Consider page refresh for complete state reset');
    }
  }

  /**
   * UTILITY: Validate Service States
   * Diagnostic tool for checking service health after resets
   */
  static validateServiceStates(): { [key: string]: boolean } {
    const validation = {
      priceFeedConnected: false,
      walletConnectionClean: false,
      sessionStorageClean: false
    };

    try {
      // Check price feed status
      const priceStatus = priceFeedCanisterClient.getStatus();
      validation.priceFeedConnected = priceStatus.connected;
      
      // Check wallet connection state
      validation.walletConnectionClean = !walletConnectionManager.isConnecting();
      
      // Check session storage
      validation.sessionStorageClean = SessionOnlyStorage.keys().length === 0;
      
      // Service state validation
    } catch (error) {
      console.error('❌ Service validation failed:', error);
    }

    return validation;
  }
}

// Export for use across the application
export default ServiceResetManager;
