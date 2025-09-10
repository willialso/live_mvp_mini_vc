import React from 'react';

interface LiquidityBarProps {
  liquidity: number;
  maxLiquidity: number;
}

export const LiquidityBar: React.FC<LiquidityBarProps> = ({
  liquidity,
  maxLiquidity,
}) => {
  const liquidityPercentage = Math.round((liquidity / maxLiquidity) * 100);
  
  return (
    <div className="liquidity-container">
      <div className="liquidity-label">Liquidity: {liquidityPercentage}%</div>
      <div className="liquidity-bar-outer">
        <div
          className="liquidity-bar-inner"
          style={{ width: `${liquidityPercentage}%` }}
        />
      </div>
    </div>
  );
};
