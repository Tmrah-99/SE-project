import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Zap, Lock, Mail, ArrowRight, ShieldCheck, Building2, User } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, demoLogin, isLoading } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const ok = await login(email, password);
      if (ok) {
        const currentUser = useAuthStore.getState().user;
        if (currentUser?.role === 'SUPER_ADMIN') navigate('/super-admin');
        else if (currentUser?.role === 'ADMIN') navigate('/admin');
        else navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
    }
  };

  const handleDemo = async (role: 'superadmin' | 'admin' | 'user') => {
    try {
      const ok = await demoLogin(role);
      if (ok) {
        if (role === 'superadmin') navigate('/super-admin');
        else if (role === 'admin') navigate('/admin');
        else navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-voltix-primary to-voltix-accent p-[2px] shadow-glow-primary mx-auto">
            <div className="w-full h-full bg-voltix-bg rounded-[14px] flex items-center justify-center">
              <Zap className="w-6 h-6 text-voltix-primary fill-voltix-primary" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Welcome to Voltix
          </h1>
          <p className="text-xs text-voltix-dim">
            Access your electric mobility dashboard & charging network
          </p>
        </div>

        {/* 1-CLICK DEMO PERSONA QUICK LOGIN BAR */}
        <div className="p-4 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
          <div className="text-[10px] font-bold text-voltix-dim uppercase tracking-wider text-center">
            ⚡ 1-Click Instant Persona Sign-In
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemo('user')}
              className="p-2.5 rounded-xl bg-voltix-bg border border-voltix-primary/30 text-voltix-primary hover:bg-voltix-primary/10 text-xs font-bold transition-all flex flex-col items-center space-y-1"
            >
              <User className="w-4 h-4" />
              <span>Car Owner</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemo('admin')}
              className="p-2.5 rounded-xl bg-voltix-bg border border-blue-500/30 text-blue-400 hover:bg-blue-500/10 text-xs font-bold transition-all flex flex-col items-center space-y-1"
            >
              <Building2 className="w-4 h-4" />
              <span>Manager</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemo('superadmin')}
              className="p-2.5 rounded-xl bg-voltix-bg border border-purple-500/30 text-purple-400 hover:bg-purple-500/10 text-xs font-bold transition-all flex flex-col items-center space-y-1"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Super Admin</span>
            </button>
          </div>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4 shadow-2xl">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-voltix-dim absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="driver@tesla.io"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-voltix-dim absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-extrabold uppercase tracking-wider shadow-glow-primary transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-voltix-dim pt-2">
            Don't have an account?{' '}
            <Link to="/register" className="text-voltix-primary font-bold hover:underline">
              Create Account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
