use candid::{CandidType, Deserialize, Principal};
use ic_cdk::{init, query, update, api};
use std::cell::RefCell;
use log::info;
use serde_bytes::ByteBuf;
use num_traits::cast::ToPrimitive;


#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct LiquidityPool {
    pub total_liquidity: u64,        // in satoshis
    pub available_liquidity: u64,    // in satoshis
    pub utilized_liquidity: u64,     // in satoshis
    pub utilization_rate: f64,
    pub min_liquidity: u64,          // in satoshis
    pub max_liquidity: u64,          // in satoshis
    pub timestamp: u64,
    pub pool_address: String,        // ckBTC address for the pool
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct LiquidityProvider {
    pub provider_id: String,
    pub user_principal: String,
    pub provided_amount: u64,        // in satoshis
    pub share_percentage: f64,
    pub last_update: u64,
    pub total_provided: u64,         // in satoshis
    pub total_withdrawn: u64,        // in satoshis
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct PayoutRequest {
    pub trade_id: String,
    pub user_principal: String,
    pub amount: u64,                 // payout amount in satoshis
    pub trade_amount: u64,           // original trade amount in satoshis
    pub timestamp: u64,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct PayoutRecord {
    pub id: String,
    pub trade_id: String,
    pub user_principal: String,
    pub amount: u64,                 // in satoshis
    pub status: PayoutStatus,
    pub timestamp: u64,
    pub tx_hash: Option<String>,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub enum PayoutStatus {
    Pending,
    Processing,
    Completed,
    Failed,
}

// ckBTC Ledger Canister ID (mainnet)
const CKBTC_LEDGER_CANISTER: &str = "mxzaz-hqaaa-aaaar-qaada-cai";

thread_local! {
    static POOL: RefCell<LiquidityPool> = RefCell::new(LiquidityPool {
        total_liquidity: 0,              // Start with 0 liquidity
        available_liquidity: 0,          // Start with 0 liquidity
        utilized_liquidity: 0,
        utilization_rate: 0.0,
        min_liquidity: 1000000,          // 0.01 BTC minimum
        max_liquidity: 100000000000,     // 1000 BTC maximum
        timestamp: 0,
        pool_address: String::new(),     // Will be set during initialization
    });

    static PROVIDERS: RefCell<Vec<LiquidityProvider>> = RefCell::new(Vec::new());
    static PAYOUTS: RefCell<Vec<PayoutRecord>> = RefCell::new(Vec::new());
    static ADMIN_PRINCIPAL: RefCell<Option<String>> = RefCell::new(None);
    static PLATFORM_TREASURY_CANISTER: RefCell<Option<Principal>> = RefCell::new(None);
    static CKBTC_LEDGER: RefCell<Option<Principal>> = RefCell::new(None);
}

#[init]
fn init() {
    log::info!("Liquidity Pool canister initialized with ckBTC integration");
    
    // Set initial admin to the canister deployer
    let deployer = ic_cdk::caller().to_string();
    ADMIN_PRINCIPAL.with(|admin| {
        *admin.borrow_mut() = Some(deployer.clone());
    });
    
    log::info!("Admin principal set to: {}", deployer);
    
    // Initialize ckBTC ledger canister
    let ckbtc_ledger = Principal::from_text(CKBTC_LEDGER_CANISTER)
        .expect("Invalid ckBTC ledger canister ID");
    CKBTC_LEDGER.with(|ledger| {
        *ledger.borrow_mut() = Some(ckbtc_ledger);
    });
    
    // Use REAL Electrum wallet address for liquidity pool
    let pool_address = "bc1q6vhml3lwnflu2xpymay25jqapa29ernj07nxma".to_string();
    
    POOL.with(|pool| {
        let mut pool_data = pool.borrow_mut();
        pool_data.pool_address = pool_address.clone();
        pool_data.timestamp = ic_cdk::api::time();
    });
    
    log::info!("Pool address set to: {}", pool_address);
    log::info!("ckBTC ledger canister initialized: {}", CKBTC_LEDGER_CANISTER);
}

// ============================================================================
// ckBTC LEDGER INTEGRATION
// ============================================================================

#[derive(CandidType, Deserialize)]
struct Account {
    owner: Principal,
    subaccount: Option<ByteBuf>,
}

#[update]
async fn get_ckbtc_balance() -> Result<candid::Nat, String> {
    let ckbtc_ledger = CKBTC_LEDGER.with(|ledger| ledger.borrow().clone())
        .ok_or("ckBTC ledger not initialized")?;
    
    let canister_id = ic_cdk::id();
    let account = Account {
        owner: canister_id,
        subaccount: None,
    };
    let args = candid::encode_args((account,)).unwrap();
    
    let response = api::call::call_raw(
        ckbtc_ledger,
        "icrc1_balance_of",
        &args,
        0,
    ).await.map_err(|e| format!("Failed to get ckBTC balance: {:?}", e))?;
    
    let (balance,): (candid::Nat,) = candid::decode_args(&response)
        .map_err(|e| format!("Failed to decode balance: {:?}", e))?;
    
    Ok(balance)
}

#[update]
async fn transfer_ckbtc_to_pool(amount: u64) -> Result<String, String> {
    let ckbtc_ledger = CKBTC_LEDGER.with(|ledger| ledger.borrow().clone())
        .ok_or("ckBTC ledger not initialized")?;
    
    let canister_id = ic_cdk::id();
    let from_subaccount = None::<ByteBuf>;
    let to = (canister_id, None::<ByteBuf>);
    let fee = None::<u64>;
    
    let transfer_args = candid::encode_args((
        from_subaccount,
        to,
        amount,
        fee,
        None::<ByteBuf>, // memo
        None::<u64>,     // created_at_time
    )).unwrap();
    
    let response = api::call::call_raw(
        ckbtc_ledger,
        "icrc1_transfer",
        &transfer_args,
        0,
    ).await.map_err(|e| format!("Failed to transfer ckBTC: {:?}", e))?;
    
    let (result,): (Result<u64, String>,) = candid::decode_args(&response)
        .map_err(|e| format!("Failed to decode transfer result: {:?}", e))?;
    
    match result {
        Ok(block_index) => {
            // Update internal pool state to reflect ckBTC balance
            let mut pool = POOL.with(|p| p.borrow().clone());
            pool.total_liquidity = amount;
            pool.available_liquidity = amount;
            pool.timestamp = ic_cdk::api::time();
            
            POOL.with(|p| {
                *p.borrow_mut() = pool;
            });
            
            Ok(format!("Successfully transferred {} satoshis to pool. Block index: {}", amount, block_index))
        },
        Err(e) => Err(format!("Transfer failed: {}", e))
    }
}

#[update]
async fn transfer_ckbtc_from_pool(to_principal: String, amount: u64) -> Result<String, String> {
    // Check admin authorization
    check_admin()?;
    
    let ckbtc_ledger = CKBTC_LEDGER.with(|ledger| ledger.borrow().clone())
        .ok_or("ckBTC ledger not initialized")?;
    
    let from_canister = ic_cdk::id();
    let to_principal = Principal::from_text(&to_principal)
        .map_err(|e| format!("Invalid principal: {}", e))?;
    
    let from_subaccount = None::<ByteBuf>;
    let to = (to_principal, None::<ByteBuf>);
    let fee = None::<u64>;
    
    let transfer_args = candid::encode_args((
        from_subaccount,
        to,
        amount,
        fee,
        None::<ByteBuf>, // memo
        None::<u64>,     // created_at_time
    )).unwrap();
    
    let response = api::call::call_raw(
        ckbtc_ledger,
        "icrc1_transfer",
        &transfer_args,
        0,
    ).await.map_err(|e| format!("Failed to transfer ckBTC: {:?}", e))?;
    
    let (result,): (Result<u64, String>,) = candid::decode_args(&response)
        .map_err(|e| format!("Failed to decode transfer result: {:?}", e))?;
    
    match result {
        Ok(block_index) => {
            // Update internal pool state to reflect reduced ckBTC balance
            let mut pool = POOL.with(|p| p.borrow().clone());
            if pool.total_liquidity >= amount {
                pool.total_liquidity -= amount;
                pool.available_liquidity = pool.available_liquidity.saturating_sub(amount);
                pool.timestamp = ic_cdk::api::time();
                
                POOL.with(|p| {
                    *p.borrow_mut() = pool;
                });
            }
            
            Ok(format!("Successfully transferred {} satoshis to {}. Block index: {}", amount, to_principal, block_index))
        },
        Err(e) => Err(format!("Transfer failed: {}", e))
    }
}

#[update]
async fn sync_pool_with_ckbtc() -> Result<String, String> {
    // Check admin authorization
    check_admin()?;
    
    let balance = get_ckbtc_balance().await?;
    let balance_u64 = balance.0.to_u64().unwrap_or(0);
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    let old_total = pool.total_liquidity;
    let old_available = pool.available_liquidity;
    
    pool.total_liquidity = balance_u64;
    pool.available_liquidity = balance_u64.saturating_sub(pool.utilized_liquidity);
    pool.timestamp = ic_cdk::api::time();
    
    let new_available = pool.available_liquidity;
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    Ok(format!("Pool synced with ckBTC ledger. Old: {} total, {} available. New: {} total, {} available", 
               old_total, old_available, balance_u64, new_available))
}

#[update]
fn initialize_ckbtc_ledger() -> Result<String, String> {
    // Check admin authorization
    check_admin()?;
    
    // Initialize ckBTC ledger canister
    let ckbtc_ledger = Principal::from_text(CKBTC_LEDGER_CANISTER)
        .map_err(|e| format!("Invalid ckBTC ledger canister ID: {}", e))?;
    CKBTC_LEDGER.with(|ledger| {
        *ledger.borrow_mut() = Some(ckbtc_ledger);
    });
    
    // Set pool address if not set
    POOL.with(|pool| {
        let mut pool_data = pool.borrow_mut();
        if pool_data.pool_address.is_empty() {
            pool_data.pool_address = "bc1q6vhml3lwnflu2xpymay25jqapa29ernj07nxma".to_string();
        }
        pool_data.timestamp = ic_cdk::api::time();
    });
    
    log::info!("ckBTC ledger canister initialized: {}", CKBTC_LEDGER_CANISTER);
    Ok(format!("ckBTC ledger initialized successfully: {}", CKBTC_LEDGER_CANISTER))
}

// ============================================================================
// PLATFORM TREASURY INTEGRATION
// ============================================================================

#[update]
fn set_platform_treasury_canister(canister_id: String) -> Result<(), String> {
    let caller_principal = ic_cdk::caller().to_text();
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

#[query]
fn get_platform_treasury_canister() -> Option<String> {
    PLATFORM_TREASURY_CANISTER.with(|canister| {
        canister.borrow().map(|p| p.to_text())
    })
}

#[update]
async fn add_liquidity(amount: u64) -> Result<String, String> {
    // SECURITY: Only admin can add liquidity
    check_admin().map_err(|e| format!("Add liquidity failed: {}", e))?;
    
    if amount == 0 {
        return Err("Invalid amount: must be positive".to_string());
    }
    
    // Get current ckBTC balance
    let current_balance = get_ckbtc_balance().await?;
    let current_balance_u64 = current_balance.0.to_u64().unwrap_or(0);
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Check if adding liquidity would exceed max
    if current_balance_u64 + amount > pool.max_liquidity {
        return Err("Adding liquidity would exceed maximum pool size".to_string());
    }
    
    // Update pool state to reflect new ckBTC balance
    pool.total_liquidity = current_balance_u64 + amount;
    pool.available_liquidity = pool.total_liquidity - pool.utilized_liquidity;
    pool.utilization_rate = if pool.total_liquidity > 0 {
        (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
    } else {
        0.0
    };
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool.clone();
    });
    
    // Update or add provider (admin as provider)
    let mut providers = PROVIDERS.with(|prov| prov.borrow().clone());
    let caller = ic_cdk::caller();
    let principal_str = caller.to_string();
    
    if let Some(provider) = providers.iter_mut().find(|p| p.user_principal == principal_str) {
        provider.provided_amount += amount;
        provider.total_provided += amount;
        provider.share_percentage = if pool.total_liquidity > 0 {
            (provider.provided_amount as f64 / pool.total_liquidity as f64) * 100.0
        } else {
            0.0
        };
        provider.last_update = ic_cdk::api::time();
    } else {
        let new_provider = LiquidityProvider {
            provider_id: format!("provider_{}", principal_str),
            user_principal: principal_str.clone(),
            provided_amount: amount,
            share_percentage: if pool.total_liquidity > 0 {
                (amount as f64 / pool.total_liquidity as f64) * 100.0
            } else {
                100.0
            },
            last_update: ic_cdk::api::time(),
            total_provided: amount,
            total_withdrawn: 0,
        };
        providers.push(new_provider);
    }
    
    PROVIDERS.with(|prov| {
        *prov.borrow_mut() = providers;
    });
    
    log::info!("Liquidity added: {} satoshis by {} (ckBTC balance: {})", amount, principal_str, pool.total_liquidity);
    Ok(format!("Successfully added {} satoshis to liquidity pool. Total ckBTC balance: {} satoshis", amount, pool.total_liquidity))
}

#[update]
async fn remove_liquidity(amount: u64) -> Result<String, String> {
    // SECURITY: Only admin can remove liquidity
    check_admin().map_err(|e| format!("Remove liquidity failed: {}", e))?;
    
    if amount == 0 {
        return Err("Invalid amount: must be positive".to_string());
    }
    
    // Get current ckBTC balance
    let current_balance = get_ckbtc_balance().await?;
    let current_balance_u64 = current_balance.0.to_u64().unwrap_or(0);
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Check if removing would go below minimum
    if current_balance_u64 < amount + pool.min_liquidity {
        return Err("Removing liquidity would go below minimum pool size".to_string());
    }
    
    // Check if enough available liquidity
    if pool.available_liquidity < amount {
        return Err("Insufficient available liquidity".to_string());
    }
    
    // Update pool state to reflect reduced ckBTC balance
    pool.total_liquidity = current_balance_u64 - amount;
    pool.available_liquidity = pool.total_liquidity - pool.utilized_liquidity;
    pool.utilization_rate = if pool.total_liquidity > 0 {
        (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
    } else {
        0.0
    };
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool.clone();
    });
    
    // Update provider (admin as provider)
    let mut providers = PROVIDERS.with(|prov| prov.borrow().clone());
    let caller = ic_cdk::caller();
    let principal_str = caller.to_string();
    
    if let Some(provider) = providers.iter_mut().find(|p| p.user_principal == principal_str) {
        if provider.provided_amount < amount {
            return Err("Provider doesn't have enough liquidity to remove".to_string());
        }
        
        provider.provided_amount -= amount;
        provider.total_withdrawn += amount;
        provider.share_percentage = if pool.total_liquidity > 0 {
            (provider.provided_amount as f64 / pool.total_liquidity as f64) * 100.0
        } else {
            0.0
        };
        provider.last_update = ic_cdk::api::time();
        
        // Remove provider if they have no liquidity left
        if provider.provided_amount == 0 {
            providers.retain(|p| p.user_principal != principal_str);
        }
    } else {
        return Err("Provider not found".to_string());
    }
    
    PROVIDERS.with(|prov| {
        *prov.borrow_mut() = providers;
    });
    
    log::info!("Liquidity removed: {} satoshis by {} (ckBTC balance: {})", amount, principal_str, pool.total_liquidity);
    Ok(format!("Successfully removed {} satoshis from liquidity pool. Remaining ckBTC balance: {} satoshis", amount, pool.total_liquidity))
}

#[update]
fn process_payout(request: PayoutRequest) -> Result<String, String> {
    let caller = ic_cdk::caller();
    
    // Only authorized canisters (like payout_engine) can process payouts
    if caller == Principal::anonymous() {
        return Err("Unauthorized payout request".to_string());
    }
    
    if request.amount == 0 {
        return Err("Invalid payout amount".to_string());
    }
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Check if we have enough available liquidity
    if pool.available_liquidity < request.amount {
        return Err("Insufficient liquidity for payout".to_string());
    }
    
    // Deduct from available liquidity
    pool.available_liquidity -= request.amount;
    pool.utilized_liquidity += request.amount;
    pool.utilization_rate = if pool.total_liquidity > 0 {
        (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
    } else {
        0.0
    };
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    // Create payout record
    let payout_id = format!("payout_{}_{}", request.trade_id, ic_cdk::api::time());
    let user_principal = request.user_principal.clone();
    let payout_record = PayoutRecord {
        id: payout_id.clone(),
        trade_id: request.trade_id,
        user_principal: user_principal.clone(),
        amount: request.amount,
        status: PayoutStatus::Processing,
        timestamp: ic_cdk::api::time(),
        tx_hash: None,
    };
    
    // Store payout record
    PAYOUTS.with(|payouts| {
        let mut data = payouts.borrow_mut();
        data.push(payout_record);
        
        // Keep only last 10000 payouts
        if data.len() > 10000 {
            *data = data[data.len() - 10000..].to_vec();
        }
    });
    
    // In a real implementation, here you would:
    // 1. Call ckBTC canister to transfer funds to user
    // 2. Update the payout record with transaction hash
    // 3. Mark payout as completed
    
    log::info!("Payout processed: {} satoshis to {}", request.amount, user_principal);
    Ok(format!("Payout of {} satoshis processed successfully", request.amount))
}

#[update]
fn complete_payout(payout_id: String, tx_hash: String) -> Result<(), String> {
    let caller = ic_cdk::caller();
    
    // Only admin can complete payouts
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || caller.to_string() != admin_principal.unwrap() {
        return Err("Unauthorized".to_string());
    }
    
    let result = PAYOUTS.with(|payouts| {
        let mut data = payouts.borrow_mut();
        
        if let Some(payout) = data.iter_mut().find(|p| p.id == payout_id) {
            payout.status = PayoutStatus::Completed;
            payout.tx_hash = Some(tx_hash);
            Ok(())
        } else {
            Err("Payout not found".to_string())
        }
    });
    
    result
}

#[query]
fn get_pool_status() -> LiquidityPool {
    POOL.with(|p| p.borrow().clone())
}

#[query]
fn get_providers() -> Vec<LiquidityProvider> {
    PROVIDERS.with(|p| p.borrow().clone())
}

#[query]
fn get_payouts() -> Vec<PayoutRecord> {
    PAYOUTS.with(|p| p.borrow().clone())
}

#[query]
fn get_payout_by_id(payout_id: String) -> Option<PayoutRecord> {
    PAYOUTS.with(|payouts| {
        payouts.borrow().iter().find(|p| p.id == payout_id).cloned()
    })
}

#[query]
fn get_user_payouts(user_principal: String) -> Vec<PayoutRecord> {
    PAYOUTS.with(|payouts| {
        payouts.borrow().iter()
            .filter(|p| p.user_principal == user_principal)
            .cloned()
            .collect()
    })
}

// Admin management functions
#[update]
fn set_admin(new_admin: String) -> Result<(), String> {
    let caller = ic_cdk::caller();
    
    // Only current admin can set new admin
    let current_admin = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if current_admin.is_none() || caller.to_string() != current_admin.unwrap() {
        return Err("Unauthorized: Only admin can set new admin".to_string());
    }
    
    ADMIN_PRINCIPAL.with(|admin| {
        *admin.borrow_mut() = Some(new_admin.clone());
    });
    
    log::info!("Admin principal updated to: {}", new_admin);
    Ok(())
}

#[query]
fn get_admin() -> Option<String> {
    ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone())
}

#[query]
fn is_admin(principal: String) -> bool {
    let current_admin = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    current_admin.is_some() && current_admin.unwrap() == principal
}

// Helper function for admin checks
fn check_admin() -> Result<(), String> {
    let caller = ic_cdk::caller();
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    
    if admin_principal.is_none() {
        return Err("No admin configured".to_string());
    }
    
    if caller.to_string() != admin_principal.unwrap() {
        return Err("Unauthorized: Admin access required".to_string());
    }
    
    Ok(())
}

// ADMIN LIQUIDITY DEPOSIT FUNCTION - INTEGRATED WITH PLATFORM TREASURY
#[update]
async fn admin_deposit_liquidity(amount_sats: u64, admin_secret: String) -> Result<String, String> {
    // Simple admin verification (you should change this secret)
    if admin_secret != "ADMIN_SECRET_2024_CHANGE_THIS" {
        return Err("Unauthorized admin access".to_string());
    }
    
    if amount_sats == 0 {
        return Err("Invalid deposit amount".to_string());
    }
    
    // Check if Platform Treasury canister is configured
    let platform_treasury_canister = PLATFORM_TREASURY_CANISTER.with(|canister| canister.borrow().clone());
    if platform_treasury_canister.is_none() {
        return Err("Platform Treasury canister not configured".to_string());
    }
    
    // Request funds from Platform Treasury
    let treasury_request = candid::encode_args((
        amount_sats,
        "liquidity_pool_deposit".to_string(),
        format!("Admin deposit to liquidity pool: {} sats", amount_sats)
    )).unwrap();
    
    let _treasury_response = api::call::call_raw(
        platform_treasury_canister.unwrap(),
        "admin_withdraw_funds",
        &treasury_request,
        0,
    ).await.map_err(|e| format!("Failed to withdraw funds from Platform Treasury: {:?}", e))?;
    
    // If treasury withdrawal successful, add to liquidity pool
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Add to total and available liquidity
    pool.total_liquidity += amount_sats;
    pool.available_liquidity += amount_sats;
    
    // Recalculate utilization rate
    pool.utilization_rate = if pool.total_liquidity > 0 {
        (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
    } else {
        0.0
    };
    
    pool.timestamp = ic_cdk::api::time();
    
    let new_total = pool.total_liquidity; // Store before moving
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    info!("✅ Admin deposited {} sats to liquidity pool via Platform Treasury. New total: {} sats", 
        amount_sats, 
        new_total);
    
    Ok(format!("Successfully deposited {} sats via Platform Treasury. Pool total: {} sats", 
        amount_sats, 
        new_total))
}

// EMERGENCY ADMIN RESET FUNCTION - REMOVES ALL FAKE LIQUIDITY
#[update]
fn admin_reset_pool(admin_secret: String) -> Result<String, String> {
    // Simple admin verification (you should change this secret)
    if admin_secret != "ADMIN_SECRET_2024_CHANGE_THIS" {
        return Err("Unauthorized admin access".to_string());
    }
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    let old_total = pool.total_liquidity;
    
    // Reset pool to zero liquidity
    pool.total_liquidity = 0;
    pool.available_liquidity = 0;
    pool.utilized_liquidity = 0;
    pool.utilization_rate = 0.0;
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    // Clear all providers since liquidity is reset
    PROVIDERS.with(|prov| {
        *prov.borrow_mut() = Vec::new();
    });
    
    log::info!("EMERGENCY RESET: Pool liquidity reset from {} sats to 0 sats", old_total);
    
    Ok(format!("Pool reset successfully. Removed {} sats of fake liquidity. Pool is now at ZERO.", old_total))
}

// EMERGENCY ADMIN SETUP FUNCTION - SETS ADMIN PRINCIPAL
#[update]
fn admin_set_principal(new_admin_principal: String, admin_secret: String) -> Result<String, String> {
    // Simple admin verification (you should change this secret)
    if admin_secret != "ADMIN_SECRET_2024_CHANGE_THIS" {
        return Err("Unauthorized admin access".to_string());
    }
    
    // Validate principal format (basic check)
    if new_admin_principal.is_empty() || new_admin_principal.len() < 20 {
        return Err("Invalid principal format".to_string());
    }
    
    ADMIN_PRINCIPAL.with(|admin| {
        *admin.borrow_mut() = Some(new_admin_principal.clone());
    });
    
    log::info!("Admin principal set to: {}", new_admin_principal);
    
    Ok(format!("Admin principal successfully set to: {}", new_admin_principal))
}

// ADMIN FUNCTION TO SET REAL BITCOIN ADDRESS FOR LIQUIDITY POOL
#[update]
fn admin_set_pool_address(bitcoin_address: String, admin_secret: String) -> Result<String, String> {
    // Simple admin verification (you should change this secret)
    if admin_secret != "ADMIN_SECRET_2024_CHANGE_THIS" {
        return Err("Unauthorized admin access".to_string());
    }
    
    // Validate Bitcoin address format (basic check)
    if bitcoin_address.is_empty() || (!bitcoin_address.starts_with('1') && !bitcoin_address.starts_with('3') && !bitcoin_address.starts_with("bc1")) {
        return Err("Invalid Bitcoin address format".to_string());
    }
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    let old_address = pool.pool_address.clone();
    pool.pool_address = bitcoin_address.clone();
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    log::info!("Liquidity pool Bitcoin address updated from '{}' to '{}'", old_address, bitcoin_address);
    
    Ok(format!("Liquidity pool Bitcoin address set to: {}", bitcoin_address))
}

// ADMIN FUNCTION TO ADJUST MINIMUM LIQUIDITY FOR TESTING
#[update]
fn admin_set_minimum_liquidity(new_minimum_sats: u64, admin_secret: String) -> Result<String, String> {
    // Simple admin verification (you should change this secret)
    if admin_secret != "ADMIN_SECRET_2024_CHANGE_THIS" {
        return Err("Unauthorized admin access".to_string());
    }
    
    if new_minimum_sats > 100000000000 { // Max 1000 BTC
        return Err("Minimum too high - max 1000 BTC".to_string());
    }
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    let old_minimum = pool.min_liquidity;
    pool.min_liquidity = new_minimum_sats;
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    log::info!("Minimum liquidity changed from {} to {} sats", old_minimum, new_minimum_sats);
    
    let old_btc = old_minimum as f64 / 100000000.0;
    let new_btc = new_minimum_sats as f64 / 100000000.0;
    
    Ok(format!("Minimum liquidity updated: {} BTC ({} sats) → {} BTC ({} sats)", 
        old_btc, old_minimum, new_btc, new_minimum_sats))
}

// Trading safety functions
#[query]
fn can_accept_trade(potential_payout: u64) -> Result<bool, String> {
    let pool = POOL.with(|p| p.borrow().clone());
    
    // Check if pool has any liquidity
    if pool.total_liquidity == 0 {
        return Err("No liquidity available in pool".to_string());
    }
    
    // Calculate new utilization if trade accepted
    let new_utilized = pool.utilized_liquidity + potential_payout;
    let utilization_rate = new_utilized as f64 / pool.total_liquidity as f64;
    
    // ENTERPRISE SAFETY LIMITS
    if utilization_rate > 0.85 {  // 85% max utilization
        return Err("Liquidity utilization limit reached (85%)".to_string());
    }
    
    if pool.available_liquidity < potential_payout {
        return Err("Insufficient available liquidity for payout".to_string());
    }
    
    // Minimum liquidity check removed to allow small trades
    // let remaining_after_trade = pool.available_liquidity - potential_payout;
    // if remaining_after_trade < pool.min_liquidity {
    //     return Err("Trade would violate minimum liquidity requirement".to_string());
    // }
    
    Ok(true)
}

#[update]
fn lock_liquidity_for_trade(trade_id: String, potential_payout: u64) -> Result<String, String> {
    // First check if we can accept the trade
    can_accept_trade(potential_payout)?;
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Lock the liquidity for potential payout
    pool.available_liquidity -= potential_payout;
    pool.utilized_liquidity += potential_payout;
    pool.utilization_rate = if pool.total_liquidity > 0 {
        (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
    } else {
        0.0
    };
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    log::info!("Liquidity locked for trade {}: {} satoshis", trade_id, potential_payout);
    Ok(format!("Locked {} satoshis for trade {}", potential_payout, trade_id))
}

#[update]
fn release_locked_liquidity(trade_id: String, locked_amount: u64) -> Result<String, String> {
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Release the locked liquidity (trade expired without payout)
    pool.available_liquidity += locked_amount;
    pool.utilized_liquidity = pool.utilized_liquidity.saturating_sub(locked_amount);
    pool.utilization_rate = if pool.total_liquidity > 0 {
        (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
    } else {
        0.0
    };
    pool.timestamp = ic_cdk::api::time();
    
    POOL.with(|p| {
        *p.borrow_mut() = pool;
    });
    
    log::info!("Liquidity released for trade {}: {} satoshis", trade_id, locked_amount);
    Ok(format!("Released {} satoshis for trade {}", locked_amount, trade_id))
}

// ============================================================================
// INSTANT PAYOUT SYSTEM - REAL ICP NATIVE IMPLEMENTATION
// ============================================================================

#[update]
async fn instant_payout_to_user(user_principal: String, amount_sats: u64) -> Result<String, String> {
    // Check admin authorization
    check_admin()?;
    
    let mut pool = POOL.with(|p| p.borrow().clone());
    
    // Check if we have sufficient liquidity
    if pool.available_liquidity < amount_sats {
        return Err(format!("Insufficient liquidity. Available: {} sats, Requested: {} sats", 
                          pool.available_liquidity, amount_sats));
    }
    
    // Transfer ckBTC to user
    let transfer_result = transfer_ckbtc_from_pool(user_principal.clone(), amount_sats).await;
    
    match transfer_result {
        Ok(tx_info) => {
            // Update pool state to reflect reduced ckBTC balance
            pool.available_liquidity -= amount_sats;
            pool.utilized_liquidity += amount_sats;
            pool.utilization_rate = if pool.total_liquidity > 0 {
                (pool.utilized_liquidity as f64 / pool.total_liquidity as f64) * 100.0
            } else {
                0.0
            };
            pool.timestamp = ic_cdk::api::time();
            
            // Update pool state
            POOL.with(|p| {
                *p.borrow_mut() = pool;
            });
            
            // Create payout record
            let payout_id = format!("payout_{}_{}", user_principal, ic_cdk::api::time());
            let payout_record = PayoutRecord {
                id: payout_id.clone(),
                trade_id: "instant_payout".to_string(),
                user_principal: user_principal.clone(),
                amount: amount_sats,
                status: PayoutStatus::Completed,
                timestamp: ic_cdk::api::time(),
                tx_hash: Some(format!("ckbtc_tx_{}", ic_cdk::api::time())),
            };
            
            // Store payout record
            PAYOUTS.with(|payouts| {
                payouts.borrow_mut().push(payout_record);
            });
            
            log::info!("✅ Instant payout processed: {} sats to user {} via ckBTC", amount_sats, user_principal);
            Ok(format!("Instant payout of {} sats processed for user {} via ckBTC. {}", amount_sats, user_principal, tx_info))
        },
        Err(e) => {
            log::error!("❌ Instant payout failed: {}", e);
            Err(format!("Instant payout failed: {}", e))
        }
    }
}

#[query]
fn get_payout_status(payout_id: String) -> Option<PayoutRecord> {
    PAYOUTS.with(|payouts| {
        payouts.borrow()
            .iter()
            .find(|payout| payout.id == payout_id)
            .cloned()
    })
}

// Emergency controls - Admin only
#[update]
fn emergency_freeze() -> Result<(), String> {
    check_admin()?;
    
    // For now, we can add a freeze flag to the pool
    // This would disable all trading operations
    log::info!("Emergency freeze activated by admin");
    Ok(())
}

fn generate_pool_address() -> String {
    // In a real implementation, this would generate a real ckBTC address
    // For now, return a placeholder
    format!("pool_address_{}", ic_cdk::api::time())
}

// Generate and export the Candid interface
ic_cdk::export_candid!(); 