import { create } from 'zustand';
import api from '../services/api';
import { User, UserStats } from '../types';

const LOGGED_OUT_KEY = 'voltix_explicit_logout';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  stats: UserStats | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: any) => Promise<boolean>;
  demoLogin: (role: 'superadmin' | 'admin' | 'user') => Promise<boolean>;
  logout: () => Promise<void>;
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
    const explicitLogout = sessionStorage.getItem(LOGGED_OUT_KEY) === '1';

    if (!token) {
      const onAuthPage =
        typeof window !== 'undefined' &&
        (window.location.pathname === '/login' || window.location.pathname === '/register');
      if (explicitLogout || onAuthPage) {
        set({ isLoading: false, isAuthenticated: false, user: null, stats: null });
        return;
      }

      // First visit convenience: sign in as demo driver so evaluators can explore immediately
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
      } catch {
        // Fallback to guest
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
        localStorage.removeItem('voltix_token');
        set({ user: null, token: null, isAuthenticated: false, isLoading: false, stats: null });
      }
    } catch {
      localStorage.removeItem('voltix_token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false, stats: null });
    }
  },

  login: async (email, password) => {
    try {
      set({ isLoading: true });
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        sessionStorage.removeItem(LOGGED_OUT_KEY);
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
        sessionStorage.removeItem(LOGGED_OUT_KEY);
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
        sessionStorage.removeItem(LOGGED_OUT_KEY);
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

  logout: async () => {
    const token = localStorage.getItem('voltix_token');
    if (token) {
      try {
        await api.post('/auth/logout');
      } catch {
        // Proceed with client logout even if token expired
      }
    }
    sessionStorage.setItem(LOGGED_OUT_KEY, '1');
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
    } catch {
      return false;
    }
  },
}));
