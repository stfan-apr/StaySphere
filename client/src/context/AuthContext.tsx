import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: 'STUDENT' | 'ADMIN' | 'STAFF';
  avatarColor: string;
  dashboardRoute: string;
  displayBadge: string;
  permissions: string[];
  studentProfile?: {
    studentCode: string;
    department: string;
    yearOfStudy: number;
    dietaryPreference: string;
    bio: string;
    notifyEmail: boolean;
    notifyInApp: boolean;
    reducedMotion: boolean;
    room?: {
      id: string;
      roomNumber: string;
      floor: { floorNumber: number; label: string; block: { id: string; name: string; code: string } };
    } | null;
  } | null;
  adminProfile?: { title: string; department: string } | null;
  staffProfile?: { staffCode: string; specialty: string; shift: string; contactChannel: string } | null;
}

interface AuthContextValue {
  user: UserSession | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string, expectedRole?: 'STUDENT' | 'ADMIN' | 'STAFF') => Promise<UserSession>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await apiRequest<{ user: UserSession }>('/auth/me');
      setUser(res.user);
      if (res.user.studentProfile?.reducedMotion) {
        document.documentElement.classList.add('reduced-motion');
      } else {
        document.documentElement.classList.remove('reduced-motion');
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string, expectedRole?: 'STUDENT' | 'ADMIN' | 'STAFF') => {
    const res = await apiRequest<{ user: UserSession }>('/auth/login', {
      method: 'POST',
      json: { email, password, expectedRole },
    });
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await apiRequest('/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
