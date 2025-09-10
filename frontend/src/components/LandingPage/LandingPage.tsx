import React from 'react';
import './LandingPage.css';
import { useAuth } from '../../contexts/AuthContext';
import { isFeatureEnabled } from '../../config/features';

interface LandingPageProps {
  onWalletConnect?: (mode: 'live' | 'demo') => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onWalletConnect }) => {
  // Get auth context
  const { isAuthenticated, principal, connectII, connectAsAdmin, isLoading, error } = useAuth();
  
  // Check if II is enabled
  const isIIEnabled = isFeatureEnabled('INTERNET_IDENTITY');

  // Professional wallet connection flow
  const handleConnectWallet = async () => {
    if (isIIEnabled && !isAuthenticated) {
      try {
        await connectII();
        // Success: Go directly to LIVE trading
        if (onWalletConnect) {
          onWalletConnect('live');
        }
      } catch (error) {
        console.error('Wallet connection failed:', error);
        // Offer demo as fallback
        if (window.confirm('Wallet connection failed. Would you like to try demo mode instead?')) {
          handleTryDemo();
        }
      }
    } else {
      // Already authenticated: go to live trading
      if (onWalletConnect) {
        onWalletConnect('live');
      }
    }
  };

  // Demo preview flow
  const handleTryDemo = () => {
    if (onWalletConnect) {
      onWalletConnect('demo');
    }
  };

  // Authenticated user flow
  const handleStartTrading = () => {
    if (onWalletConnect) {
      onWalletConnect('live'); // Authenticated users go to live trading
    }
  };



  return (
    <div className="landing-page">
      {/* Main Content */}
      <div className="landing-content">
        {/* Tagline */}
        <h1 className="tagline">
          Trade BTC Micro Options
        </h1>

        {/* Logo */}
        <div className="logo-container">
          <img 
            src="https://i.ibb.co/zTQc385R/attiminlogo.png" 
            alt="Atticus mini logo" 
            className="logo-image"
          />
        </div>

        {/* CTA Buttons - Professional Wallet-First Design */}
        <div className="cta-container">
          {isAuthenticated ? (
            <button 
              className="cta-primary authenticated"
              onClick={handleStartTrading}
              aria-label="Enter live trading platform"
            >
              Enter Live Trading
            </button>
          ) : (
            <>
              {/* PRIMARY CTA: Connect Wallet */}
              <button 
                className="cta-primary"
                onClick={handleConnectWallet}
                disabled={isLoading}
                aria-label="Connect wallet for live trading"
              >
                {isLoading ? 'Connecting...' : 'Connect Wallet & Trade'}
              </button>
              
              {/* SECONDARY CTA: Demo Preview */}
              <button 
                className="cta-secondary"
                onClick={handleTryDemo}
                aria-label="Try demo first"
              >
                Try Demo First
              </button>
              
              {isIIEnabled && (
                <div className="auth-hint">
                  <p>Professional Bitcoin options trading on Internet Computer</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Error Display */}
        {error && isIIEnabled && (
          <div className="error-message">
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Try Again</button>
          </div>
        )}

        {/* Authentication Status */}
        {isAuthenticated && isIIEnabled && (
          <div className="auth-status">
            <p>✅ Connected with Internet Identity</p>
            <p className="principal-text">Principal: {principal?.substring(0, 10)}...{principal?.substring(principal.length - 10)}</p>
          </div>
        )}

        {/* ICP Section */}
        <div className="icp-section">
          <p className="icp-text">
            Fully decentralized on Internet Computer
            <img 
              src="https://i.ibb.co/Wp74XkGM/internet-computer-icp-seeklogo.png" 
              alt="Internet Computer" 
              className="icp-logo"
            />
          </p>
          <p className="icp-subtext">Your control. Your Keys and Funds.</p>
        </div>

        {/* Trust Indicators */}
        <div className="trust-indicators">
          <div className="trust-item">
            <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <span>Secure</span>
          </div>
          <div className="trust-item">
            <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
            </svg>
            <span>Instant</span>
          </div>
          <div className="trust-item">
            <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v6m0 6v6"/>
              <path d="M1 12h6m6 0h6"/>
            </svg>
            <span>Decentralized</span>
          </div>
        </div>
      </div>

      {/* Modal system replaced with WalletSidebar */}
    </div>
  );
};

export default LandingPage;
