import React from 'react';
import { IntegratedResult, ComparisonData, IntegrationConfig } from '../../services/monteCarloIntegration';
import './MonteCarloPanel.css';

interface MonteCarloPanelProps {
  isVisible: boolean;
  onToggle: () => void;
  mcConnected: boolean;
  mcIntegrationMode: 'Legacy' | 'MonteCarlo' | 'Hybrid' | 'Shadow';
  mcResult: IntegratedResult | null;
  mcComparisonHistory: ComparisonData[];
  onModeChange: (mode: 'Legacy' | 'MonteCarlo' | 'Hybrid' | 'Shadow') => void;
}

export const MonteCarloPanel: React.FC<MonteCarloPanelProps> = ({
  isVisible,
  onToggle,
  mcConnected,
  mcIntegrationMode,
  mcResult,
  mcComparisonHistory,
  onModeChange,
}) => {
  if (!isVisible) return null;

  const getModeColor = (mode: string) => {
    switch (mode) {
      case 'Legacy': return '#18B2FF';
      case 'MonteCarlo': return '#E9B935';
      case 'Hybrid': return '#32D74B';
      case 'Shadow': return '#FF6B6B';
      default: return '#18B2FF';
    }
  };

  const getModeDescription = (mode: string) => {
    switch (mode) {
      case 'Legacy': return 'Uses current formula-based calculations';
      case 'MonteCarlo': return 'Uses pure Monte Carlo simulation';
      case 'Hybrid': return 'Blends MC (70%) and Legacy (30%)';
      case 'Shadow': return 'Runs both, compares results';
      default: return '';
    }
  };

  return (
    <div className="monte-carlo-panel">
      <div className="panel-header">
        <h3>🎯 Monte Carlo Integration</h3>
        <button className="panel-toggle" onClick={onToggle}>
          ×
        </button>
      </div>

      <div className="panel-content">
        {/* Connection Status */}
        <div className="status-section">
          <div className={`status-indicator ${mcConnected ? 'connected' : 'disconnected'}`}>
            <span className="status-dot"></span>
            {mcConnected ? 'Connected' : 'Disconnected'}
          </div>
        </div>

        {/* Integration Mode Selector */}
        <div className="mode-section">
          <h4>Integration Mode</h4>
          <div className="mode-selector">
            {(['Legacy', 'MonteCarlo', 'Hybrid', 'Shadow'] as const).map((mode) => (
              <button
                key={mode}
                className={`mode-button ${mcIntegrationMode === mode ? 'active' : ''}`}
                onClick={() => onModeChange(mode)}
                style={{
                  borderColor: getModeColor(mode),
                  backgroundColor: mcIntegrationMode === mode ? getModeColor(mode) + '20' : 'transparent'
                }}
              >
                {mode}
              </button>
            ))}
          </div>
          <p className="mode-description">{getModeDescription(mcIntegrationMode)}</p>
        </div>

        {/* Current Result */}
        {mcResult && (
          <div className="result-section">
            <h4>Current Calculation</h4>
            <div className="result-grid">
              <div className="result-item">
                <span className="result-label">Final Odds:</span>
                <span className="result-value" style={{ color: getModeColor(mcIntegrationMode) }}>
                  {mcResult.final_odds.toFixed(1)}%
                </span>
              </div>
              <div className="result-item">
                <span className="result-label">Premium:</span>
                <span className="result-value">{mcResult.final_premium.toFixed(1)}%</span>
              </div>
              <div className="result-item">
                <span className="result-label">Payout:</span>
                <span className="result-value">${mcResult.final_payout.toFixed(2)}</span>
              </div>
              <div className="result-item">
                <span className="result-label">Confidence:</span>
                <span className="result-value">{(mcResult.confidence_score * 100).toFixed(0)}%</span>
              </div>
            </div>

            {/* Comparison Data */}
            {mcResult.legacy_result && mcResult.monte_carlo_result && (
              <div className="comparison-section">
                <h5>Comparison</h5>
                <div className="comparison-grid">
                  <div className="comparison-item">
                    <span className="comparison-label">Legacy Odds:</span>
                    <span className="comparison-value legacy">{mcResult.legacy_result.odds.toFixed(1)}%</span>
                  </div>
                  <div className="comparison-item">
                    <span className="comparison-label">MC Odds:</span>
                    <span className="comparison-value mc">{mcResult.monte_carlo_result.odds_percentage.toFixed(1)}%</span>
                  </div>
                  <div className="comparison-item">
                    <span className="comparison-label">Difference:</span>
                    <span className="comparison-value difference">
                      {Math.abs(mcResult.legacy_result.odds - mcResult.monte_carlo_result.odds_percentage).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Comparison History */}
        {mcComparisonHistory.length > 0 && (
          <div className="history-section">
            <h4>Comparison History ({mcComparisonHistory.length})</h4>
            <div className="history-stats">
              <div className="stat-item">
                <span className="stat-label">Avg Odds Diff:</span>
                <span className="stat-value">
                  {(mcComparisonHistory.reduce((sum, item) => sum + item.odds_difference, 0) / mcComparisonHistory.length).toFixed(1)}%
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Significant Differences:</span>
                <span className="stat-value">
                  {mcComparisonHistory.filter(item => item.odds_difference > 5).length}
                </span>
              </div>
            </div>
            
            <div className="history-list">
              {mcComparisonHistory.slice(-5).reverse().map((item, index) => (
                <div key={index} className="history-item">
                  <div className="history-odds">
                    <span className="legacy-odds">{item.legacy_odds.toFixed(1)}%</span>
                    <span className="arrow">→</span>
                    <span className="mc-odds">{item.mc_odds.toFixed(1)}%</span>
                  </div>
                  <div className="history-difference">
                    <span className={`difference-badge ${item.odds_difference > 5 ? 'significant' : 'normal'}`}>
                      {item.odds_difference.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info Section */}
        <div className="info-section">
          <h4>About Monte Carlo Integration</h4>
          <p>
            This panel shows the integration between traditional formula-based calculations 
            and advanced Monte Carlo simulations for more accurate odds and payouts.
          </p>
          <ul>
            <li><strong>Legacy:</strong> Current platform calculations</li>
            <li><strong>Monte Carlo:</strong> Advanced simulation-based approach</li>
            <li><strong>Hybrid:</strong> Best of both worlds</li>
            <li><strong>Shadow:</strong> Compare without affecting users</li>
          </ul>
        </div>
      </div>
    </div>
  );
};



