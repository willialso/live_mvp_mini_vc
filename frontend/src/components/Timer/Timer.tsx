import React from 'react';

interface TimerProps {
  timeRemaining: number;
  isTradeExecuted: boolean;
  expiryTime: number;
}

export const Timer: React.FC<TimerProps> = ({
  timeRemaining,
  isTradeExecuted,
  expiryTime,
}) => {
  // Debug logging
  console.log('Timer props:', { expiryTime, isTradeExecuted, timeRemaining });

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6 mb-6">
      <div className="text-center">
        <div className="text-sm text-slate-400 mb-2 font-medium">Time Remaining</div>
        <div className={`text-4xl font-bold mb-2 ${
          isTradeExecuted ? 'text-white' : 'text-slate-500'
        }`}>
          {isTradeExecuted ? `${timeRemaining}s` : '00:00'}
        </div>
        
        {/* Circular Progress Bar */}
        <div className="relative w-16 h-16 mx-auto">
          <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
            <path
              className="text-slate-700"
              stroke="currentColor"
              strokeWidth="3"
              fill="none"
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className={`transition-all duration-1000 ease-linear ${
                isTradeExecuted ? 'text-yellow-400' : 'text-slate-600'
              }`}
              stroke="currentColor"
              strokeWidth="3"
              fill="none"
              strokeDasharray={`${isTradeExecuted ? (timeRemaining / expiryTime) * 100 : 0}, 100`}
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}; 