/**
 * App State Context
 * Unified state management for the entire application
 * Provides loading gates, error handling, and consistent state updates
 */

import React, { createContext, useContext, useReducer, ReactNode } from 'react';

// ============================================================================
// STATE INTERFACES
// ============================================================================

export interface WalletData {
  principal: string;
  balance: number;
  address: string;
  isConnected: boolean;
  positions: any[];
  history: any[];
}

export interface PriceData {
  currentPrice: number;
  priceHistory: Array<{ price: number; timestamp: number }>;
  volatility: number;
  isConnected: boolean;
  lastUpdate: number;
}

export interface TradingData {
  activePositions: any[];
  tradeHistory: any[];
  betAmount: number;
  selectedRange: number;
  selectedExpiry: number;
  odds: number;
  premium: number;
  payout: number;
}

export interface AppError {
  id: string;
  type: 'WALLET' | 'PRICE_FEED' | 'TRADING' | 'NETWORK' | 'VALIDATION';
  message: string;
  timestamp: number;
  isRecoverable: boolean;
  action?: string;
}

export interface AppState {
  // Loading States
  isAppReady: boolean;
  isWalletLoading: boolean;
  isPriceFeedLoading: boolean;
  isTradingDataLoading: boolean;
  
  // Connection States
  isWalletConnected: boolean;
  isPriceFeedConnected: boolean;
  
  // Data States
  walletData: WalletData | null;
  priceData: PriceData | null;
  tradingData: TradingData | null;
  
  // Error States
  errors: AppError[];
  
  // UI States
  showLandingPage: boolean;
  isChartReady: boolean;
  isLoading: boolean;
}

// ============================================================================
// ACTION TYPES
// ============================================================================

export type AppAction = 
  // Loading States
  | { type: 'SET_APP_READY'; payload: boolean }
  | { type: 'SET_WALLET_LOADING'; payload: boolean }
  | { type: 'SET_PRICE_FEED_LOADING'; payload: boolean }
  | { type: 'SET_TRADING_DATA_LOADING'; payload: boolean }
  
  // Connection States
  | { type: 'SET_WALLET_CONNECTED'; payload: boolean }
  | { type: 'SET_PRICE_FEED_CONNECTED'; payload: boolean }
  
  // Data Updates
  | { type: 'UPDATE_WALLET_DATA'; payload: Partial<WalletData> }
  | { type: 'UPDATE_PRICE_DATA'; payload: Partial<PriceData> }
  | { type: 'UPDATE_TRADING_DATA'; payload: Partial<TradingData> }
  
  // Error Management
  | { type: 'ADD_ERROR'; payload: AppError }
  | { type: 'REMOVE_ERROR'; payload: string }
  | { type: 'CLEAR_ERRORS' }
  
  // UI States
  | { type: 'SET_SHOW_LANDING_PAGE'; payload: boolean }
  | { type: 'SET_CHART_READY'; payload: boolean }
  | { type: 'SET_LOADING'; payload: boolean }
  
  // Batch Updates
  | { type: 'BATCH_UPDATE'; payload: Partial<AppState> };

// ============================================================================
// INITIAL STATE
// ============================================================================

const initialState: AppState = {
  // Loading States
  isAppReady: false,
  isWalletLoading: false,
  isPriceFeedLoading: false,
  isTradingDataLoading: false,
  
  // Connection States
  isWalletConnected: false,
  isPriceFeedConnected: false,
  
  // Data States
  walletData: null,
  priceData: null,
  tradingData: null,
  
  // Error States
  errors: [],
  
  // UI States
  showLandingPage: true,
  isChartReady: false,
  isLoading: true,
};

// ============================================================================
// REDUCER
// ============================================================================

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    // Loading States
    case 'SET_APP_READY':
      return { ...state, isAppReady: action.payload };
      
    case 'SET_WALLET_LOADING':
      return { ...state, isWalletLoading: action.payload };
      
    case 'SET_PRICE_FEED_LOADING':
      return { ...state, isPriceFeedLoading: action.payload };
      
    case 'SET_TRADING_DATA_LOADING':
      return { ...state, isTradingDataLoading: action.payload };
    
    // Connection States
    case 'SET_WALLET_CONNECTED':
      return { ...state, isWalletConnected: action.payload };
      
    case 'SET_PRICE_FEED_CONNECTED':
      return { ...state, isPriceFeedConnected: action.payload };
    
    // Data Updates
    case 'UPDATE_WALLET_DATA':
      return {
        ...state,
        walletData: state.walletData 
          ? { ...state.walletData, ...action.payload }
          : action.payload as WalletData
      };
      
    case 'UPDATE_PRICE_DATA':
      return {
        ...state,
        priceData: state.priceData 
          ? { ...state.priceData, ...action.payload }
          : action.payload as PriceData
      };
      
    case 'UPDATE_TRADING_DATA':
      return {
        ...state,
        tradingData: state.tradingData 
          ? { ...state.tradingData, ...action.payload }
          : action.payload as TradingData
      };
    
    // Error Management
    case 'ADD_ERROR':
      return {
        ...state,
        errors: [...state.errors, action.payload]
      };
      
    case 'REMOVE_ERROR':
      return {
        ...state,
        errors: state.errors.filter(error => error.id !== action.payload)
      };
      
    case 'CLEAR_ERRORS':
      return {
        ...state,
        errors: []
      };
    
    // UI States
    case 'SET_SHOW_LANDING_PAGE':
      return { ...state, showLandingPage: action.payload };
      
    case 'SET_CHART_READY':
      return { ...state, isChartReady: action.payload };
      
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    // Batch Updates
    case 'BATCH_UPDATE':
      return { ...state, ...action.payload };
      
    default:
      return state;
  }
}

// ============================================================================
// CONTEXT
// ============================================================================

interface AppStateContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  
  // Convenience methods
  setAppReady: (ready: boolean) => void;
  setWalletLoading: (loading: boolean) => void;
  setPriceFeedLoading: (loading: boolean) => void;
  setTradingDataLoading: (loading: boolean) => void;
  
  setWalletConnected: (connected: boolean) => void;
  setPriceFeedConnected: (connected: boolean) => void;
  
  updateWalletData: (data: Partial<WalletData>) => void;
  updatePriceData: (data: Partial<PriceData>) => void;
  updateTradingData: (data: Partial<TradingData>) => void;
  
  addError: (error: Omit<AppError, 'id' | 'timestamp'>) => void;
  removeError: (errorId: string) => void;
  clearErrors: () => void;
  
  setShowLandingPage: (show: boolean) => void;
  setChartReady: (ready: boolean) => void;
  setLoading: (loading: boolean) => void;
  
  // State selectors
  isAppReady: boolean;
  isWalletLoading: boolean;
  isPriceFeedLoading: boolean;
  isTradingDataLoading: boolean;
  isWalletConnected: boolean;
  isPriceFeedConnected: boolean;
  walletData: WalletData | null;
  priceData: PriceData | null;
  tradingData: TradingData | null;
  errors: AppError[];
  showLandingPage: boolean;
  isChartReady: boolean;
  isLoading: boolean;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

// ============================================================================
// PROVIDER COMPONENT
// ============================================================================

interface AppStateProviderProps {
  children: ReactNode;
}

export function AppStateProvider({ children }: AppStateProviderProps) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  
  // Convenience methods
  const setAppReady = (ready: boolean) => 
    dispatch({ type: 'SET_APP_READY', payload: ready });
    
  const setWalletLoading = (loading: boolean) => 
    dispatch({ type: 'SET_WALLET_LOADING', payload: loading });
    
  const setPriceFeedLoading = (loading: boolean) => 
    dispatch({ type: 'SET_PRICE_FEED_LOADING', payload: loading });
    
  const setTradingDataLoading = (loading: boolean) => 
    dispatch({ type: 'SET_TRADING_DATA_LOADING', payload: loading });
  
  const setWalletConnected = (connected: boolean) => 
    dispatch({ type: 'SET_WALLET_CONNECTED', payload: connected });
    
  const setPriceFeedConnected = (connected: boolean) => 
    dispatch({ type: 'SET_PRICE_FEED_CONNECTED', payload: connected });
  
  const updateWalletData = (data: Partial<WalletData>) => 
    dispatch({ type: 'UPDATE_WALLET_DATA', payload: data });
    
  const updatePriceData = (data: Partial<PriceData>) => 
    dispatch({ type: 'UPDATE_PRICE_DATA', payload: data });
    
  const updateTradingData = (data: Partial<TradingData>) => 
    dispatch({ type: 'UPDATE_TRADING_DATA', payload: data });
  
  const addError = (error: Omit<AppError, 'id' | 'timestamp'>) => 
    dispatch({ 
      type: 'ADD_ERROR', 
      payload: { 
        ...error, 
        id: `${error.type}-${Date.now()}-${Math.random()}`,
        timestamp: Date.now()
      }
    });
    
  const removeError = (errorId: string) => 
    dispatch({ type: 'REMOVE_ERROR', payload: errorId });
    
  const clearErrors = () => 
    dispatch({ type: 'CLEAR_ERRORS' });
  
  const setShowLandingPage = (show: boolean) => 
    dispatch({ type: 'SET_SHOW_LANDING_PAGE', payload: show });
    
  const setChartReady = (ready: boolean) => 
    dispatch({ type: 'SET_CHART_READY', payload: ready });
    
  const setLoading = (loading: boolean) => 
    dispatch({ type: 'SET_LOADING', payload: loading });
  
  const contextValue: AppStateContextType = {
    state,
    dispatch,
    
    // Convenience methods
    setAppReady,
    setWalletLoading,
    setPriceFeedLoading,
    setTradingDataLoading,
    setWalletConnected,
    setPriceFeedConnected,
    updateWalletData,
    updatePriceData,
    updateTradingData,
    addError,
    removeError,
    clearErrors,
    setShowLandingPage,
    setChartReady,
    setLoading,
    
    // State selectors
    isAppReady: state.isAppReady,
    isWalletLoading: state.isWalletLoading,
    isPriceFeedLoading: state.isPriceFeedLoading,
    isTradingDataLoading: state.isTradingDataLoading,
    isWalletConnected: state.isWalletConnected,
    isPriceFeedConnected: state.isPriceFeedConnected,
    walletData: state.walletData,
    priceData: state.priceData,
    tradingData: state.tradingData,
    errors: state.errors,
    showLandingPage: state.showLandingPage,
    isChartReady: state.isChartReady,
    isLoading: state.isLoading,
  };
  
  return (
    <AppStateContext.Provider value={contextValue}>
      {children}
    </AppStateContext.Provider>
  );
}

// ============================================================================
// CUSTOM HOOK
// ============================================================================

export function useAppState() {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
}
