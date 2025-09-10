import React, { createContext, useContext, useState, ReactNode } from 'react';
import { UnifiedCalculationService, CalculationParameters } from '../services/unifiedCalculationService';

// Demo-specific interfaces
interface DemoPriceUpdate {
  price: number;
  timestamp: number;
  source: 'demo';
}

interface DemoContextType {
  // Demo state
  demoMode: boolean;
  demoPriceHistory: DemoPriceUpdate[];
  demoConnected: boolean;
  
  // Demo actions
  setDemoMode: (mode: boolean) => void;
  updateDemoPrice: (price: number) => void;
  setDemoConnected: (connected: boolean) => void;
  
  // Demo calculations
  calculateDemoPayout: (direction: 'CALL' | 'PUT', amount: number, expiry: number, range: number) => number;
  calculateDemoOdds: (direction: 'CALL' | 'PUT', expiry: number, range: number) => number;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

export const useDemoContext = () => {
  const context = useContext(DemoContext);
  if (!context) {
    throw new Error('useDemoContext must be used within a DemoProvider');
  }
  return context;
};

interface DemoProviderProps {
  children: ReactNode;
}

export const DemoProvider: React.FC<DemoProviderProps> = ({ children }) => {
  // Demo state - completely isolated from live trading
  const [demoMode, setDemoMode] = useState(false);
  const [demoPriceHistory, setDemoPriceHistory] = useState<DemoPriceUpdate[]>([]);
  const [demoConnected, setDemoConnected] = useState(false);

  // Demo price update function - now only updates history (demo uses live pricing)
  const updateDemoPrice = (price: number) => {
    const update: DemoPriceUpdate = {
      price,
      timestamp: Date.now(),
      source: 'demo'
    };
    setDemoPriceHistory(prev => {
      const newHistory = [...prev.slice(-49), update]; // Keep last 50 updates (optimized)
      console.log('Demo: Price history updated, length:', newHistory.length, 'latest price:', price);
      return newHistory;
    });
  };

  // Demo payout calculation using unified service
  const calculateDemoPayout = (direction: 'CALL' | 'PUT', amount: number, expiry: number, range: number): number => {
    const params: CalculationParameters = {
      direction,
      amount,
      expiry,
      range
    };
    
    // Use unified calculation service for consistency with live mode
    return UnifiedCalculationService.calculatePayout(params);
  };

  // Demo odds calculation using unified service
  const calculateDemoOdds = (direction: 'CALL' | 'PUT', expiry: number, range: number): number => {
    const params: CalculationParameters = {
      direction,
      expiry,
      range,
      amount: 1 // Amount not used in odds calculation, but required by interface
    };
    
    // Use unified calculation service for consistency with live mode
    return UnifiedCalculationService.calculateOdds(params);
  };

  const value: DemoContextType = {
    // State
    demoMode,
    demoPriceHistory,
    demoConnected,
    
    // Actions
    setDemoMode,
    updateDemoPrice,
    setDemoConnected,
    
    // Calculations
    calculateDemoPayout,
    calculateDemoOdds,
  };

  return (
    <DemoContext.Provider value={value}>
      {children}
    </DemoContext.Provider>
  );
};
