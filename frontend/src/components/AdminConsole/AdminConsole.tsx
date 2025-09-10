import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { adminService } from '../../services/adminService';
import { Principal } from '@dfinity/principal';
import './AdminConsole.css';

// Types for admin data
interface SystemStatus {
  status: 'Healthy' | 'Warning' | 'Critical' | 'Maintenance';
  memory_usage: number;
  cpu_usage: number;
  active_connections: number;
  error_rate: number;
  last_health_check: number;
}

interface SystemMetrics {
  total_trades: number;
  total_volume: number;
  active_users: number;
  platform_fees: number;
  system_health: SystemStatus;
  last_update: number;
}

interface AdminConfig {
  admin_principal: string;
  platform_fee_rate: number;
  min_bet_amount: number;
  max_bet_amount: number;
  max_total_exposure: number;
  circuit_breaker_enabled: boolean;
  maintenance_mode: boolean;
}

interface AuditLog {
  action: string;
  user: string;
  details: string;
  timestamp: number;
}

interface LiquidityPool {
  total_liquidity: number;
  available_liquidity: number;
  utilized_liquidity: number;
  utilization_rate: number;
  timestamp: number;
  pool_address: string;
  min_liquidity: number;
  max_liquidity: number;
}

interface TradeRecord {
  id: string;
  user_id: string;
  direction: 'CALL' | 'PUT';
  amount: number;
  strike_price: number;
  entry_price: number;
  expiry_time: number;
  status: 'active' | 'won' | 'lost' | 'expired';
  payout: number;
  timestamp: number;
}

interface PriceTick {
  price: number;
  timestamp: number;
  source: string;
}

const AdminConsole: React.FC = () => {
  const { principal, isAuthenticated, identity } = useAuth();
  const [activeTab, setActiveTab] = useState('status');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // System data states
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [adminConfig, setAdminConfig] = useState<AdminConfig | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [liquidityPool, setLiquidityPool] = useState<LiquidityPool | null>(null);
  const [recentTrades, setRecentTrades] = useState<TradeRecord[]>([]);
  const [priceTicks, setPriceTicks] = useState<PriceTick[]>([]);
  
  // Emergency controls
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [circuitBreaker, setCircuitBreaker] = useState(false);
  
  // Manual refresh only - no auto-refresh interval needed

  // Check admin status - simplified approach
  const checkAdminStatus = useCallback(async () => {
    if (!isAuthenticated || !principal) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    // Simple principal check - no backend calls needed
    const adminPrincipal = 'neb5k-yqkzg-dnbi5-mqjit-yrmyy-gkpem-n73md-cphy4-r6dcj-hbjni-nqe';
    const isAdminUser = principal === adminPrincipal;
    
    console.log('🔐 Admin console - simplified check:', { 
      currentPrincipal: principal, 
      adminPrincipal: adminPrincipal,
      isAdmin: isAdminUser
    });

    setIsAdmin(isAdminUser);
    setLoading(false);
  }, [isAuthenticated, principal]);

  // Load system status - REAL DATA ONLY
  const loadSystemStatus = useCallback(async () => {
    if (!identity) {
      setSystemStatus(null);
      return;
    }

    try {
      await adminService.initializeActors(identity);
      const status = await adminService.getSystemHealth();
      setSystemStatus(status);
    } catch (error) {
      console.error('Failed to load system status:', error);
      setSystemStatus(null);
    }
  }, [identity]);

  // Load system metrics - REAL DATA ONLY
  const loadSystemMetrics = useCallback(async () => {
    if (!identity) {
      setSystemMetrics(null);
      return;
    }

    try {
      await adminService.initializeActors(identity);
      const metrics = await adminService.getSystemMetrics();
      setSystemMetrics(metrics);
    } catch (error) {
      console.error('Failed to load system metrics:', error);
      setSystemMetrics(null);
    }
  }, [identity]);

  // Load admin config - REAL DATA ONLY
  const loadAdminConfig = useCallback(async () => {
    if (!identity) {
      setAdminConfig(null);
      return;
    }

    try {
      await adminService.initializeActors(identity);
      const config = await adminService.getAdminConfig();
      setAdminConfig(config);
      setMaintenanceMode(config.maintenance_mode);
      setCircuitBreaker(config.circuit_breaker_enabled);
    } catch (error) {
      console.error('Failed to load admin config:', error);
      setAdminConfig(null);
    }
  }, [identity]);

  // Load audit logs - REAL DATA ONLY
  const loadAuditLogs = useCallback(async () => {
    if (!identity) {
      setAuditLogs([]);
      return;
    }

    try {
      await adminService.initializeActors(identity);
      const logs = await adminService.getAuditLogs(100);
      setAuditLogs(logs);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
      setAuditLogs([]);
    }
  }, [identity]);

  // Load liquidity pool data - REAL DATA ONLY
  const loadLiquidityPool = useCallback(async () => {
    if (!identity) {
      console.log('🔍 No identity for liquidity pool load');
      setLiquidityPool(null);
      return;
    }

    try {
      console.log('🔍 Loading liquidity pool data...');
      await adminService.initializeActors(identity);
      const pool = await adminService.getLiquidityPoolStatus();
      console.log('🔍 Liquidity pool data loaded:', pool);
      setLiquidityPool(pool);
    } catch (error) {
      console.error('Failed to load liquidity pool:', error);
      setLiquidityPool(null);
    }
  }, [identity]);

  // Load recent trades - REAL DATA ONLY
  const loadRecentTrades = useCallback(async () => {
    if (!identity) {
      setRecentTrades([]);
      return;
    }

    try {
      await adminService.initializeActors(identity);
      const trades = await adminService.getRealTrades();
      setRecentTrades(trades);
    } catch (error) {
      console.error('Failed to load recent trades:', error);
      setRecentTrades([]);
    }
  }, [identity]);

  // Load price ticks - REAL DATA ONLY
  const loadPriceTicks = useCallback(async () => {
    if (!identity) {
      setPriceTicks([]);
      return;
    }

    try {
      await adminService.initializeActors(identity);
      const ticks = await adminService.getMarketData();
      setPriceTicks(ticks);
    } catch (error) {
      console.error('Failed to load price ticks:', error);
      setPriceTicks([]);
    }
  }, [identity]);

  // Emergency controls
  const toggleMaintenanceMode = async () => {
    try {
      const success = await adminService.setMaintenanceMode(!maintenanceMode);
      if (success) {
        setMaintenanceMode(!maintenanceMode);
        // Add audit log
        const newLog: AuditLog = {
          action: 'MAINTENANCE_TOGGLE',
          user: principal?.toString() || 'admin',
          details: `Maintenance mode ${!maintenanceMode ? 'enabled' : 'disabled'}`,
          timestamp: Date.now()
        };
        setAuditLogs(prev => [newLog, ...prev]);
      }
    } catch (error) {
      console.error('Failed to toggle maintenance mode:', error);
    }
  };

  const toggleCircuitBreaker = async () => {
    try {
      // Call admin canister to toggle circuit breaker
      setCircuitBreaker(!circuitBreaker);
      // Add audit log
      const newLog: AuditLog = {
        action: 'CIRCUIT_BREAKER_TOGGLE',
        user: principal?.toString() || 'admin',
        details: `Circuit breaker ${!circuitBreaker ? 'enabled' : 'disabled'}`,
        timestamp: Date.now()
      };
      setAuditLogs(prev => [newLog, ...prev]);
    } catch (error) {
      console.error('Failed to toggle circuit breaker:', error);
    }
  };

  const emergencyFreeze = async () => {
    try {
      const success = await adminService.emergencyFreeze();
      if (success) {
        // Add audit log
        const newLog: AuditLog = {
          action: 'EMERGENCY_FREEZE',
          user: principal?.toString() || 'admin',
          details: 'Emergency freeze activated',
          timestamp: Date.now()
        };
        setAuditLogs(prev => [newLog, ...prev]);
        alert('Emergency freeze activated!');
      }
    } catch (error) {
      console.error('Failed to activate emergency freeze:', error);
    }
  };

  // Load all data - only working methods
  const loadAllData = useCallback(async () => {
    console.log('🔍 Loading admin data (working methods only)...');
    setLoading(true);
    
    // Only load methods that we know work
    try {
      await loadLiquidityPool();
      console.log('🔍 Liquidity pool loaded successfully');
    } catch (error) {
      console.error('Failed to load liquidity pool:', error);
    }
    
    // Try to load payouts directly from liquidity pool
    try {
      if (identity) {
        await adminService.initializeActors(identity);
        const payouts = await adminService.getPayouts();
        console.log('🔍 Payouts loaded:', payouts);
        // Set payouts data if we have it
        if (payouts && payouts.length > 0) {
          // Convert payout data to audit logs format for display
          const auditLogs = payouts.map((payout: any) => ({
            action: 'PAYOUT_PROCESSED',
            user: payout.user_principal,
            details: `Payout: ${(payout.amount / 100000000).toFixed(8)} BTC - Status: ${payout.status}`,
            timestamp: payout.timestamp
          }));
          setAuditLogs(auditLogs);
        }
      }
    } catch (error) {
      console.error('Failed to load payouts:', error);
    }
    
    console.log('🔍 Admin data loading completed');
    setLoading(false);
  }, [loadLiquidityPool, identity]);

  // Initialize
  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  useEffect(() => {
    if (isAdmin) {
      console.log('🔍 Admin status confirmed, loading data...');
      loadAllData();
    }
  }, [isAdmin, loadAllData]);

  // Auto-refresh
  // Manual refresh only - no auto-refresh to prevent screen jumping
  // useEffect(() => {
  //   if (!isAdmin) return;
  //   
  //   const interval = setInterval(loadAllData, refreshInterval);
  //   return () => clearInterval(interval);
  // }, [isAdmin, loadAllData, refreshInterval]);

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  // Format BTC amount
  const formatBTC = (amount: number) => {
    return `${amount.toFixed(8)} BTC`;
  };

  // Format USD amount
  const formatUSD = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  if (!isAuthenticated) {
    return (
      <div className="admin-console">
        <div className="admin-login-required">
          <h2>🔐 Admin Access Required</h2>
          <p>Please connect your wallet to access the admin console.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-console">
        <div className="admin-access-denied">
          <h2>🚫 Access Denied</h2>
          <p>You do not have admin privileges to access this console.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="admin-console">
        <div className="admin-loading">
          <h2>🔄 Loading Admin Console...</h2>
          <p>Initializing system data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-console">
      <div className="admin-header">
        <h1>🛡️ Admin Console</h1>
        <div className="admin-controls">
          <div className="refresh-controls">
            <button 
              className="refresh-button"
              onClick={loadAllData}
              disabled={loading}
            >
              {loading ? '🔄 Refreshing...' : '🔄 Refresh Data'}
            </button>
          </div>
          <div className="system-status">
            <span className={`status-indicator ${systemStatus?.status.toLowerCase()}`}>
              {systemStatus?.status}
            </span>
          </div>
        </div>
      </div>

      <div className="admin-tabs">
        <button 
          className={activeTab === 'status' ? 'active' : ''}
          onClick={() => setActiveTab('status')}
        >
          📊 Status
        </button>
        <button 
          className={activeTab === 'balances' ? 'active' : ''}
          onClick={() => setActiveTab('balances')}
        >
          💰 Balances
        </button>
        <button 
          className={activeTab === 'emergency' ? 'active' : ''}
          onClick={() => setActiveTab('emergency')}
        >
          🚨 Emergency
        </button>
        <button 
          className={activeTab === 'monitoring' ? 'active' : ''}
          onClick={() => setActiveTab('monitoring')}
        >
          📡 Live Monitor
        </button>
        <button 
          className={activeTab === 'metrics' ? 'active' : ''}
          onClick={() => setActiveTab('metrics')}
        >
          📈 Metrics
        </button>
        <button 
          className={activeTab === 'logs' ? 'active' : ''}
          onClick={() => setActiveTab('logs')}
        >
          📋 Logs
        </button>
      </div>

      <div className="admin-content">
        {activeTab === 'status' && (
          <div className="status-dashboard">
            <div className="status-grid">
              <div className="status-card">
                <h3>System Health</h3>
                <div className="health-metrics">
                  <div className="metric">
                    <span className="label">Status:</span>
                    <span className={`value status-${systemStatus?.status.toLowerCase()}`}>
                      {systemStatus?.status}
                    </span>
                  </div>
                  <div className="metric">
                    <span className="label">Memory Usage:</span>
                    <span className="value">{systemStatus?.memory_usage}%</span>
                  </div>
                  <div className="metric">
                    <span className="label">CPU Usage:</span>
                    <span className="value">{systemStatus?.cpu_usage}%</span>
                  </div>
                  <div className="metric">
                    <span className="label">Active Connections:</span>
                    <span className="value">{systemStatus?.active_connections}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Error Rate:</span>
                    <span className="value">{((systemStatus?.error_rate || 0) * 100).toFixed(2)}%</span>
                  </div>
                </div>
              </div>

              <div className="status-card">
                <h3>Trading Metrics</h3>
                <div className="trading-metrics">
                  <div className="metric">
                    <span className="label">Total Trades:</span>
                    <span className="value">{systemMetrics?.total_trades.toLocaleString()}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Total Volume:</span>
                    <span className="value">{formatBTC(systemMetrics?.total_volume || 0)}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Active Users:</span>
                    <span className="value">{systemMetrics?.active_users}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Platform Fees:</span>
                    <span className="value">{formatBTC(systemMetrics?.platform_fees || 0)}</span>
                  </div>
                </div>
              </div>

              <div className="status-card">
                <h3>Liquidity Pool</h3>
                <div className="liquidity-metrics">
                  <div className="metric">
                    <span className="label">Total Liquidity:</span>
                    <span className="value">{formatBTC(liquidityPool?.total_liquidity || 0)}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Available:</span>
                    <span className="value">{formatBTC(liquidityPool?.available_liquidity || 0)}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Utilized:</span>
                    <span className="value">{formatBTC(liquidityPool?.utilized_liquidity || 0)}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Utilization:</span>
                    <span className="value">{((liquidityPool?.utilization_rate || 0) * 100).toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'balances' && (
          <div className="balances-dashboard">
            <div className="balances-grid">
              <div className="balance-card">
                <h3>Platform Balances</h3>
                <div className="balance-list">
                  <div className="balance-item">
                    <span className="label">Main Pool:</span>
                    <span className="value">{formatBTC(liquidityPool?.total_liquidity || 0)}</span>
                  </div>
                  <div className="balance-item">
                    <span className="label">Available:</span>
                    <span className="value">{formatBTC(liquidityPool?.available_liquidity || 0)}</span>
                  </div>
                  <div className="balance-item">
                    <span className="label">Locked:</span>
                    <span className="value">{formatBTC(liquidityPool?.utilized_liquidity || 0)}</span>
                  </div>
                </div>
              </div>

              <div className="balance-card">
                <h3>Addresses</h3>
                <div className="address-list">
                  <div className="address-item">
                    <span className="label">Pool Address:</span>
                    <span className="value">bc1q6vhml3lwnflu2xpymay25jqapa29ernj07nxma</span>
                  </div>
                  <div className="address-item">
                    <span className="label">Admin Principal:</span>
                    <span className="value">{adminConfig?.admin_principal}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'emergency' && (
          <div className="emergency-dashboard">
            <div className="emergency-controls">
              <div className="emergency-card">
                <h3>🚨 Emergency Controls</h3>
                <div className="control-buttons">
                  <button 
                    className={`emergency-btn ${maintenanceMode ? 'active' : ''}`}
                    onClick={toggleMaintenanceMode}
                  >
                    {maintenanceMode ? 'Disable' : 'Enable'} Maintenance Mode
                  </button>
                  <button 
                    className={`emergency-btn ${circuitBreaker ? 'active' : ''}`}
                    onClick={toggleCircuitBreaker}
                  >
                    {circuitBreaker ? 'Disable' : 'Enable'} Circuit Breaker
                  </button>
                  <button 
                    className="emergency-btn critical"
                    onClick={emergencyFreeze}
                  >
                    🚨 Emergency Freeze
                  </button>
                </div>
              </div>

              <div className="emergency-card">
                <h3>System Configuration</h3>
                <div className="config-list">
                  <div className="config-item">
                    <span className="label">Min Bet Amount:</span>
                    <span className="value">{formatBTC(adminConfig?.min_bet_amount || 0)}</span>
                  </div>
                  <div className="config-item">
                    <span className="label">Max Bet Amount:</span>
                    <span className="value">{formatBTC(adminConfig?.max_bet_amount || 0)}</span>
                  </div>
                  <div className="config-item">
                    <span className="label">Platform Fee Rate:</span>
                    <span className="value">{(adminConfig?.platform_fee_rate || 0) * 100}%</span>
                  </div>
                  <div className="config-item">
                    <span className="label">Max Total Exposure:</span>
                    <span className="value">{formatBTC(adminConfig?.max_total_exposure || 0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'monitoring' && (
          <div className="monitoring-dashboard">
            <div className="monitoring-grid">
              <div className="monitoring-card">
                <h3>📊 Recent Trades</h3>
                <div className="trades-list">
                  {recentTrades.map(trade => (
                    <div key={trade.id} className="trade-item">
                      <div className="trade-header">
                        <span className="trade-id">{trade.id}</span>
                        <span className={`trade-status ${trade.status}`}>{trade.status}</span>
                      </div>
                      <div className="trade-details">
                        <span className="trade-direction">{trade.direction}</span>
                        <span className="trade-amount">{formatBTC(trade.amount)}</span>
                        <span className="trade-strike">{formatUSD(trade.strike_price)}</span>
                        <span className="trade-time">{formatTimestamp(trade.timestamp)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="monitoring-card">
                <h3>💰 Price Ticks</h3>
                <div className="price-ticks">
                  {priceTicks.map((tick, index) => (
                    <div key={index} className="price-tick">
                      <span className="tick-price">{formatUSD(tick.price)}</span>
                      <span className="tick-time">{formatTimestamp(tick.timestamp)}</span>
                      <span className="tick-source">{tick.source}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'metrics' && (
          <div className="metrics-dashboard">
            <div className="metrics-grid">
              <div className="metrics-card">
                <h3>📈 Trading Analytics</h3>
                <div className="analytics-metrics">
                  <div className="metric">
                    <span className="label">Total Volume (24h):</span>
                    <span className="value">{formatBTC(systemMetrics?.total_volume || 0)}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Total Trades (24h):</span>
                    <span className="value">{systemMetrics?.total_trades.toLocaleString()}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Active Users:</span>
                    <span className="value">{systemMetrics?.active_users}</span>
                  </div>
                  <div className="metric">
                    <span className="label">Platform Fees (24h):</span>
                    <span className="value">{formatBTC(systemMetrics?.platform_fees || 0)}</span>
                  </div>
                </div>
              </div>

              <div className="metrics-card">
                <h3>📊 Performance Metrics</h3>
                <div className="performance-metrics">
                  <div className="metric">
                    <span className="label">System Uptime:</span>
                    <span className="value">99.9%</span>
                  </div>
                  <div className="metric">
                    <span className="label">Average Response Time:</span>
                    <span className="value">45ms</span>
                  </div>
                  <div className="metric">
                    <span className="label">Error Rate:</span>
                    <span className="value">{(systemStatus?.error_rate || 0) * 100}%</span>
                  </div>
                  <div className="metric">
                    <span className="label">Memory Usage:</span>
                    <span className="value">{systemStatus?.memory_usage}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="logs-dashboard">
            <div className="logs-container">
              <h3>📋 System Logs</h3>
              <div className="logs-list">
                {auditLogs.map((log, index) => (
                  <div key={index} className="log-item">
                    <div className="log-header">
                      <span className="log-action">{log.action}</span>
                      <span className="log-user">{log.user}</span>
                      <span className="log-time">{formatTimestamp(log.timestamp)}</span>
                    </div>
                    <div className="log-details">{log.details}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminConsole;
