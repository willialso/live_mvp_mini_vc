// Feature flags for safe deployment and testing
export const FEATURES = {
  // Internet Identity integration
  INTERNET_IDENTITY: process.env.REACT_APP_ENABLE_II === 'true' || false,
  
  // Live trading functionality
  LIVE_TRADING: process.env.REACT_APP_ENABLE_LIVE === 'true' || false,
  
  // Wallet integration
  WALLET_INTEGRATION: process.env.REACT_APP_ENABLE_WALLET === 'true' || false,
  
  // Demo mode - always enabled as fallback
  DEMO_MODE: true,
  
  // Development mode
  IS_DEVELOPMENT: process.env.NODE_ENV === 'development',
  
  // Production mode
  IS_PRODUCTION: process.env.NODE_ENV === 'production'
};

// Helper function to check if a feature is enabled
export const isFeatureEnabled = (feature: keyof typeof FEATURES): boolean => {
  return FEATURES[feature];
};

// Helper function to get current environment
export const getEnvironment = (): 'development' | 'production' => {
  return process.env.NODE_ENV as 'development' | 'production';
};
