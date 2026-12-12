import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { BrandMark } from '../components/layout/BrandMark';
import { Lock, Mail, User, Car, ArrowRight, ArrowLeft } from 'lucide-react';

const EV_MODELS = [
  { name: 'Tesla Model 3 Long Range', batteryKwh: 75, rangeKm: 495, connector: 'CCS2' },
  { name: 'Porsche Taycan 4S', batteryKwh: 93.4, rangeKm: 450, connector: 'CCS2' },
  { name: 'Lucid Air Grand Touring', batteryKwh: 112, rangeKm: 680, connector: 'CCS2' },
  { name: 'Hyundai Ioniq 5 AWD', batteryKwh: 77.4, rangeKm: 430, connector: 'CCS2' },
  { name: 'BMW i4 eDrive40', batteryKwh: 83.9, rangeKm: 520, connector: 'CCS2' },
  { name: 'Mercedes-Benz EQS 450+', batteryKwh: 108.4, rangeKm: 640, connector: 'CCS2' },
];

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [carModel, setCarModel] = useState(EV_MODELS[0].name);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const spec = EV_MODELS.find((m) => m.name === carModel) || EV_MODELS[0];
      const ok = await register({
        name,
        email,
        password,
        carModel: spec.name,
        carBatteryKwh: spec.batteryKwh,
        carRangeKm: spec.rangeKm,
        carConnector: spec.connector,
      });
      if (ok) navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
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
            Join Solis
          </h1>
          <p className="text-xs text-voltix-muted">
            Find nearby chargers, save your EV, and track your sessions.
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
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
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
                minLength={8}
                autoComplete="new-password"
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
                {EV_MODELS.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name} ({m.rangeKm} km)
                  </option>
                ))}
              </select>
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <span>{submitting ? 'Creating account...' : 'Create account'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <p className="text-center text-xs text-voltix-muted pt-1">
            Already registered?{' '}
            <Link to="/login" className="text-voltix-primary font-semibold hover:underline">
              Sign in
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
