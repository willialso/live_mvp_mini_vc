import React from 'react';
import './TransferAuthPopup.css';

interface TransferAuthPopupProps {
  isOpen: boolean;
  amount: number;
  onApprove: () => void;
  onCancel: () => void;
}

const TransferAuthPopup: React.FC<TransferAuthPopupProps> = ({
  isOpen,
  amount,
  onApprove,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div className="auth-popup-overlay">
      <div className="auth-popup">
        <div className="auth-popup-header">
          <h3>Authorize Trading Session</h3>
        </div>
        
        <div className="auth-popup-content">
          <p>💰 Balance detected! Authorize <strong>{amount.toFixed(8)} BTC</strong> for trading session?</p>
          <p className="auth-popup-note">This authorizes the platform to execute trades on your behalf. No funds are moved until you place a trade.</p>
        </div>
        
        <div className="auth-popup-buttons">
          <button 
            className="auth-popup-cancel"
            onClick={() => {
              console.log('🔘 Cancel button clicked in popup');
              onCancel();
            }}
          >
            Cancel
          </button>
          <button 
            className="auth-popup-approve"
            onClick={() => {
              console.log('🔘 Approve button clicked in popup');
              onApprove();
            }}
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransferAuthPopup;
