import React from 'react';
import { TrendingUp, History, HelpCircle } from 'lucide-react';

interface FooterProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'trade', label: 'Trade', icon: TrendingUp },
    { id: 'history', label: 'History', icon: History },
    { id: 'help', label: 'Help', icon: HelpCircle },
  ];

  return (
    <footer className="footer">
      <div className="footer-tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`footer-tab ${isActive ? 'active' : ''}`}
            >
              <Icon className="footer-tab-icon" />
              <span className="footer-tab-label">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </footer>
  );
}; 