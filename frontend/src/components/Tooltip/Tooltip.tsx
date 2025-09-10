import React, { useState, useEffect, useRef } from 'react';
import { Info } from 'lucide-react';

interface TooltipProps {
  content: string;
  children?: React.ReactNode;
  direction?: 'left' | 'right';
  type?: 'option' | 'payout'; // New prop to determine tooltip type
}

// Global tooltip state management
let activeTooltipId: string | null = null;
const tooltipInstances = new Set<string>();

export const Tooltip: React.FC<TooltipProps> = ({ content, children, direction = 'left', type = 'option' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipId = React.useMemo(() => `tooltip-${Math.random().toString(36).substr(2, 9)}`, []);

  useEffect(() => {
    tooltipInstances.add(tooltipId);
    
    const handleClickOutside = (event: MouseEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
        setIsVisible(false);
        activeTooltipId = null;
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
        setIsVisible(false);
        activeTooltipId = null;
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleTouchStart);

    return () => {
      tooltipInstances.delete(tooltipId);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleTouchStart);
    };
  }, [tooltipId]);

  const handleTooltipToggle = () => {
    if (isVisible) {
      setIsVisible(false);
      activeTooltipId = null;
    } else {
      // Close any other open tooltip
      if (activeTooltipId && activeTooltipId !== tooltipId) {
        // This will trigger a re-render in other tooltip instances
        const event = new CustomEvent('tooltipClosed', { detail: { closedId: activeTooltipId } });
        document.dispatchEvent(event);
      }
      setIsVisible(true);
      activeTooltipId = tooltipId;
    }
  };

  useEffect(() => {
    const handleTooltipClosed = (event: CustomEvent) => {
      if (event.detail.closedId === tooltipId) {
        setIsVisible(false);
      }
    };

    document.addEventListener('tooltipClosed', handleTooltipClosed as EventListener);
    return () => {
      document.removeEventListener('tooltipClosed', handleTooltipClosed as EventListener);
    };
  }, [tooltipId]);

  return (
    <div className="tooltip-container" ref={tooltipRef}>
      <button
        className="tooltip-trigger"
        onClick={handleTooltipToggle}
        onBlur={() => setTimeout(() => {
          setIsVisible(false);
          if (activeTooltipId === tooltipId) {
            activeTooltipId = null;
          }
        }, 100)}
      >
        <Info className="w-4 h-4 text-blue-400 hover:text-blue-300" />
      </button>
      
      {isVisible && (
        <div className={`${type === 'option' ? 'option-tooltip-popup' : 'payout-tooltip-popup'} tooltip-${direction}`}>
          <div className="tooltip-content">
            {content}
          </div>
        </div>
      )}
    </div>
  );
};
