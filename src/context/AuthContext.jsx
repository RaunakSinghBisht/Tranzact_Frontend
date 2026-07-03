import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // true until initial check completes

  // Check auth status on mount
  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    setIsLoading(true);

    try {
      // The browser automatically sends the httpOnly cookie with this request
      const data = await authAPI.isLoggedIn();
      setUser(data.user || data);
      setIsAuthenticated(true);
    } catch {
      // Token cookie is missing, invalid, or expired
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(email, password) {
    const data = await authAPI.login(email, password);
    setUser(data.user || data);
    setIsAuthenticated(true);
    return data;
  }

  async function register(name, email, password) {
    const data = await authAPI.register(name, email, password);
    setUser(data.user || data);
    setIsAuthenticated(true);
    return data;
  }

  async function logout() {
    try {
      await authAPI.logout();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  }

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
