import React, { useState, useEffect } from 'react';
import { Tooltip } from '../Tooltip/Tooltip';
import './TrendIndicator.css';

interface TrendIndicatorProps {
  currentPrice: number;
}

type TrendDirection = 'up' | 'down' | 'neutral';

export const TrendIndicator: React.FC<TrendIndicatorProps> = ({ currentPrice }) => {
  const [trends, setTrends] = useState<TrendDirection[]>([]);
  const [previousPrice, setPreviousPrice] = useState<number>(0);
  const [lastUpdateTime, setLastUpdateTime] = useState<number>(0);

  useEffect(() => {
    const now = Date.now();
    
    // Only update every 1000ms (1 second) from canister calls
    if (now - lastUpdateTime < 1000) {
      return;
    }

    if (previousPrice === 0) {
      // First price, set baseline
      setPreviousPrice(currentPrice);
      setLastUpdateTime(now);
      return;
    }

    // Determine trend direction
    let direction: TrendDirection;
    if (currentPrice > previousPrice) {
      direction = 'up';
    } else if (currentPrice < previousPrice) {
      direction = 'down';
    } else {
      direction = 'neutral';
    }

    // Update trends array (keep last 4)
    setTrends(prev => {
      const newTrends = [...prev, direction];
      return newTrends.slice(-4); // Keep only last 4
    });

    setPreviousPrice(currentPrice);
    setLastUpdateTime(now);
  }, [currentPrice, previousPrice, lastUpdateTime]);

  const getTrendIcon = (trend: TrendDirection): string => {
    switch (trend) {
      case 'up':
        return '↑';
      case 'down':
        return '↓';
      case 'neutral':
        return '−';
      default:
        return '−';
    }
  };

  const getTrendColor = (trend: TrendDirection): string => {
    switch (trend) {
      case 'up':
        return '#10B981'; // Green
      case 'down':
        return '#EF4444'; // Red
      case 'neutral':
        return '#6B7280'; // Gray
      default:
        return '#6B7280';
    }
  };

  return (
    <div className="trend-indicator">
      <div className="trend-label-row">
        <span className="trend-label">Trend</span>
        <Tooltip content="Shows last 4 price movements relative to previous tick" direction="right">
          <span className="trend-tooltip">?</span>
        </Tooltip>
      </div>
      <div className="trend-arrows">
        {trends.map((trend, index) => (
          <span
            key={index}
            className="trend-arrow"
            style={{ color: getTrendColor(trend) }}
          >
            {getTrendIcon(trend)}
          </span>
        ))}
        {/* Fill empty slots with placeholders */}
        {Array.from({ length: 4 - trends.length }).map((_, index) => (
          <span
            key={`empty-${index}`}
            className="trend-arrow trend-arrow-empty"
          >
            NC
          </span>
        ))}
      </div>
    </div>
  );
};
