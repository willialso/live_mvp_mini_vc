export const idlFactory = ({ IDL }) => {
  const AdminConfig = IDL.Record({
    'maintenance_mode' : IDL.Bool,
    'platform_fee_rate' : IDL.Float64,
    'min_bet_amount' : IDL.Float64,
    'max_total_exposure' : IDL.Float64,
    'circuit_breaker_enabled' : IDL.Bool,
    'admin_principal' : IDL.Principal,
    'max_bet_amount' : IDL.Float64,
  });
  const AuditLog = IDL.Record({
    'action' : IDL.Text,
    'user' : IDL.Principal,
    'timestamp' : IDL.Nat64,
    'details' : IDL.Text,
  });
  const SystemHealth = IDL.Variant({
    'Healthy' : IDL.Null,
    'Maintenance' : IDL.Null,
    'Critical' : IDL.Null,
    'Warning' : IDL.Null,
  });
  const SystemMetrics = IDL.Record({
    'platform_fees' : IDL.Float64,
    'system_health' : SystemHealth,
    'total_trades' : IDL.Nat64,
    'total_volume' : IDL.Float64,
    'active_users' : IDL.Nat32,
    'last_update' : IDL.Nat64,
  });
  return IDL.Service({
    'get_admin_config' : IDL.Func([], [AdminConfig], ['query']),
    'get_audit_log' : IDL.Func([], [IDL.Vec(AuditLog)], ['query']),
    'get_system_metrics' : IDL.Func([], [SystemMetrics], ['query']),
    'is_admin' : IDL.Func([IDL.Principal], [IDL.Bool], ['query']),
    'is_maintenance_mode' : IDL.Func([], [IDL.Bool], ['query']),
    'set_maintenance_mode' : IDL.Func(
        [IDL.Bool],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'update_config' : IDL.Func(
        [AdminConfig],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
    'update_system_metrics' : IDL.Func(
        [IDL.Nat64, IDL.Float64, IDL.Nat32, IDL.Float64],
        [IDL.Variant({ 'Ok' : IDL.Null, 'Err' : IDL.Text })],
        [],
      ),
  });
};
export const init = ({ IDL }) => { return []; };
