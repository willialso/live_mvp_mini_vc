import { Actor, HttpAgent } from '@dfinity/agent';
import { optionsCoreIdlFactory } from './optionsCoreService';
import { idlFactory as payoutEngineIdlFactory } from './payoutEngine.did';
import { idlFactory as riskManagementIdlFactory } from './riskManagement.did';
import type { OptionsCoreService } from './optionsCoreService';
import type { PayoutEngineService } from './payoutEngine.did';
import type { RiskManagementService } from './riskManagement.did';
import { priceFeedCanisterClient } from './priceFeedCanisterClient';
import { CANISTER_CONFIG } from '../config/canisterConfig';
import { optionsCoreService } from './optionsCoreService';
import { ckBtcTransferService } from './ckbtcTransferService';


// Enhanced trading types with verification
export interface TradeRequest {
  direction: 'CALL' | 'PUT';
  amount: number; // in USD
  expiry: number; // in seconds
  range: number; // percentage
  entryPrice: number;
  strikePrice: number;
  // Transaction tracking
  approvalTxHash?: string;    // ICRC-2 approval block index
  transferTxHash?: string;    // ICRC-2 transfer block index
}

// Note: VerifiedTradeRequest interface removed - no longer used

export interface TradeResult {
  id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  expiry: number;
  range: number;
  entryPrice: number;
  strikePrice: number;
  payout: number;
  result: 'WIN' | 'LOSS' | 'PENDING';
  timestamp: number;
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'FAILED';
  txHash?: string;
  // HYBRID verification data
  verifiedEntryPrice?: number; // Execution price (what trader saw)
  auditPrice?: number;         // HTTPS price for audit trail
  priceVerificationHash?: string;
  verificationTimestamp?: number;
  verificationStatus?: string;
}

export interface Position {
  id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  entryPrice: number;
  strikePrice: number;
  expiry: number;
  timeRemaining: number;
  payout: number;
  status: 'ACTIVE' | 'EXPIRED';
}

export class TradingService {
  private agent: HttpAgent;
  private optionsCoreCanisterId: string = CANISTER_CONFIG.OPTIONS_CORE; // ✅ USE ACTUAL MAINNET CANISTER
  private payoutEngineCanisterId: string = CANISTER_CONFIG.PAYOUT_ENGINE; // ✅ USE ACTUAL MAINNET CANISTER
  private riskManagementCanisterId: string = CANISTER_CONFIG.RISK_MANAGEMENT; // ✅ USE ACTUAL MAINNET CANISTER
  private principal: string | null = null;
  private identity: any = null;
  
  private optionsCoreActor: OptionsCoreService | null = null;
  private payoutEngineActor: PayoutEngineService | null = null;
  private riskManagementActor: RiskManagementService | null = null;
  
  // HYBRID verification configuration
  private readonly PRICE_TOLERANCE_PERCENT = 0.001; // 0.1% tolerance for audit verification
  private readonly MAX_PRICE_AGE_SECONDS = 5; // 5 seconds max age for real API calls
  private readonly EXTERNAL_PRICE_SOURCE = 'Coinbase Pro API';
  
  constructor() {
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
    });
    
    // Mainnet mode - connected to IC with HTTPS verification
  }

  // 🔒 HYBRID SECURITY: HTTPS verification for audit, WebSocket for execution
  private async verifyPriceWithExternalSource(
    websocketPrice: number, 
    requestTimestamp: number
  ): Promise<{ 
    executionPrice: number; 
    auditPrice: number; 
    hash: string; 
    difference: number;
    verificationStatus: string;
  }> {
    try {
      // HYBRID APPROACH: Fast UI + Secure Trading
      
      // Step 1: Get current timestamp for freshness check
      const currentTimestamp = Date.now();
      const ageSeconds = (currentTimestamp - requestTimestamp) / 1000;
      
      if (ageSeconds > this.MAX_PRICE_AGE_SECONDS) {
        throw new Error(`Price request too old: ${ageSeconds.toFixed(2)}s > ${this.MAX_PRICE_AGE_SECONDS}s max`);
      }
      
      // Step 2: Make REAL HTTPS call to Coinbase Pro API for audit
      const coinbaseResponse = await this.makeCoinbaseProRequest();
      
      // Step 3: Validate price sources are legitimate
      const httpsPrice = coinbaseResponse.price;
      const priceDifference = Math.abs(websocketPrice - httpsPrice) / websocketPrice;
      
      // Step 4: Strict tolerance for audit verification (0.1%)
      if (priceDifference > 0.001) { // 0.1% tolerance
        const diffPercent = (priceDifference * 100).toFixed(2);
        throw new Error(`Price sources too divergent: ${diffPercent}% > 0.1% tolerance`);
      }
      
      // Step 5: Generate verification hash for audit trail
      const verificationData = `${websocketPrice}-${httpsPrice}-${currentTimestamp}-${this.EXTERNAL_PRICE_SOURCE}`;
      const verificationHash = await this.generateVerificationHash(verificationData);
      
      // HYBRID VERIFICATION SUCCESSFUL
      console.log('✅ HYBRID VERIFICATION:', {
        websocketPrice: websocketPrice,
        httpsPrice: httpsPrice,
        executionPrice: websocketPrice, // Use what trader saw
        difference: priceDifference
      });
      
      return {
        executionPrice: websocketPrice, // Use WebSocket price for execution (what trader saw)
        auditPrice: httpsPrice,         // HTTPS price for audit trail
        hash: verificationHash,
        difference: priceDifference,
        verificationStatus: 'VERIFIED'
      };
      
    } catch (error) {
      console.error('❌ HYBRID verification failed:', error);
      throw new Error(`HYBRID verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // 🌐 Make REAL HTTPS request to Coinbase Pro API
  private async makeCoinbaseProRequest(): Promise<{ price: number; timestamp: number }> {
    try {
      // REAL HTTPS call to Coinbase Pro API
      const response = await fetch('https://api.exchange.coinbase.com/products/BTC-USD/ticker');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const externalPrice = parseFloat(data.price);
      
      if (isNaN(externalPrice) || externalPrice <= 0) {
        throw new Error(`Invalid price received: ${data.price}`);
      }
      
      return {
        price: externalPrice,
        timestamp: Date.now()
      };
      
    } catch (error) {
      console.error('❌ REAL Coinbase Pro API request failed:', error);
      throw new Error(`Failed to fetch REAL price from Coinbase Pro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // 🔐 Generate verification hash for audit trail
  private async generateVerificationHash(data: string): Promise<string> {
    try {
      // Use Web Crypto API for secure hashing
      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(data);
      const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
      
      // Convert to hex string
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      
      return hashHex;
      
    } catch (error) {
      console.error('❌ Failed to generate verification hash:', error);
      // Fallback to simple hash for development
      return `hash-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
  }

  // 🔒 HYBRID SECURITY: Get secure trade price with WebSocket execution + HTTPS audit
  private async getSecureTradePrice(currentPrice: number): Promise<{ 
    executionPrice: number; 
    auditPrice: number; 
    hash: string; 
    difference: number;
    verificationStatus: string;
  }> {
    try {
      // Fetching secure trade price with HTTPS verification
      
      // Step 1: Use current price from WebSocket feed (already verified)
      const internalPrice = currentPrice;
      console.log('🔍 DEBUG: Using internal price:', internalPrice);
      if (!internalPrice || internalPrice <= 0) {
        throw new Error(`No valid internal price available from WebSocket feed: ${internalPrice}`);
      }
      
      // Step 2: Validate price is within reasonable range
      if (internalPrice < 10000 || internalPrice > 1000000) {
        throw new Error(`BTC price out of reasonable range: $${internalPrice}`);
      }
      
      // Step 3: Verify with external source (Coinbase Pro API)
      const requestTimestamp = Date.now();
      const verification = await this.verifyPriceWithExternalSource(internalPrice, requestTimestamp);
      
              // Secure trade price verified
      return verification;
      
    } catch (error) {
      console.error('❌ Failed to get secure trade price:', error);
      throw new Error(`Failed to get secure trade price: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // 🔒 SECURITY: Enhanced price integrity validation (1% tolerance)
  private validatePriceIntegrity(canisterPrice: number, chartPrice: number): void {
    const tolerance = this.PRICE_TOLERANCE_PERCENT; // 1% tolerance
    const diff = Math.abs(canisterPrice - chartPrice) / canisterPrice;
    
    if (diff > tolerance) {
      const canisterFormatted = canisterPrice.toLocaleString();
      const chartFormatted = chartPrice.toLocaleString();
      const diffPercent = (diff * 100).toFixed(2);
      
      // SECURITY: Price divergence exceeds 1% tolerance
      
      throw new Error(`Price divergence too high. Canister: $${canisterFormatted}, Chart: $${chartFormatted} (${diffPercent}% difference exceeds 1% tolerance)`);
    }
    
    // Price integrity validated - canister and chart prices aligned within 1%
  }

  // 🔒 SECURITY: Convert USD to satoshis using verified price
  private convertUsdToSats(usdAmount: number, verifiedPrice: number): number {
    if (usdAmount <= 0) {
      throw new Error('USD amount must be positive');
    }
    
    if (verifiedPrice <= 0) {
      throw new Error('Invalid verified BTC price for conversion');
    }
    
    const sats = (usdAmount / verifiedPrice) * 100_000_000; // Return as float64, not integer
    
    // Secure conversion using verified price
    
    return sats;
  }

  // Set the authenticated principal
  setPrincipal(principal: string) {
    this.principal = principal;
    this.initializeActors();
  }

  // Set the authenticated identity (used by walletConnectionManager)
  setIdentity(identity: any) {
    this.identity = identity;
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
      identity: identity,
    });
    this.principal = identity.getPrincipal().toText();
    this.initializeActors();
  }

  // Initialize backend actors
  private async initializeActors() {
    try {
      this.optionsCoreActor = Actor.createActor(optionsCoreIdlFactory, {
        agent: this.agent,
        canisterId: this.optionsCoreCanisterId,
      }) as OptionsCoreService;

      this.payoutEngineActor = Actor.createActor(payoutEngineIdlFactory, {
        agent: this.agent,
        canisterId: this.payoutEngineCanisterId,
      }) as PayoutEngineService;

      this.riskManagementActor = Actor.createActor(riskManagementIdlFactory, {
        agent: this.agent,
        canisterId: this.riskManagementCanisterId,
      }) as RiskManagementService;

      // Backend actors initialized successfully
    } catch (error) {
      console.error('❌ Failed to initialize backend actors:', error);
    }
  }

  // Note: getCurrentBalance method removed - use ckBtcService.getBalance() instead

  // Execute a live trade with enhanced HTTPS verification and audit trail
  async getTradeResult(optionId: string): Promise<{ outcome: string; payout: number; finalPrice: number } | null> {
    try {
      if (!this.optionsCoreActor) {
        throw new Error('Options core actor not initialized');
      }
      const result = await this.optionsCoreActor.get_option(optionId);
      if (result) {
        const option = result;
        return {
          outcome: option.trade_outcome || 'Unknown',
          payout: option.payout_amount || 0,
          finalPrice: option.final_settlement_price || 0
        };
      }
      return null;
    } catch (error) {
      console.error('❌ Failed to get trade result:', error);
      return null;
    }
  }

  async executeTrade(tradeRequest: TradeRequest): Promise<TradeResult> {
    if (!this.principal) {
      throw new Error('No principal set. Please authenticate first.');
    }

    if (!this.optionsCoreActor) {
      throw new Error('Backend services not initialized. Please try again.');
    }

    try {
      // Executing live trade with enhanced HTTPS verification and audit trail

      // 🔒 STEP 1: Get current price from WebSocket feed
      const chartPrice = priceFeedCanisterClient.getChartPrice();
      console.log('🔍 DEBUG: Chart price from WebSocket:', chartPrice);
      if (!chartPrice || chartPrice <= 0) {
        throw new Error(`No valid price available from WebSocket feed: ${chartPrice}`);
      }

      // 🔒 STEP 2: HYBRID verification - WebSocket for execution, HTTPS for audit
      const verifiedPriceData = await this.getSecureTradePrice(chartPrice);

      // STEP 3: Validate trade parameters
      if (![5, 10, 15].includes(tradeRequest.expiry)) {
        throw new Error('Expiry must be 5, 10, or 15 seconds');
      }
      // Validate contract amount (0.01-10 USD contracts) (TEMPORARY FOR TESTING - EASY REVERT)
      if (tradeRequest.amount < 0.01 || tradeRequest.amount > 10) {
        throw new Error('Trade amount must be between 0.01 and 10 USD contracts');
      }

      // 🔒 STEP 4: Calculate full contract amount and convert to BTC
      const contractAmountUSD = tradeRequest.amount; // Full contract amount in USD
      const requiredBTC = contractAmountUSD / verifiedPriceData.executionPrice; // Convert full amount to BTC
      
      // 🔍 DEBUG: Log amount calculations for verification
      console.log('🔍 DEBUG: Amount calculations:', {
        betAmount: tradeRequest.amount,
        contractAmountUSD: contractAmountUSD,
        executionPrice: verifiedPriceData.executionPrice,
        requiredBTC: requiredBTC,
        requiredBTCSatoshis: requiredBTC * 100000000
      });

      // STEP 5: Handle ICRC-1 transfer for real transactions
      console.log('🔍 DEBUG: Performing ICRC-1 transfer for real trading...');
      
      // Transfer the full contract amount to platform balance via ICRC-2
      const transferResult = await ckBtcTransferService.transferToPlatform(requiredBTC);
      console.log('🔍 DEBUG: ICRC-2 transfer successful, block index:', transferResult);
      
      // Transfer completed - proceed with trade execution
      console.log('🔍 DEBUG: Transfer completed, proceeding with trade execution');

      // 🔒 STEP 6: Execute trade through backend with verified price and audit trail
      
      // Create enhanced trade request with verification data
      console.log('🔍 DEBUG: Trade request data:', {
        direction: tradeRequest.direction,
        strikePrice: tradeRequest.strikePrice,
        expiry: tradeRequest.expiry,
        expiryType: typeof tradeRequest.expiry,
        amount: tradeRequest.amount
      });
      
      const verifiedTradeRequest = {
        user_id: this.principal,
        option_type: tradeRequest.direction === 'CALL' ? 'call' : 'put', // Backend expects simple string
        strike_price: Number(tradeRequest.strikePrice), // float64
        amount: Number(requiredBTC), // float64 - Amount in BTC (canister expects BTC, not satoshis)
        expiry_time: BigInt(Math.floor(Date.now() / 1000)) * BigInt(1000000000) + BigInt(tradeRequest.expiry) * BigInt(1000000000), // nat64 - Convert to nanoseconds for IC
        is_paper_trade: false,
        use_ckbtc: true,
        // CRITICAL FIX: Add missing required fields (TEMPORARY FOR TESTING - EASY REVERT)
        approval_tx_hash: [], // Candid expects [] for None, not null
        transfer_tx_hash: []  // Candid expects [] for None, not null
      };
      
      console.log('🔍 DEBUG: Verified trade request:', verifiedTradeRequest);
      console.log('🔍 DEBUG: Current time (ms):', Date.now());
      console.log('🔍 DEBUG: Current time (seconds):', Math.floor(Date.now() / 1000));
      console.log('🔍 DEBUG: Trade request details:', {
        option_type: verifiedTradeRequest.option_type,
        option_type_stringified: JSON.stringify(verifiedTradeRequest.option_type),
        strike_price: verifiedTradeRequest.strike_price,
        amount: verifiedTradeRequest.amount,
        expiry_time: verifiedTradeRequest.expiry_time,
        is_paper_trade: verifiedTradeRequest.is_paper_trade,
        use_ckbtc: verifiedTradeRequest.use_ckbtc
      });
      
      console.log('🔍 DEBUG: About to proceed to place_option_verified call...');
      console.log('🔍 DEBUG: verifiedTradeRequest object created successfully');
      
      // CRITICAL: Add error handling to catch any silent failures
      try {
        console.log('🔍 DEBUG: Starting place_option_verified execution...');
      } catch (error) {
        console.error('❌ CRITICAL ERROR in place_option_verified setup:', error);
        throw error;
      }

      // Use place_option_verified to avoid price feed canister calls
      console.log('🔍 DEBUG: About to call place_option_verified...');
      console.log('🔍 DEBUG: verifiedTradeRequest:', verifiedTradeRequest);
      console.log('🔍 DEBUG: Calling place_option_verified with timeout...');
      
      // Add timeout wrapper to detect hanging calls
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Method call timeout after 30 seconds')), 30000);
      });
      
      let response;
      try {
        console.log('🔍 DEBUG: About to make the actual call...');
        console.log('🔍 DEBUG: Data types check:', {
          expiry_time_type: typeof verifiedTradeRequest.expiry_time,
          strike_price_type: typeof verifiedTradeRequest.strike_price,
          amount_type: typeof verifiedTradeRequest.amount
        });
        
        response = await Promise.race([
          this.optionsCoreActor.place_option_verified(verifiedTradeRequest),
          timeoutPromise
        ]);
        console.log('🔍 DEBUG: place_option_verified response received:', response);
      } catch (error) {
        console.error('❌ place_option_verified call failed:', error);
        console.error('❌ Error details:', {
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
          verifiedTradeRequest: verifiedTradeRequest
        });
        throw error;
      }

      console.log('🔍 DEBUG: Backend response details:', {
        success: response.success,
        message: response.message,
        option_id: response.option_id,
        option_id_type: typeof response.option_id,
        option_id_is_array: Array.isArray(response.option_id),
        full_response: response
      });
      
      if (!response.success) {
        console.error('❌ Backend trade failed:', response);
        throw new Error(`Verified trade placement failed: ${response.message || 'Unknown error'}`);
      }
      // Verified trade placed successfully

      // ✅ AUTOMATIC TIMERS: Backend now sets timers automatically in place_option_verified
      // No need to call setBackendTimer - backend handles this automatically

      // 🔒 STEP 7: Platform balance already updated by transfer
      // No need to deduct balance - platform already received the ckBTC
      console.log('🔍 DEBUG: Using platform balance for trade execution');

      // 🔒 STEP 8: Create enhanced trade result with verification data
      // Handle option_id as array (Candid format) or string
      const optionId = Array.isArray(response.option_id) 
        ? response.option_id[0] || `trade-${Date.now()}`
        : response.option_id || `trade-${Date.now()}`;
      
      const tradeResult: TradeResult = {
        id: optionId,
        direction: tradeRequest.direction,
        amount: tradeRequest.amount,
        expiry: tradeRequest.expiry,
        range: 10,
        entryPrice: verifiedPriceData.executionPrice, // Use execution price (what trader saw)
        strikePrice: tradeRequest.strikePrice,
        payout: response.premium * response.payout_multiplier,
        result: 'PENDING',
        timestamp: Date.now(),
        status: 'ACTIVE',
        txHash: undefined,
        // Enhanced verification data
        verifiedEntryPrice: verifiedPriceData.executionPrice, // Use execution price (what trader saw)
        auditPrice: verifiedPriceData.auditPrice, // HTTPS price for audit trail
        priceVerificationHash: verifiedPriceData.hash,
        verificationTimestamp: Date.now(),
        verificationStatus: verifiedPriceData.verificationStatus
      };

      // Verified trade executed successfully with complete audit trail
      
      return tradeResult;

    } catch (error) {
      console.error('❌ Enhanced verified trade execution failed:', error);
      
      // 🔒 SECURITY: Log security-related failures
      if (error instanceof Error && error.message.includes('verification')) {
        console.error('🚨 SECURITY ALERT: Price verification failure detected');
      }
      
      throw error;
    }
  }

  // Get active positions from backend
  async getActivePositions(): Promise<Position[]> {
    if (!this.principal || !this.optionsCoreActor) {
      return [];
    }

    try {
      // Fetching active positions from backend
      const backendOptions = await this.optionsCoreActor.get_user_options(this.principal);
      
      const positions: Position[] = backendOptions
        .filter(option => 'Active' in option.status)
        .map(option => {
          const expiryTime = Number(option.expiry_time);
          const createdAt = Number(option.created_at);
          const now = Date.now();
          const timeRemaining = Math.max(0, expiryTime - now);
          
          return {
            id: option.id,
            direction: 'Call' in option.option_type ? 'CALL' : 'PUT',
            amount: option.amount,
            entryPrice: option.current_price,
            strikePrice: option.strike_price,
            expiry: Math.floor((expiryTime - createdAt) / 1000), // Convert to seconds
            timeRemaining: Math.floor(timeRemaining / 1000),
            payout: 0, // Will be calculated on settlement
            status: timeRemaining > 0 ? 'ACTIVE' : 'EXPIRED',
          };
        });

              // Active positions fetched
      return positions;

    } catch (error) {
      console.error('❌ Failed to fetch active positions from backend:', error);
      throw new Error('Unable to fetch active positions. Please check your connection and try again.');
    }
  }



  // Get trade history from backend
  async getTradeHistory(): Promise<TradeResult[]> {
    console.log('🔍 getTradeHistory called:', { 
      principal: this.principal, 
      hasOptionsCoreActor: !!this.optionsCoreActor 
    });
    
    if (!this.principal || !this.optionsCoreActor) {
      console.log('❌ getTradeHistory early return - missing principal or actor');
      return [];
    }

    try {
      // Fetching trade history from backend
      console.log('🔍 Calling get_user_options with principal:', this.principal);
      const backendOptions = await this.optionsCoreActor.get_user_options(this.principal);
      console.log('🔍 Backend options received:', backendOptions.length, 'options');
      
      console.log('🔍 Filtering settled options...');
      const settledOptions = backendOptions.filter(option => {
        const isSettled = option.status && 'Settled' in option.status;
        console.log('🔍 Option status check:', { 
          id: option.id, 
          status: option.status, 
          isSettled 
        });
        return isSettled;
      });
      console.log('🔍 Settled options found:', settledOptions.length);
      
      const tradeHistory: TradeResult[] = settledOptions.map(option => {
          // Determine trade outcome from backend data
          let result: 'WIN' | 'LOSS' | 'PENDING' = 'PENDING';
          if (option.trade_outcome) {
            result = option.trade_outcome === 'Won' ? 'WIN' : 'LOSS';
          }
          
          // Get payout amount from backend
          let payout = 0;
          if (option.payout_amount) {
            payout = option.payout_amount;
          }
          
          return {
            id: option.id,
            direction: 'Call' in option.option_type ? 'CALL' : 'PUT',
            amount: option.amount,
            expiry: Math.floor((Number(option.expiry_time) - Number(option.created_at)) / 1000),
            range: 10, // Default range
            entryPrice: option.entry_price, // Use entry_price instead of current_price
            strikePrice: option.strike_price,
            payout: payout, // Use actual payout from backend
            result: result, // Use actual result from backend
            timestamp: Number(option.created_at),
            status: 'COMPLETED',
            txHash: undefined,
          };
        });

              // Trade history fetched
      return tradeHistory;

    } catch (error) {
      console.error('❌ Failed to fetch trade history from backend:', error);
      throw new Error('Unable to fetch trade history. Please check your connection and try again.');
    }
  }

  // Process trade expiration through backend
  async processTradeExpiration(tradeId: string, finalPrice: number): Promise<TradeResult> {
    if (!this.optionsCoreActor) {
      throw new Error('Backend services not initialized');
    }

    try {
      // Processing trade expiration through backend
      
      // Call backend to settle expired options
      const settleResult = await this.optionsCoreActor.settle_expired_options();
      
      if ('Err' in settleResult) {
        console.warn('⚠️ Backend settlement failed, using fallback:', settleResult.Err);
        // Continue with fallback processing instead of throwing
      } else {
        // Trade settlement initiated successfully
      }

      // Get updated trade status from backend
      const tradeStatus = await this.optionsCoreActor.get_option(tradeId);
      
      if (!tradeStatus) {
        throw new Error(`Trade ${tradeId} not found in backend`);
      }

      const option = tradeStatus;
      
      // Determine if trade won based on final price and strike price
      let isWin = false;
      if ('Call' in option.option_type) {
        isWin = finalPrice > option.strike_price;
      } else {
        isWin = finalPrice < option.strike_price;
      }

      // Calculate payout (simplified calculation)
      const payout = isWin ? option.amount * 1.8 : 0; // 80% return on win

      // Process payout if won
      if (isWin && this.principal) {
        // Processing payout for winning trade
        const addBalanceResult = await this.optionsCoreActor.add_ckbtc_balance(this.principal, payout);
        
        if ('Err' in addBalanceResult) {
          console.error('❌ Payout processing failed:', addBalanceResult.Err);
        } else {
          // Payout processed successfully
        }
      }

      // Create trade result
      const tradeResult: TradeResult = {
        id: option.id,
        direction: 'Call' in option.option_type ? 'CALL' : 'PUT',
        amount: option.amount,
        expiry: Math.floor((Number(option.expiry_time) - Number(option.created_at)) / 1000),
        range: 10,
        entryPrice: option.current_price,
        strikePrice: option.strike_price,
        payout: payout,
        result: isWin ? 'WIN' : 'LOSS',
        timestamp: Number(option.created_at),
        status: 'COMPLETED',
        txHash: undefined,
      };

      // Trade result stored in backend canister only

      // Trade result determined
      return tradeResult;

    } catch (error) {
      console.error('❌ Failed to process trade expiration through backend:', error);
      throw new Error(`Failed to process trade expiration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }



  // Process payout for winning trades
  private async processPayout(trade: TradeResult): Promise<void> {
    if (!this.payoutEngineActor) {
      throw new Error('Payout engine not initialized');
    }

    try {
              // Processing payout for trade

      // Prepare payout request for backend
      const payoutRequest = {
        tradeId: trade.id,
        principal: this.principal!,
        amount: Math.floor(trade.amount * 100), // Convert to cents
        payout: Math.floor(trade.payout * 100), // Convert to cents
      };

      // Process payout through backend
      await this.payoutEngineActor.process_payout(payoutRequest);

              // Payout processed through backend

    } catch (error) {
      console.error('❌ Payout processing failed:', error);
      throw new Error(`Payout processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Calculate potential payout based on trade parameters
  private calculatePayout(tradeRequest: TradeRequest): number {
    // Simplified payout calculation
    // In production, this would use the volatility_calc canister
    const basePayout = tradeRequest.amount * 1.8; // 80% return
    return Math.round(basePayout * 100) / 100;
  }

  // TODO: Get verification status from backend (when canister is updated)
  async getVerificationStatus(): Promise<{
    enabled: boolean;
    lastCheck: number;
    source: string;
    tolerancePercent: number;
    maxAgeSeconds: number;
  } | null> {
            // Verification status not yet available - canister needs update
    return null;
  }

  // TODO: Get trade audit trail for a specific trade (when canister is updated)
  async getTradeAuditTrail(tradeId: string): Promise<any | null> {
            // Audit trail not yet available - canister needs update
    return null;
  }

  // TODO: Get user's complete audit trail (when canister needs update)
  async getUserAuditTrail(): Promise<any[] | null> {
            // User audit trail not yet available - canister needs update
    return null;
  }

  // ✅ FRONTEND-DRIVEN SETTLEMENT: Call backend settlement
  async settleTrade(optionId: string): Promise<string> {
    if (!this.optionsCoreActor) {
      throw new Error('Backend services not initialized. Please try again.');
    }

    try {
      console.log('🔍 Settling trade:', optionId);
      const result = await this.optionsCoreActor.settle_option(optionId);
      console.log('🔍 Settlement result:', result);
      return result;
    } catch (error) {
      console.error('❌ Settlement failed:', error);
      throw new Error(`Settlement failed: ${error}`);
    }
  }

  // NEW: Set backend timer for automatic expiry
  async setBackendTimer(optionId: string, expirySeconds: number): Promise<void> {
    if (!this.optionsCoreActor) {
      console.warn('⚠️ Backend services not initialized - skipping timer setup');
      return;
    }

    try {
      // Convert seconds to nanoseconds (ICP uses nanoseconds)
      const expiryTime = BigInt(Math.floor(Date.now() / 1000) + expirySeconds) * BigInt(1_000_000_000);
      
      console.log('🔍 Setting backend timer:', {
        optionId,
        expirySeconds,
        expiryTime: expiryTime.toString(),
        currentTime: Math.floor(Date.now() / 1000)
      });

      await this.optionsCoreActor.set_expiry_timer(optionId, expiryTime);
      console.log(`✅ Backend timer set for option ${optionId}, expires in ${expirySeconds}s`);
    } catch (error) {
      console.warn(`⚠️ Failed to set backend timer: ${error}`);
      // Don't fail the trade - timer is optional enhancement
    }
  }
}

export const tradingService = new TradingService();
