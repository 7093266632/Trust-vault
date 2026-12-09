import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useHealthStatus } from '../hooks/useHealthStatus';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';

const VaultContext = createContext(null);

export function VaultProvider({ children }) {
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileExtras, setProfileExtras] = useState({
    organization: 'TrustVault Enterprise Workspace',
  });

  const healthState = useHealthStatus();

  const refreshAuthSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const data = await fetchCurrentUser();
      setAuthUser(data.user || null);
      return data.user || null;
    } catch {
      setAuthUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuthSession();
  }, [refreshAuthSession]);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setAuthUser(data.user || null);
    return data;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginUser(payload);
    setAuthUser(data.user || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setAuthUser(null);
    }
  }, []);

  const user = useMemo(
    () =>
      authUser
        ? {
            ...authUser,
            organization: profileExtras.organization,
          }
        : {
            id: null,
            name: 'Guest User',
            email: '',
            role: 'user',
            organization: profileExtras.organization,
          },
    [authUser, profileExtras]
  );

  const updateDemoUserProfile = useCallback((updates) => {
    if (updates.organization !== undefined) {
      setProfileExtras((prev) => ({
        ...prev,
        organization: updates.organization,
      }));
    }
    if (updates.name !== undefined) {
      setAuthUser((prev) => (prev ? { ...prev, name: updates.name } : prev));
    }
  }, []);

  const value = useMemo(
    () => ({
      authUser,
      authLoading,
      user,
      healthState,
      register,
      login,
      logout,
      refreshAuthSession,
      updateDemoUserProfile,
    }),
    [
      authUser,
      authLoading,
      user,
      healthState,
      register,
      login,
      logout,
      refreshAuthSession,
      updateDemoUserProfile,
    ]
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return ctx;
}
