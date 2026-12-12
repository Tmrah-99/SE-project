import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useChargingStore } from '../store/chargingStore';
import { BrandMark } from '../components/layout/BrandMark';
import { Lock, Mail, ArrowRight, ArrowLeft } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const { fetchActiveSession } = useChargingStore();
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
        if (currentUser?.role === 'SUPER_ADMIN') {
          navigate('/super-admin');
        } else if (currentUser?.role === 'ADMIN') {
          navigate('/admin');
        } else {
          void fetchActiveSession();
          navigate('/');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-voltix-bg">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          <Link to="/" className="inline-block">
            <BrandMark size="lg" className="mx-auto shadow-surface-sm" />
          </Link>
          <h1 className="font-display text-xl font-bold text-voltix-text tracking-[-0.02em]">
            Sign in to Solis
          </h1>
          <p className="text-xs text-voltix-muted">
            Access live charging sessions, garage records, and station controls.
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
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
                autoComplete="current-password"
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

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-voltix-muted hover:text-voltix-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Live Map</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
