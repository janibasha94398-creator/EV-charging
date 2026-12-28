import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = sessionStorage.getItem('chargeshare_token');
    if (!token) {
      setUser(null);
      setProviderProfile(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data.user);
      setProviderProfile(data.data.providerProfile || null);
    } catch (_) {
      sessionStorage.removeItem('chargeshare_token');
      setUser(null);
      setProviderProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    const handleUnauth = () => {
      setUser(null);
      setProviderProfile(null);
    };
    window.addEventListener('chargeshare:unauthorized', handleUnauth);
    return () => window.removeEventListener('chargeshare:unauthorized', handleUnauth);
  }, [loadSession]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    sessionStorage.setItem('chargeshare_token', data.data.token);
    setUser(data.data.user);
    setProviderProfile(data.data.providerProfile || null);
    return data.data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    sessionStorage.setItem('chargeshare_token', data.data.token);
    setUser(data.data.user);
    setProviderProfile(null);
    return data.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_) {
      // ignore
    }
    sessionStorage.removeItem('chargeshare_token');
    setUser(null);
    setProviderProfile(null);
  };

  const getDashboardPath = (roleOverride) => {
    const role = roleOverride || user?.role;
    if (role === 'admin') return '/admin';
    if (role === 'provider') return '/provider';
    return '/customer';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        providerProfile,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadSession,
        setUser,
        setProviderProfile,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
