import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/hmsApi';

const AuthContext = createContext(null);

export const getDashboardPathForRole = (role) => {
  switch (role) {
    case 'Patient':
      return '/patient';
    case 'Doctor':
      return '/doctor';
    case 'Admin':
      return '/admin';
    case 'Superintendent':
      return '/superintendent';
    default:
      return '/login';
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('hms_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('hms_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('hms_token')));

  useEffect(() => {
    const theme = user?.preferences?.theme || localStorage.getItem('hms_theme') || 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }, [user?.preferences?.theme]);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authApi.getProfile();
        setUser(res.data.user);
        localStorage.setItem('hms_user', JSON.stringify(res.data.user));
      } catch {
        localStorage.removeItem('hms_token');
        localStorage.removeItem('hms_user');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [token]);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    if (res.data.requiresTwoFactor) {
      return {
        requiresTwoFactor: true,
        tempToken: res.data.tempToken,
        email: res.data.email,
        message: res.message,
      };
    }
    const { user: loggedInUser, token: accessToken } = res.data;
    localStorage.setItem('hms_token', accessToken);
    localStorage.setItem('hms_user', JSON.stringify(loggedInUser));
    setToken(accessToken);
    setUser(loggedInUser);
    return { requiresTwoFactor: false, user: loggedInUser };
  };

  const verifyOtp = async (tempToken, otp) => {
    const res = await authApi.verifyOtp({ tempToken, otp });
    const { user: loggedInUser, token: accessToken } = res.data;
    localStorage.setItem('hms_token', accessToken);
    localStorage.setItem('hms_user', JSON.stringify(loggedInUser));
    setToken(accessToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const resendOtp = async (tempToken) => {
    return authApi.resendOtp({ tempToken });
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    const { user: createdUser, token: accessToken, requiresApproval } = res.data;
    if (requiresApproval || !accessToken) {
      return { user: createdUser, requiresApproval: true, message: res.message };
    }
    localStorage.setItem('hms_token', accessToken);
    localStorage.setItem('hms_user', JSON.stringify(createdUser));
    setToken(accessToken);
    setUser(createdUser);
    return { user: createdUser, requiresApproval: false, message: res.message };
  };

  const logout = async () => {
    try {
      if (token) {
        await authApi.logout();
      }
    } catch {
      // Proceed with local logout even if token already expired
    } finally {
      localStorage.removeItem('hms_token');
      localStorage.removeItem('hms_user');
      setToken(null);
      setUser(null);
    }
  };

  const refreshProfile = async () => {
    const res = await authApi.getProfile();
    setUser(res.data.user);
    localStorage.setItem('hms_user', JSON.stringify(res.data.user));
    return res.data.user;
  };

  const updateSessionToken = (newToken) => {
    if (newToken) {
      localStorage.setItem('hms_token', newToken);
      setToken(newToken);
    }
  };

  const clearSession = () => {
    localStorage.removeItem('hms_token');
    localStorage.removeItem('hms_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        verifyOtp,
        resendOtp,
        register,
        logout,
        refreshProfile,
        updateSessionToken,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
