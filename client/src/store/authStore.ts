import { create } from 'zustand';
import api from '../services/api';
import { User, UserRole, UserStats } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  stats: UserStats | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: any) => Promise<boolean>;
  demoLogin: (role: 'superadmin' | 'admin' | 'user') => Promise<boolean>;
  logout: () => void;
  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<boolean>;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('voltix_token'),
  isAuthenticated: !!localStorage.getItem('voltix_token'),
  isLoading: true,
  stats: null,

  initAuth: async () => {
    const token = localStorage.getItem('voltix_token');
    if (!token) {
      // Auto-login as demo user by default so user can immediately test the dashboard!
      try {
        const res = await api.get('/auth/demo/user');
        if (res.data.success) {
          localStorage.setItem('voltix_token', res.data.token);
          set({
            user: res.data.user,
            token: res.data.token,
            isAuthenticated: true,
            isLoading: false,
          });
          get().fetchProfile();
          return;
        }
      } catch (e) {
        // Fallback
      }
      set({ isLoading: false, isAuthenticated: false, user: null });
      return;
    }

    try {
      const res = await api.get('/auth/profile');
      if (res.data.success) {
        set({
          user: res.data.user,
          stats: res.data.stats,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        get().logout();
      }
    } catch (err) {
      // If token failed, try demo user login
      try {
        const res = await api.get('/auth/demo/user');
        if (res.data.success) {
          localStorage.setItem('voltix_token', res.data.token);
          set({
            user: res.data.user,
            token: res.data.token,
            isAuthenticated: true,
            isLoading: false,
          });
          get().fetchProfile();
          return;
        }
      } catch (e) {}
      get().logout();
    }
  },

  login: async (email, password) => {
    try {
      set({ isLoading: true });
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('voltix_token', res.data.token);
        set({
          user: res.data.user,
          token: res.data.token,
          isAuthenticated: true,
          isLoading: false,
        });
        get().fetchProfile();
        return true;
      }
      return false;
    } catch (err: any) {
      set({ isLoading: false });
      throw new Error(err.response?.data?.message || 'Login failed');
    }
  },

  register: async (data) => {
    try {
      set({ isLoading: true });
      const res = await api.post('/auth/register', data);
      if (res.data.success) {
        localStorage.setItem('voltix_token', res.data.token);
        set({
          user: res.data.user,
          token: res.data.token,
          isAuthenticated: true,
          isLoading: false,
        });
        get().fetchProfile();
        return true;
      }
      return false;
    } catch (err: any) {
      set({ isLoading: false });
      throw new Error(err.response?.data?.message || 'Registration failed');
    }
  },

  demoLogin: async (role) => {
    try {
      set({ isLoading: true });
      const res = await api.get(`/auth/demo/${role}`);
      if (res.data.success) {
        localStorage.setItem('voltix_token', res.data.token);
        set({
          user: res.data.user,
          token: res.data.token,
          isAuthenticated: true,
          isLoading: false,
        });
        get().fetchProfile();
        return true;
      }
      return false;
    } catch (err: any) {
      set({ isLoading: false });
      throw new Error(err.response?.data?.message || 'Demo login failed');
    }
  },

  logout: () => {
    localStorage.removeItem('voltix_token');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      stats: null,
    });
  },

  fetchProfile: async () => {
    try {
      const res = await api.get('/auth/profile');
      if (res.data.success) {
        set({
          user: res.data.user,
          stats: res.data.stats,
        });
      }
    } catch (err) {
      console.error('Failed to fetch profile', err);
    }
  },

  updateProfile: async (data) => {
    try {
      const res = await api.put('/auth/profile', data);
      if (res.data.success) {
        set((state) => ({
          user: state.user ? { ...state.user, ...res.data.user } : res.data.user,
        }));
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  },
}));
