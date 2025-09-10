use candid::{CandidType, Deserialize, Principal};
use ic_cdk::{init, query, update, caller};
use ic_cdk::api;
use std::cell::RefCell;
use std::collections::HashMap;
use log::info;

// ============================================================================
// USER WALLET CANISTER - COMPLETE USER FUND SEPARATION
// ============================================================================

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct UserWallet {
    pub principal: String,
    pub ckbtc_balance: u64,           // Real ckBTC balance from ledger (in e8s)
    pub platform_balance: u64,        // Platform trading balance (in e8s)
    pub deposit_address: String,       // User's Bitcoin deposit address
    pub total_deposited: u64,         // Total deposited (in e8s)
    pub total_withdrawn: u64,         // Total withdrawn (in e8s)
    pub total_trades: u64,            // Total trades executed
    pub total_winnings: u64,          // Total winnings (in e8s)
    pub created_at: u64,
    pub last_activity: u64,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct Transaction {
    pub id: String,
    pub transaction_type: TransactionType,
    pub amount: u64,                  // in e8s
    pub timestamp: u64,
    pub tx_hash: Option<String>,
    pub status: TransactionStatus,
    pub description: String,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub enum TransactionType {
    Deposit,
    Withdrawal,
    Trade,
    Payout,
    Fee,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub enum TransactionStatus {
    Pending,
    Processing,
    Completed,
    Failed,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct DepositRequest {
    pub amount_e8s: u64,
    pub source_address: String,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct WithdrawalRequest {
    pub amount_e8s: u64,
    pub destination_address: String,
}

// ckBTC Account structure for ledger calls
#[derive(CandidType, Deserialize)]
pub struct Account {
    pub owner: Principal,
    pub subaccount: Option<Vec<u8>>,
}

// ckBTC Minter argument structures
#[derive(CandidType, Deserialize)]
struct GetBtcAddressArgs {
    owner: Option<Principal>,
    subaccount: Option<Vec<u8>>,
}

#[derive(CandidType, Deserialize)]
struct UpdateBalanceArgs {
    owner: Option<Principal>,
    subaccount: Option<Vec<u8>>,
}

thread_local! {
    static USER_WALLETS: RefCell<HashMap<String, UserWallet>> = RefCell::new(HashMap::new());
    static TRANSACTIONS: RefCell<HashMap<String, Vec<Transaction>>> = RefCell::new(HashMap::new());
    static ADMIN_PRINCIPAL: RefCell<Option<String>> = RefCell::new(None);
}

#[init]
fn init() {
    info!("User Wallet canister initialized");
}

// ============================================================================
// USER WALLET MANAGEMENT
// ============================================================================

#[update]
async fn create_user_wallet() -> Result<UserWallet, String> {
    let caller_principal = caller().to_text();
    
    // Check if wallet already exists
    let wallet_exists = USER_WALLETS.with(|wallets| {
        wallets.borrow().contains_key(&caller_principal)
    });
    
    if wallet_exists {
        return Err("User wallet already exists".to_string());
    }
    
    // Generate Bitcoin deposit address via ckBTC minter
    let deposit_address = generate_btc_deposit_address(caller_principal.clone()).await?;
    
    // Get real ckBTC balance from ledger
    let ckbtc_balance = check_ckbtc_balance(caller_principal.clone()).await.unwrap_or(0);
    
    // Create new user wallet
    let wallet = UserWallet {
        principal: caller_principal.clone(),
        ckbtc_balance,
        platform_balance: 0,
        deposit_address,
        total_deposited: 0,
        total_withdrawn: 0,
        total_trades: 0,
        total_winnings: 0,
        created_at: ic_cdk::api::time(),
        last_activity: ic_cdk::api::time(),
    };
    
    // Store wallet
    USER_WALLETS.with(|wallets| {
        wallets.borrow_mut().insert(caller_principal.clone(), wallet.clone());
    });
    
    // Initialize transaction history
    TRANSACTIONS.with(|transactions| {
        transactions.borrow_mut().insert(caller_principal.clone(), Vec::new());
    });
    
    info!("✅ Created user wallet for {} with deposit address: {}", caller_principal, wallet.deposit_address);
    Ok(wallet)
}

#[query]
fn get_user_wallet() -> Result<UserWallet, String> {
    let caller_principal = caller().to_text();
    
    USER_WALLETS.with(|wallets| {
        let wallets = wallets.borrow();
        if let Some(wallet) = wallets.get(&caller_principal) {
            Ok(wallet.clone())
        } else {
            Err("User wallet not found. Please create a wallet first.".to_string())
        }
    })
}

#[query]
fn get_user_wallet_by_principal(principal: String) -> Result<UserWallet, String> {
    USER_WALLETS.with(|wallets| {
        let wallets = wallets.borrow();
        if let Some(wallet) = wallets.get(&principal) {
            Ok(wallet.clone())
        } else {
            Err("User wallet not found".to_string())
        }
    })
}

// ============================================================================
// BALANCE MANAGEMENT
// ============================================================================

#[update]
async fn sync_ckbtc_balance() -> Result<u64, String> {
    let caller_principal = caller().to_text();
    
    // Get real ckBTC balance from ledger
    let real_balance = check_ckbtc_balance(caller_principal.clone()).await?;
    
    // Update wallet with real balance
    USER_WALLETS.with(|wallets| {
        let mut wallets = wallets.borrow_mut();
        if let Some(wallet) = wallets.get_mut(&caller_principal) {
            wallet.ckbtc_balance = real_balance;
            wallet.last_activity = ic_cdk::api::time();
        }
    });
    
    info!("✅ Synced ckBTC balance for {}: {} e8s", caller_principal, real_balance);
    Ok(real_balance)
}

#[update]
fn update_platform_balance(amount_e8s: u64, operation: String) -> Result<u64, String> {
    let caller_principal = caller().to_text();
    
    USER_WALLETS.with(|wallets| {
        let mut wallets = wallets.borrow_mut();
        if let Some(wallet) = wallets.get_mut(&caller_principal) {
            match operation.as_str() {
                "add" => {
                    wallet.platform_balance += amount_e8s;
                    wallet.total_deposited += amount_e8s;
                },
                "subtract" => {
                    if wallet.platform_balance < amount_e8s {
                        return Err("Insufficient platform balance".to_string());
                    }
                    wallet.platform_balance -= amount_e8s;
                },
                "set" => {
                    wallet.platform_balance = amount_e8s;
                },
                _ => return Err("Invalid operation".to_string()),
            }
            wallet.last_activity = ic_cdk::api::time();
            Ok(wallet.platform_balance)
        } else {
            Err("User wallet not found".to_string())
        }
    })
}

// ============================================================================
// REAL-TIME BALANCE SYNCHRONIZATION
// ============================================================================

#[update]
async fn sync_platform_balance_with_ledger() -> Result<u64, String> {
    let caller_principal = caller().to_text();
    
    // Get real ckBTC balance from ledger
    let real_balance = check_ckbtc_balance(caller_principal.clone()).await?;
    
    // Update platform balance to match ledger
    USER_WALLETS.with(|wallets| {
        let mut wallets = wallets.borrow_mut();
        if let Some(wallet) = wallets.get_mut(&caller_principal) {
            // Sync platform balance with actual ckBTC balance
            wallet.platform_balance = real_balance;
            wallet.ckbtc_balance = real_balance;
            wallet.last_activity = ic_cdk::api::time();
            
            // Log balance sync
            info!("✅ Balance synced for {}: {} e8s", caller_principal, real_balance);
        }
    });
    
    Ok(real_balance)
}

#[update]
async fn verify_balance_for_trade(amount_e8s: u64) -> Result<bool, String> {
    let caller_principal = caller().to_text();
    
    // Get real balance from ledger
    let real_balance = check_ckbtc_balance(caller_principal.clone()).await?;
    
    // Check if sufficient balance
    if real_balance < amount_e8s {
        return Ok(false);
    }
    
    // Update stored balance
    USER_WALLETS.with(|wallets| {
        let mut wallets = wallets.borrow_mut();
        if let Some(wallet) = wallets.get_mut(&caller_principal) {
            wallet.platform_balance = real_balance;
            wallet.ckbtc_balance = real_balance;
        }
    });
    
    Ok(true)
}

// ============================================================================
// TRANSACTION MANAGEMENT
// ============================================================================

#[update]
fn add_transaction(transaction: Transaction) -> Result<String, String> {
    let caller_principal = caller().to_text();
    
    TRANSACTIONS.with(|transactions| {
        let mut transactions = transactions.borrow_mut();
        if let Some(user_transactions) = transactions.get_mut(&caller_principal) {
            user_transactions.push(transaction.clone());
            
            // Keep only last 1000 transactions
            if user_transactions.len() > 1000 {
                *user_transactions = user_transactions[user_transactions.len() - 1000..].to_vec();
            }
            
            Ok(transaction.id)
        } else {
            Err("User wallet not found".to_string())
        }
    })
}

#[query]
fn get_transaction_history() -> Result<Vec<Transaction>, String> {
    let caller_principal = caller().to_text();
    
    TRANSACTIONS.with(|transactions| {
        let transactions = transactions.borrow();
        if let Some(user_transactions) = transactions.get(&caller_principal) {
            Ok(user_transactions.clone())
        } else {
            Err("User wallet not found".to_string())
        }
    })
}

#[query]
fn get_transaction_by_id(transaction_id: String) -> Result<Transaction, String> {
    let caller_principal = caller().to_text();
    
    TRANSACTIONS.with(|transactions| {
        let transactions = transactions.borrow();
        if let Some(user_transactions) = transactions.get(&caller_principal) {
            if let Some(transaction) = user_transactions.iter().find(|t| t.id == transaction_id) {
                Ok(transaction.clone())
            } else {
                Err("Transaction not found".to_string())
            }
        } else {
            Err("User wallet not found".to_string())
        }
    })
}

// ============================================================================
// ckBTC INTEGRATION
// ============================================================================

#[update]
async fn generate_btc_deposit_address(user_principal: String) -> Result<String, String> {
    info!("Generating Bitcoin deposit address for user: {}", user_principal);
    
    let user_principal_obj = Principal::from_text(&user_principal)
        .map_err(|e| format!("Invalid user principal: {}", e))?;
    
    // Call ckBTC minter to get Bitcoin deposit address
    let ckbtc_minter_id = "mqygn-kiaaa-aaaar-qaadq-cai"; // Mainnet ckBTC minter
    
    let get_address_args = candid::encode_args((GetBtcAddressArgs {
        owner: Some(user_principal_obj),
        subaccount: None::<Vec<u8>>,
    },)).map_err(|e| format!("Failed to encode get_btc_address arguments: {}", e))?;
    
    match api::call::call_raw(
        Principal::from_text(ckbtc_minter_id).map_err(|e| format!("Invalid ckBTC minter ID: {}", e))?,
        "get_btc_address",
        &get_address_args,
        0,
    ).await {
        Ok(response) => {
            match candid::decode_one::<String>(&response) {
                Ok(btc_address) => {
                    info!("✅ Generated Bitcoin deposit address for user {}: {}", user_principal, btc_address);
                    Ok(btc_address)
                }
                Err(e) => {
                    let error_msg = format!("Failed to decode Bitcoin address response: {:?}", e);
                    info!("❌ {}", error_msg);
                    Err(error_msg)
                }
            }
        }
        Err(e) => {
            let error_msg = format!("Failed to get Bitcoin address from ckBTC minter: {:?}", e);
            info!("❌ {}", error_msg);
            Err(error_msg)
        }
    }
}

#[update]
async fn check_ckbtc_balance(user_principal: String) -> Result<u64, String> {
    let ckbtc_canister_id = "mxzaz-hqaaa-aaaar-qaada-cai"; // Mainnet ckBTC ledger
    
    let user_principal_obj = Principal::from_text(&user_principal)
        .map_err(|e| format!("Invalid principal: {}", e))?;
    
    let account = Account {
        owner: user_principal_obj,
        subaccount: None,
    };
    
    let account_args = candid::encode_args((account,)).map_err(|e| format!("Failed to encode account arguments: {}", e))?;
    
    match api::call::call_raw(
        Principal::from_text(ckbtc_canister_id).map_err(|e| format!("Invalid ckBTC canister ID: {}", e))?,
        "icrc1_balance_of",
        &account_args,
        0,
    ).await {
        Ok(response) => {
            match candid::decode_one::<candid::Nat>(&response) {
                Ok(balance_nat) => {
                    let balance_e8s = balance_nat.0.to_string().parse::<u64>().unwrap_or(0);
                    info!("✅ ckBTC balance for {}: {} e8s", user_principal, balance_e8s);
                    Ok(balance_e8s)
                }
                Err(e) => {
                    let error_msg = format!("Failed to decode ckBTC balance response: {:?}", e);
                    info!("❌ {}", error_msg);
                    Err(error_msg)
                }
            }
        }
        Err(e) => {
            let error_msg = format!("Failed to query ckBTC balance: {:?}", e);
            info!("❌ {}", error_msg);
            Err(error_msg)
        }
    }
}

// ============================================================================
// ADMIN FUNCTIONS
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

#[query]
fn get_admin() -> Option<String> {
    ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone())
}

#[query]
fn get_all_wallets() -> Result<Vec<UserWallet>, String> {
    let caller_principal = caller().to_text();
    let admin_principal = ADMIN_PRINCIPAL.with(|admin| admin.borrow().clone());
    
    if admin_principal.is_none() || admin_principal.unwrap() != caller_principal {
        return Err("Unauthorized: Only admin can view all wallets".to_string());
    }
    
    USER_WALLETS.with(|wallets| {
        Ok(wallets.borrow().values().cloned().collect())
    })
}

#[query]
fn get_wallet_count() -> u64 {
    USER_WALLETS.with(|wallets| {
        wallets.borrow().len() as u64
    })
}

ic_cdk::export_candid!();
