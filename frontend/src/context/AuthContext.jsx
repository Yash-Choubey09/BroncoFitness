import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiUrl, readApiResponse } from '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]               = useState(null);
  const [isAuthenticated, setIsAuth]  = useState(false);
  const [loading, setLoading]         = useState(true);

  // ----- Restore session from localStorage on app load -----
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }

    Promise.resolve()
      .then(() => fetch(apiUrl('/api/auth/profile'), { headers: { Authorization: `Bearer ${token}` } }))
      .then(async (res) => {
        if (res.status === 401 || res.status === 404) {
          localStorage.removeItem('token');
          localStorage.removeItem('userId');
          return null;
        }
        return readApiResponse(res);
      })
      .then(data => {
        if (data?._id) { setUser(data); setIsAuth(true); }
      })
      .catch((error) => {
        // Preserve a valid session token during a temporary network outage.
        console.error('Could not restore the saved session:', error);
      })
      .finally(() => setLoading(false));
  }, []);

  // ----- Called after successful login/signup -----
  const login = useCallback(({ token, user: userData }) => {
    if (!token || !userData?._id) throw new Error('The server returned an incomplete sign-in response. Please try again.');
    localStorage.setItem('token', token);
    localStorage.setItem('userId', userData._id);
    setUser(userData);
    setIsAuth(true);
  }, []);

  // ----- Logout -----
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    setUser(null);
    setIsAuth(false);
  }, []);

  // ----- Refresh user data from backend (e.g. after profile update) -----
  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(apiUrl('/api/auth/profile'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await readApiResponse(res);
      setUser(data);
      return { success: true, data };
    } catch (err) {
      console.error('Failed to refresh user:', err);
      return { success: false, error: err.message || 'Could not refresh your profile.' };
    }
  }, []);

  // ----- Update profile (PUT) -----
  const updateProfile = useCallback(async (fields) => {
    const token = localStorage.getItem('token');
    if (!token) return { success: false, error: 'Session expired' };
    try {
      const res = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(fields)
      });
      const data = await readApiResponse(res);
      setUser(data);
      return { success: true, data };
    } catch (err) {
      console.error('Profile update failed:', err);
      return { success: false, error: 'Network error. Check connection.' };
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, loading, login, logout, refreshUser, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
