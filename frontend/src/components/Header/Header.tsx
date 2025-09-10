import React from 'react';
import { Toaster } from 'react-hot-toast';

interface HeaderProps {
  walletAddress: string;
  walletBalance: number;
  onConnectWallet: () => void;
  onDisconnectWallet: () => void;
  onWalletClick?: () => void;
  demoMode?: boolean;
  onToggleMode?: () => void;
  isAuthenticated?: boolean;
  authLoading?: boolean;
  authError?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  walletAddress,
  walletBalance,
  onConnectWallet,
  onDisconnectWallet,
  onWalletClick,
  demoMode = false,
  onToggleMode,
  isAuthenticated = false,
  authLoading = false,
  authError = null,
}) => {

  return (
    <header className="app-header">
      <div className="header-content">
        <div className="header-left">
          {/* Logo */}
          <div className="logo-container">
            <img
              src="https://i.ibb.co/zTQc385R/attiminlogo.png"
              alt="Atticus mini logo"
              className="logo-image"
            />
          </div>
        </div>
        <div className="header-right">
          {demoMode ? (
            <div className="demo-toggle-container">
              <div className="demo-toggle">
                <span className="toggle-label">Demo</span>
                <button 
                  onClick={onToggleMode} 
                  className="toggle-switch"
                  aria-label="Switch to live trading mode"
                >
                  <div className="toggle-slider"></div>
                </button>
                <span className="toggle-label">Live</span>
              </div>
            </div>
          ) : (
            <>
              {authLoading ? (
                <div className="wallet-info">
                  <span className="wallet-balance">Connecting...</span>
                </div>
              ) : authError ? (
                <div className="wallet-info">
                  <span className="wallet-balance error">Connection Error</span>
                  <button onClick={onConnectWallet} className="connect-btn">
                    Retry
                  </button>
                </div>
              ) : isAuthenticated ? (
                <div className="wallet-info">
                  <div className="wallet-balance-container" onClick={onWalletClick}>
                    <span className="wallet-balance">
                      {demoMode ? `${walletBalance.toFixed(8)} Demo BTC` : `${walletBalance.toFixed(8)} ckBTC`}
                    </span>
                    <span className="dropdown-arrow">▼</span>
                  </div>
                  <button onClick={onDisconnectWallet} className="disconnect-btn">
                    {demoMode ? 'Exit Demo' : 'Disconnect'}
                  </button>
                </div>
              ) : (
                <button onClick={onConnectWallet} className="connect-btn">
                  Connect Wallet
                </button>
              )}
            </>
          )}
        </div>
      </div>
      
      {/* Toast container within header's stacking context */}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#FFFFFF',
            color: '#1F2937',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '500',
            padding: '12px 16px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
            zIndex: 1001, // Higher than header's 1000
          },
          success: {
            iconTheme: {
              primary: '#10B981',
              secondary: '#FFFFFF',
            },
          },
          error: {
            iconTheme: {
              primary: '#EF4444',
              secondary: '#FFFFFF',
            },
          },
        }}
      />
    </header>
  );
}; 