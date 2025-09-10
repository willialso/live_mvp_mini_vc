import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ckBtcService } from '../../services/ckbtcService';
import { toast } from 'react-hot-toast';
import './WalletSidebar.css';

interface WalletSidebarProps {
  walletBalance: number;
  walletAddress?: string;
  isVisible: boolean;
  onToggle: () => void;
  demoMode?: boolean;
  onBalanceUpdate?: (newBalance: number) => void;
}

export const WalletSidebar: React.FC<WalletSidebarProps> = ({
  walletBalance,
  walletAddress = '',
  isVisible,
  onToggle,
  demoMode = false,
  onBalanceUpdate
}) => {
  const { isAuthenticated, principal } = useAuth();
  const [depositAddress, setDepositAddress] = useState(walletAddress);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'deposit' | 'withdraw'>('overview');
  const [lastBalance, setLastBalance] = useState(walletBalance);
  const [depositStatus, setDepositStatus] = useState<'idle' | 'checking' | 'processing' | 'confirmed' | 'error'>('idle');
  const [depositMessage, setDepositMessage] = useState('');
  const [hasShownInitialBalance, setHasShownInitialBalance] = useState(() => {
    return localStorage.getItem('hasShownInitialBalance') === 'true'; // TEMPORARY FOR TESTING - EASY REVERT
  });

  // ENHANCED BALANCE MONITORING with status indicators
  const checkForBalanceUpdates = useCallback(async () => {
    if (demoMode || !isAuthenticated) return;

    try {
      setDepositStatus('checking');
      setDepositMessage('Checking for new deposits...');
      
      const currentBalance = await ckBtcService.getBalance();
      
      if (currentBalance > lastBalance) {
        const depositAmount = currentBalance - lastBalance;
        console.log('💰 New balance detected:', depositAmount, 'BTC');
        
        setDepositStatus('confirmed');
        setDepositMessage(`✅ Balance detected: ${depositAmount.toFixed(8)} BTC`);
        
        // Show notification only on first detection (TEMPORARY FOR TESTING - EASY REVERT)
        if (!hasShownInitialBalance) {
          toast.success(`💰 Balance detected: ${depositAmount.toFixed(8)} BTC`, {
            duration: 8000,
            icon: '💰',
            style: { 
              background: '#10B981', 
              color: 'white',
              fontSize: '14px',
              fontWeight: 'bold'
            }
          });
          setHasShownInitialBalance(true);
          localStorage.setItem('hasShownInitialBalance', 'true'); // TEMPORARY FOR TESTING - EASY REVERT
        }
        
        // Update parent component
        if (onBalanceUpdate) {
          onBalanceUpdate(currentBalance);
        }
        
        setLastBalance(currentBalance);
        
        // Clear status after 5 seconds
        setTimeout(() => {
          setDepositStatus('idle');
          setDepositMessage('');
        }, 5000);
      } else {
        setDepositStatus('idle');
        setDepositMessage('');
      }
    } catch (error) {
      console.log('Balance check failed:', error);
      setDepositStatus('error');
      setDepositMessage('❌ Failed to check deposits');
      
      // Clear error after 3 seconds
      setTimeout(() => {
        setDepositStatus('idle');
        setDepositMessage('');
      }, 3000);
    }
  }, [demoMode, isAuthenticated, lastBalance, onBalanceUpdate, hasShownInitialBalance]); // TEMPORARY FOR TESTING - EASY REVERT

  // Set up balance monitoring
  useEffect(() => {
    if (!demoMode && isAuthenticated) {
      const interval = setInterval(checkForBalanceUpdates, 5000); // Check every 5 seconds for faster detection
      return () => clearInterval(interval);
    }
  }, [checkForBalanceUpdates, demoMode, isAuthenticated]); // TEMPORARY FOR TESTING - EASY REVERT

  // Update lastBalance when walletBalance prop changes
  useEffect(() => {
    setLastBalance(walletBalance);
  }, [walletBalance]);

  // Session logic removed - now handled by trade button click

  // Get deposit address
  const handleGetDepositAddress = useCallback(async () => {
    if (demoMode) {
      // Generate demo address
      const generateBTCAddress = () => {
        const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
        let result = 'bc1';
        for (let i = 0; i < 38; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
      };
      setDepositAddress(generateBTCAddress());
      return;
    }

    if (!isAuthenticated) {
      toast.error('Please connect your wallet first');
      return;
    }

    setIsLoading(true);
    try {
      const address = await ckBtcService.getDepositAddress();
      setDepositAddress(address);
      toast.success('Deposit address generated');
    } catch (error) {
      console.error('Failed to get deposit address:', error);
      toast.error('Failed to generate deposit address');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, demoMode]);

  // Copy to clipboard
  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Copied to clipboard');
    }).catch(() => {
      toast.error('Failed to copy');
    });
  }, []);

  // Copy wallet address with inline feedback
  const copyWalletAddress = useCallback((address: string) => {
    navigator.clipboard.writeText(address).then(() => {
      // Show inline feedback instead of toast
      const copyButton = document.querySelector('.copy-button') as HTMLButtonElement;
      if (copyButton) {
        const originalText = copyButton.innerHTML;
        copyButton.innerHTML = 'Copied!';
        copyButton.style.background = '#10B981';
        copyButton.style.color = 'white';
        
        // Reset after 2 seconds
        setTimeout(() => {
          copyButton.innerHTML = originalText;
          copyButton.style.background = '';
          copyButton.style.color = '';
        }, 2000);
      }
    }).catch(() => {
      toast.error('Failed to copy address');
    });
  }, []);

  // Handle withdrawal
  const handleWithdraw = useCallback(async () => {
    if (demoMode) {
      toast.success('Demo withdrawal simulated');
      setWithdrawAmount('');
      setWithdrawAddress('');
      return;
    }

    if (!withdrawAmount || !withdrawAddress) {
      toast.error('Please enter amount and address');
      return;
    }

    const amountSats = Math.floor(parseFloat(withdrawAmount) * 100000000);
    if (amountSats > walletBalance * 100000000) {
      toast.error('Insufficient balance');
      return;
    }

    setIsLoading(true);
    try {
      await ckBtcService.withdrawBtc(withdrawAddress, amountSats);
      toast.success('Withdrawal initiated');
      setWithdrawAmount('');
      setWithdrawAddress('');
    } catch (error) {
      console.error('Withdrawal failed:', error);
      toast.error('Withdrawal failed');
    } finally {
      setIsLoading(false);
    }
  }, [withdrawAmount, withdrawAddress, walletBalance, demoMode]);

  // Auto-generate deposit address on first render
  React.useEffect(() => {
    if (isVisible && !depositAddress && activeTab === 'deposit') {
      handleGetDepositAddress();
    }
  }, [isVisible, depositAddress, activeTab, handleGetDepositAddress]);

  // Handle backdrop click to close sidebar on mobile
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onToggle();
    }
  };

  // Only render when visible to prevent click blocking
  if (!isVisible) {
    return null;
  }

  return (
    <div 
      className={`wallet-sidebar ${isVisible ? 'visible' : ''}`}
      onClick={handleBackdropClick}
    >
      <div className="wallet-sidebar-header" onClick={(e) => e.stopPropagation()}>
        <h3>Wallet</h3>
        <button 
          className="sidebar-close"
          onClick={onToggle}
          aria-label="Close wallet sidebar"
        >
          ×
        </button>
      </div>

      <div className="wallet-sidebar-content" onClick={(e) => e.stopPropagation()}>
        {/* Balance Overview */}
        <div className="balance-section">
          <div className="balance-display">
            <span className="balance-label">Balance</span>
            <span className="balance-amount">
              {walletBalance.toFixed(8)} {demoMode ? 'Demo BTC' : 'ckBTC'}
            </span>
          </div>
          {principal && (
            <div className="principal-display">
              <span className="principal-label">Principal</span>
              <span className="principal-text" onClick={() => copyToClipboard(principal)}>
                {principal.slice(0, 8)}...{principal.slice(-8)}
              </span>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="wallet-tabs">
          <button 
            className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={`tab-button ${activeTab === 'deposit' ? 'active' : ''}`}
            onClick={() => setActiveTab('deposit')}
          >
            Deposit
          </button>
          <button 
            className={`tab-button ${activeTab === 'withdraw' ? 'active' : ''}`}
            onClick={() => setActiveTab('withdraw')}
          >
            Withdraw
          </button>
        </div>

        {/* Tab Content */}
        <div className="wallet-tab-content">
          {activeTab === 'overview' && (
            <div className="overview-content">
              <div className="quick-actions">
                <button 
                  className="action-button deposit"
                  onClick={() => setActiveTab('deposit')}
                >
                  💰 Deposit
                </button>
                <button 
                  className="action-button withdraw"
                  onClick={() => setActiveTab('withdraw')}
                  disabled={walletBalance <= 0}
                >
                  📤 Withdraw
                </button>
              </div>
              
              <div className="wallet-info">
                <div className="info-item">
                  <span className="info-label">Status</span>
                  <span className={`info-value ${isAuthenticated ? 'connected' : 'disconnected'}`}>
                    {isAuthenticated ? '🟢 Connected' : '🔴 Disconnected'}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Mode</span>
                  <span className="info-value">
                    {demoMode ? '🎮 Demo' : '💼 Live'}
                  </span>
                </div>
                {depositStatus !== 'idle' && (
                  <div className="info-item">
                    <span className="info-label">Deposit</span>
                    <span className={`info-value ${depositStatus === 'confirmed' ? 'success' : depositStatus === 'error' ? 'error' : 'processing'}`}>
                      {depositMessage}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'deposit' && (
            <div className="deposit-content">
              <div className="deposit-instructions">
                <h4>Deposit Bitcoin</h4>
                <p>Send Bitcoin to this address to fund your trading wallet:</p>
              </div>
              
              {depositAddress ? (
                <div className="address-section">
                  <div className="address-display">
                    <code className="address-text">{depositAddress}</code>
                    <button 
                      className="copy-button"
                      onClick={() => copyWalletAddress(depositAddress)}
                      title="Copy wallet address"
                    >
                      📋
                    </button>
                  </div>
                  <div className="deposit-notes">
                    <p>• Minimum deposit: 0.0001 BTC</p>
                    <p>• Confirmations required: 3</p>
                    <p>• Funds typically arrive in 30-60 minutes</p>
                  </div>
                  
                  {/* Deposit Status Indicator */}
                  {depositStatus !== 'idle' && (
                    <div className="deposit-status-indicator">
                      <div className={`status-badge ${depositStatus}`}>
                        {depositStatus === 'checking' && '🔍 Checking for deposits...'}
                        {depositStatus === 'confirmed' && '✅ Balance detected!'} {/* TEMPORARY FOR TESTING - EASY REVERT */}
                        {depositStatus === 'error' && '❌ Check failed'}
                      </div>
                      {depositMessage && (
                        <div className="deposit-message">
                          {depositMessage}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <button 
                  className="generate-address-button"
                  onClick={handleGetDepositAddress}
                  disabled={isLoading}
                >
                  {isLoading ? 'Generating...' : 'Generate Deposit Address'}
                </button>
              )}
            </div>
          )}

          {activeTab === 'withdraw' && (
            <div className="withdraw-content">
              <div className="withdraw-instructions">
                <h4>Withdraw Bitcoin</h4>
                <p>Send your Bitcoin to an external wallet:</p>
              </div>
              
              <div className="withdraw-form">
                <div className="form-group">
                  <label>Amount (BTC)</label>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="0.00000000"
                    step="0.00000001"
                    max={walletBalance}
                  />
                  <div className="balance-hint">
                    Available: {walletBalance.toFixed(8)} {demoMode ? 'Demo BTC' : 'ckBTC'}
                  </div>
                </div>
                
                <div className="form-group">
                  <label>Destination Address</label>
                  <input
                    type="text"
                    value={withdrawAddress}
                    onChange={(e) => setWithdrawAddress(e.target.value)}
                    placeholder="bc1..."
                  />
                </div>
                
                <button 
                  className="withdraw-button"
                  onClick={handleWithdraw}
                  disabled={isLoading || !withdrawAmount || !withdrawAddress || walletBalance <= 0}
                >
                  {isLoading ? 'Processing...' : 'Withdraw Bitcoin'}
                </button>
              </div>
              
              <div className="withdraw-notes">
                <p>• Network fee: ~0.0001 BTC</p>
                <p>• Processing time: 10-60 minutes</p>
                <p>• Minimum withdrawal: 0.001 BTC</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletSidebar;
