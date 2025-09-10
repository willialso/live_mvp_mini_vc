use candid::{CandidType, Deserialize, Principal};
use ic_cdk::{init, query, update, api, post_upgrade, pre_upgrade};
use std::cell::RefCell;
use std::collections::HashMap;
use std::collections::VecDeque;
use ic_cdk::api::caller;
use log::info;
use serde::Serialize;

// Import treasury types
#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct RevenueCollectionRequest {
    pub amount_e8s: u64,
    pub source: String,
    pub description: String,
}

// ============================================================================
// OPTIONS CORE CANISTER - MODIFIED FOR FUND SEPARATION
// ============================================================================
// This canister now focuses ONLY on trading logic and integrates with:
// - User Wallet canister for user fund management
// - Platform Treasury canister for platform revenue collection
// - Liquidity Pool canister for payout processing
// ============================================================================

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct LiquidityPoolStatus {
    pub total_liquidity: u64,
    pub available_liquidity: u64,
    pub utilized_liquidity: u64,
    pub utilization_rate: f64,
    pub min_liquidity: u64,
    pub max_liquidity: u64,
    pub timestamp: u64,
    pub pool_address: String,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct TradeRequest {
    pub user_id: String,
    pub option_type: String, // "call" or "put"
    pub strike_price: f64,
    pub amount: f64,
    pub expiry_time: u64,
    pub is_paper_trade: bool,
    pub use_ckbtc: bool,
    // Transaction tracking
    pub approval_tx_hash: Option<String>,    // ICRC-2 approval block index
    pub transfer_tx_hash: Option<String>,    // ICRC-2 transfer block index
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct OptionTrade {
    pub id: String,
    pub user_id: String,
    pub option_type: String,
    pub strike_price: f64,
    pub amount: f64,
    pub premium: f64,
    pub expiry_time: u64,
    pub current_price: f64,
    pub is_paper_trade: bool,
    pub status: String,
    pub created_at: u64,
    pub payout: Option<f64>,
    pub payout_timestamp: Option<u64>,
    // Transaction tracking
    pub approval_tx_hash: Option<String>,    // ICRC-2 approval block index
    pub transfer_tx_hash: Option<String>,    // ICRC-2 transfer block index
    pub settlement_tx_hash: Option<String>,  // Settlement transaction hash
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct MarketData {
    pub current_price: f64,
    pub volatility: f64,
    pub last_updated: u64,
    pub price_history: Vec<f64>,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct Config {
    pub min_trade_amount: f64,
    pub max_trade_amount: f64,
    pub min_expiry_minutes: u64,
    pub max_expiry_hours: u64,
    pub paper_trading_enabled: bool,
    pub platform_fee_rate: f64,
}

#[derive(CandidType, Deserialize, Clone, Debug, Serialize)]
pub struct Metrics {
    pub total_trades: u64,
    pub winning_trades: u64,
    pub losing_trades: u64,
    pub total_volume: f64,
    pub average_payout: f64,
    pub win_rate: f64,
    pub last_updated: u64,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct CanisterData {
    pub options: HashMap<String, OptionTrade>,
    pub user_options: HashMap<String, Vec<String>>,
    pub market_data: MarketData,
    pub config: Config,
    pub metrics: Metrics,
    pub price_history: VecDeque<f64>,
    pub admin_principal: Option<String>,
}

// Canister IDs for integration
const LIQUIDITY_POOL_CANISTER_ID: &str = "zhyhr-kyaaa-aaaag-auf5q-cai"; // Current mainnet ID
const PRICE_FEED_CANISTER_ID: &str = "zazbf-haaaa-aaaag-auf5a-cai"; // Price feed canister ID

thread_local! {
    static OPTIONS: RefCell<HashMap<String, OptionTrade>> = RefCell::new(HashMap::new());
    static USER_OPTIONS: RefCell<HashMap<String, Vec<String>>> = RefCell::new(HashMap::new());
    static MARKET_DATA: RefCell<MarketData> = RefCell::new(MarketData {
        current_price: 50000.0,
        volatility: 5.0,
        last_updated: 0,
        price_history: Vec::new(),
    });
    static CONFIG: RefCell<Config> = RefCell::new(Config {
        min_trade_amount: 0.00000005, // $0.01 at ~$111k BTC price (TEMPORARY FOR TESTING - EASY REVERT)
        max_trade_amount: 1.0,
        min_expiry_minutes: 0,
        max_expiry_hours: 24,
        paper_trading_enabled: false,
        platform_fee_rate: 0.025, // 2.5% platform fee
    });
    static METRICS: RefCell<Metrics> = RefCell::new(Metrics {
        total_trades: 0,
        winning_trades: 0,
        losing_trades: 0,
        total_volume: 0.0,
        average_payout: 0.0,
        win_rate: 0.0,
        last_updated: 0,
    });
    static PRICE_HISTORY: RefCell<VecDeque<f64>> = RefCell::new(VecDeque::new());
    static ADMIN_PRINCIPAL: RefCell<Option<String>> = RefCell::new(None);
    static USER_WALLET_CANISTER: RefCell<Option<Principal>> = RefCell::new(None);
    static PLATFORM_TREASURY_CANISTER: RefCell<Option<Principal>> = RefCell::new(None);
}

#[init]
fn init() {
    info!("Options Core canister initialized with fund separation architecture");
}

// ============================================================================
// CANISTER INTEGRATION SETUP
// ============================================================================

#[update]
fn set_user_wallet_canister(canister_id: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can set user wallet canister".to_string());
    }
    
    let principal = Principal::from_text(&canister_id)
        .map_err(|e| format!("Invalid canister ID: {}", e))?;
    
    USER_WALLET_CANISTER.with(|canister| {
        *canister.borrow_mut() = Some(principal);
    });
    
    info!("✅ User Wallet canister set to: {}", canister_id);
    Ok(())
}

#[update]
fn set_platform_treasury_canister(canister_id: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can set platform treasury canister".to_string());
    }
    
    let principal = Principal::from_text(&canister_id)
        .map_err(|e| format!("Invalid canister ID: {}", e))?;
    
    PLATFORM_TREASURY_CANISTER.with(|canister| {
        *canister.borrow_mut() = Some(principal);
    });
    
    info!("✅ Platform Treasury canister set to: {}", canister_id);
    Ok(())
}

// ============================================================================
// LIVE PRICE INTEGRATION
// ============================================================================

// Get current market price from price feed canister
async fn get_current_market_price() -> Result<f64, String> {
    let price_feed_principal = Principal::from_text(PRICE_FEED_CANISTER_ID)
        .map_err(|e| format!("Invalid price feed canister ID: {}", e))?;
    
    let price_request = candid::encode_args(()).unwrap();
    
    let call_result = ic_cdk::api::call::call_raw(
        price_feed_principal,
        "get_current_price",
        &price_request,
        0,
    ).await;
    
    match call_result {
        Ok(response) => {
            let (price,): (f64,) = candid::decode_args(&response).unwrap();
            Ok(price)
        },
        Err(e) => Err(format!("Failed to get live price: {:?}", e))
    }
}

// ============================================================================
// CORE TRADING FUNCTIONS
// ============================================================================

#[update]
async fn place_option_verified(trade_data: TradeRequest) -> Result<String, String> {
    info!("Placing verified option trade: {:?}", trade_data);
    
    // Validate trade request
    validate_trade_request(&trade_data)?;
    
    // Check if user has sufficient balance via User Wallet canister
    let user_wallet_canister = USER_WALLET_CANISTER.with(|canister| canister.borrow().clone());
    if user_wallet_canister.is_none() {
        return Err("User Wallet canister not configured".to_string());
    }
    
    // Get live price from price feed canister
    let current_price = get_current_market_price().await
        .map_err(|_| "Live price unavailable - trade cannot be executed".to_string())?;
    
    // Update market data with live price
    MARKET_DATA.with(|m| {
        let mut md = m.borrow_mut();
        md.current_price = current_price;
        md.last_updated = ic_cdk::api::time();
    });
    
    // Calculate premium and fees using live price
    let (premium, fee, net_premium) = calculate_option_parameters(&trade_data, current_price)?;
    
    // For now, we'll assume the user has sufficient balance
    // In a full implementation, we would check the user wallet balance here
    let _required_amount = (net_premium * 100_000_000.0) as u64; // Convert to e8s
    
    // Deduct premium from user's platform balance via User Wallet
    let _deduct_response = api::call::call_raw(
        user_wallet_canister.unwrap(),
        "update_platform_balance",
        &candid::encode_args(((net_premium * 100_000_000.0) as u64, "subtract".to_string())).unwrap(),
        0,
    ).await.map_err(|e| format!("Failed to deduct platform balance: {:?}", e))?;
    
    // Collect platform fee via Platform Treasury canister
    let platform_treasury_canister = PLATFORM_TREASURY_CANISTER.with(|canister| canister.borrow().clone());
    if let Some(treasury_canister) = platform_treasury_canister {
        let fee_amount = (fee * 100_000_000.0) as u64; // Convert to e8s
        let revenue_request = candid::encode_args((
            RevenueCollectionRequest {
                amount_e8s: fee_amount,
                source: "options_trading".to_string(),
                description: format!("Platform fee from trade: {} BTC", trade_data.amount)
            }
        )).unwrap();
        
        let _revenue_response = api::call::call_raw(
            treasury_canister,
            "collect_platform_revenue",
            &revenue_request,
            0,
        ).await.map_err(|e| format!("Failed to collect platform revenue: {:?}", e))?;
    }
    
    // Create option
    let option_id = format!("option_{}_{}", trade_data.user_id, ic_cdk::api::time());
    let option = OptionTrade {
        id: option_id.clone(),
        user_id: trade_data.user_id.clone(),
        option_type: trade_data.option_type.clone(),
        strike_price: trade_data.strike_price,
        amount: trade_data.amount,
        premium: premium,
        expiry_time: trade_data.expiry_time,
        current_price: current_price,
        is_paper_trade: trade_data.is_paper_trade,
        status: "active".to_string(),
        created_at: ic_cdk::api::time(),
        payout: None,
        payout_timestamp: None,
        // Transaction tracking
        approval_tx_hash: trade_data.approval_tx_hash,
        transfer_tx_hash: trade_data.transfer_tx_hash,
        settlement_tx_hash: None, // Set during settlement
    };
    
    // Store option
    OPTIONS.with(|options| {
        options.borrow_mut().insert(option_id.clone(), option.clone());
    });
    
    // Update user options mapping
    USER_OPTIONS.with(|user_options| {
        let mut user_opts = user_options.borrow_mut();
        user_opts.entry(trade_data.user_id.clone())
            .or_insert_with(Vec::new)
            .push(option_id.clone());
    });
    
    // Update metrics
    update_trade_metrics(trade_data.amount, premium);
    
    info!("✅ Option placed successfully: {}", option_id);
    Ok(option_id)
}

#[update]
async fn execute_option(option_id: String) -> Result<f64, String> {
    info!("Executing option: {}", option_id);
    
    let mut option = OPTIONS.with(|options| {
        options.borrow().get(&option_id).cloned()
    }).ok_or("Option not found".to_string())?;
    
    if option.status != "active" {
        return Err("Option is not active".to_string());
    }
    
    let current_time = ic_cdk::api::time();
    if current_time > option.expiry_time {
        return Err("Option has expired".to_string());
    }
    
    // Get live price for settlement
    let current_price = get_current_market_price().await
        .map_err(|_| "Live price unavailable for settlement - cannot execute option".to_string())?;
    
    // Update market data with live settlement price
    MARKET_DATA.with(|m| {
        let mut md = m.borrow_mut();
        md.current_price = current_price;
        md.last_updated = ic_cdk::api::time();
    });
    
    let is_winning = match option.option_type.as_str() {
        "call" => current_price > option.strike_price,
        "put" => current_price < option.strike_price,
        _ => return Err("Invalid option type".to_string()),
    };
    
    if is_winning {
        // Calculate payout
        let payout = calculate_payout(&option, current_price);
        
        // Process payout via Liquidity Pool canister
        let liquidity_pool_principal = Principal::from_text(LIQUIDITY_POOL_CANISTER_ID)
            .map_err(|e| format!("Invalid liquidity pool canister ID: {}", e))?;
        
        let payout_amount = (payout * 100_000_000.0) as u64; // Convert to e8s
        let payout_request = candid::encode_args((
            option_id.clone(),
            option.user_id.clone(),
            payout_amount,
            (option.amount * 100_000_000.0) as u64,
            current_time
        )).unwrap();
        
        let _payout_response = api::call::call_raw(
            liquidity_pool_principal,
            "process_payout",
            &payout_request,
            0,
        ).await.map_err(|e| format!("Failed to process payout: {:?}", e))?;
        
        // Add payout to user's platform balance via User Wallet
        let user_wallet_canister = USER_WALLET_CANISTER.with(|canister| canister.borrow().clone());
        if let Some(wallet_canister) = user_wallet_canister {
            let _add_response = api::call::call_raw(
                wallet_canister,
                "update_platform_balance",
                &candid::encode_args((payout_amount, "add".to_string())).unwrap(),
                0,
            ).await.map_err(|e| format!("Failed to add payout to user balance: {:?}", e))?;
        }
        
        // Update option
        option.status = "Settled".to_string();
        option.payout = Some(payout);
        option.payout_timestamp = Some(current_time);
        option.settlement_tx_hash = Some(format!("settlement_{}_{}", option_id, current_time));
        
        OPTIONS.with(|options| {
            options.borrow_mut().insert(option_id.clone(), option.clone());
        });
        
        // Update metrics
        METRICS.with(|metrics| {
            let mut m = metrics.borrow_mut();
            m.winning_trades += 1;
            m.win_rate = (m.winning_trades as f64 / m.total_trades as f64) * 100.0;
            m.last_updated = current_time;
        });
        
        info!("✅ Option executed successfully: {} with payout: {} BTC", option_id, payout);
        Ok(payout)
                } else {
        // Option expired without payout
        option.status = "Settled".to_string();
        option.settlement_tx_hash = Some(format!("settlement_{}_{}", option_id, current_time));
        
        OPTIONS.with(|options| {
            options.borrow_mut().insert(option_id.clone(), option.clone());
        });
        
        // Update metrics
        METRICS.with(|metrics| {
            let mut m = metrics.borrow_mut();
            m.losing_trades += 1;
            m.win_rate = (m.winning_trades as f64 / m.total_trades as f64) * 100.0;
            m.last_updated = current_time;
        });
        
        info!("❌ Option expired without payout: {}", option_id);
        Ok(0.0)
    }
}

#[update]
async fn settle_option(option_id: String) -> Result<String, String> {
    info!("Settling option: {}", option_id);
    
    // Call execute_option to perform the actual settlement
    let payout = execute_option(option_id.clone()).await?;
    
    // Return formatted result string for frontend
    if payout > 0.0 {
        Ok(format!("Won! payout: {}", payout))
    } else {
        Ok("Lost! payout: 0".to_string())
    }
}

// ============================================================================
// PAYOUT CALCULATION SYSTEM
// ============================================================================

// Winning payout chart for $1 bet (1 contract)
// Values are dollar amounts (e.g., 3.33 = $3.33)
pub const WINNING_PAYOUT_CHART: &[[f64; 4]; 3] = &[
    // 5 sec expiry: [5, 10, 25, 50] ranges
    [3.33, 4.00, 10.00, 20.00],
    // 10 sec expiry: [5, 10, 25, 50] ranges  
    [2.86, 3.33, 6.67, 13.33],
    // 15 sec expiry: [5, 10, 25, 50] ranges
    [2.50, 2.86, 5.00, 10.00],
];

// Fixed bonus amounts for each strike range
pub const FIXED_BONUS: &[f64; 4] = &[
    0.06,   // $5 range
    0.12,   // $10 range
    2.06,   // $25 range
    4.32,   // $50 range
];

/// Get strike range from strike price and entry price (exact dollar amount)
fn get_strike_range_from_strike_price(strike_price: f64, entry_price: f64) -> u32 {
    let range = (strike_price - entry_price).abs();
    
    // Since ranges are exact, return the exact dollar amount
    match range {
        5.0 => 5,    // Exactly $5
        10.0 => 10,  // Exactly $10
        25.0 => 25,  // Exactly $25
        50.0 => 50,  // Exactly $50
        _ => {
            // This should NEVER happen in normal operation
            // If it does, it's a system error - panic to catch bugs
            panic!("Invalid strike range: {}. Expected exactly 5, 10, 25, or 50", range);
        }
    }
}

/// Calculate correct payout using simple chart lookup + fixed bonus - cost
pub fn calculate_correct_payout(
    expiry_sec: u32,      // 5, 10, 15
    strike_range: u32,    // 5, 10, 25, 50 (dollar amount from entry)
    num_contracts: u32,   // Number of contracts (1-10)
    is_win: bool
) -> f64 {
    if !is_win {
        return 0.0;
    }
    
    // Get expiry index (5sec=0, 10sec=1, 15sec=2)
    let expiry_idx = match expiry_sec {
        5 => 0,
        10 => 1,
        15 => 2,
        _ => return 0.0,
    };
    
    // Get strike range index (5=0, 10=1, 25=2, 50=3)
    let strike_idx = match strike_range {
        5 => 0,
        10 => 1,
        25 => 2,
        50 => 3,
        _ => return 0.0,
    };
    
    // Get winning payout per contract from chart
    let payout_per_contract = WINNING_PAYOUT_CHART[expiry_idx][strike_idx];
    
    // Calculate total payout: (payout per contract × number of contracts)
    let total_payout = payout_per_contract * (num_contracts as f64);
    
    // Get fixed bonus for this strike range
    let fixed_bonus = FIXED_BONUS[strike_idx];
    
    // Total payout with bonus (gross amount user receives)
    let payout_with_bonus = total_payout + fixed_bonus;
    
    // Return gross payout (like demo: amount * 1.8)
    // Don't subtract contract cost - that's handled separately
    payout_with_bonus
}

// ============================================================================
// QUERY FUNCTIONS
// ============================================================================

#[query]
fn get_option(option_id: String) -> std::option::Option<OptionTrade> {
    OPTIONS.with(|options| {
        options.borrow().get(&option_id).cloned()
    })
}

#[query]
fn get_user_options(user_id: String) -> Vec<OptionTrade> {
    USER_OPTIONS.with(|user_options| {
        let user_opts = user_options.borrow();
        if let Some(option_ids) = user_opts.get(&user_id) {
            OPTIONS.with(|options| {
                let options = options.borrow();
                option_ids.iter()
                    .filter_map(|id| options.get(id).cloned())
                    .collect()
            })
        } else {
            Vec::new()
        }
    })
}

#[query]
fn get_market_data() -> MarketData {
    MARKET_DATA.with(|m| m.borrow().clone())
}

#[query]
fn get_config() -> Config {
    CONFIG.with(|c| c.borrow().clone())
}

#[query]
fn get_metrics() -> Metrics {
    METRICS.with(|m| m.borrow().clone())
}

#[query]
fn get_all_options() -> Vec<OptionTrade> {
    OPTIONS.with(|options| {
        options.borrow().values().cloned().collect()
    })
}

// ============================================================================
// ADMIN FUNCTIONS
// ============================================================================

#[update]
fn set_admin(new_admin: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    
    let current_admin = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if current_admin.is_some() && current_admin.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can set new admin".to_string());
    }
    
    ADMIN_PRINCIPAL.with(|admin| {
        *admin.borrow_mut() = Some(new_admin.clone());
    });
    
    info!("✅ Admin set to: {}", new_admin);
    Ok(())
}

#[query]
fn get_admin() -> Option<String> {
    ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone())
}

#[update]
fn update_market_data(price: f64, volatility: f64) -> Result<(), String> {
    let caller_principal = caller().to_text();
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can update market data".to_string());
    }
    
    MARKET_DATA.with(|market_data| {
        let mut md = market_data.borrow_mut();
        md.current_price = price;
        md.volatility = volatility;
        md.last_updated = ic_cdk::api::time();
        md.price_history.push(price);
        
        // Keep only last 1000 prices
        if md.price_history.len() > 1000 {
            md.price_history = md.price_history[md.price_history.len() - 1000..].to_vec();
        }
    });
    
    PRICE_HISTORY.with(|history| {
        let mut h = history.borrow_mut();
        h.push_back(price);
        if h.len() > 1000 {
            h.pop_front();
        }
    });
    
    info!("✅ Market data updated: price={}, volatility={}", price, volatility);
    Ok(())
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

fn validate_trade_request(request: &TradeRequest) -> Result<(), String> {
    if request.amount <= 0.0 {
        return Err("Invalid trade amount".to_string());
    }
    
    if request.strike_price <= 0.0 {
        return Err("Invalid strike price".to_string());
    }
    
    if request.expiry_time <= ic_cdk::api::time() {
        return Err("Invalid expiry time".to_string());
    }
    
    let config = CONFIG.with(|c| c.borrow().clone());
    if request.amount < config.min_trade_amount || request.amount > config.max_trade_amount {
        return Err("Trade amount outside allowed range".to_string());
    }
    
    Ok(())
}

fn calculate_option_parameters(request: &TradeRequest, _current_price: f64) -> Result<(f64, f64, f64), String> {
    let premium_rate = 0.12; // 12% of contract amount as premium
    let premium = request.amount * premium_rate;
    
    let config = CONFIG.with(|c| c.borrow().clone());
    let fee = premium * config.platform_fee_rate;
    let net_premium = premium - fee;
    
    Ok((premium, fee, net_premium))
}

fn calculate_payout(option: &OptionTrade, _current_price: f64) -> f64 {
    // Get expiry in seconds
    let expiry_sec = ((option.expiry_time - option.created_at) / 1_000_000_000) as u32;
    
    // Get strike range from strike price and current price (entry price)
    let strike_range = get_strike_range_from_strike_price(option.strike_price, option.current_price);
    
    // Number of contracts (amount in USD = number of contracts)
    let num_contracts = option.amount as u32;
    
    // Use correct payout calculation
    calculate_correct_payout(expiry_sec, strike_range, num_contracts, true)
}

fn update_trade_metrics(amount: f64, premium: f64) {
    METRICS.with(|metrics| {
        let mut m = metrics.borrow_mut();
        m.total_trades += 1;
        m.total_volume += amount;
        m.average_payout = (m.average_payout * (m.total_trades - 1) as f64 + premium) / m.total_trades as f64;
        m.last_updated = ic_cdk::api::time();
    });
}

// ============================================================================
// AUDIT FUNCTIONS
// ============================================================================

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct AuditLogEntry {
    pub id: String,
    pub user_principal: String,
    pub action: String,
    pub timestamp: u64,
    pub details: String,
}

#[query]
fn get_user_audit_trail(user_principal: String) -> Result<Vec<OptionTrade>, String> {
    USER_OPTIONS.with(|user_options| {
        let user_opts = user_options.borrow();
        if let Some(option_ids) = user_opts.get(&user_principal) {
            let mut user_trades = Vec::new();
            OPTIONS.with(|options| {
                let opts = options.borrow();
                for option_id in option_ids {
                    if let Some(option) = opts.get(option_id) {
                        user_trades.push(option.clone());
                    }
                }
            });
            Ok(user_trades)
        } else {
            Ok(Vec::new())
        }
    })
}

#[query]
fn get_audit_log(limit: u64) -> Result<Vec<AuditLogEntry>, String> {
    // Create audit log entries from stored options
    let mut audit_log = Vec::new();
    OPTIONS.with(|options| {
        let opts = options.borrow();
        for (option_id, option) in opts.iter() {
            audit_log.push(AuditLogEntry {
                id: option_id.clone(),
                user_principal: option.user_id.clone(),
                action: "trade_placed".to_string(),
                timestamp: option.created_at,
                details: format!("Option: {} {} at ${}", 
                    option.option_type, 
                    option.amount, 
                    option.strike_price
                ),
            });
        }
    });
    
    // Sort by timestamp and limit
    audit_log.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
    audit_log.truncate(limit as usize);
    
    Ok(audit_log)
}

// ============================================================================
// UPGRADE FUNCTIONS
// ============================================================================

#[pre_upgrade]
fn pre_upgrade() {
    let canister_data = CanisterData {
        options: OPTIONS.with(|o| o.borrow().clone()),
        user_options: USER_OPTIONS.with(|u| u.borrow().clone()),
        market_data: MARKET_DATA.with(|m| m.borrow().clone()),
        config: CONFIG.with(|c| c.borrow().clone()),
        metrics: METRICS.with(|m| m.borrow().clone()),
        price_history: PRICE_HISTORY.with(|p| p.borrow().clone()),
        admin_principal: ADMIN_PRINCIPAL.with(|a| a.borrow().clone()),
    };
    
    ic_cdk::storage::stable_save((canister_data,)).unwrap();
}

#[post_upgrade]
fn post_upgrade() {
    // Try to restore data, but handle gracefully if it fails
    match ic_cdk::storage::stable_restore::<(CanisterData,)>() {
        Ok((canister_data,)) => {
            OPTIONS.with(|o| *o.borrow_mut() = canister_data.options);
            USER_OPTIONS.with(|u| *u.borrow_mut() = canister_data.user_options);
            MARKET_DATA.with(|m| *m.borrow_mut() = canister_data.market_data);
            CONFIG.with(|c| *c.borrow_mut() = canister_data.config);
            METRICS.with(|m| *m.borrow_mut() = canister_data.metrics);
            PRICE_HISTORY.with(|p| *p.borrow_mut() = canister_data.price_history);
            ADMIN_PRINCIPAL.with(|a| *a.borrow_mut() = canister_data.admin_principal);
            info!("Options Core canister upgraded successfully with restored data");
        },
        Err(e) => {
            info!("Options Core canister upgraded successfully (no previous data to restore): {:?}", e);
            // Initialize with default values
            ADMIN_PRINCIPAL.with(|a| *a.borrow_mut() = Some(ic_cdk::caller().to_string()));
        }
    }
}


ic_cdk::export_candid!();
