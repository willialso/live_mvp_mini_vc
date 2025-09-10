use candid::{CandidType, Deserialize, Principal};
use ic_cdk::{api::caller, init, query, update};
use std::cell::RefCell;
use std::collections::HashMap;

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct AdminConfig {
    pub admin_principal: Principal,
    pub maintenance_mode: bool,
    pub min_bet_amount: f64,
    pub max_bet_amount: f64,
    pub platform_fee_rate: f64,
    pub max_total_exposure: f64,
    pub circuit_breaker_enabled: bool,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct SystemMetrics {
    pub total_volume: f64,
    pub total_trades: u64,
    pub active_users: u32,
    pub platform_fees: f64,
    pub system_health: SystemHealth,
    pub last_updated: u64,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub enum SystemHealth {
    Healthy,
    Warning,
    Critical,
    Maintenance,
}

#[derive(CandidType, Deserialize, Clone, Debug)]
pub struct AuditLog {
    pub action: String,
    pub user: String,
    pub details: String,
    pub timestamp: u64,
}

thread_local! {
    static CONFIG: RefCell<AdminConfig> = RefCell::new(AdminConfig {
        admin_principal: Principal::anonymous(),
        maintenance_mode: false,
        min_bet_amount: 0.00000005, // $0.01 at ~$111k BTC price (TEMPORARY FOR TESTING - EASY REVERT)
        max_bet_amount: 1.0,
        platform_fee_rate: 0.02,
        max_total_exposure: 10000.0,
        circuit_breaker_enabled: false,
    });
    
    static METRICS: RefCell<SystemMetrics> = RefCell::new(SystemMetrics {
        total_volume: 0.0,
        total_trades: 0,
        active_users: 0,
        platform_fees: 0.0,
        system_health: SystemHealth::Healthy,
        last_updated: 0,
    });
    
    
    static AUDIT_LOG: RefCell<Vec<AuditLog>> = RefCell::new(Vec::new());
}

#[init]
fn init() {
    let caller = caller();
    CONFIG.with(|config| {
        *config.borrow_mut() = AdminConfig {
            admin_principal: caller,
            maintenance_mode: false,
            min_bet_amount: 0.00000005, // $0.01 at ~$111k BTC price (TEMPORARY FOR TESTING - EASY REVERT)
            max_bet_amount: 1.0,
            platform_fee_rate: 0.02,
            max_total_exposure: 10000.0,
            circuit_breaker_enabled: false,
        };
    });
    
    add_audit_log("system", "init", "System initialized", true);
}

#[update]
fn update_config(new_config: AdminConfig) -> Result<(), String> {
    if !is_admin(caller()) {
        return Err("Unauthorized".to_string());
    }
    
    CONFIG.with(|config| {
        *config.borrow_mut() = new_config.clone();
    });
    
    add_audit_log("admin", "update_config", &format!("Config updated: {:?}", new_config), true);
    Ok(())
}

#[update]
fn set_maintenance_mode(enabled: bool) -> Result<(), String> {
    if !is_admin(caller()) {
        return Err("Unauthorized".to_string());
    }
    
    CONFIG.with(|config| {
        config.borrow_mut().maintenance_mode = enabled;
    });
    
    let action = if enabled { "enable" } else { "disable" };
    add_audit_log("admin", "maintenance_mode", &format!("Maintenance mode {}", action), true);
    Ok(())
}

#[update]
fn update_system_metrics(metrics: SystemMetrics) -> Result<(), String> {
    if !is_admin(caller()) {
        return Err("Unauthorized".to_string());
    }
    
    METRICS.with(|m| {
        *m.borrow_mut() = metrics;
    });
    
    add_audit_log("admin", "update_metrics", "System metrics updated", true);
    Ok(())
}

#[query]
fn get_admin_config() -> AdminConfig {
    CONFIG.with(|config| config.borrow().clone())
}

#[query]
fn get_system_metrics() -> SystemMetrics {
    METRICS.with(|metrics| metrics.borrow().clone())
}


#[query]
fn get_audit_log(limit: Option<u32>) -> Vec<AuditLog> {
    let limit = limit.unwrap_or(100);
    AUDIT_LOG.with(|log| {
        let log_ref = log.borrow();
        log_ref.iter().rev().take(limit as usize).cloned().collect()
    })
}

#[query]
fn is_maintenance_mode() -> bool {
    CONFIG.with(|config| config.borrow().maintenance_mode)
}

#[query]
fn is_admin(principal: Principal) -> bool {
    CONFIG.with(|config| config.borrow().admin_principal == principal)
}

fn add_audit_log(user: &str, action: &str, details: &str, _success: bool) {
    let log_entry = AuditLog {
        action: action.to_string(),
        user: user.to_string(),
        details: details.to_string(),
        timestamp: ic_cdk::api::time(),
    };
    
    AUDIT_LOG.with(|log| {
        log.borrow_mut().push(log_entry);
    });
}

ic_cdk::export_candid!(); 