import React, { useState, useEffect } from 'react';
import './OnboardingPopup.css';

const OnboardingPopup: React.FC = () => {
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Check if user has seen onboarding
    const hasSeenOnboarding = localStorage.getItem('atticus-seen-onboarding');
    if (!hasSeenOnboarding) {
      setShowPopup(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('atticus-seen-onboarding', 'true');
    setShowPopup(false);
  };

  if (!showPopup) {
    return null;
  }

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal">
        {/* Close button */}
        <button className="onboarding-close" onClick={handleDismiss}>
          ×
        </button>

        {/* Title */}
        <h2 className="onboarding-title">How to Place a Trade</h2>

        {/* Steps */}
        <div className="onboarding-steps">
          <div className="step">
            <span className="step-number">1.</span>
            <span className="step-text">Pick Direction: CALL (up) or PUT (down).</span>
          </div>
          
          <div className="step">
            <span className="step-number">2.</span>
            <span className="step-text">Set Expiry: Choose how long the trade lasts.</span>
          </div>
          
          <div className="step">
            <span className="step-number">3.</span>
            <span className="step-text">Select Range: Set how far the price must move.</span>
          </div>
          
          <div className="step">
            <span className="step-number">4.</span>
            <span className="step-text">Enter Amount: Choose your risk.</span>
          </div>
          
          <div className="step">
            <span className="step-number">5.</span>
            <span className="step-text">Place Trade: When ready, hit Place Trade.</span>
          </div>
        </div>

        {/* Special note */}
        <p className="onboarding-note">
          BTC must finish past the dashed line to win.
        </p>

        {/* Dismiss button */}
        <button className="onboarding-button" onClick={handleDismiss}>
          Got it
        </button>
      </div>
    </div>
  );
};

export default OnboardingPopup;


import './OnboardingPopup.css';

const OnboardingPopup: React.FC = () => {
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Check if user has seen onboarding
    const hasSeenOnboarding = localStorage.getItem('atticus-seen-onboarding');
    if (!hasSeenOnboarding) {
      setShowPopup(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('atticus-seen-onboarding', 'true');
    setShowPopup(false);
  };

  if (!showPopup) {
    return null;
  }

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal">
        {/* Close button */}
        <button className="onboarding-close" onClick={handleDismiss}>
          ×
        </button>

        {/* Title */}
        <h2 className="onboarding-title">How to Place a Trade</h2>

        {/* Steps */}
        <div className="onboarding-steps">
          <div className="step">
            <span className="step-number">1.</span>
            <span className="step-text">Pick Direction: CALL (up) or PUT (down).</span>
          </div>
          
          <div className="step">
            <span className="step-number">2.</span>
            <span className="step-text">Set Expiry: Choose how long the trade lasts.</span>
          </div>
          
          <div className="step">
            <span className="step-number">3.</span>
            <span className="step-text">Select Range: Set how far the price must move.</span>
          </div>
          
          <div className="step">
            <span className="step-number">4.</span>
            <span className="step-text">Enter Amount: Choose your risk.</span>
          </div>
          
          <div className="step">
            <span className="step-number">5.</span>
            <span className="step-text">Place Trade: When ready, hit Place Trade.</span>
          </div>
        </div>

        {/* Special note */}
        <p className="onboarding-note">
          BTC must finish past the dashed line to win.
        </p>

        {/* Dismiss button */}
        <button className="onboarding-button" onClick={handleDismiss}>
          Got it
        </button>
      </div>
    </div>
  );
};

export default OnboardingPopup;

