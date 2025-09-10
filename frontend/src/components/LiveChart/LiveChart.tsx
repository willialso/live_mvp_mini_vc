import React, { forwardRef, useState, useEffect, useMemo, useCallback, useRef } from 'react';

interface LiveChartProps {
  currentPrice: number;
  selectedRange: number;
  tradeDirection: 'CALL' | 'PUT' | null;
  tradePhase: 'idle' | 'executing' | 'completed';
}

interface ChartPoint {
  x: number;
  y: number;
  timestamp: number;
}

export const LiveChart = forwardRef<HTMLDivElement, LiveChartProps>(({
  currentPrice,
  selectedRange,
  tradeDirection,
  tradePhase
}, ref) => {
  // Component rendering - debug removed for production

  // State for chart dimensions and readiness
  const [chartDimensions, setChartDimensions] = useState<{ width: number; height: number }>({ width: 375, height: 300 }); // CHART IMPROVEMENTS: Increased height for X-axis labels visibility
  const [isChartReady, setIsChartReady] = useState(false);
  const [priceHistory, setPriceHistory] = useState<ChartPoint[]>([]);
  
  // State for freezing strike price when trade starts
  const [frozenStrikePrice, setFrozenStrikePrice] = useState<number | null>(null);
  
  // State for freezing entry price when trade starts
  const [frozenEntryPrice, setFrozenEntryPrice] = useState<number | null>(null);
  
  // Tooltip state - removed unused variables
  
  // Refs for ResizeObserver
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  // CHART IMPROVEMENTS: Format price labels with "k" suffix
  const formatPriceLabel = useCallback((price: number): string => {
    if (price >= 1000) {
      return `${(price / 1000).toFixed(1)}k`;
    }
    return price.toFixed(0);
  }, []);

  // Update price history when price changes - ALWAYS KEEP 5 POINTS for 5 X-axis timestamps
  useEffect(() => {
    if (currentPrice > 0) {
      setPriceHistory(prev => {
        const newPoint: ChartPoint = { x: Date.now(), y: currentPrice, timestamp: Date.now() };
        const updated = [...prev, newPoint];
        return updated.slice(-5); // ALWAYS keep last 5 points for 5 X-axis timestamps
      });
    }
  }, [currentPrice]);

  // Latest price calculation removed - unused

  // Calculate Y-axis range - DYNAMIC UPDATES with each price change
  const { adjustedMin, adjustedMax } = useMemo(() => {
    // Use priceHistory for dynamic Y-axis bounds
    if (priceHistory.length === 0) {
      const baseMin = currentPrice - 5;
      const baseMax = currentPrice + 5;
      return { adjustedMin: baseMin, adjustedMax: baseMax };
    }

    // Calculate min/max from actual price history
    const minPrice = Math.min(...priceHistory.map(p => p.y));
    const maxPrice = Math.max(...priceHistory.map(p => p.y));
    
    // Add buffer around the actual price range - INCREASED for better visibility
    const buffer = 20; // INCREASED from 5 to 20 for more visible strike line movement
    const finalMin = minPrice - buffer;
    const finalMax = maxPrice + buffer;

    return { adjustedMin: finalMin, adjustedMax: finalMax };
  }, [currentPrice, priceHistory]); // Update with price history changes

  // Chart area with dynamic padding - ONLY CALCULATE WHEN READY
  const chartArea = useMemo(() => {
    // Don't calculate if chart isn't ready or dimensions are invalid
    if (!isChartReady || chartDimensions.width === 0 || chartDimensions.height === 0) {
      return { left: 0, top: 0, width: 0, height: 0 };
    }
    
    const padding = Math.max(chartDimensions.width * 0.01, 4); // Most aggressive: 1% padding, minimum 4px for maximum Y-axis space
    
    const result = {
      left: padding,
      top: padding,
      width: chartDimensions.width - (padding * 2),
      height: chartDimensions.height - (padding * 2)
    };
    
    return result;
  }, [isChartReady, chartDimensions]); // Depend on chart readiness and dimensions

  // Convert index to X coordinate - 5 points across chart width
  const indexToX = useCallback((index: number): number => {
    return chartArea.left + (index / 4) * chartArea.width; // 5 points (0,1,2,3,4)
  }, [chartArea]);

  // Convert price to Y coordinate - DYNAMIC updates with each price change
  const priceToY = useCallback((price: number): number => {
    const range = adjustedMax - adjustedMin;
    if (range === 0) return chartArea.height / 2 + chartArea.top;
    
    // Ensure price stays within bounds
    const clampedPrice = Math.max(adjustedMin, Math.min(adjustedMax, price));
    
    // Calculate Y position (0 = top, 1 = bottom)
    const percentage = (adjustedMax - clampedPrice) / range;
    
    // Ensure Y stays within chart bounds - CRITICAL: NEVER touch X-axis labels
    const y = chartArea.top + (percentage * chartArea.height);
    // CRITICAL: Price line must NEVER go below X-axis timestamps
    // X-axis timestamps are at chartArea.height - 5, so keep price line above with 15px buffer
    const clampedY = Math.max(chartArea.top + 20, Math.min(chartArea.height - 20, y)); // 20px buffer from top, 15px above X-axis timestamps

    // Price to Y coordinate calculation - debug removed for production
    
    return clampedY;
  }, [chartArea, adjustedMin, adjustedMax]); // Update with Y-axis range changes

  // Strike line position - FREEZES at strike price when trade starts, NEVER touches X-axis labels
  const strikeY = useMemo(() => {
    if (selectedRange <= 0) return null; // No strike line when nothing selected
    
    let strikePrice: number;
    
    if (frozenStrikePrice) {
      // Trade active - use FROZEN strike price (NEVER changes)
      strikePrice = frozenStrikePrice;
    } else {
      // Before trade - use current price for dynamic movement
      const strikeOffset = tradeDirection === 'CALL' ? selectedRange : -selectedRange;
      strikePrice = currentPrice + strikeOffset;
    }
    
    const y = priceToY(strikePrice);
    
    // CRITICAL: Ensure strike line NEVER goes below X-axis timestamps
    // X-axis timestamps are at chartArea.height - 5, so keep strike line above with 15px buffer
    const maxY = chartArea.height - 20; // 15px above X-axis timestamps
    const safeY = Math.min(y, maxY);
    
    // Strike line position calculation - debug removed for production
    
    return safeY;
  }, [frozenStrikePrice, currentPrice, selectedRange, tradeDirection, priceToY, chartArea.height]);

  // Price line path - DYNAMIC with current price at end
  const priceLinePath = useMemo(() => {
    if (priceHistory.length === 0 || chartArea.width === 0) return '';
    
    // Create dynamic points with current price at the end
    const dynamicPoints = [...priceHistory];
    if (dynamicPoints.length > 0) {
      // Update the last point with current price for real-time movement
      dynamicPoints[dynamicPoints.length - 1] = { 
        ...dynamicPoints[dynamicPoints.length - 1], 
        y: currentPrice 
      };
    }
    
    if (dynamicPoints.length < 2) return '';
    
    const points = dynamicPoints.map((point, index) => {
      const x = indexToX(index);
      const y = priceToY(point.y);
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    
    return points;
  }, [priceHistory, indexToX, priceToY, chartArea, currentPrice]);

  // Y-axis elements - REMOVED (unused duplicate)

  // In-the-money calculation removed - unused
  
  // FREEZE strike price and entry price ONLY when trade is actually executing
  useEffect(() => {
    if (tradePhase === 'executing' && !frozenStrikePrice) {
      // Trade just started - freeze the strike price and entry price at current position
      const strikeOffset = tradeDirection === 'CALL' ? selectedRange : -selectedRange;
      const strikePrice = currentPrice + strikeOffset;
      setFrozenStrikePrice(strikePrice);
      setFrozenEntryPrice(currentPrice); // Freeze entry price at current BTC price
      // Strike price and entry price frozen for trade execution
    } else if (tradePhase === 'idle' && frozenStrikePrice) {
      // Trade completed - unfreeze for next trade
      setFrozenStrikePrice(null);
      setFrozenEntryPrice(null); // Unfreeze entry price
      // Trade completed, strike price and entry price unfrozen for next trade
    }
  }, [tradePhase, frozenStrikePrice, tradeDirection, selectedRange, currentPrice]);
  
  // Reset frozen strike price and entry price when trade parameters change
  useEffect(() => {
    setFrozenStrikePrice(null);
    setFrozenEntryPrice(null); // Reset entry price when parameters change
    // Trade parameters changed, strike price and entry price reset
  }, [selectedRange, tradeDirection]);

  // Setup ResizeObserver for live responsive sizing
  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    // Initial size setup - IMMEDIATE
    const rect = containerRef.current.getBoundingClientRect();
    
    if (rect.width > 0 && rect.height > 0) {
      setChartDimensions({ width: rect.width, height: rect.height });
      setIsChartReady(true);
    }

    // Create ResizeObserver for live responsive sizing
    resizeObserverRef.current = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setChartDimensions({ width, height });
          setIsChartReady(true);
        }
      }
    });

    // Start observing
    resizeObserverRef.current.observe(containerRef.current);

    // Fallback: Set ready state after a short delay if ResizeObserver doesn't fire
    const fallbackTimer = setTimeout(() => {
      const fallbackRect = containerRef.current?.getBoundingClientRect();
      if (fallbackRect && fallbackRect.width > 0) {
        setChartDimensions({ width: fallbackRect.width, height: fallbackRect.height });
        setIsChartReady(true);
      }
    }, 100);

    // AGGRESSIVE FALLBACK: Force chart to load after 500ms
    const forceLoadTimer = setTimeout(() => {
      setChartDimensions({ width: 375, height: 220 }); // Match container height (220px)
      setIsChartReady(true);
    }, 500);

    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
      clearTimeout(fallbackTimer);
      clearTimeout(forceLoadTimer);
    };
  }, []); // No dependencies - run only once on mount

  // Don't render until chart is ready
  if (!isChartReady || chartArea.width === 0) {
    return (
      <div ref={containerRef} className="chart-container" style={{ /* background: "radial-gradient(ellipse at top, #1a2236 60%, #090c1c 100%)" REMOVED - was causing dark blue layering issues on mobile */ boxShadow: "0 8px 32px 0 #13234780, 0 1.5px 12px #23296a50 inset", borderRadius: "12px", padding: "20px", position: "relative", overflow: "hidden" }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100%',
          color: '#FFFFFF',
          fontSize: '14px'
        }}>
          Loading chart... (Ready: {isChartReady ? 'Yes' : 'No'}, Width: {chartArea.width})
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="chart-container" style={{ 
      /* background: "linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.9) 25%, rgba(51, 65, 85, 0.85) 50%, rgba(30, 41, 59, 0.9) 75%, rgba(15, 23, 42, 0.95) 100%)" REMOVED - was causing dark blue layering issues on mobile */
      backdropFilter: "blur(12px)",
      borderRadius: "12px", 
      padding: "8px", 
      position: "relative", 
      overflow: "hidden",
      boxShadow: "inset 0 2px 8px rgba(0, 0, 0, 0.4), 0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.1)",
      border: "1px solid rgba(255, 255, 255, 0.1)"
    }}>
      <svg 
        width="100%" 
        height={chartDimensions.height} 
        viewBox={`0 0 ${chartArea.width + 24} ${chartArea.height}`} // Include space for Y-axis labels
        style={{ display: 'block' }}
      >
        {/* Y-Axis Line - REMOVED (unused duplicate) */}
        
        {/* Clean Grid Lines - Professional Subtle Design - REDUCED NOISE */}
        {Array.from({ length: 2 }, (_, i) => {
          const y = chartArea.top + (i + 1) * (chartArea.height / 3);
          return (
            <line
              key={`grid-line-${i}`}
              x1={chartArea.left}
              y1={y}
              x2={chartArea.left + chartArea.width}
              y2={y}
              stroke="#22334a"
              strokeWidth="1"
              opacity="0.4"
            />
          );
        })}

        {/* X-axis time labels - 5 TICKS, HH:MM:SS FORMAT, VISIBLE ABOVE CHART */}
        {Array.from({ length: 5 }, (_, i) => {
          const timeOffset = (4 - i) * 1000; // 4 seconds ago to now (5 points)
          const time = new Date(Date.now() - timeOffset);
          const timeString = time.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });

          return (
            <text
              key={`x-label-${i}`}
              x={indexToX(i)}
              y={chartArea.height - 15} // CHART IMPROVEMENTS: Moved up to ensure full visibility
              fontSize="0.46em" // Slightly larger for HH:MM:SS format
              fontWeight="500"
              fill="#8BA3C7"
              opacity="0.9"
              textAnchor="middle"
            >
              {timeString}
            </text>
          );
        })}

        {/* Strike Line - SOLID when trade starts (Entry), DASHED before trade (Strike), NEVER below X-axis */}
        {strikeY && (
          <>
            <line
              x1={chartArea.left}
              y1={strikeY}
              x2={chartArea.left + chartArea.width}
              y2={strikeY}
              stroke={tradeDirection === 'CALL' ? '#10B981' : '#EF4444'} // Muted green for CALL, muted red for PUT
              strokeWidth="2"
              strokeDasharray="6 5" // Always dashed for consistency
              style={{ filter: `drop-shadow(0 0 7px ${tradeDirection === 'CALL' ? '#10B981' : '#EF4444'})` }}
              className="strike-line"
            />
            
            {/* Strike Label - Always "Strike", Positioned Above Line - Moved Further Right to Avoid Y-Axis Labels */}
            <text
              x={chartArea.left + 60}
              y={strikeY - 15}
              fontSize="0.7em"
              fill={tradeDirection === 'CALL' ? '#059669' : '#DC2626'}
              textAnchor="start"
              dominantBaseline="middle"
              style={{ 
                filter: `drop-shadow(0 0 3px ${tradeDirection === 'CALL' ? '#10B981' : '#EF4444'})` 
              }}
            >
              Strike
            </text>
            
            {/* Entry Line - Violet line at frozen entry price when trade starts */}
            {frozenEntryPrice && (
              <>
                <line
                  x1={chartArea.left}
                  y1={priceToY(frozenEntryPrice)}
                  x2={chartArea.left + chartArea.width}
                  y2={priceToY(frozenEntryPrice)}
                  stroke="#8B5CF6"
                  strokeWidth="2"
                  opacity="0.8"
                  style={{ filter: "drop-shadow(0 0 5px #8B5CF6)" }}
                />
                <text
                  x={chartArea.left + 60}
                  y={priceToY(frozenEntryPrice) - 15}
                  fontSize="0.7em"
                  fill="#7C3AED"
                  textAnchor="start"
                  dominantBaseline="middle"
                  style={{ filter: "drop-shadow(0 0 3px #8B5CF6)" }}
                >
                  Entry
                </text>
              </>
            )}
          </>
        )}

        {/* Price Line - GOLD COLOR with BTC tooltip on far right */}
        {priceLinePath && (
          <>
            <path
              d={priceLinePath}
              stroke="#FFD700"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              filter="drop-shadow(0 0 12px #FFD700) drop-shadow(0 0 24px rgba(255, 215, 0, 0.3)) drop-shadow(0 0 36px rgba(255, 215, 0, 0.1))"
            />
            
            {/* BTC Label - REMOVED for cleaner interface */}
          </>
        )}

        {/* Y-axis line - LEFT SIDE - Clean Professional Design */}
        <line
          x1={chartArea.left}
          y1={chartArea.top}
          x2={chartArea.left}
          y2={chartArea.top + chartArea.height}
          stroke="#475569"
          strokeWidth="1"
          opacity="0.3"
        />
        
        {/* Y-Axis Price Labels - LEFT SIDE - Top, Middle, Bottom - DYNAMIC UPDATES with Current BTC Price (k Format) */}
        <text
          x={chartArea.left + 5}
          y={chartArea.top + 15}
          fontSize="0.5em"
          fontWeight="500"
          fill="#8BA3C7"
          opacity="0.9"
          textAnchor="start"
        >
          ${formatPriceLabel(currentPrice + 20)}
        </text>
        
        <text
          x={chartArea.left + 5}
          y={chartArea.top + (chartArea.height / 2)}
          fontSize="0.5em"
          fontWeight="500"
          fill="#8BA3C7"
          opacity="0.9"
          textAnchor="start"
        >
          ${formatPriceLabel(currentPrice)}
        </text>
        
        <text
          x={chartArea.left + 5}
          y={chartArea.top + chartArea.height - 35}
          fontSize="0.5em"
          fontWeight="500"
          fill="#8BA3C7"
          opacity="0.9"
          textAnchor="start"
        >
          ${formatPriceLabel(currentPrice - 20)}
        </text>

        {/* Strike Badge Label - REMOVED - no text above strike line */}

        {/* Tooltips removed - unused functionality */}

        {/* Strike tooltip removed - not needed */}
      </svg>
    </div>
  );
});