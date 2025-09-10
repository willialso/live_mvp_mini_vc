/**
 * API Configuration for Production/Development
 * Bitcoin Options Trading Platform
 */

// Production WebSocket API Configuration
const PRODUCTION_WEBSOCKET_API = process.env.REACT_APP_WEBSOCKET_API_URL || 'https://your-railway-app.railway.app';
const DEVELOPMENT_WEBSOCKET_API = 'http://localhost:3001';

// Determine environment
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.REACT_APP_ENV === 'production';

// Export configuration
export const API_CONFIG = {
  WEBSOCKET_API_BASE: IS_PRODUCTION ? PRODUCTION_WEBSOCKET_API : DEVELOPMENT_WEBSOCKET_API,
  WEBSOCKET_API_PRICE: IS_PRODUCTION 
    ? `${PRODUCTION_WEBSOCKET_API}/api/price`
    : `${DEVELOPMENT_WEBSOCKET_API}/api/price`,
  WEBSOCKET_API_HEALTH: IS_PRODUCTION 
    ? `${PRODUCTION_WEBSOCKET_API}/health`
    : `${DEVELOPMENT_WEBSOCKET_API}/health`,
  IS_PRODUCTION,
  ENVIRONMENT: IS_PRODUCTION ? 'production' : 'development'
};

// API Configuration logging removed for production


