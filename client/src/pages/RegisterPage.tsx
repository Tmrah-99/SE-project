import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Zap, Lock, Mail, User, Car, ArrowRight } from 'lucide-react';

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
            Register EV Driver Account
          </h1>
          <p className="text-xs text-voltix-dim">
            Join the smart electric mobility network
          </p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4 shadow-2xl">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-voltix-dim absolute left-3 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Fahad Al-Otaibi"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
              />
            </div>
          </div>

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
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, letters & numbers"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
              />
            </div>
            <p className="text-[10px] text-voltix-dim">
              Must be at least 8 characters and include both a letter and a number.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Primary EV Model</label>
            <div className="relative">
              <Car className="w-4 h-4 text-voltix-dim absolute left-3 top-3" />
              <select
                value={carModel}
                onChange={(e) => setCarModel(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-voltix-primary"
              >
                <option value="Tesla Model 3 Long Range">Tesla Model 3 Long Range</option>
                <option value="Porsche Taycan 4S">Porsche Taycan 4S</option>
                <option value="Lucid Air Grand Touring">Lucid Air Grand Touring</option>
                <option value="Hyundai Ioniq 5 AWD">Hyundai Ioniq 5 AWD</option>
                <option value="BMW i4 eDrive40">BMW i4 eDrive40</option>
                <option value="Mercedes-Benz EQS 450+">Mercedes-Benz EQS 450+</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-extrabold uppercase tracking-wider shadow-glow-primary transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            <span>{isLoading ? 'Creating Account...' : 'Complete Registration'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-voltix-dim pt-2">
            Already registered?{' '}
            <Link to="/login" className="text-voltix-primary font-bold hover:underline">
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
