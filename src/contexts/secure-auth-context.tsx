'use client';

import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';

// User type without password
interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Operator' | 'Lector';
  avatar?: string;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from sessionStorage on mount
  useEffect(() => {
    try {
      const storedToken = sessionStorage.getItem('authToken');
      const storedUser = sessionStorage.getItem('authUser');
      
      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setToken(storedToken);
        setUser(parsedUser);
      }
    } catch (error) {
      console.error("Failed to restore auth state from sessionStorage", error);
      // Clear corrupted data
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('authUser');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Login failed');
      }

      const { user: userData, token: authToken } = await response.json();
      
      // Store auth data in sessionStorage (more secure than localStorage)
      sessionStorage.setItem('authToken', authToken);
      sessionStorage.setItem('authUser', JSON.stringify(userData));
      
      setToken(authToken);
      setUser(userData);
    } catch (error) {
      console.error("Login failed", error);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    try {
      // Clear auth data
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('authUser');
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error("Failed to logout", error);
    }
  }, []);

  const isAuthenticated = Boolean(user && token);

  const value = {
    user,
    token,
    login,
    logout,
    isLoading,
    isAuthenticated,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// --- User Management Context (for admin operations) ---
interface UserManagementContextType {
  users: User[];
  addUser: (userData: Omit<User, 'id' | 'createdAt'> & { password: string }) => Promise<void>;
  updateUser: (id: string, updatedUser: Partial<User> & { password?: string }) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  refreshUsers: () => Promise<void>;
  isLoading: boolean;
}

const UserManagementContext = createContext<UserManagementContextType | undefined>(undefined);

export function UserManagementProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { token } = useAuth();

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  });

  const refreshUsers = useCallback(async () => {
    if (!token) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/users', {
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }
      
      const fetchedUsers = await response.json();
      setUsers(fetchedUsers);
    } catch (error) {
      console.error("Failed to load users", error);
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Load users when token is available
  useEffect(() => {
    if (token) {
      refreshUsers();
    } else {
      setUsers([]);
    }
  }, [token, refreshUsers]);

  const addUser = useCallback(async (userData: Omit<User, 'id' | 'createdAt'> & { password: string }) => {
    if (!token) throw new Error('Authentication required');

    const response = await fetch('/api/users', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to add user');
    }

    // Refresh users list
    await refreshUsers();
  }, [token, refreshUsers]);

  const updateUser = useCallback(async (id: string, updatedUser: Partial<User> & { password?: string }) => {
    if (!token) throw new Error('Authentication required');

    const response = await fetch('/api/users', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id, ...updatedUser }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update user');
    }

    // Refresh users list
    await refreshUsers();
  }, [token, refreshUsers]);

  const deleteUser = useCallback(async (id: string) => {
    if (!token) throw new Error('Authentication required');

    const response = await fetch('/api/users', {
      method: 'DELETE',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to delete user');
    }

    // Refresh users list
    await refreshUsers();
  }, [token, refreshUsers]);

  const value = {
    users,
    addUser,
    updateUser,
    deleteUser,
    refreshUsers,
    isLoading,
  };

  return (
    <UserManagementContext.Provider value={value}>
      {children}
    </UserManagementContext.Provider>
  );
}

export function useUserManagement() {
  const context = useContext(UserManagementContext);
  if (context === undefined) {
    throw new Error('useUserManagement must be used within a UserManagementProvider');
  }
  return context;
}