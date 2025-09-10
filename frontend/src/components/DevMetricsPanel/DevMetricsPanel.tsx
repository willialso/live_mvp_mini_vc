import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Activity, Target } from 'lucide-react';

interface DevMetricsPanelProps {
  isVisible: boolean;
  onToggle: () => void;
}

interface Metrics {
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  total_volume: number;
  average_payout: number;
  current_volatility: number;
  win_rate: number;
  hit_rate: number;
  current_streak: number;
  max_streak: number;
}

export const DevMetricsPanel: React.FC<DevMetricsPanelProps> = ({
  isVisible,
  onToggle,
}) => {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Only show in development mode
  const isDevMode = process.env.NODE_ENV === 'development' || process.env.REACT_APP_PAPER_TRADING === 'true';

  useEffect(() => {
    if (isVisible && isDevMode) {
      fetchMetrics();
      const interval = setInterval(fetchMetrics, 2000); // Update every 2 seconds
      return () => {
        clearInterval(interval);
      };
    }
  }, [isVisible, isDevMode]);

  const fetchMetrics = async () => {
    try {
      setIsLoading(true);
      // This would call the backend canister
      // const response = await apiService.getMetrics();
      // setMetrics(response);
      
      // Mock data for development
      setMetrics({
        total_trades: 1250,
        winning_trades: 687,
        losing_trades: 563,
        total_volume: 8750.0,
        average_payout: 1.72,
        current_volatility: 0.047,
        win_rate: 0.549,
        hit_rate: 0.512,
        current_streak: 3,
        max_streak: 8,
      });
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isDevMode) {
    return null;
  }

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="fixed top-4 right-4 z-50 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors duration-200 shadow-lg"
      >
        {isVisible ? 'Hide' : 'Show'} Dev Metrics
      </button>

      {/* Metrics Panel */}
      {isVisible && (
        <div className="fixed top-16 right-4 z-40 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-4 max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-red-400" />
              <span>Dev Metrics</span>
            </h3>
            <div className="px-2 py-1 bg-red-600 text-white text-xs font-bold rounded">
              DEV MODE
            </div>
          </div>

          {isLoading ? (
            <div className="text-center text-slate-400">Loading metrics...</div>
          ) : metrics ? (
            <div className="space-y-4">
              {/* Trade Statistics */}
              <div className="bg-slate-800 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center space-x-1">
                  <Activity className="w-4 h-4" />
                  <span>Trade Statistics</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Trades:</span>
                    <span className="text-white font-medium">{metrics.total_trades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Winning:</span>
                    <span className="text-green-400 font-medium">{metrics.winning_trades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Losing:</span>
                    <span className="text-red-400 font-medium">{metrics.losing_trades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Volume:</span>
                    <span className="text-white font-medium">${metrics.total_volume.toFixed(0)}</span>
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="bg-slate-800 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center space-x-1">
                  <TrendingUp className="w-4 h-4" />
                  <span>Performance</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Win Rate:</span>
                    <span className="text-green-400 font-medium">{(metrics.win_rate * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Hit Rate:</span>
                    <span className="text-blue-400 font-medium">{(metrics.hit_rate * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Avg Payout:</span>
                    <span className="text-yellow-400 font-medium">{metrics.average_payout.toFixed(2)}x</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Volatility:</span>
                    <span className="text-purple-400 font-medium">{(metrics.current_volatility * 100).toFixed(2)}%</span>
                  </div>
                </div>
              </div>

              {/* Streak Information */}
              <div className="bg-slate-800 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center space-x-1">
                  <Target className="w-4 h-4" />
                  <span>Streaks</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Current:</span>
                    <span className={`font-medium ${metrics.current_streak > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {metrics.current_streak > 0 ? '+' : ''}{metrics.current_streak}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Max:</span>
                    <span className="text-white font-medium">{metrics.max_streak}</span>
                  </div>
                </div>
              </div>

              {/* Real-time Updates */}
              <div className="text-xs text-slate-400 text-center">
                Updates every 2s • Paper trading enabled
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-400">Failed to load metrics</div>
          )}
        </div>
      )}
    </>
  );
}; 