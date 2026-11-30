import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { BrandMark } from '../components/layout/BrandMark';
import { Lock, Mail, User, Car, ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [carModel, setCarModel] = useState('Tesla Model 3 Long Range');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const ok = await register({
        name,
        email,
        password,
        carModel,
        carBatteryKwh: 75,
        carRangeKm: 495,
        carConnector: 'CCS2',
      });
      if (ok) navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-voltix-bg">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          <BrandMark size="lg" className="mx-auto shadow-surface-sm" />
          <h1 className="text-xl font-semibold text-voltix-text tracking-tight">
            Join Solis
          </h1>
          <p className="text-xs text-voltix-muted">
            Find nearby chargers and track your EV sessions.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-white border border-voltix-border shadow-surface-sm space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] text-voltix-danger text-xs font-medium">
              {error}
            </div>
          )}

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-voltix-text">Full name</span>
            <div className="relative">
              <User className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Fahad Al-Otaibi"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text placeholder-voltix-dim focus:outline-none focus:bg-white focus:border-voltix-primary"
              />
            </div>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-voltix-text">Email</span>
            <div className="relative">
              <Mail className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="driver@tesla.io"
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
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text placeholder-voltix-dim focus:outline-none focus:bg-white focus:border-voltix-primary"
              />
            </div>
            <p className="text-[11px] text-voltix-dim">
              Minimum 8 characters with at least one letter and one number.
            </p>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-voltix-text">Primary EV model</span>
            <div className="relative">
              <Car className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
              <select
                value={carModel}
                onChange={(e) => setCarModel(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary"
              >
                <option value="Tesla Model 3 Long Range">Tesla Model 3 Long Range</option>
                <option value="Porsche Taycan 4S">Porsche Taycan 4S</option>
                <option value="Lucid Air Grand Touring">Lucid Air Grand Touring</option>
                <option value="Hyundai Ioniq 5 AWD">Hyundai Ioniq 5 AWD</option>
                <option value="BMW i4 eDrive40">BMW i4 eDrive40</option>
                <option value="Mercedes-Benz EQS 450+">Mercedes-Benz EQS 450+</option>
              </select>
            </div>
          </label>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <span>{isLoading ? 'Creating account...' : 'Create account'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <p className="text-center text-xs text-voltix-muted pt-1">
            Already registered?{' '}
            <Link to="/login" className="text-voltix-primary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
