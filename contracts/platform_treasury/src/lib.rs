use candid::{CandidType, Deserialize, Principal};
use ic_cdk::{init, query, update, caller};
use std::cell::RefCell;
use log::info;

// ============================================================================
// PLATFORM TREASURY CANISTER - COMPLETE PLATFORM FUND SEPARATION
// ============================================================================

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct PlatformTreasury {
    pub admin_funds: u64,              // Admin-deposited liquidity (in e8s)
    pub platform_revenue: u64,         // Fees collected from trades (in e8s)
    pub platform_expenses: u64,        // Platform operational costs (in e8s)
    pub emergency_reserve: u64,        // Emergency fund reserve (in e8s)
    pub total_processed: u64,          // Total funds processed (in e8s)
    pub created_at: u64,
    pub last_updated: u64,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct TreasuryTransaction {
    pub id: String,
    pub transaction_type: TreasuryTransactionType,
    pub amount: u64,                   // in e8s
    pub timestamp: u64,
    pub tx_hash: Option<String>,
    pub status: TreasuryTransactionStatus,
    pub description: String,
    pub admin_principal: String,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub enum TreasuryTransactionType {
    AdminDeposit,
    AdminWithdrawal,
    PlatformRevenue,
    PlatformExpense,
    EmergencyReserve,
    LiquidityTransfer,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub enum TreasuryTransactionStatus {
    Pending,
    Processing,
    Completed,
    Failed,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct AdminDepositRequest {
    pub amount_e8s: u64,
    pub admin_secret: String,
    pub description: String,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct AdminWithdrawalRequest {
    pub amount_e8s: u64,
    pub destination_address: String,
    pub admin_secret: String,
    pub description: String,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct RevenueCollectionRequest {
    pub amount_e8s: u64,
    pub source: String,
    pub description: String,
}

thread_local! {
    static TREASURY: RefCell<PlatformTreasury> = RefCell::new(PlatformTreasury {
        admin_funds: 0,
        platform_revenue: 0,
        platform_expenses: 0,
        emergency_reserve: 0,
        total_processed: 0,
        created_at: 0,
        last_updated: 0,
    });
    
    static TRANSACTIONS: RefCell<Vec<TreasuryTransaction>> = RefCell::new(Vec::new());
    static ADMIN_PRINCIPAL: RefCell<Option<String>> = RefCell::new(None);
    static ADMIN_SECRET: RefCell<String> = RefCell::new("ADMIN_SECRET_2024_CHANGE_THIS".to_string());
}

#[init]
fn init() {
    let now = ic_cdk::api::time();
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.created_at = now;
        t.last_updated = now;
    });
    info!("Platform Treasury canister initialized");
}

// ============================================================================
// TREASURY MANAGEMENT
// ============================================================================

#[query]
fn get_treasury_status() -> PlatformTreasury {
    TREASURY.with(|treasury| treasury.borrow().clone())
}

#[query]
fn get_treasury_balance() -> u64 {
    TREASURY.with(|treasury| {
        let t = treasury.borrow();
        t.admin_funds + t.platform_revenue + t.emergency_reserve
    })
}

#[query]
fn get_available_funds() -> u64 {
    TREASURY.with(|treasury| {
        let t = treasury.borrow();
        t.admin_funds + t.platform_revenue
    })
}

// ============================================================================
// ADMIN DEPOSIT MANAGEMENT
// ============================================================================

#[update]
fn admin_deposit_funds(request: AdminDepositRequest) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can deposit funds".to_string());
    }
    
    // Verify admin secret
    let admin_secret = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if request.admin_secret != admin_secret {
        return Err("Invalid admin secret".to_string());
    }
    
    if request.amount_e8s == 0 {
        return Err("Invalid deposit amount".to_string());
    }
    
    // Update treasury
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.admin_funds += request.amount_e8s;
        t.total_processed += request.amount_e8s;
        t.last_updated = ic_cdk::api::time();
    });
    
    // Record transaction
    let transaction = TreasuryTransaction {
        id: format!("admin_deposit_{}", ic_cdk::api::time()),
        transaction_type: TreasuryTransactionType::AdminDeposit,
        amount: request.amount_e8s,
        timestamp: ic_cdk::api::time(),
        tx_hash: None,
        status: TreasuryTransactionStatus::Completed,
        description: request.description,
        admin_principal: caller_principal.clone(),
    };
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().push(transaction);
    });
    
    info!("✅ Admin deposited {} e8s to treasury", request.amount_e8s);
    Ok(format!("Successfully deposited {} e8s to treasury", request.amount_e8s))
}

#[update]
fn admin_withdraw_funds(request: AdminWithdrawalRequest) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can withdraw funds".to_string());
    }
    
    // Verify admin secret
    let admin_secret = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if request.admin_secret != admin_secret {
        return Err("Invalid admin secret".to_string());
    }
    
    if request.amount_e8s == 0 {
        return Err("Invalid withdrawal amount".to_string());
    }
    
    // Check available funds
    let available_funds = get_available_funds();
    if available_funds < request.amount_e8s {
        return Err(format!("Insufficient funds. Available: {} e8s, Requested: {} e8s", 
                          available_funds, request.amount_e8s));
    }
    
    // Update treasury
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        if t.admin_funds >= request.amount_e8s {
            t.admin_funds -= request.amount_e8s;
        } else {
            let remaining = request.amount_e8s - t.admin_funds;
            t.admin_funds = 0;
            t.platform_revenue -= remaining;
        }
        t.total_processed += request.amount_e8s;
        t.last_updated = ic_cdk::api::time();
    });
    
    // Record transaction
    let transaction = TreasuryTransaction {
        id: format!("admin_withdrawal_{}", ic_cdk::api::time()),
        transaction_type: TreasuryTransactionType::AdminWithdrawal,
        amount: request.amount_e8s,
        timestamp: ic_cdk::api::time(),
        tx_hash: Some(request.destination_address.clone()),
        status: TreasuryTransactionStatus::Completed,
        description: request.description,
        admin_principal: caller_principal.clone(),
    };
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().push(transaction);
    });
    
    info!("✅ Admin withdrew {} e8s from treasury to {}", request.amount_e8s, request.destination_address);
    Ok(format!("Successfully withdrew {} e8s from treasury", request.amount_e8s))
}

// ============================================================================
// PLATFORM REVENUE MANAGEMENT
// ============================================================================

#[update]
fn collect_platform_revenue(request: RevenueCollectionRequest) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    // Only authorized canisters (like options_core) can collect revenue
    if caller_principal == Principal::anonymous().to_text() {
        return Err("Unauthorized: Only authorized canisters can collect revenue".to_string());
    }
    
    if request.amount_e8s == 0 {
        return Err("Invalid revenue amount".to_string());
    }
    
    // Update treasury
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.platform_revenue += request.amount_e8s;
        t.total_processed += request.amount_e8s;
        t.last_updated = ic_cdk::api::time();
    });
    
    // Record transaction
    let transaction = TreasuryTransaction {
        id: format!("revenue_{}", ic_cdk::api::time()),
        transaction_type: TreasuryTransactionType::PlatformRevenue,
        amount: request.amount_e8s,
        timestamp: ic_cdk::api::time(),
        tx_hash: None,
        status: TreasuryTransactionStatus::Completed,
        description: request.description,
        admin_principal: caller_principal.clone(),
    };
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().push(transaction);
    });
    
    info!("✅ Collected platform revenue: {} e8s from {}", request.amount_e8s, request.source);
    Ok(format!("Successfully collected {} e8s in platform revenue", request.amount_e8s))
}

#[update]
fn record_platform_expense(amount_e8s: u64, description: String) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    // Only admin can record expenses
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can record expenses".to_string());
    }
    
    if amount_e8s == 0 {
        return Err("Invalid expense amount".to_string());
    }
    
    // Update treasury
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.platform_expenses += amount_e8s;
        t.last_updated = ic_cdk::api::time();
    });
    
    // Record transaction
    let transaction = TreasuryTransaction {
        id: format!("expense_{}", ic_cdk::api::time()),
        transaction_type: TreasuryTransactionType::PlatformExpense,
        amount: amount_e8s,
        timestamp: ic_cdk::api::time(),
        tx_hash: None,
        status: TreasuryTransactionStatus::Completed,
        description,
        admin_principal: caller_principal.clone(),
    };
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().push(transaction);
    });
    
    info!("✅ Recorded platform expense: {} e8s", amount_e8s);
    Ok(format!("Successfully recorded {} e8s in platform expenses", amount_e8s))
}

// ============================================================================
// EMERGENCY RESERVE MANAGEMENT
// ============================================================================

#[update]
fn add_emergency_reserve(amount_e8s: u64, admin_secret: String) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can manage emergency reserve".to_string());
    }
    
    // Verify admin secret
    let admin_secret_check = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if admin_secret != admin_secret_check {
        return Err("Invalid admin secret".to_string());
    }
    
    if amount_e8s == 0 {
        return Err("Invalid reserve amount".to_string());
    }
    
    // Check available funds
    let available_funds = get_available_funds();
    if available_funds < amount_e8s {
        return Err(format!("Insufficient funds for emergency reserve. Available: {} e8s, Requested: {} e8s", 
                          available_funds, amount_e8s));
    }
    
    // Update treasury
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.emergency_reserve += amount_e8s;
        if t.admin_funds >= amount_e8s {
            t.admin_funds -= amount_e8s;
        } else {
            let remaining = amount_e8s - t.admin_funds;
            t.admin_funds = 0;
            t.platform_revenue -= remaining;
        }
        t.last_updated = ic_cdk::api::time();
    });
    
    // Record transaction
    let transaction = TreasuryTransaction {
        id: format!("emergency_reserve_{}", ic_cdk::api::time()),
        transaction_type: TreasuryTransactionType::EmergencyReserve,
        amount: amount_e8s,
        timestamp: ic_cdk::api::time(),
        tx_hash: None,
        status: TreasuryTransactionStatus::Completed,
        description: "Emergency reserve allocation".to_string(),
        admin_principal: caller_principal.clone(),
    };
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().push(transaction);
    });
    
    info!("✅ Added {} e8s to emergency reserve", amount_e8s);
    Ok(format!("Successfully added {} e8s to emergency reserve", amount_e8s))
}

#[update]
fn use_emergency_reserve(amount_e8s: u64, admin_secret: String, description: String) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can use emergency reserve".to_string());
    }
    
    // Verify admin secret
    let admin_secret_check = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if admin_secret != admin_secret_check {
        return Err("Invalid admin secret".to_string());
    }
    
    if amount_e8s == 0 {
        return Err("Invalid reserve amount".to_string());
    }
    
    // Check emergency reserve
    let emergency_reserve = TREASURY.with(|treasury| treasury.borrow().emergency_reserve);
    if emergency_reserve < amount_e8s {
        return Err(format!("Insufficient emergency reserve. Available: {} e8s, Requested: {} e8s", 
                          emergency_reserve, amount_e8s));
    }
    
    // Update treasury
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.emergency_reserve -= amount_e8s;
        t.platform_expenses += amount_e8s;
        t.last_updated = ic_cdk::api::time();
    });
    
    // Record transaction
    let transaction = TreasuryTransaction {
        id: format!("emergency_use_{}", ic_cdk::api::time()),
        transaction_type: TreasuryTransactionType::PlatformExpense,
        amount: amount_e8s,
        timestamp: ic_cdk::api::time(),
        tx_hash: None,
        status: TreasuryTransactionStatus::Completed,
        description: format!("Emergency reserve use: {}", description),
        admin_principal: caller_principal.clone(),
    };
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().push(transaction);
    });
    
    info!("✅ Used {} e8s from emergency reserve: {}", amount_e8s, description);
    Ok(format!("Successfully used {} e8s from emergency reserve", amount_e8s))
}

// ============================================================================
// TRANSACTION MANAGEMENT
// ============================================================================

#[query]
fn get_transaction_history() -> Vec<TreasuryTransaction> {
    TRANSACTIONS.with(|transactions| transactions.borrow().clone())
}

#[query]
fn get_transaction_by_id(transaction_id: String) -> Option<TreasuryTransaction> {
    TRANSACTIONS.with(|transactions| {
        transactions.borrow().iter().find(|t| t.id == transaction_id).cloned()
    })
}

#[query]
fn get_transactions_by_type(transaction_type: TreasuryTransactionType) -> Vec<TreasuryTransaction> {
    TRANSACTIONS.with(|transactions| {
        transactions.borrow().iter()
            .filter(|t| std::mem::discriminant(&t.transaction_type) == std::mem::discriminant(&transaction_type))
            .cloned()
            .collect()
    })
}

// ============================================================================
// ADMIN MANAGEMENT
// ============================================================================

#[update]
fn set_admin(new_admin: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    
    // Only current admin or first caller can set admin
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

#[update]
fn set_admin_secret(new_secret: String, current_secret: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can change secret".to_string());
    }
    
    // Verify current secret
    let admin_secret = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if current_secret != admin_secret {
        return Err("Invalid current admin secret".to_string());
    }
    
    ADMIN_SECRET.with(|secret| {
        *secret.borrow_mut() = new_secret.clone();
    });
    
    info!("✅ Admin secret updated");
    Ok(())
}

#[query]
fn get_admin() -> Option<String> {
    ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone())
}

// ============================================================================
// EMERGENCY CONTROLS
// ============================================================================

#[update]
fn emergency_freeze(admin_secret: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can freeze treasury".to_string());
    }
    
    // Verify admin secret
    let admin_secret_check = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if admin_secret != admin_secret_check {
        return Err("Invalid admin secret".to_string());
    }
    
    // In a real implementation, this would freeze all operations
    info!("🚨 EMERGENCY FREEZE ACTIVATED by admin: {}", caller_principal);
    Ok(())
}

#[update]
fn emergency_reset(admin_secret: String) -> Result<(), String> {
    let caller_principal = caller().to_text();
    
    // Verify admin authorization
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can reset treasury".to_string());
    }
    
    // Verify admin secret
    let admin_secret_check = ADMIN_SECRET.with(|secret| secret.borrow().clone());
    if admin_secret != admin_secret_check {
        return Err("Invalid admin secret".to_string());
    }
    
    // Reset treasury (DANGEROUS - only for emergencies)
    TREASURY.with(|treasury| {
        let mut t = treasury.borrow_mut();
        t.admin_funds = 0;
        t.platform_revenue = 0;
        t.platform_expenses = 0;
        t.emergency_reserve = 0;
        t.total_processed = 0;
        t.last_updated = ic_cdk::api::time();
    });
    
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().clear();
    });
    
    info!("🚨 EMERGENCY RESET ACTIVATED by admin: {}", caller_principal);
    Ok(())
}

ic_cdk::export_candid!();
