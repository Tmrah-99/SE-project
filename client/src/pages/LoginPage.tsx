import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { BrandMark } from '../components/layout/BrandMark';
import { Lock, Mail, ArrowRight, ShieldCheck, Building2, User } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, demoLogin } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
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
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: 'superadmin' | 'admin' | 'user') => {
    setError('');
    setSubmitting(true);
    try {
      const ok = await demoLogin(role);
      if (ok) {
        if (role === 'superadmin') navigate('/super-admin');
        else if (role === 'admin') navigate('/admin');
        else navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-voltix-bg">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          <BrandMark size="lg" className="mx-auto shadow-surface-sm" />
          <h1 className="text-xl font-semibold text-voltix-text tracking-tight">
            Sign in to Solis
          </h1>
          <p className="text-xs text-voltix-muted">
            Access charging stations, garage records, and station controls.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-white border border-voltix-border shadow-surface-sm space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] text-voltix-danger text-xs font-medium">
              {error}
            </div>
          )}

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-voltix-text">Email</span>
            <div className="relative">
              <Mail className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="fahad@tesla.io"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text placeholder-voltix-dim focus:outline-none focus:bg-white focus:border-voltix-primary"
              />
            </div>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-voltix-text">Password</span>
            <div className="relative">
              <Lock className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text placeholder-voltix-dim focus:outline-none focus:bg-white focus:border-voltix-primary"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <p className="text-center text-xs text-voltix-muted pt-1">
            New driver?{' '}
            <Link to="/register" className="text-voltix-primary font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </form>

        {/* Demo role quick access */}
        <div className="p-4 rounded-2xl bg-voltix-surface border border-voltix-border space-y-2.5">
          <p className="text-[11px] font-medium text-voltix-muted text-center">
            Quick demo access
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemo('user')}
              className="py-2 px-2 rounded-lg bg-white border border-voltix-border hover:border-voltix-primary text-voltix-text text-xs font-medium flex flex-col items-center gap-1 transition-colors"
            >
              <User className="w-4 h-4 text-voltix-primary" />
              <span>Driver</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemo('admin')}
              className="py-2 px-2 rounded-lg bg-white border border-voltix-border hover:border-voltix-primary text-voltix-text text-xs font-medium flex flex-col items-center gap-1 transition-colors"
            >
              <Building2 className="w-4 h-4 text-voltix-primary" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemo('superadmin')}
              className="py-2 px-2 rounded-lg bg-white border border-voltix-border hover:border-voltix-primary text-voltix-text text-xs font-medium flex flex-col items-center gap-1 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-voltix-primary" />
              <span>Super Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
