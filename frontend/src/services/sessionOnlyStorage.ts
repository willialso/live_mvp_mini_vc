/**
 * SESSION-ONLY STORAGE SERVICE
 * No persistence - data cleared when browser/tab closes
 * 
 * Compliance: No data persistence as per requirements
 * Security: In-memory storage with automatic cleanup
 * Performance: Fast access, no encryption overhead
 */

// In-memory storage for session-only data
const sessionStorage = new Map<string, any>();

// Session cleanup on page unload
const setupSessionCleanup = () => {
  const cleanup = () => {
    sessionStorage.clear();
          // Session data cleared - no persistence
  };

  // Clear on page unload only (not on tab switch)
  window.addEventListener('beforeunload', cleanup);
  window.addEventListener('unload', cleanup);
  
  // REMOVED: Aggressive visibility change cleanup that was causing user disconnections
  // Users will now stay logged in when switching tabs or minimizing browser
};

// Initialize cleanup handlers
if (typeof window !== 'undefined') {
  setupSessionCleanup();
}

export class SessionOnlyStorage {
  /**
   * Store data for current session only
   * Data is cleared when tab/browser closes
   */
  static setItem(key: string, value: any): void {
    try {
      sessionStorage.set(key, value);
      // Session data stored (no persistence)
    } catch (error) {
      console.warn('Failed to store session data:', error);
    }
  }

  /**
   * Retrieve session data
   */
  static getItem(key: string): any {
    try {
      return sessionStorage.get(key) || null;
    } catch (error) {
      console.warn('Failed to retrieve session data:', error);
      return null;
    }
  }

  /**
   * Remove specific session data
   */
  static removeItem(key: string): void {
    try {
      sessionStorage.delete(key);
      // Session data removed
    } catch (error) {
      console.warn('Failed to remove session data:', error);
    }
  }

  /**
   * Clear all session data
   */
  static clear(): void {
    try {
      sessionStorage.clear();
      // All session data cleared
    } catch (error) {
      console.warn('Failed to clear session data:', error);
    }
  }

  /**
   * Get all session keys
   */
  static keys(): string[] {
    return Array.from(sessionStorage.keys());
  }

  /**
   * Check if key exists
   */
  static hasItem(key: string): boolean {
    return sessionStorage.has(key);
  }

  /**
   * Get session storage size (for monitoring)
   */
  static getSize(): number {
    return sessionStorage.size;
  }

  /**
   * Store with expiration (in minutes)
   */
  static setItemWithExpiry(key: string, value: any, expiryMinutes: number): void {
    const expiryTime = Date.now() + (expiryMinutes * 60 * 1000);
    const item = {
      value,
      expiry: expiryTime
    };
    this.setItem(key, item);
  }

  /**
   * Get item with expiration check
   */
  static getItemWithExpiry(key: string): any {
    const item = this.getItem(key);
    if (!item) return null;

    if (typeof item === 'object' && item.expiry) {
      if (Date.now() > item.expiry) {
        this.removeItem(key);
        return null;
      }
      return item.value;
    }

    return item;
  }

  /**
   * Debug: Show all session data
   */
  static debug(): void {
    // Session Storage Debug logging removed for production
  }
}

// Export for backward compatibility
export const sessionOnlyStorage = SessionOnlyStorage;

// Debug logging in development
if (process.env.NODE_ENV === 'development') {
  // Session-Only Storage initialized (no persistence)
}


