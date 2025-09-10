import React from 'react';
import { Activity } from 'lucide-react';

interface TradeSummaryProps {
  betAmount: number;
  premium: number;
  payout: number;
  odds: number;
  expiry: number;
  isConnected: boolean;
  isTradeValid: boolean;
  isTradeExecuted?: boolean;
}

export const TradeSummary: React.FC<TradeSummaryProps> = ({
  betAmount,
  premium,
  payout,
  odds,
  expiry,
  isConnected,
  isTradeValid,
  isTradeExecuted,
}) => {
  if (!isConnected || !isTradeValid) {
    return null;
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-slate-400 font-medium">Trade Details</div>
        {isTradeExecuted && (
          <div className="flex items-center space-x-2 text-xs text-yellow-400">
            <Activity className="w-3 h-3 animate-spin" />
            <span>Live Updates</span>
          </div>
        )}
      </div>
      
      <div className="space-y-3">
        {/* Premium/Fee */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-400">Premium/Fee:</span>
          <span className="text-sm text-white font-medium">7%</span>
        </div>
        
        {/* Potential Payout */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-400">Potential Payout:</span>
          <span className="text-lg font-bold text-green-400">${payout.toFixed(2)}</span>
        </div>
        
        {/* Effective Odds */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-400">Effective Odds:</span>
          <span className="text-sm text-white font-medium">{(odds * 100).toFixed(1)}%</span>
        </div>
        
        {/* Risk/Reward Summary */}
        <div className="pt-3 border-t border-slate-700">
          <div className="text-sm text-slate-300 mb-1">
            You risk <span className="text-white font-bold">${betAmount.toFixed(2)}</span> to win{' '}
            <span className="text-green-400 font-bold">${payout.toFixed(2)}</span>
          </div>
          <div className="text-sm text-slate-300">
            Expires in <span className="text-white font-bold">{expiry} seconds</span>
          </div>
        </div>
      </div>
    </div>
  );
}; 