import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('servlink_token'));

  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem('servlink_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data.user);
      setProviderProfile(data.data.providerProfile || null);
    } catch (err) {
      localStorage.removeItem('servlink_token');
      localStorage.removeItem('servlink_user');
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { user: userData, token: newToken } = data.data;
    localStorage.setItem('servlink_token', newToken);
    localStorage.setItem('servlink_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);

    // Load provider profile if provider
    if (userData.role === 'provider') {
      const meRes = await api.get('/auth/me');
      setProviderProfile(meRes.data.data.providerProfile || null);
    }

    return userData;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    const { user: userData, token: newToken } = data.data;
    localStorage.setItem('servlink_token', newToken);
    localStorage.setItem('servlink_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('servlink_token');
    localStorage.removeItem('servlink_user');
    setUser(null);
    setToken(null);
    setProviderProfile(null);
  };

  const value = {
    user,
    token,
    providerProfile,
    loading,
    login,
    register,
    logout,
    loadUser,
    setProviderProfile,
    isAuthenticated: !!user,
    isProvider: user?.role === 'provider',
    isAdmin: user?.role === 'admin',
    isUser: user?.role === 'user',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
