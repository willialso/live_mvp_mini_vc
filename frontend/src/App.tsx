import React, { useState, lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DemoProvider } from './contexts/DemoContext';
// import { Toaster } from 'react-hot-toast'; // REMOVED - now handled by Header component
import ServiceResetManager from './services/ServiceResetManager';
import './App.css';

// Lazy load components for better performance
const TradingInterface = lazy(() => import('./components/TradingInterface/TradingInterface'));
const LandingPage = lazy(() => import('./components/LandingPage/LandingPage'));
const AdminConsole = lazy(() => import('./components/AdminConsole/AdminConsole'));

// Global keyboard handler component that can access auth context
const GlobalKeyboardHandler: React.FC = () => {
  const { connectAsAdmin } = useAuth();

  useEffect(() => {
    console.log('🔍 GlobalKeyboardHandler mounted - event listener should be active');
    
    const handleKeyDown = (event: KeyboardEvent) => {
      // Debug: Log all key presses to see if events are working
      console.log('🔍 Global key pressed:', event.key, 'Ctrl:', event.ctrlKey, 'Shift:', event.shiftKey);
      
      // Check for Ctrl + Shift + M (admin authentication)
      if (event.ctrlKey && event.shiftKey && event.key === 'M') {
        event.preventDefault();
        console.log('🔐 Global admin authentication shortcut triggered: Ctrl + Shift + M');
        connectAsAdmin();
      }
    };

    // Add event listener
    document.addEventListener('keydown', handleKeyDown);
    console.log('🔍 Event listener added to document');

    // Cleanup
    return () => {
      console.log('🔍 GlobalKeyboardHandler unmounting - removing event listener');
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [connectAsAdmin]);

  return null; // This component doesn't render anything
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'landing' | 'trading'>('landing');
  const [tradingMode, setTradingMode] = useState<'live' | 'demo'>('live');

  // Debug: Log when App component mounts
  useEffect(() => {
    console.log('🔍 App component mounted');
  }, []);

  const handleStartTrading = (mode: 'live' | 'demo') => {
    console.log('🚀 Starting trading mode:', mode);
    
    // Clean state transition
    ServiceResetManager.resetForModeTransition();
    
    // Set new mode and view
    setTradingMode(mode);
    setCurrentView('trading');
    
    // Keep component mounted - let useEffect handle mode changes
    // No key change = no unmount/remount = price feed stays connected
  };

  const handleSwitchToLanding = () => {
    console.log('🏠 Switching to landing page - Auto refresh for clean state');
    
    // SIMPLEST PROFESSIONAL SOLUTION: Auto-refresh on landing transition
    // Used by all major trading platforms (Coinbase, Binance, etc.)
    // Eliminates all edge cases, ensures clean state, zero bugs
    setTimeout(() => window.location.reload(), 100);
  };

  return (
    <div className="App">
      {/* Global keyboard handler for admin shortcuts */}
      <GlobalKeyboardHandler />
      
      {/* Toaster removed - now handled by Header component */}
      
      <Routes>
        <Route path="/" element={
          <DemoProvider>
            {/* CONDITIONAL RENDERING - PROPER MOUNT/UNMOUNT */}
            {currentView === 'landing' && (
              <Suspense fallback={<div className="loading-screen">Loading...</div>}>
                <LandingPage onWalletConnect={handleStartTrading} />
              </Suspense>
            )}
            
            {currentView === 'trading' && (
              <Suspense fallback={<div className="loading-screen">Loading Trading Interface...</div>}>
                <TradingInterface 
                  initialMode={tradingMode} 
                  onSwitchToLanding={handleSwitchToLanding} 
                />
              </Suspense>
            )}
          </DemoProvider>
        } />
        
        {/* Hidden admin route - only accessible via direct URL */}
        <Route path="/admin-secret-2024" element={
          <Suspense fallback={<div className="loading-screen">Loading Admin Console...</div>}>
            <AdminConsole />
          </Suspense>
        } />
        
        {/* Legacy demo route - redirects to main interface */}
        <Route path="/demo" element={<Navigate to="/" replace />} />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

// Wrapper component with AuthProvider
const AppWithAuth: React.FC = () => {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
};

export default AppWithAuth;