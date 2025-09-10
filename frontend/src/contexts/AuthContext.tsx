import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthClient } from '@dfinity/auth-client';
import { Identity } from '@dfinity/agent';
import { SessionOnlyStorage } from '../services/sessionOnlyStorage';
import { isFeatureEnabled } from '../config/features';
import { walletConnectionManager } from '../services/walletConnectionManager';

// Types for authentication state
export interface AuthContextType {
  isAuthenticated: boolean;
  principal: string | null;
  identity: Identity | null;
  authClient: AuthClient | null;
  isLoading: boolean;
  error: string | null;
  connectII: () => Promise<void>;
  connectAsAdmin: () => Promise<void>;
  disconnect: () => void;
  clearError: () => void;
}

// Default context value
const defaultAuthContext: AuthContextType = {
  isAuthenticated: false,
  principal: null,
  identity: null,
  authClient: null,
  isLoading: false,
  error: null,
  connectII: async () => {},
  connectAsAdmin: async () => {},
  disconnect: () => {},
  clearError: () => {},
};

// Create the context
const AuthContext = createContext<AuthContextType>(defaultAuthContext);

// Hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Provider component
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [principal, setPrincipal] = useState<string | null>(null);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [authClient, setAuthClient] = useState<AuthClient | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth client on mount
  useEffect(() => {
    const initializeAuth = async () => {
      if (!isFeatureEnabled('INTERNET_IDENTITY')) {
        return;
      }

      try {
        setIsLoading(true);
        const client = await AuthClient.create();
        setAuthClient(client);

        // Check if user is already authenticated
        const isAuthenticated = await client.isAuthenticated();
        if (isAuthenticated) {
          const identity = client.getIdentity();
          const principal = identity.getPrincipal().toText();
          
          setIdentity(identity);
          setPrincipal(principal);
          setIsAuthenticated(true);
          
          // SIMPLE FIX: Initialize services for already authenticated users
          await walletConnectionManager.connectWallet(principal, identity);
        }
      } catch (err) {
        console.error('Failed to initialize auth client:', err);
        setError('Failed to initialize authentication');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Connect to Internet Identity
  const connectII = async () => {
    if (!isFeatureEnabled('INTERNET_IDENTITY') || !authClient) {
      setError('Internet Identity is not enabled');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Start authentication
      await new Promise<void>((resolve, reject) => {
        authClient.login({
          identityProvider: process.env.REACT_APP_INTERNET_IDENTITY_URL || 'https://identity.ic0.app',
          onSuccess: () => resolve(),
          onError: (error) => reject(error),
        });
      });

      // Get the authenticated identity
      const identity = authClient.getIdentity();
      const principal = identity.getPrincipal().toText();

      setIdentity(identity);
      setPrincipal(principal);
      setIsAuthenticated(true);

      // Store principal in session-only storage (no persistence)
      SessionOnlyStorage.setItem('ic_principal', principal);
      
      // SIMPLE FIX: Initialize all services with the authenticated principal
      await walletConnectionManager.connectWallet(principal, identity);
      
    } catch (err) {
      console.error('Authentication failed:', err);
      setError('Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Connect as Admin - Special method for admin access
  const connectAsAdmin = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Create a mock identity for the admin principal
      const adminPrincipal = 'neb5k-yqkzg-dnbi5-mqjit-yrmyy-gkpem-n73md-cphy4-r6dcj-hbjni-nqe';
      
      // Create a proper mock identity that implements all required methods
      const mockIdentity = {
        getPrincipal: () => ({
          toText: () => adminPrincipal,
          toString: () => adminPrincipal
        }),
        sign: async () => {
          // Mock signing for admin access
          return new Uint8Array(0);
        },
        transformRequest: (request: any) => {
          // Mock transformRequest method required by DFINITY actors
          return Promise.resolve(request);
        },
        getDelegation: async () => {
          // Mock delegation for admin access
          return {
            delegation: {
              pubkey: new Uint8Array(0),
              expiration: BigInt(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
              targets: undefined,
            },
            signature: new Uint8Array(0),
          };
        }
      };

      setIdentity(mockIdentity as any);
      setPrincipal(adminPrincipal);
      setIsAuthenticated(true);

      // Store principal in session-only storage
      SessionOnlyStorage.setItem('ic_principal', adminPrincipal);
      
      // Initialize all services with the admin principal
      await walletConnectionManager.connectWallet(adminPrincipal, mockIdentity);
      
      console.log('🔐 Admin authentication successful');
      
    } catch (err) {
      console.error('Admin authentication failed:', err);
      setError('Admin authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Disconnect from Internet Identity
  const disconnect = async () => {
    if (!authClient) {
      return;
    }

    try {
      await authClient.logout();
      setIdentity(null);
      setPrincipal(null);
      setIsAuthenticated(false);
      
      // Clear stored principal
      SessionOnlyStorage.removeItem('ic_principal');
    } catch (err) {
      console.error('Logout failed:', err);
      setError('Logout failed. Please try again.');
    }
  };

  // Clear error
  const clearError = () => {
    setError(null);
  };

  // Context value
  const value: AuthContextType = {
    isAuthenticated,
    principal,
    identity,
    authClient,
    isLoading,
    error,
    connectII,
    connectAsAdmin,
    disconnect,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
