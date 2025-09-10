/**
 * CENTRALIZED CANISTER CONFIGURATION
 * Single source of truth for all canister IDs
 * 
 * Security: Environment-based configuration for different networks
 * Maintainability: All canister IDs in one place
 * Scalability: Easy to add new canisters
 */

// Environment detection
const isDevelopment = process.env.NODE_ENV === 'development';
const isLocal = process.env.REACT_APP_DFX_NETWORK === 'local';

// LIVE PLATFORM: Use mainnet canisters for live platform testing
const forceMainnetBackend = true;

// Network configuration
export const NETWORK_CONFIG = {
  isDevelopment,
  isLocal,
  // LIVE PLATFORM: Use mainnet for live platform testing
  icHost: forceMainnetBackend ? 'https://ic0.app' : (isLocal ? 'http://127.0.0.1:8000' : 'https://ic0.app'),
} as const;

// Canister IDs for different networks
const CANISTER_IDS = {
  // Production (IC Mainnet) - ACTUAL DEPLOYED CANISTERS
  production: {
    PRICE_FEED: 'zazbf-haaaa-aaaag-auf5a-cai',      // ✅ ACTUAL MAINNET
    OPTIONS_CORE: 'b6mpe-uaaaa-aaaah-ari5q-cai',    // ✅ ACTUAL MAINNET
    LIQUIDITY_POOL: 'zhyhr-kyaaa-aaaag-auf5q-cai',  // ✅ ACTUAL MAINNET
    ADMIN: 'bznjq-zyaaa-aaaah-ari5a-cai',           // ✅ ACTUAL MAINNET
    FRONTEND: 'zo3mn-4qaaa-aaaag-auf4a-cai',        // ✅ ACTUAL MAINNET
    // NEW FUND SEPARATION CANISTERS - ✅ DEPLOYED TO MAINNET
    USER_WALLET: 'oitvv-qyaaa-aaaag-augbq-cai',     // ✅ DEPLOYED TO MAINNET
    PLATFORM_TREASURY: 'o5uey-rqaaa-aaaag-augca-cai', // ✅ DEPLOYED TO MAINNET
    // Note: These canisters are not yet deployed - will be added when needed
    MONTE_CARLO: 'iqenv-saaaa-aaaaj-a2f6a-cai',
    PAYOUT_ENGINE: 'j2lpp-qqaaa-aaaaj-a2fza-cai',
    RISK_MANAGEMENT: 'jpm6c-ryaaa-aaaaj-a2f2q-cai',
    CKBTC_INTEGRATION: 'ilbrq-iyaaa-aaaaj-a2f4q-cai',
  },
  
  // Local development
  local: {
    PRICE_FEED: 'a4tbr-q4aaa-aaaaa-qaafq-cai',
    OPTIONS_CORE: 'asrmz-lmaaa-aaaaa-qaaeq-cai',
    LIQUIDITY_POOL: 'bw4dl-smaaa-aaaaa-qaacq-cai',
    ADMIN: 'bznjq-zyaaa-aaaah-ari5a-cai',           // Use mainnet admin for local too
    FRONTEND: 'zo3mn-4qaaa-aaaag-auf4a-cai',        // Use mainnet frontend for local too
    // NEW FUND SEPARATION CANISTERS - Local development
    USER_WALLET: 'uxrrr-q7777-77774-qaaaq-cai',     // ✅ LOCAL DEPLOYED
    PLATFORM_TREASURY: 'u6s2n-gx777-77774-qaaba-cai', // ✅ LOCAL DEPLOYED
    MONTE_CARLO: 'by6od-j4aaa-aaaaa-qaadq-cai',
    PAYOUT_ENGINE: 'a3shf-5eaaa-aaaaa-qaafa-cai',
    RISK_MANAGEMENT: 'ajuq4-ruaaa-aaaaa-qaaga-cai',
    CKBTC_INTEGRATION: 'be2us-64aaa-aaaaa-qaabq-cai',
  }
} as const;

// Get current network canister IDs
const getCurrentNetworkIds = () => {
  // FORCE MAINNET BACKEND: Always use mainnet canisters for backend
  if (forceMainnetBackend) {
    return CANISTER_IDS.production;
  }
  
  if (isLocal) {
    return CANISTER_IDS.local;
  }
  return CANISTER_IDS.production;
};

// Export the active canister configuration
export const CANISTER_CONFIG = getCurrentNetworkIds();

// Individual canister ID exports (for backward compatibility)
export const PRICE_FEED_CANISTER_ID = CANISTER_CONFIG.PRICE_FEED;
export const OPTIONS_CORE_CANISTER_ID = CANISTER_CONFIG.OPTIONS_CORE;
export const LIQUIDITY_POOL_CANISTER_ID = CANISTER_CONFIG.LIQUIDITY_POOL;
export const ADMIN_CANISTER_ID = CANISTER_CONFIG.ADMIN;
export const FRONTEND_CANISTER_ID = CANISTER_CONFIG.FRONTEND;
// NEW FUND SEPARATION CANISTERS
export const USER_WALLET_CANISTER_ID = CANISTER_CONFIG.USER_WALLET;
export const PLATFORM_TREASURY_CANISTER_ID = CANISTER_CONFIG.PLATFORM_TREASURY;
export const MONTE_CARLO_CANISTER_ID = CANISTER_CONFIG.MONTE_CARLO;
export const PAYOUT_ENGINE_CANISTER_ID = CANISTER_CONFIG.PAYOUT_ENGINE;
export const RISK_MANAGEMENT_CANISTER_ID = CANISTER_CONFIG.RISK_MANAGEMENT;
export const CKBTC_INTEGRATION_CANISTER_ID = CANISTER_CONFIG.CKBTC_INTEGRATION;

// Validation function
export const validateCanisterConfig = (): boolean => {
  const ids = Object.values(CANISTER_CONFIG);
  return ids.every(id => id && id.length > 0 && id.includes('-'));
};

// Debug logging (development only)
if (isDevelopment) {
  console.log('🔍 DEBUG: Canister Config:', {
    isLocal,
    forceMainnetBackend,
    canisterConfig: CANISTER_CONFIG,
    icHost: NETWORK_CONFIG.icHost
  });
}


