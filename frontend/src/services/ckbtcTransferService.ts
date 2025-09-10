import { Actor, HttpAgent } from '@dfinity/agent';
import { Principal } from '@dfinity/principal';
import { IDL } from '@dfinity/candid';
import { optionsCoreService } from './optionsCoreService';
import { amountToE8s, logBigInt } from '../utils/bigIntSerialization';

// ckBTC Transfer Service for REAL transfers
export class CkBtcTransferService {
  private agent: HttpAgent;
  private principal: string | null = null;
  private identity: any = null;
  private ckbtcLedgerId = 'mxzaz-hqaaa-aaaar-qaada-cai'; // Mainnet ckBTC ledger
  private platformPrincipal = 'o5uey-rqaaa-aaaag-augca-cai'; // Platform Treasury canister principal (CORRECTED)

  constructor() {
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
    });
  }

  // Set the authenticated principal and identity
  setPrincipal(principal: string) {
    this.principal = principal;
  }

  // Set the authenticated identity (CRITICAL FIX)
  setIdentity(identity: any) {
    this.identity = identity;
    this.agent = new HttpAgent({
      host: 'https://ic0.app',
      identity: identity, // Use the authenticated identity
    });
    console.log('🔧 FIXED: HttpAgent now uses authenticated identity');
  }

  // ICRC-2 Approve: User authorizes platform to spend their ckBTC (FRONTEND - USER AUTHORIZATION)
  async approvePlatform(amount: number): Promise<string> {
    try {
      console.log('🚨 APPROVE PLATFORM CALLED - STARTING DEBUG');
      console.log('🔍 Initiating ICRC-2 approve from user wallet (user authorization required):', amount);
      
      if (!this.principal) {
        console.log('❌ NO PRINCIPAL SET IN SERVICE');
        throw new Error('No principal set. Please authenticate first.');
      }
      
      console.log('✅ PRINCIPAL IS SET:', this.principal);

      // CRITICAL DEBUG: Check what principal the HttpAgent is using
      const agentPrincipal = await this.agent.getPrincipal();
      console.log('🔍 HttpAgent principal:', agentPrincipal.toText());
      console.log('🔍 Service principal:', this.principal);
      console.log('🔍 Principal match:', agentPrincipal.toText() === this.principal);

      // Create the ckBTC ledger actor with proper IDL
      const ckbtcLedger = Actor.createActor(
        this.createCkbtcLedgerIdl(),
        {
          agent: this.agent,
          canisterId: this.ckbtcLedgerId,
        }
      );

      // Convert amount to e8s (satoshis) - MUST use BigInt for IDL.Nat
      const amountE8s = amountToE8s(amount);
      logBigInt('Amount E8s', amountE8s);

      // Create approve arguments
      const approveArgs = {
        from_subaccount: [], // Optional Vec<Nat8> - use empty array for none
        spender: {
          owner: Principal.fromText(this.platformPrincipal),
          subaccount: [] // Optional Vec<Nat8> - use empty array for none
        },
        amount: amountE8s, // REQUIRED BigInt for IDL.Nat
        expires_at: [], // Optional Nat64 - use empty array for none (no expiration)
        fee: [], // Optional Nat - use empty array for none (ledger will use default)
        memo: [], // Optional Vec<Nat8> - use empty array for none
        created_at_time: [] // Optional Nat64 - use empty array for none
      };

      console.log('🔍 Approve arguments:', approveArgs);
      logBigInt('Approve amount', approveArgs.amount);

      // Execute the approve - this will prompt user for authorization
      const result = await ckbtcLedger.icrc2_approve(approveArgs);
      
      console.log('🔍 Approve result:', result);

      if (result && typeof result === 'object' && 'Ok' in result) {
        const blockIndex = (result as any).Ok;
        console.log('✅ ICRC-2 approve successful, block index:', blockIndex);
        
        // Convert BigInt block index to string
        const blockIndexStr = typeof blockIndex === 'bigint' ? blockIndex.toString() : blockIndex.toString();
        
        return blockIndexStr;
      } else if (result && typeof result === 'object' && 'Err' in result) {
        const error = (result as any).Err;
        console.error('❌ ICRC-2 approve failed:', error);
        
        // Handle BigInt in error responses
        let errorMessage = '';
        if (error && typeof error === 'object') {
          if (error.InsufficientFunds && error.InsufficientFunds.balance) {
            const balance = typeof error.InsufficientFunds.balance === 'bigint' 
              ? error.InsufficientFunds.balance.toString() 
              : error.InsufficientFunds.balance;
            errorMessage = `Insufficient funds. Available balance: ${balance}`;
          } else {
            errorMessage = JSON.stringify(error);
          }
        } else {
          errorMessage = String(error);
        }
        
        throw new Error(`Approve failed: ${errorMessage}`);
      } else {
        console.error('❌ Unexpected approve result:', result);
        throw new Error(`Unexpected approve result: ${JSON.stringify(result)}`);
      }

    } catch (error) {
      console.error('❌ Error in ICRC-2 approve:', error);
      throw new Error(`Approve error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Transfer ckBTC from user to platform via BACKEND using ICRC-2 transferFrom
  async transferToPlatform(amount: number): Promise<string> {
    try {
      console.log('🔍 Performing ICRC-2 transfer to platform:', amount);
      
      if (!this.principal) {
        throw new Error('No principal set. Please authenticate first.');
      }

      // Create the ckBTC ledger actor with proper IDL
      const ckbtcLedger = Actor.createActor(
        this.createCkbtcLedgerIdl(),
        {
          agent: this.agent,
          canisterId: this.ckbtcLedgerId,
        }
      );

      // Convert amount to e8s (satoshis) - MUST use BigInt for IDL.Nat
      const amountE8s = amountToE8s(amount);
      logBigInt('Transfer Amount E8s', amountE8s);

      // Create transfer arguments for ICRC-2 transferFrom (correct standard)
      // IMPORTANT: subaccount structure must match the approval
      const transferArgs = {
        from: {
          owner: Principal.fromText(this.principal),
          subaccount: [] // Must match the from_subaccount used in approval (empty array)
        },
        to: {
          owner: Principal.fromText(this.platformPrincipal),
          subaccount: [] // Optional Vec<Nat8> - use empty array for none
        },
        amount: amountE8s, // REQUIRED BigInt for IDL.Nat
        fee: [], // Optional Nat - use empty array for none (ledger will use default)
        memo: [], // Optional Vec<Nat8> - use empty array for none
        created_at_time: [], // Optional Nat64 - use empty array for none
        spender_subaccount: [] // Must match the spender.subaccount used in approval (empty array)
      };

      console.log('🔍 ICRC-2 transferFrom arguments:', transferArgs);

      // Check if approval exists before attempting transfer
      try {
        console.log('🔍 Checking allowance for:', {
          account: {
            owner: this.principal,
            subaccount: []
          },
          spender: {
            owner: this.platformPrincipal,
            subaccount: []
          }
        });
        
        const allowanceResult = await ckbtcLedger.icrc2_allowance({
          account: {
            owner: Principal.fromText(this.principal),
            subaccount: [] // Must match the from_subaccount used in approval
          },
          spender: {
            owner: Principal.fromText(this.platformPrincipal),
            subaccount: [] // Must match the spender.subaccount used in approval
          }
        }) as any;
        console.log('🔍 Current allowance result:', allowanceResult);
        
        if (allowanceResult.allowance < amountE8s) {
          console.error('❌ Insufficient allowance:', {
            required: amountE8s.toString(),
            available: allowanceResult.allowance.toString(),
            expires_at: allowanceResult.expires_at
          });
          throw new Error(`Insufficient allowance. Required: ${amountE8s}, Available: ${allowanceResult.allowance}`);
        }
        
        console.log('✅ Allowance check passed:', {
          allowance: allowanceResult.allowance.toString(),
          expires_at: allowanceResult.expires_at
        });
      } catch (error) {
        console.error('❌ Allowance check failed:', error);
        console.error('❌ This might mean no approval exists or approval expired');
        
        // Try to create a new approval if allowance check fails
        console.log('🔄 Attempting to create new approval...');
        try {
          const newApprovalAmountE8s = amountE8s * BigInt(10); // Allow for 10 trades
          const newApprovalAmount = Number(newApprovalAmountE8s) / 100000000; // Convert back to BTC
          const newApprovalResult = await this.approvePlatform(newApprovalAmount);
          console.log('✅ New approval created:', newApprovalResult);
          
          // Retry allowance check
          const retryAllowanceResult = await ckbtcLedger.icrc2_allowance({
            account: {
              owner: Principal.fromText(this.principal),
              subaccount: []
            },
            spender: {
              owner: Principal.fromText(this.platformPrincipal),
              subaccount: []
            }
          }) as any;
          console.log('🔍 Retry allowance result:', retryAllowanceResult);
          
          if (retryAllowanceResult.allowance < amountE8s) {
            throw new Error(`Still insufficient allowance after new approval. Required: ${amountE8s}, Available: ${retryAllowanceResult.allowance}`);
          }
        } catch (approvalError) {
          console.error('❌ Failed to create new approval:', approvalError);
          throw new Error(`Approval check failed and could not create new approval: ${error}`);
        }
      }

      // Perform ICRC-2 transferFrom (user -> platform) - requires approval first
      const transferResult = await ckbtcLedger.icrc2_transfer_from(transferArgs) as any;
      console.log('🔍 ICRC-2 transferFrom result:', transferResult);

      if (transferResult && 'Ok' in transferResult) {
        const blockIndex = transferResult.Ok;
        console.log('✅ ICRC-2 transferFrom successful, block index:', blockIndex);
        
        // Transfer successful - return block index for trade execution
        // Note: Platform balance is managed by Platform Treasury canister, not Options Core
        console.log('✅ ICRC-2 transfer completed, ready for trade execution');
        
        return blockIndex.toString();
      } else {
        const error = transferResult?.Err || transferResult;
        console.error('❌ ICRC-2 transferFrom failed:', error);
        throw new Error(`ICRC-2 transfer failed: ${JSON.stringify(error)}`);
      }

    } catch (error) {
      console.error('❌ Error performing ICRC-2 transfer:', error);
      throw new Error(`Transfer error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Create ckBTC ledger IDL with EXACT types matching the real ckBTC ledger
  private createCkbtcLedgerIdl() {
    return () => {
      const Account = IDL.Record({
        'owner': IDL.Principal,
        'subaccount': IDL.Opt(IDL.Vec(IDL.Nat8))
      });

      const TransferArgs = IDL.Record({
        'to': Account,
        'fee': IDL.Opt(IDL.Nat), // Nat for fee (matches ckBTC ledger: 10 e8s)
        'memo': IDL.Opt(IDL.Vec(IDL.Nat8)),
        'from_subaccount': IDL.Opt(IDL.Vec(IDL.Nat8)), // Vec<u8> in Rust = Vec<Nat8> in IDL
        'created_at_time': IDL.Opt(IDL.Nat64), // u64 in Rust = Nat64 in IDL
        'amount': IDL.Nat // Nat for amount (matches ckBTC ledger)
      });

      // ICRC-2 transferFrom requires different arguments
      const TransferFromArgs = IDL.Record({
        'from': Account,
        'to': Account,
        'amount': IDL.Nat,
        'fee': IDL.Opt(IDL.Nat),
        'memo': IDL.Opt(IDL.Vec(IDL.Nat8)),
        'created_at_time': IDL.Opt(IDL.Nat64),
        'spender_subaccount': IDL.Opt(IDL.Vec(IDL.Nat8))
      });

      const TransferResult = IDL.Variant({
        'Ok': IDL.Nat, // Nat for result (matches ckBTC ledger)
        'Err': IDL.Variant({
          'GenericError': IDL.Record({
            'message': IDL.Text,
            'error_code': IDL.Nat
          }),
          'TemporarilyUnavailable': IDL.Null,
          'BadBurn': IDL.Record({ 'min_burn_amount': IDL.Nat }),
          'Duplicate': IDL.Record({ 'duplicate_of': IDL.Nat }),
          'BadFee': IDL.Record({ 'expected_fee': IDL.Nat }),
          'CreatedInFuture': IDL.Record({ 'ledger_time': IDL.Nat64 }),
          'TooOld': IDL.Null,
          'InsufficientFunds': IDL.Record({ 'balance': IDL.Nat })
        })
      });

      const ApproveArgs = IDL.Record({
        'from_subaccount': IDL.Opt(IDL.Vec(IDL.Nat8)),
        'spender': Account,
        'amount': IDL.Nat, // Use Nat for BigInt (correct ICRC-2 standard)
        'expires_at': IDL.Opt(IDL.Nat64),
        'fee': IDL.Opt(IDL.Nat), // Use Nat for BigInt (correct ICRC-2 standard)
        'memo': IDL.Opt(IDL.Vec(IDL.Nat8)),
        'created_at_time': IDL.Opt(IDL.Nat64)
      });

      // Define AllowanceArgs for icrc2_allowance
      const AllowanceArgs = IDL.Record({
        'account': Account,
        'spender': Account
      });

      // Define AllowanceResult for icrc2_allowance
      const AllowanceResult = IDL.Record({
        'allowance': IDL.Nat,
        'expires_at': IDL.Opt(IDL.Nat64)
      });

      return IDL.Service({
        'icrc1_transfer': IDL.Func([TransferArgs], [TransferResult], []),
        'icrc2_approve': IDL.Func([ApproveArgs], [TransferResult], []),
        'icrc2_transfer_from': IDL.Func([TransferFromArgs], [TransferResult], []),
        'icrc2_allowance': IDL.Func([AllowanceArgs], [AllowanceResult], ['query'])
      });
    };
  }
}

// Export singleton instance
export const ckBtcTransferService = new CkBtcTransferService();
