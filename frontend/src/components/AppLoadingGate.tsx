/**
 * App Loading Gate
 * Provides loading states, error handling, and ensures app readiness
 * before rendering the main interface
 */

import React from 'react';
import { useAppState } from '../contexts/AppStateContext';
import './AppLoadingGate.css';

// ============================================================================
// LOADING SCREEN COMPONENT
// ============================================================================

const LoadingScreen: React.FC = () => {
  const { isWalletLoading, isPriceFeedLoading, isTradingDataLoading } = useAppState();
  
  const getLoadingMessage = () => {
    if (isWalletLoading) return 'Connecting wallet...';
    if (isPriceFeedLoading) return 'Initializing price feed...';
    if (isTradingDataLoading) return 'Loading trading data...';
    return 'Initializing application...';
  };
  
  return (
    <div className="loading-screen">
      <div className="loading-container">
        <div className="loading-spinner">
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
        </div>
        <h2 className="loading-title">Bitcoin Options Trading</h2>
        <p className="loading-message">{getLoadingMessage()}</p>
        <div className="loading-progress">
          <div className="progress-bar">
            <div className="progress-fill"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// ERROR SCREEN COMPONENT
// ============================================================================

const ErrorScreen: React.FC = () => {
  const { errors, clearErrors, removeError } = useAppState();
  
  const handleRetry = () => {
    clearErrors();
    window.location.reload();
  };
  
  const handleDismissError = (errorId: string) => {
    removeError(errorId);
  };
  
  const getErrorIcon = (type: string) => {
    switch (type) {
      case 'WALLET': return '🔐';
      case 'PRICE_FEED': return '📊';
      case 'TRADING': return '💹';
      case 'NETWORK': return '🌐';
      case 'VALIDATION': return '⚠️';
      default: return '❌';
    }
  };
  
  return (
    <div className="error-screen">
      <div className="error-container">
        <div className="error-header">
          <h2 className="error-title">Application Error</h2>
          <p className="error-subtitle">Please review the errors below and try again</p>
        </div>
        
        <div className="error-list">
          {errors.map((error) => (
            <div key={error.id} className="error-item">
              <div className="error-icon">
                {getErrorIcon(error.type)}
              </div>
              <div className="error-content">
                <h3 className="error-type">{error.type}</h3>
                <p className="error-message">{error.message}</p>
                {error.action && (
                  <p className="error-action">Action: {error.action}</p>
                )}
              </div>
              <button 
                className="error-dismiss"
                onClick={() => handleDismissError(error.id)}
                aria-label="Dismiss error"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        
        <div className="error-actions">
          <button className="retry-button" onClick={handleRetry}>
            Retry Application
          </button>
          <button className="clear-errors-button" onClick={clearErrors}>
            Clear Errors
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN LOADING GATE COMPONENT
// ============================================================================

interface AppLoadingGateProps {
  children: React.ReactNode;
}

export const AppLoadingGate: React.FC<AppLoadingGateProps> = ({ children }) => {
  const { 
    isAppReady, 
    errors, 
    isLoading,
    isWalletConnected,
    isPriceFeedConnected 
  } = useAppState();
  
  // Show loading screen if app is not ready or still loading
  if (!isAppReady || isLoading) {
    return <LoadingScreen />;
  }
  
  // Show error screen if there are critical errors
  if (errors.length > 0) {
    const criticalErrors = errors.filter(error => !error.isRecoverable);
    if (criticalErrors.length > 0) {
      return <ErrorScreen />;
    }
  }
  
  // Show warning if essential services are not connected
  const showWarning = !isWalletConnected || !isPriceFeedConnected;
  
  return (
    <div className="app-loading-gate">
      {showWarning && (
        <div className="service-warning">
          <div className="warning-content">
            <span className="warning-icon">⚠️</span>
            <span className="warning-text">
              {!isWalletConnected && !isPriceFeedConnected && 'Wallet and price feed not connected'}
              {!isWalletConnected && isPriceFeedConnected && 'Wallet not connected'}
              {isWalletConnected && !isPriceFeedConnected && 'Price feed not connected'}
            </span>
          </div>
        </div>
      )}
      
      {children}
    </div>
  );
};

// ============================================================================
// FEATURE FLAG SUPPORT
// ============================================================================

// Feature flag to enable/disable new state management
export const USE_NEW_STATE_MANAGEMENT = process.env.REACT_APP_USE_NEW_STATE === 'true';

// Fallback component for when new state management is disabled
export const AppLoadingGateFallback: React.FC<AppLoadingGateProps> = ({ children }) => {
  if (!USE_NEW_STATE_MANAGEMENT) {
    return <>{children}</>;
  }
  
  return <AppLoadingGate>{children}</AppLoadingGate>;
};
