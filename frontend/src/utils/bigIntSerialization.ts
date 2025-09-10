// BigInt Serialization Utilities for ICP/ckBTC Integration
// This file provides robust BigInt handling for Candid/IDL interactions

// Global BigInt serialization support
declare global {
  interface BigInt {
    toJSON(): string;
  }
}

// Add toJSON method to BigInt prototype for JSON serialization
BigInt.prototype.toJSON = function () {
  return this.toString();
};

// Helper functions for Candid optional field handling
export const toNullable = <T>(value?: T): [] | [T] => {
  return value !== undefined ? [value] : [];
};

export const fromNullable = <T>(value: [] | [T]): T | undefined => {
  return value.length > 0 ? value[0] : undefined;
};

// Custom JSON stringify with BigInt support
export const stringifyWithBigInt = (obj: any): string => {
  return JSON.stringify(obj, (key, value) =>
    typeof value === 'bigint' ? value.toString() : value
  );
};

// Custom JSON parse with BigInt support
export const parseWithBigInt = (json: string): any => {
  return JSON.parse(json, (key, value) =>
    typeof value === 'string' && /^\d+n$/.test(value)
      ? BigInt(value.slice(0, -1))
      : value
  );
};

// Validate BigInt values for Candid Nat types
export const validateBigInt = (value: any, fieldName: string): bigint => {
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return BigInt(value);
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    return BigInt(value);
  }
  throw new Error(`Invalid BigInt value for field ${fieldName}: ${value}`);
};

// Convert amount to e8s (satoshis) as BigInt
export const amountToE8s = (amount: number): bigint => {
  return BigInt(Math.round(amount * 100_000_000));
};

// Convert e8s (satoshis) to amount as number
export const e8sToAmount = (e8s: bigint): number => {
  return Number(e8s) / 100_000_000;
};

// Log BigInt values safely for debugging
export const logBigInt = (label: string, value: any): void => {
  if (typeof value === 'bigint') {
    console.log(`${label}: ${value.toString()} (BigInt)`);
  } else {
    console.log(`${label}:`, value, `(type: ${typeof value})`);
  }
};
