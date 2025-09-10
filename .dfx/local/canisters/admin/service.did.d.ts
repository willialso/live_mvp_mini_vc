import type { Principal } from '@dfinity/principal';
import type { ActorMethod } from '@dfinity/agent';
import type { IDL } from '@dfinity/candid';

export interface AdminConfig {
  'maintenance_mode' : boolean,
  'platform_fee_rate' : number,
  'min_bet_amount' : number,
  'max_total_exposure' : number,
  'circuit_breaker_enabled' : boolean,
  'admin_principal' : Principal,
  'max_bet_amount' : number,
}
export interface AuditLog {
  'action' : string,
  'user' : Principal,
  'timestamp' : bigint,
  'details' : string,
}
export type SystemHealth = { 'Healthy' : null } |
  { 'Maintenance' : null } |
  { 'Critical' : null } |
  { 'Warning' : null };
export interface SystemMetrics {
  'platform_fees' : number,
  'system_health' : SystemHealth,
  'total_trades' : bigint,
  'total_volume' : number,
  'active_users' : number,
  'last_update' : bigint,
}
export interface _SERVICE {
  'get_admin_config' : ActorMethod<[], AdminConfig>,
  'get_audit_log' : ActorMethod<[], Array<AuditLog>>,
  'get_system_metrics' : ActorMethod<[], SystemMetrics>,
  'is_admin' : ActorMethod<[Principal], boolean>,
  'is_maintenance_mode' : ActorMethod<[], boolean>,
  'set_maintenance_mode' : ActorMethod<
    [boolean],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'update_config' : ActorMethod<
    [AdminConfig],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
  'update_system_metrics' : ActorMethod<
    [bigint, number, number, number],
    { 'Ok' : null } |
      { 'Err' : string }
  >,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
