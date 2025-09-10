import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useDemoContext } from '../../contexts/DemoContext';
import { useAuth } from '../../contexts/AuthContext';
import DemoTradingService from '../../services/demoTradingService';
import { tradingService } from '../../services/tradingService';
import { PriceUpdate } from '../../services/priceFeedCanisterClient';
import { priceFeedCanisterClient } from '../../services/priceFeedCanisterClient';
import { ckBtcService } from '../../services/ckbtcService';
import { liquidityPoolService } from '../../services/liquidityPoolService';
import { ckBtcTransferService } from '../../services/ckbtcTransferService';
import ServiceResetManager from '../../services/ServiceResetManager';
import { LiveChart } from '../LiveChart/LiveChart';
import { TrendIndicator } from '../TrendIndicator/TrendIndicator';

import { Header } from '../Header/Header';
import { Footer } from '../Footer/Footer';
import { WalletSidebar } from '../WalletSidebar/WalletSidebar';
import { toast } from 'react-hot-toast';
import { Tooltip } from '../Tooltip/Tooltip';
import TransferAuthPopup from '../TransferAuthPopup/TransferAuthPopup';
import AdminConsole from '../AdminConsole/AdminConsole';
import { adminService } from '../../services/adminService';
import { Principal } from '@dfinity/principal';

import './TradingInterface.css';

interface TradingInterfaceProps {
  initialMode?: 'live' | 'demo';
  onSwitchToLanding?: () => void;
}

const TradingInterface: React.FC<TradingInterfaceProps> = ({ initialMode = 'live', onSwitchToLanding }) => {
  // Mode state - starts in specified mode (default: live)
  const [isDemoMode, setIsDemoMode] = useState(initialMode === 'demo');
  
  // TradingInterface initialized
  
  const {
    setDemoMode
  } = useDemoContext();

  // Keep local demo state in sync with parent-provided initialMode without remounting
  useEffect(() => {
    const demo = initialMode === 'demo';
    setIsDemoMode(demo);
    setDemoMode(demo);
    // Demo mode synced from initialMode
  }, [initialMode, setDemoMode]);

  // Auth context for wallet functionality
  const { connectII, disconnect, isAuthenticated, principal, identity } = useAuth();

  // Wallet balance state
  const [walletBalance, setWalletBalance] = useState(0);
  
  // Trade history state
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Transfer authorization popup state
  const [showAuthPopup, setShowAuthPopup] = useState(false);
  const [pendingTradeAmount, setPendingTradeAmount] = useState(0);
  
  // Session approval state with localStorage persistence
  const [sessionApproved, setSessionApproved] = useState(() => {
    return localStorage.getItem('sessionApproved') === 'true';
  });
  const [sessionApprovalAmount, setSessionApprovalAmount] = useState(() => {
    const amount = localStorage.getItem('sessionApprovalAmount');
    return amount ? parseFloat(amount) : 0;
  });
  
  // Session-based state management for popup control
  const [sessionAuthShown, setSessionAuthShown] = useState(false);

  // Admin console state management
  const [showAdminConsole, setShowAdminConsole] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Persist session approval state to localStorage
  useEffect(() => {
    localStorage.setItem('sessionApproved', sessionApproved.toString());
  }, [sessionApproved]);

  useEffect(() => {
    localStorage.setItem('sessionApprovalAmount', sessionApprovalAmount.toString());
  }, [sessionApprovalAmount]);

  // Test and visibility triggers removed - session logic now handled by WalletSidebar

  // Session ID generation now handled by WalletSidebar

  // Session popup useEffect will be moved after showUnifiedToast declaration

  // Simplified price feed state - single source of truth
  const [priceData, setPriceData] = useState<PriceUpdate>({
    price: 0,
    history: [],
    connected: false,
    status: 'Initializing...',
    lastUpdate: 0
  });

  // WebSocket price state - single source of truth for all UI elements
  const [websocketPrice, setWebsocketPrice] = useState<number>(0);

  // Price feed now handled by canister client - no direct API calls needed

  // Trading state (unified for both modes)
  const [tradeDirection, setTradeDirection] = useState<'CALL' | 'PUT'>('CALL');
  const [selectedExpiry, setSelectedExpiry] = useState(0);
  const [selectedRange, setSelectedRange] = useState(0);
  const [betAmount, setBetAmount] = useState(0.01); // Default to 0.01 contract (TEMPORARY FOR TESTING - EASY REVERT - V4 - CRITICAL FIXES APPLIED)
  // TRADE EXECUTION STATE - Simplified to 3 phases
  const [tradePhase, setTradePhase] = useState<'idle' | 'executing' | 'completed'>('idle');
  const [isTradeExecuted, setIsTradeExecuted] = useState(false);
  // Trade result state removed - unused
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [strikePrice, setStrikePrice] = useState<number | null>(null);
  const [activeLiveTradeId, setActiveLiveTradeId] = useState<string | null>(null);
  const [profit, setProfit] = useState(0);
  const [premium, setPremium] = useState(0);
  // const [netProfit, setNetProfit] = useState(0); // Removed - using netGainDisplay instead
  // const [finalPrice, setFinalPrice] = useState<number | null>(null); // Removed - not used
  
  // Enhanced net gain display state
  const [netGainDisplay, setNetGainDisplay] = useState({
    value: 0,
    state: 'pre-trade' as 'pre-trade' | 'winning' | 'losing',
    color: 'normal' as 'normal' | 'greyed' | 'red' | 'win'
  });
  
  // Mode switching state - FIXED: Ensure it starts as false to prevent blocking
  const [isModeSwitching, setIsModeSwitching] = useState(false);

  // SAFETY: Reset mode switching state if it gets stuck (prevents permanent blocking)
  useEffect(() => {
    if (isModeSwitching) {
      const timeout = setTimeout(() => {
        console.warn('⚠️ Mode switching timeout - resetting to prevent permanent blocking');
        setIsModeSwitching(false);
      }, 5000); // 5 second safety timeout
      
      return () => clearTimeout(timeout);
    }
  }, [isModeSwitching]);

  // Services
  const [demoTradingService] = useState(() => new DemoTradingService());
  // Use the singleton tradingService instance that's properly initialized by walletConnectionManager

  // Demo execution tracking
  const [activeDemoTradeId, setActiveDemoTradeId] = useState<string | null>(null);
  const [endTimeMs, setEndTimeMs] = useState<number | null>(null);
  // Demo execution tracking removed - unused
  const latestPriceRef = useRef<number>(0);
  useEffect(() => { latestPriceRef.current = priceData.price; }, [priceData.price]);

  // Chart reference (Plotly compatibility)
  const chartRef = useRef<any>(null);

  // PLOTLY: No manual positioning needed - automatic annotations

  // Wallet balance update callback - triggers session auth when balance is detected
  const handleBalanceUpdate = useCallback((newBalance: number) => {
    // newBalance is in BTC (from ckBtcService.getBalance())
    setWalletBalance(newBalance);
    
    // Session auth popup is now controlled by WalletSidebar
    console.log('💰 Balance updated:', newBalance, 'BTC - Session auth popup controlled by WalletSidebar');
  }, []);

  // Session callback handlers will be declared after showUnifiedToast

  // UI state - simplified with unified loading
  const [isLoading, setIsLoading] = useState(true);
  // Chart readiness for loading states
  // Removed unused isChartReady state
  const [activeTab, setActiveTab] = useState('trade');
  const [isWalletSidebarVisible, setIsWalletSidebarVisible] = useState(false);
  


  // Simple liquidity status
  const [liquidityStatus, setLiquidityStatus] = useState({
    available: 0,
    total: 0,
    utilization: 0
  });

  // Toast management
  const recentToastMessagesRef = useRef(new Set<string>());

  // Unified toast handler
  const showUnifiedToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (recentToastMessagesRef.current.has(message)) {
      return;
    }

    recentToastMessagesRef.current.add(message);
    
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const toastId = type === 'success' 
      ? toast.success(message, { duration: 3000, position: 'top-center' })
      : toast.error(message, { duration: 3000, position: 'top-center' });

    // Clean up recent toast messages after delay
    setTimeout(() => {
      recentToastMessagesRef.current.delete(message);
    }, 3000);
  }, []);


  // Session popup logic now handled by WalletSidebar via callbacks

  // Component visibility popup trigger removed - now handled by WalletSidebar

  // Admin verification logic
  const checkAdminStatus = useCallback(async () => {
    if (!isAuthenticated || !principal || !identity) {
      setIsAdmin(false);
      return;
    }

    try {
      // Initialize admin service with current identity object
      await adminService.initializeActors(identity);
      
      // Check if user is admin
      const principalObj = Principal.fromText(principal);
      const isAdminUser = await adminService.isAdmin(principalObj);
      setIsAdmin(isAdminUser);
      
      console.log('🔐 Admin status checked:', { principal: principal.toString(), isAdmin: isAdminUser });
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setIsAdmin(false);
    }
  }, [isAuthenticated, principal, identity]);


  // Keyboard shortcut for admin console access
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Secret key combination: Ctrl + Shift + A
      if (event.ctrlKey && event.shiftKey && event.key === 'A') {
        event.preventDefault(); // Prevent default browser behavior
        
        if (isAdmin) {
          setShowAdminConsole(true);
          showUnifiedToast('🔐 Admin console accessed', 'success');
          console.log('🔐 Admin console opened via keyboard shortcut');
        } else {
          showUnifiedToast('🚫 Admin access denied', 'error');
          console.log('🚫 Admin console access denied - not an admin');
        }
      }
    };

    // Add event listener
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAdmin, showUnifiedToast]);

  // Check admin status when component mounts or authentication changes
  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  const handleWalletClick = () => {
    setIsWalletSidebarVisible(!isWalletSidebarVisible);
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  // Calculate values when parameters change
  useEffect(() => {
    if (selectedExpiry <= 0 || selectedRange <= 0) {
      setProfit(0);
      setPremium(0);
      // setNetProfit(0); // Removed - using netGainDisplay instead
      return;
    }
    
    // Calculate profit from correct table values for $1 contracts
    const calculateProfit = (expiry: number, range: number, amount: number): number => {
      // Map expiry and range to correct profit table
      const expirySec = expiry;
      const strike = range;
      
      // Correct profit table: values for $1 contracts
      const profitTable: { [key: string]: number } = {
        '5_5': 3.33,    // $3.33 for $1 contract
        '5_10': 4.00,   // $4.00 for $1 contract
        '5_25': 10.00,  // $10.00 for $1 contract
        '5_50': 20.00,  // $20.00 for $1 contract
        '10_5': 2.86,   // $2.86 for $1 contract
        '10_10': 3.33,  // $3.33 for $1 contract
        '10_25': 6.67,  // $6.67 for $1 contract
        '10_50': 13.33, // $13.33 for $1 contract
        '15_5': 2.50,   // $2.50 for $1 contract
        '15_10': 2.86,  // $2.86 for $1 contract
        '15_25': 5.00,  // $5.00 for $1 contract
        '15_50': 10.00, // $10.00 for $1 contract
      };
      
      const key = `${expirySec}_${strike}`;
      const profitPerDollar = profitTable[key] || 0;
      return profitPerDollar * amount;
    };
    
    // Calculate cost - just return the amount (simplified)
    const calculateCost = (amount: number): number => {
      return amount;
    };
    
    const calculatedProfit = calculateProfit(selectedExpiry, selectedRange, betAmount);
    const calculatedCost = calculateCost(betAmount);
    
    setProfit(calculatedProfit);
    setPremium(calculatedCost);
    
    // Calculate pre-trade net gain (Profit - Cost)
    const preTradeNetGain = calculatedProfit - calculatedCost;
    setNetGainDisplay({
      value: preTradeNetGain,
      state: 'pre-trade',
      color: 'greyed'
    });
    
    // Net profit will be calculated after trade completion if it wins
    // setNetProfit(0); // Removed - using netGainDisplay instead
  }, [tradeDirection, selectedExpiry, selectedRange, betAmount]);

  // Initialize unified price feed (works for both demo and live modes)
  useEffect(() => {
    let isMounted = true;

    const initializePriceFeed = () => {
      // Initializing unified canister price feed
      setIsLoading(true);
      
      // Set up real-time callback - canister price updates (same for both modes)
      priceFeedCanisterClient.setUpdateCallback((update: PriceUpdate) => {
        if (isMounted) {
          // Canister price update received
          setPriceData(update);
          
          // Update loading states based on connection
          if (update.connected) {
            setIsLoading(false);
          }
        }
      });
      
      // Get initial status from canister
      const initialStatus = priceFeedCanisterClient.getStatus();
      if (isMounted) {
        setPriceData(initialStatus);
        if (initialStatus.connected) {
          setIsLoading(false);
        }
      }
    };

    initializePriceFeed();

    return () => {
      // Price feed cleanup - component unmounting
      isMounted = false;
      // Only disconnect on component unmount, not mode switches
      priceFeedCanisterClient.disconnect();
    };
  }, []); // Empty deps - initialize once and keep connected

  // Load wallet balance when authenticated
  useEffect(() => {
    const loadBalance = async () => {
      if (!isDemoMode && isAuthenticated && principal) {
        try {
          const balance = await ckBtcService.getBalance();
          setWalletBalance(balance);
          // Trigger session logic by calling the balance update callback
          handleBalanceUpdate(balance);
        } catch (error) {
          console.error('❌ Failed to load wallet balance:', error);
          setWalletBalance(0);
          handleBalanceUpdate(0);
        }
      } else {
        setWalletBalance(0);
        handleBalanceUpdate(0);
      }
    };

    loadBalance();
  }, [isDemoMode, isAuthenticated, principal]); // Removed handleBalanceUpdate to prevent infinite loop

  // Load trade history when authenticated
  useEffect(() => {
    const loadTradeHistory = async () => {
      
      if (!isDemoMode && isAuthenticated && principal) {
        setIsLoadingHistory(true);
        try {
          
          const history = await tradingService.getTradeHistory();
          setTradeHistory(history);
        } catch (error) {
          console.error('❌ Failed to load trade history:', error);
          setTradeHistory([]);
        } finally {
          setIsLoadingHistory(false);
        }
      } else {
        setTradeHistory([]);
      }
    };

    loadTradeHistory();
  }, [isDemoMode, isAuthenticated, principal]);

  // DEBUG: Log when trade history state changes
  useEffect(() => {
  }, [tradeHistory, isLoadingHistory]);

  // WebSocket price synchronization - single source for all UI elements
  useEffect(() => {
    // Update WebSocket price whenever canister price updates
    if (priceData.price > 0) {
      setWebsocketPrice(priceData.price);
    }
  }, [priceData.price]); // Sync with canister WebSocket updates

  // 🔒 PRICE FAILURE ALERT SYSTEM - Simple alerts when price feed fails
  useEffect(() => {
    if (!priceData.connected && priceData.status.includes('Error')) {
      showUnifiedToast('⚠️ Price feed error - trading paused', 'error');
    } else if (!priceData.connected && priceData.status.includes('Failed')) {
      showUnifiedToast('⚠️ Price feed connection failed - trading paused', 'error');
    } else if (!priceData.connected && priceData.status.includes('Disconnected')) {
      showUnifiedToast('⚠️ Price feed disconnected - trading paused', 'error');
    }
  }, [priceData.connected, priceData.status]);

  // Load initial wallet balance when authenticated (services already initialized by walletConnectionManager)
  useEffect(() => {
    const loadInitialBalance = async () => {
      
      if (!isDemoMode && isAuthenticated && principal) {
        try {
          // Services are already initialized by walletConnectionManager with proper identity
          // Just load the balance
          const balance = await ckBtcService.getBalance();
          setWalletBalance(balance);
          // Initial balance loaded
        } catch (error) {
          console.error('❌ Failed to load initial balance:', error);
        }
      } else {
      }
    };

    loadInitialBalance();
  }, [isAuthenticated, principal, isDemoMode]);

  // EMERGENCY FIX: Manual balance update when balance is retrieved but not set in state
  useEffect(() => {
    const checkAndUpdateBalance = async () => {
      if (!isDemoMode && isAuthenticated && principal && walletBalance === 0) {
        try {
          const balance = await ckBtcService.getBalance();
          if (balance > 0) {
            setWalletBalance(balance);
          }
        } catch (error) {
          console.error('❌ Emergency balance check failed:', error);
        }
      }
    };

    // Run after a short delay to allow other balance checks to complete
    const timeoutId = setTimeout(checkAndUpdateBalance, 1000);
    return () => clearTimeout(timeoutId);
  }, [isDemoMode, isAuthenticated, principal, walletBalance]);

  // AGGRESSIVE FIX: Force balance update on every render if balance is 0
  useEffect(() => {
    const forceBalanceUpdate = async () => {
      if (!isDemoMode && isAuthenticated && principal && walletBalance === 0) {
        try {
          const balance = await ckBtcService.getBalance();
          if (balance > 0) {
            setWalletBalance(balance);
          }
        } catch (error) {
          console.error('❌ Aggressive balance check failed:', error);
        }
      }
    };

    // Run immediately and also after delays
    forceBalanceUpdate();
    const timeout1 = setTimeout(forceBalanceUpdate, 500);
    const timeout2 = setTimeout(forceBalanceUpdate, 2000);
    const timeout3 = setTimeout(forceBalanceUpdate, 5000);
    
    return () => {
      clearTimeout(timeout1);
      clearTimeout(timeout2);
      clearTimeout(timeout3);
    };
  }, [isDemoMode, isAuthenticated, principal, walletBalance]);

  // Reset isTradeExecuted when tradePhase changes to idle
  useEffect(() => {
    if (tradePhase === 'idle') {
      setIsTradeExecuted(false);
    }
  }, [tradePhase]);

  // Real liquidity status fetching (only for live mode)
  useEffect(() => {
    if (isDemoMode) return;

    const fetchLiquidityStatus = async () => {
      try {
        // Get real liquidity status from canister
        const poolStatus = await liquidityPoolService.getPoolStatus();
        
        // Convert satoshis to BTC for display
        const availableBTC = poolStatus.available_liquidity / 100_000_000;
        const totalBTC = poolStatus.total_liquidity / 100_000_000;
        const utilizationPercent = poolStatus.utilization_rate;
        
        setLiquidityStatus({
          available: availableBTC,
          total: totalBTC,
          utilization: utilizationPercent
        });
      } catch (error) {
        console.error('Failed to fetch liquidity status:', error);
        // Fallback to zero if can't fetch
        setLiquidityStatus({
          available: 0,
          total: 0,
          utilization: 0
        });
      }
    };

    fetchLiquidityStatus();
    const interval = setInterval(fetchLiquidityStatus, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [isDemoMode]);

  // Handle trade execution with simplified compliance checks
  const handleTrade = async () => {
    
    // SESSION-BASED AUTHORIZATION: Check if session approval is needed (once per session)
    if (!sessionApproved && !sessionAuthShown && !isDemoMode && isAuthenticated) {
      console.log('🔐 Trade button clicked - showing session authorization popup');
      
      // Calculate maximum session amount (10 contracts worth + fee)
      const maxContracts = 10;
      const maxTradeAmountBTC = maxContracts / priceData.price;
      const approveAmount = maxTradeAmountBTC + (10 / 100_000_000); // Add 10 satoshis for fee
      
      setPendingTradeAmount(approveAmount);
      setShowAuthPopup(true);
      setSessionAuthShown(true); // Mark as shown for this session
      showUnifiedToast('🔐 Authorizing platform for trading session...', 'success');
      return; // Stop here, wait for approval
    }
    
    if (!priceData.connected) {
      showUnifiedToast(`⚠️ Not connected - trading unavailable`, 'error');
      return;
    }
    if (!isButtonActive) {
      showUnifiedToast('⚠️ Invalid trade parameters', 'error');
      return;
    }
    if (isTradeExecuted || tradePhase === 'executing') {
      showUnifiedToast('⚠️ Trade already active', 'error');
      return;
    }
    
    try {
      // Enter executing phase immediately to lock controls
      setTradePhase('executing');
      
      // ✅ FIXED: Both demo and live modes start timer immediately
      const now = Date.now();
      const endTime = now + selectedExpiry * 1000;
      setEndTimeMs(endTime);
      setTimeRemaining(selectedExpiry);
      setIsTradeExecuted(true);
      
      if (isDemoMode) {
        const trade = await demoTradingService.executeTrade(tradeData);
        setActiveDemoTradeId(trade.id);
        
        // Show demo trade toast
        showUnifiedToast(`${tradeDirection} trade placed! Strike: $${calculatedStrikePrice.toLocaleString()}, Entry: $${priceData.price.toLocaleString()}`, 'success');
      } else {
        // Live trading - session approval handled at wallet connection
        
        // Calculate required BTC amount for trade
        const requiredBTC = betAmount / priceData.price;
        
        // 🔍 DEBUG: Log frontend amount calculations
        console.log('🔍 DEBUG: Frontend trade amount calculations:', {
          betAmount: betAmount,
          priceDataPrice: priceData.price,
          requiredBTC: requiredBTC,
          requiredBTCSatoshis: requiredBTC * 100000000
        });
        
        // Session approval is now handled in button state logic (isButtonActive)
        // Trade button is only enabled when session is approved
        
        // Execute trade immediately with synchronized timer
        await executeLiveTradeWithSync(requiredBTC);
      }
      
      // ✅ FIXED: Set strike price for UI display (already calculated in tradeData)
      setStrikePrice(calculatedStrikePrice);
      
      // Show appropriate toast based on mode
      // Demo mode toast is already shown above, live mode toast is handled in executeLiveTradeWithSync
      
      // Auto-scroll to chart to show trade
      setTimeout(() => {
        const chartElement = document.querySelector('.chart-card');
        if (chartElement) {
          chartElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center' 
          });
        }
      }, 500); // Small delay to allow toast to appear
      
      // ✅ REMOVED: Aggressive auto-reset that broke price synchronization
      // Toast and cleanup now handled by timer useEffect above
      
    } catch (error) {
      console.error('Trade failed:', error);
      // Simple error handling - show user-friendly message
      const errorMessage = isDemoMode 
        ? 'Demo trade failed - please try again'
        : 'Live trade failed - please check your balance and try again';
      showUnifiedToast(errorMessage, 'error');
      
      // Reset on error
      setTradePhase('idle');
    }
  };

  // Execute live trade with synchronized timer (no authorization popup)
  const executeLiveTradeWithSync = async (requiredBTC: number) => {
    try {
      // 🚀 START TIMER IMMEDIATELY - Synchronized with user action
      const now = Date.now();
      const endTime = now + selectedExpiry * 1000;
      setEndTimeMs(endTime);
      setTimeRemaining(selectedExpiry);
      setIsTradeExecuted(true);
      
      
      // Show live trade toast immediately
      showUnifiedToast(`${tradeDirection} trade placed! Strike: $${calculatedStrikePrice.toLocaleString()}, Entry: $${priceData.price.toLocaleString()}`, 'success');
      
      // Execute trade in background
      const result = await tradingService.executeTrade(tradeData);
      
      // Store live trade ID for backend result lookup
      setActiveLiveTradeId(result.id);
      
      // ✅ NEW: Refresh balance after trade execution
      try {
        const balance = await ckBtcService.getBalance();
        setWalletBalance(balance);
        console.log('💰 Balance refreshed after trade execution:', {
          oldBalance: walletBalance,
          newBalance: balance,
          tradeId: result.id,
          timestamp: new Date().toISOString()
        });
      } catch (balanceError) {
        console.error('❌ Failed to refresh balance after trade execution:', balanceError);
        // Don't throw - trade was successful, just balance refresh failed
      }
      
      // Set strike price for UI display
      setStrikePrice(calculatedStrikePrice);
      
      
      // Auto-scroll to chart
      setTimeout(() => {
        const chartElement = document.querySelector('.chart-card') || 
                            document.querySelector('.live-chart') ||
                            document.querySelector('[class*="chart"]') ||
                            document.querySelector('canvas');
        
        
        if (chartElement) {
          chartElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center' 
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 500);
      
    } catch (error) {
      console.error('❌ CRITICAL ERROR in live trade execution:', error);
      showUnifiedToast(`Live trade failed: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
      setTradePhase('idle');
      setIsTradeExecuted(false);
    }
  };

  // Handle authorization popup approval (session-based)
  const handleAuthApprove = async () => {
    setShowAuthPopup(false);
    
    try {
      
      // 🔒 STEP 1: ICRC-2 Approve - User authorizes platform to spend their ckBTC (session-based)
      // showUnifiedToast('🔐 Authorizing platform for trading session...', 'success');
      
      // Approve amount + fee (ckBTC has 10 satoshi fee)
      const approveAmount = pendingTradeAmount + (10 / 100_000_000); // Add 10 satoshis for fee
      
      await ckBtcTransferService.approvePlatform(approveAmount);
      
      // Set session as approved
      setSessionApproved(true);
      setSessionApprovalAmount(pendingTradeAmount);
      
      // showUnifiedToast('✅ Trading session authorized! Executing trade...', 'success');
      console.log('✅ Session authorization completed');
      
      // Execute the trade immediately after approval
      await executeTradeAfterApproval();
      
    } catch (error) {
      console.error('❌ CRITICAL ERROR in session authorization:', error);
      showUnifiedToast(`Session authorization failed: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
      // Reset the session auth shown flag so user can try again in this session
      setSessionAuthShown(false);
    }
  };

  // Handle authorization popup cancellation
  const handleAuthCancel = () => {
    setShowAuthPopup(false);
    setTradePhase('idle');
    setIsTradeExecuted(false);
    // Keep the session auth shown flag true to prevent immediate popup reappearance in this session
    // User can manually trigger approval later if needed
    showUnifiedToast('Session authorization cancelled. You can authorize later when ready to trade.', 'success');
    console.log('❌ Session authorization cancelled');
  };

  // Execute trade immediately after session approval
  const executeTradeAfterApproval = async () => {
    try {
      // Enter executing phase immediately to lock controls
      setTradePhase('executing');
      
      // Start timer immediately
      const now = Date.now();
      const endTime = now + selectedExpiry * 1000;
      setEndTimeMs(endTime);
      setTimeRemaining(selectedExpiry);
      setIsTradeExecuted(true);
      
      // Calculate required BTC amount for trade
      const requiredBTC = betAmount / priceData.price;
      
      // 🔍 DEBUG: Log post-approval amount calculations
      console.log('🔍 DEBUG: Post-approval trade amount calculations:', {
        betAmount: betAmount,
        priceDataPrice: priceData.price,
        requiredBTC: requiredBTC,
        requiredBTCSatoshis: requiredBTC * 100000000
      });
      
      // Execute live trade with synchronized timer
      await executeLiveTradeWithSync(requiredBTC);
      
      // Set strike price for UI display
      setStrikePrice(calculatedStrikePrice);
      
      // Auto-scroll to chart to show trade
      setTimeout(() => {
        const chartElement = document.querySelector('.chart-card');
        if (chartElement) {
          chartElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center' 
          });
        }
      }, 500);
      
    } catch (error) {
      console.error('❌ Trade execution failed after approval:', error);
      showUnifiedToast('Trade execution failed after approval', 'error');
      setTradePhase('idle');
      setIsTradeExecuted(false);
    }
  };

  // Wall-clock anchored timer (prevents drift, aligns to execution start)
  useEffect(() => {
    if (tradePhase !== 'executing' || !endTimeMs) {
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      setTimeRemaining(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        setIsTradeExecuted(false);
        setTradePhase('completed');
        
        // ✅ FRONTEND-DRIVEN SETTLEMENT: Call backend settlement
        
        if (activeLiveTradeId) {
          // Live mode - call backend settlement
          tradingService.settleTrade(activeLiveTradeId).then(result => {
            try {
              // ✅ SAFE: Handle both Candid Result format and string format
              const resultString = typeof result === 'object' && result && 'Ok' in result
                ? (result as any).Ok 
                : result;
              
              // ✅ SAFE: Validate result format
              if (typeof resultString !== 'string') {
                throw new Error(`Invalid settlement result format: ${JSON.stringify(result)}`);
              }
              
              console.log('🔍 Settlement result processing:', {
                originalResult: result,
                resultType: typeof result,
                extractedString: resultString,
                timestamp: new Date().toISOString()
              });
              
              const isWin = resultString.includes('Won');
              const payoutMatch = resultString.match(/payout: ([\d.]+)/);
              const payout = payoutMatch ? parseFloat(payoutMatch[1]) : 0;
            
            setNetGainDisplay({
              value: isWin ? payout : -betAmount,
              state: isWin ? 'winning' : 'losing',
              color: isWin ? 'win' : 'red'
            });
            
            // Show toast with backend result
            const resultText = isWin ? 'WIN' : 'LOSS';
            const toastMessage = isWin
              ? `WIN! Strike: $${strikePrice?.toLocaleString() || 'N/A'}, Entry: $${priceData.price.toLocaleString()}`
              : `LOSS! Strike: $${strikePrice?.toLocaleString() || 'N/A'}, Entry: $${priceData.price.toLocaleString()}`;
            showUnifiedToast(toastMessage, resultText === 'WIN' ? 'success' : 'error');
            
            // Refresh trade history after settlement
            if (isAuthenticated && principal) {
              tradingService.getTradeHistory().then(history => {
                setTradeHistory(history);
              }).catch(error => {
                console.error('❌ Failed to refresh trade history:', error);
              });
              
              // ✅ NEW: Refresh balance after settlement
              ckBtcService.getBalance().then(balance => {
                setWalletBalance(balance);
                console.log('💰 Balance refreshed after settlement:', {
                  oldBalance: walletBalance,
                  newBalance: balance,
                  tradeId: activeLiveTradeId,
                  isWin: isWin,
                  payout: payout,
                  timestamp: new Date().toISOString()
                });
              }).catch(balanceError => {
                console.error('❌ Failed to refresh balance after settlement:', balanceError);
                // Don't throw - settlement was successful, just balance refresh failed
              });
            }
            } catch (settlementError) {
              console.error('❌ Settlement result processing error:', settlementError);
              // ✅ SAFE FALLBACK: Show trade completed with safe defaults
              setNetGainDisplay({
                value: -betAmount,
                state: 'losing',
                color: 'red'
              });
              showUnifiedToast('Trade completed - settlement processing error', 'error');
            }
          }).catch(error => {
            console.error('❌ Failed to settle trade:', error);
            // Fallback to local calculation if backend fails
            if (strikePrice !== null) {
              const finalPrice = latestPriceRef.current;
              const isWin = tradeDirection === 'CALL' 
                ? finalPrice > strikePrice 
                : finalPrice < strikePrice;
              const result = isWin ? 'WIN' : 'LOSS';
              const toastMessage = isWin
                ? `WIN! Strike: $${strikePrice.toLocaleString()}, Entry: $${priceData.price.toLocaleString()}`
                : `LOSS! Strike: $${strikePrice.toLocaleString()}, Entry: $${priceData.price.toLocaleString()}`;
              showUnifiedToast(toastMessage, result === 'WIN' ? 'success' : 'error');
            }
          });
        } else if (activeDemoTradeId) {
          // Demo mode - update final price and get result from demo service
          const finalPrice = latestPriceRef.current;
          demoTradingService.updateTradeFinalPrice(activeDemoTradeId, finalPrice);
          
          const demoResult = demoTradingService.getTrade(activeDemoTradeId);
          if (demoResult) {
            const isWin = demoResult.status === 'won';
            setNetGainDisplay({
              value: isWin ? demoResult.payout : -betAmount,
              state: isWin ? 'winning' : 'losing',
              color: isWin ? 'win' : 'red'
            });
            
            // Show toast with demo result
            const resultText = isWin ? 'WIN' : 'LOSS';
            const toastMessage = isWin
              ? `WIN! Strike: $${strikePrice?.toLocaleString() || 'N/A'}, Entry: $${priceData.price.toLocaleString()}`
              : `LOSS! Strike: $${strikePrice?.toLocaleString() || 'N/A'}, Entry: $${priceData.price.toLocaleString()}`;
            showUnifiedToast(toastMessage, resultText === 'WIN' ? 'success' : 'error');
          } else {
            console.error('❌ Demo trade not found:', activeDemoTradeId);
            // Fallback to local calculation if demo trade not found
            if (strikePrice !== null) {
              const finalPrice = latestPriceRef.current;
              const isWin = tradeDirection === 'CALL' 
                ? finalPrice > strikePrice 
                : finalPrice < strikePrice;
              const result = isWin ? 'WIN' : 'LOSS';
              const toastMessage = isWin
                ? `WIN! Strike: $${strikePrice.toLocaleString()}, Entry: $${priceData.price.toLocaleString()}`
                : `LOSS! Strike: $${strikePrice.toLocaleString()}, Entry: $${priceData.price.toLocaleString()}`;
              showUnifiedToast(toastMessage, result === 'WIN' ? 'success' : 'error');
            }
          }
        } else {
          console.error('❌ No active trade ID found for settlement:', { activeLiveTradeId, activeDemoTradeId, isDemoMode });
        }
        
        // Reset trade phase to idle after 3 seconds to allow new trades
        setTimeout(() => {
          setTradePhase('idle');
        }, 3000);
        
        // Update demo trade with final price for proper outcome determination
        if (isDemoMode && activeDemoTradeId) {
          const finalPrice = latestPriceRef.current;
          demoTradingService.updateTradeFinalPrice(activeDemoTradeId, finalPrice);
        }
        
        // Clear state after backend result is processed
        setTimeout(() => {
          setStrikePrice(null);
          setTimeRemaining(0);
          setActiveDemoTradeId(null);
          setActiveLiveTradeId(null);
          setEndTimeMs(null);
          setNetGainDisplay({
            value: 0,
            state: 'pre-trade',
            color: 'greyed'
          });
        }, 2500); // Match toast duration
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [tradePhase, endTimeMs, strikePrice, tradeDirection, showUnifiedToast, isDemoMode, activeDemoTradeId, activeLiveTradeId, demoTradingService]);

  // Reset trade state when switching modes (price feed stays connected)
  useEffect(() => {
            // Mode switch detected
    
    // Reset trade state only - price feed stays connected
    setIsTradeExecuted(false);
    setStrikePrice(null);
    setTimeRemaining(0);
    setActiveDemoTradeId(null);
    setEndTimeMs(null);
    // setFinalPrice(null); // Removed - not used
    setNetGainDisplay({
      value: 0,
      state: 'pre-trade',
      color: 'greyed'
    });
    setTradePhase('idle');
    
    // Demo mode: ensure wallet balance is reset to avoid confusion
    if (isDemoMode) {
      setWalletBalance(0);
              // Demo mode: wallet balance reset to 0
    }
    
            // Trade state reset for mode switch - price feed remains connected
  }, [isDemoMode]);

  // PLOTLY: No manual event wiring needed - annotations handle everything automatically

  // Subscribe to demo trade execution to anchor timer start to execution
  useEffect(() => {
    if (!isDemoMode) return;
    demoTradingService.setTradeCallback((trade) => {
      if (trade.status === 'executed' && trade.id === activeDemoTradeId) {
        // ✅ REMOVED: Timer logic moved to handleTrade for immediate start
        // Demo service now only handles backend logic, frontend controls timing
        // Demo trade executed
      }
    });
  }, [isDemoMode, demoTradingService, activeDemoTradeId]);

  // Calculate correct strike price based on direction and range
  const calculatedStrikePrice = tradeDirection === 'CALL' 
    ? priceData.price + selectedRange 
    : priceData.price - selectedRange;

  // 🔍 DEBUG: Log state values

  // Validation
  const tradeData = {
    direction: tradeDirection,
    expiry: selectedExpiry,
    range: selectedRange,
    amount: betAmount,
    strikePrice: calculatedStrikePrice, // ✅ FIXED: Use calculated strike price
    entryPrice: priceData.price,
  };

  // Unified button state calculation - single source of truth
  const isButtonActive = useMemo(() => {
    
    // DEBUG: Log all validation states (TEMPORARY FOR TESTING - EASY REVERT - V4 - CRITICAL FIXES)
    console.log('🔍 Trade Button Debug V4 - CRITICAL FIXES APPLIED:', {
      betAmount,
      selectedExpiry,
      selectedRange,
      priceConnected: priceData.connected,
      price: priceData.price,
      isDemoMode,
      isAuthenticated,
      walletBalance,
      tradePhase,
      isTradeExecuted,
      requiredBTC: priceData.price > 0 ? betAmount / priceData.price : 0
    });
    
    // Basic validation
    if (betAmount <= 0 || selectedExpiry <= 0 || selectedRange <= 0) {
      console.log('❌ Basic validation failed');
      return false;
    }
    
    // Amount limits (Contracts) - 0.01-10 contracts (TEMPORARY FOR TESTING - EASY REVERT)
    if (betAmount < 0.01 || betAmount > 10) {
      console.log('❌ Amount limits failed:', betAmount);
      return false;
    }
    
    // Must have price connection
    if (!priceData.connected || priceData.price <= 0) {
      console.log('❌ Price connection failed:', { connected: priceData.connected, price: priceData.price });
      return false;
    }
    
    // Demo mode: only require price connection (no wallet needed)
    if (isDemoMode) {
      const result = tradePhase === 'idle';
      console.log('✅ Demo mode result:', result);
      return result;
    }
    
    // Live mode: require wallet connection + sufficient funds
    if (!isAuthenticated) {
      console.log('❌ Not authenticated');
      return false;
    }
    
    // Live mode: check sufficient balance (1-10 USD converted to BTC)
    const requiredBTC = betAmount / priceData.price; // Convert contract amount to BTC
    if (walletBalance < requiredBTC) {
      console.log('❌ Insufficient balance:', { walletBalance, requiredBTC });
      return false;
    }
    
    // Must not be executing a trade
    if (tradePhase !== 'idle') {
      console.log('❌ Trade phase not idle:', tradePhase);
      return false;
    }
    
    // Must not have already executed a trade
    if (isTradeExecuted) {
      console.log('❌ Trade already executed');
      return false;
    }
    
    console.log('✅ All validations passed - button should be active');
    const result = true;
    return result;
  }, [betAmount, selectedExpiry, selectedRange, priceData.connected, priceData.price, isDemoMode, isAuthenticated, walletBalance, tradePhase, isTradeExecuted]);

  // Helper to identify insufficient funds for user feedback
  const hasInsufficientFunds = useMemo(() => {
    // Demo mode: never show insufficient funds warning
    if (isDemoMode) {
      return false;
    }
    // Live mode: check balance only when connected and price available
    if (!priceData.connected || priceData.price <= 0) {
      return false;
    }
    const requiredBTC = priceData.price > 0 ? betAmount / priceData.price : 0;
    return walletBalance < requiredBTC;
  }, [isDemoMode, priceData.connected, priceData.price, walletBalance, betAmount]);

  // Simple currency conversion functions
  const convertUsdToBtc = useCallback((usd: number): number => {
    return priceData.price > 0 ? usd / priceData.price : 0;
  }, [priceData.price]);

  // Removed unused convertBtcToUsd function

  // Simple manual refresh for price feed reconnection
  const handleRefresh = useCallback(() => {
    // Simple page reload for clean restart
    window.location.reload();
  }, []);

  // Simple 3-tier liquidity status system with visual percentages
  const getLiquidityStatus = useCallback(() => {
    if (!priceData.connected) return { 
      tier: 'disconnected', 
      color: 'gray', 
      percentage: 0 
    };
    
    // Calculate available liquidity percentage
    const totalLiquidity = liquidityStatus.total;
    const availableLiquidity = liquidityStatus.available;
    
    if (totalLiquidity === 0) {
      return { tier: 'low', color: 'red', percentage: 10 };
    }
    
    const availablePercentage = (availableLiquidity / totalLiquidity) * 100;
    
    // 3-tier system with visual percentages
    if (availablePercentage >= 80) {
      return { tier: 'high', color: 'green', percentage: 100 };
    } else if (availablePercentage >= 40) {
      return { tier: 'medium', color: 'yellow', percentage: 60 };
    } else {
      return { tier: 'low', color: 'red', percentage: 20 };
    }
  }, [liquidityStatus.available, liquidityStatus.total, priceData.connected]);

  // CANONICAL PRICE STATE - Single WebSocket source for all UI elements
  const canonicalPrice = useMemo(() => {
    // Use WebSocket price for all displays (header, chart, trend, etc.)
    const unifiedPrice = websocketPrice > 0 ? websocketPrice : priceData.price;
    return unifiedPrice > 0 ? Math.round(unifiedPrice * 100) / 100 : 0;
  }, [websocketPrice, priceData.price]);

  // Chart synced price removed - unused

  // Helper functions
  const handleModeToggle = async () => {
    setIsModeSwitching(true);
    
    try {
      if (isDemoMode) {
        // Demo to Live - redirect to landing for wallet connection
        ServiceResetManager.resetForModeTransition();
        if (onSwitchToLanding) {
          // Add small delay for smooth transition
          setTimeout(() => {
            onSwitchToLanding();
          }, 500);
        }
        // FIXED: Don't reset mode switching here since we're redirecting
        return;
      } else {
        // Live to Demo - direct switch with state cleanup
        ServiceResetManager.resetForModeTransition();
        setIsDemoMode(true);
        setDemoMode(true);
        showUnifiedToast('✅ Switched to Demo mode', 'success');
      }
    } finally {
      // FIXED: Only reset if we're not redirecting
      if (!isDemoMode || !onSwitchToLanding) {
        setTimeout(() => {
          setIsModeSwitching(false);
        }, 1000);
      }
    }
  };

  
  const renderTabContent = () => {
    return (
      <>
        {/* Always render trade content - chart stays alive */}
        <div style={{ display: activeTab === 'trade' ? 'block' : 'none' }}>
          {renderTradeContent()}
        </div>
        
        {/* Help content overlay */}
        {activeTab === 'help' && renderHelpContent()}
        
        {/* History content - actual trade history */}
        {activeTab === 'history' && (
          <div className="tab-content">
            <div className="options-card">
              <h2>Trading History</h2>
              {isDemoMode ? (
                <p>History not available in demo mode</p>
              ) : isLoadingHistory ? (
                <p>Loading trade history...</p>
              ) : tradeHistory.length === 0 ? (
                <p>No trades yet. Start trading to see your history here.</p>
              ) : (
                <div className="trade-history-list">
                  {tradeHistory.map((trade) => {
                    return (
                    <div key={trade.id || 'unknown'} className={`trade-history-item ${trade.result?.toLowerCase() || 'pending'}`}>
                      <div className="trade-history-header">
                        <span className={`trade-direction ${trade.direction?.toLowerCase() || 'unknown'}`}>
                          {trade.direction || 'UNKNOWN'}
                        </span>
                        <span className={`trade-result ${trade.result?.toLowerCase() || 'pending'}`}>
                          {trade.result || 'PENDING'}
                        </span>
                      </div>
                      <div className="trade-history-details">
                        <div className="trade-detail">
                          <span className="detail-label">Amount:</span>
                          <span className="detail-value">
                            {trade.amount ? `${(trade.amount * 100000000).toFixed(0)} sats` : '0 sats'}
                          </span>
                        </div>
                        <div className="trade-detail">
                          <span className="detail-label">Strike:</span>
                          <span className="detail-value">
                            ${trade.strikePrice ? trade.strikePrice.toLocaleString() : '0'}
                          </span>
                        </div>
                        <div className="trade-detail">
                          <span className="detail-label">Entry:</span>
                          <span className="detail-value">
                            ${trade.entryPrice ? trade.entryPrice.toLocaleString() : '0'}
                          </span>
                        </div>
                        <div className="trade-detail">
                          <span className="detail-label">Payout:</span>
                          <span className="detail-value">
                            {trade.payout && trade.payout > 0 ? `${(trade.payout * 100000000).toFixed(0)} sats` : '0 sats'}
                          </span>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderHelpContent = () => (
    <div className="tab-content">
      <div className="options-card">
        <h2>{isDemoMode ? 'Demo Mode' : 'Live Trading'} Help</h2>
        <div className="help-content">
          <div className="help-section">
            <h3>How It Works</h3>
            <p>
              Bitcoin Options Trading allows you to trade on Bitcoin price movements with limited risk and high potential returns.
            </p>
            <ul>
              {isDemoMode ? (
                <>
                  <li>Start with unlimited demo balance</li>
                  <li>All trades are simulated</li>
                  <li>No real money is involved</li>
                  <li>Perfect for learning the platform</li>
                </>
              ) : (
                <>
                  <li>Real Bitcoin trading</li>
                  <li>Real profits and losses</li>
                  <li>Connected to live markets</li>
                  <li>Secure wallet integration</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTradeContent = () => (
    <>
      {/* Only show banner in LIVE mode */}
      {!isDemoMode && (
        <div className={`liquidity-status live-banner ${!priceData.connected ? 'trading-paused' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            <span className="liquidity-label">Liquidity</span>
            <div className="liquidity-status-bar">
              <div 
                className={`liquidity-fill ${getLiquidityStatus().color}`}
                style={{ width: `${getLiquidityStatus().percentage}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* CHART CARD */}
      <div className={`chart-card ${isDemoMode ? 'demo-mode' : 'live-mode'}`}>


        

        
        <div className="chart-header">
          {/* Trend - Left Corner - CHART IMPROVEMENTS: Always visible when price data available */}
          {canonicalPrice > 0 && (
            <TrendIndicator currentPrice={canonicalPrice} />
          )}
          
          {/* BTC Price - Center - SYNCHRONIZED with chart gold dot */}
          <div className="btc-price-display">
            <div className="btc-label">BTC</div>
            <span className="btc-price">
              ${canonicalPrice > 0 ? canonicalPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
            </span>
          </div>
          
          {/* Header Timer - Right Corner */}
          <div className="header-timer">
            <div className="timer-circle">
              <span className="timer-text">
                {tradePhase === 'executing' ? `${timeRemaining}s` : selectedExpiry > 0 ? `${selectedExpiry}s` : '0s'}
              </span>
            </div>
          </div>
        </div>
        
        <div className="chart-container">
          {isLoading || canonicalPrice === 0 ? (
            <div className="chart-loading">
              <div className="modern-spinner"></div>
              <div className="loading-text">Loading Platform...</div>
              {!priceData.connected && !isLoading && (
                <button className="refresh-btn" onClick={handleRefresh}>
                  ⟳ Reconnect
                </button>
              )}
            </div>
          ) : (
            <LiveChart
              ref={chartRef}
              currentPrice={canonicalPrice}
              selectedRange={selectedRange}
              tradeDirection={tradeDirection}
              tradePhase={tradePhase}
            />
          )}

          {/* Price box now handled by Plotly annotations - no manual DOM needed */}
        </div>
      </div>

      {/* TRADE OPTIONS CARD */}
              <div className="options-card" style={{ opacity: tradePhase === 'executing' ? 0.5 : 1, pointerEvents: tradePhase === 'executing' ? 'none' : 'auto' }}>
        {/* TYPE SELECTION */}
        <div className="option-row">
          <div className="option-label-container">
            <label className="option-label">Type</label>
            <Tooltip content="Choose CALL if you think the price will go up, or PUT if you think it will go down." type="option">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
          </div>
          <div className="segment-buttons">
            <button
              className={`segment-btn call-btn ${tradeDirection === 'CALL' ? 'selected' : ''}`}
              onClick={() => setTradeDirection('CALL')}
            >
              CALL
            </button>
            <button
              className={`segment-btn put-btn ${tradeDirection === 'PUT' ? 'selected' : ''}`}
              onClick={() => setTradeDirection('PUT')}
            >
              PUT
            </button>
          </div>
        </div>

        {/* EXPIRY SELECTION */}
        <div className="option-row">
          <div className="option-label-container">
            <label className="option-label">Expiry</label>
            <Tooltip content="Select how long your trade will last in seconds." type="option">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
          </div>
          <div className="segment-buttons">
            {[5, 10, 15].map(expiry => (
              <button
                key={expiry}
                className={`segment-btn ${selectedExpiry === expiry ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedExpiry(expiry);
                }}
              >
                {expiry}s
              </button>
            ))}
          </div>
        </div>

        {/* STRIKE SELECTION */}
        <div className="option-row">
          <div className="option-label-container">
            <label className="option-label">Strike</label>
            <Tooltip content="Price range in dollars. Higher ranges offer higher payouts but lower win rates." type="option">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
          </div>
          <div className="segment-buttons">
            {[5, 10, 25, 50].map(range => (
              <button
                key={range}
                className={`segment-btn ${selectedRange === range ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedRange(range);
                }}
              >
                ${range}
              </button>
            ))}
          </div>
        </div>

        {/* AMOUNT CONTROLS */}
        <div className="option-row">
          <div className="option-label-container">
            <label className="option-label">Contracts</label>
            <Tooltip content="Number of contracts to trade. In demo mode this is unlimited." type="option">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
          </div>
          <div className="amount-controls">
            <button 
              className="amount-btn"
              onClick={() => setBetAmount(prev => Math.max(0.01, prev - 0.01))} // 1 cent decrement
            >
              -
            </button>
            <div className="amount-display-container">
              <span className="amount-display">{betAmount}</span>
              <span className="btc-conversion">
                ≈ {convertUsdToBtc(betAmount).toFixed(8)} BTC
              </span>
            </div>
            <button 
              className="amount-btn"
              onClick={() => setBetAmount(prev => Math.min(10, prev + 0.01))} // 1 cent increment
            >
              +
            </button>
          </div>
        </div>

        {/* PROFIT/PREMIUM/NET PROFIT DISPLAY - 3 COLUMN LAYOUT */}
        <div className="payout-section">
          <div className="payout-column">
            <span className="payout-label">Profit</span>
            <Tooltip content="Guaranteed win, grows with deeper ITM." type="payout">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
            <span className="payout-value">
              {selectedExpiry > 0 && selectedRange > 0 ? `$${profit.toFixed(2)}` : '-'}
            </span>
          </div>
          <div className="payout-column">
            <span className="payout-label">Cost</span>
            <Tooltip content="Your trade cost." type="payout">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
            <span className="payout-value">
              {selectedExpiry > 0 && selectedRange > 0 ? `$${premium.toFixed(2)}` : '-'}
            </span>
          </div>
          <div className="payout-column">
            <span className="payout-label">Net Gain</span>
            <Tooltip content="What you keep after costs." type="payout">
              <span className="info-icon">ⓘ</span>
            </Tooltip>
            <span className={`payout-value net-gain-${netGainDisplay.color}`}>
              {(() => {
                
                if (selectedExpiry > 0 && selectedRange > 0) {
                  if (netGainDisplay.state === 'losing') {
                    return `-$${Math.abs(netGainDisplay.value).toFixed(2)}`;
                  } else {
                    return `$${netGainDisplay.value.toFixed(2)}`;
                  }
                } else {
                  return '-';
                }
              })()}
            </span>
          </div>
        </div>

        {/* INSUFFICIENT FUNDS WARNING */}
        {hasInsufficientFunds && (
          <div className="insufficient-funds-warning">
            <span className="warning-icon">⚠️</span>
            <span className="warning-text">
              Insufficient balance. Need {convertUsdToBtc(betAmount).toFixed(8)} BTC 
              (Have: {walletBalance.toFixed(8)} BTC)
            </span>
          </div>
        )}
      </div>

      {/* TRADE BUTTON - Industry Standard */}
      <button
        className={`trade-button ${!isButtonActive ? 'disabled' : ''}`}
        disabled={!isButtonActive}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleTrade();
        }}
        style={{ 
          pointerEvents: isButtonActive ? 'auto' : 'none',
          cursor: isButtonActive ? 'pointer' : 'not-allowed'
        }}
      >
        PLACE TRADE
      </button>
    </>
  );

  // Simplified handlers for demo mode (no wallet balance needed)
  const handleCreateWallet = async () => {
    if (isDemoMode) {
      // Demo mode: show demo info instead of wallet sidebar
      showUnifiedToast('🎮 Demo mode active - No wallet required', 'success');
    } else {
      try {
        await connectII();
        showUnifiedToast('✅ Wallet connected successfully', 'success');
      } catch (error) {
        showUnifiedToast('❌ Failed to connect wallet', 'error');
      }
    }
  };

  const handleDisconnectWallet = async () => {
    if (isDemoMode) {
      // Demo mode - clean end and redirect to landing
              // Demo session ending
      setIsWalletSidebarVisible(false);
      ServiceResetManager.resetDemoState();
      showUnifiedToast('Demo ended', 'success');
      if (onSwitchToLanding) {
        setTimeout(() => onSwitchToLanding(), 1000); // Brief delay for toast
      }
    } else {
      // Live mode - full authentication disconnect and redirect to landing
              // Live wallet disconnecting
      try {
        await disconnect();
        ServiceResetManager.resetAuthenticationState();
        showUnifiedToast('✅ Wallet disconnected', 'success');
        if (onSwitchToLanding) {
          setTimeout(() => onSwitchToLanding(), 1000); // Brief delay for toast
        }
      } catch (error) {
        console.error('Disconnect error:', error);
        // Fallback cleanup even if disconnect fails
        ServiceResetManager.resetAuthenticationState();
        showUnifiedToast('❌ Failed to disconnect wallet', 'error');
      }
    }
  };

  // Settle trade when timer expires

  // 🔒 OLD TIMER SYSTEM - DISABLED (using new wall-clock timer instead)
  // useEffect(() => {
  //   if (!isTradeExecuted || timeRemaining <= 0) {
  //     return;
  //   }

  //   console.log('🔍 Timer started:', { isTradeExecuted, timeRemaining });

  //   const timer = setInterval(() => {
  //     setTimeRemaining(prev => {
  //       console.log('🔍 Timer tick:', prev);
  //       if (prev <= 1) {
  //         // Trade expired - settle the trade
  //         console.log('🔍 Timer expired, settling trade...');
  //         settleTrade();
  //         return 0;
  //       }
  //       return prev - 1;
  //     });
  //   }, 1000);

  //   return () => {
  //     console.log('🔍 Timer cleared');
  //     clearInterval(timer);
  //   };
  // }, [isTradeExecuted, timeRemaining, settleTrade]);

  return (
    <div className={`trading-interface ${isModeSwitching ? 'disabled' : ''}`}>
      <div style={{ opacity: isTradeExecuted ? 0.8 : 1 }}>
        <Header 
          walletAddress={isDemoMode ? 'Demo Mode' : principal || ''}
          walletBalance={walletBalance}
          onConnectWallet={isTradeExecuted ? () => {} : handleCreateWallet}
          onDisconnectWallet={isTradeExecuted ? () => {} : handleDisconnectWallet}
          onWalletClick={isTradeExecuted ? () => {} : handleWalletClick}
          demoMode={isDemoMode}
          onToggleMode={isTradeExecuted ? () => {} : handleModeToggle}
          isAuthenticated={isDemoMode ? false : isAuthenticated}
        />
      </div>
      <main className="main-content">
        {renderTabContent()}
      </main>
      <div style={{ opacity: isTradeExecuted ? 0.5 : 1 }}>
        <Footer 
          activeTab={activeTab} 
          onTabChange={isTradeExecuted ? () => {} : handleTabChange}
        />
      </div>
      
      {/* Mode Switching Overlay */}
      {isModeSwitching && (
        <div className="mode-switching-overlay">
          <div className="mode-switching-spinner"></div>
        </div>
      )}
      
      {/* Wallet Sidebar */}
      <WalletSidebar
        walletBalance={walletBalance} // Pass BTC directly (no conversion needed)
        walletAddress=""
        isVisible={isWalletSidebarVisible}
        onToggle={() => setIsWalletSidebarVisible(!isWalletSidebarVisible)}
        demoMode={isDemoMode}
        onBalanceUpdate={handleBalanceUpdate}
      />
      
      {/* Transfer Authorization Popup */}
      <TransferAuthPopup
        isOpen={showAuthPopup}
        amount={pendingTradeAmount}
        onApprove={handleAuthApprove}
        onCancel={handleAuthCancel}
      />

      {/* Admin Console - Hidden Access via Keyboard Shortcut */}
      {showAdminConsole && (
        <div className="admin-console-overlay">
          <div className="admin-console-container">
            <div className="admin-console-header">
              <h2>🛡️ Admin Console</h2>
              <button 
                className="admin-console-close"
                onClick={() => setShowAdminConsole(false)}
                aria-label="Close admin console"
              >
                ✕
              </button>
            </div>
            <AdminConsole />
          </div>
        </div>
      )}

    </div>
  );
};

export default TradingInterface;


