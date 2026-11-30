import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  MapPin,
  List,
  Navigation2,
  Car,
  ShieldCheck,
  Building2,
  LogOut,
  ChevronUp,
  Menu,
  X,
  User as UserIcon,
  Check,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useAuthStore } from '../../store/authStore';
import { useChargingStore } from '../../store/chargingStore';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, demoLogin } = useAuthStore();
  const { activeSession, openChargingModal, clearActiveSession, fetchActiveSession } = useChargingStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const handleRoleSwitch = async (role: 'superadmin' | 'admin' | 'user') => {
    setRoleMenuOpen(false);
    setMobileOpen(false);
    clearActiveSession();
    await demoLogin(role);
    if (role === 'user') {
      void fetchActiveSession();
      navigate('/');
    } else if (role === 'superadmin') {
      navigate('/super-admin');
    } else {
      navigate('/admin');
    }
  };

  const handleLogout = async () => {
    clearActiveSession();
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const isDriver = user?.role === 'USER';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const primaryLinks = [
    { name: 'Live Map', path: '/', match: ['/', '/explore'], icon: MapPin, show: true },
    { name: 'Stations', path: '/stations', match: ['/stations'], icon: List, show: true },
    { name: 'Trip Planner', path: '/trip-planner', match: ['/trip-planner'], icon: Navigation2, show: isDriver },
    { name: 'My Garage', path: '/eco-impact', match: ['/eco-impact'], icon: Car, show: isDriver },
  ].filter((l) => l.show);

  const adminLinks = [
    { name: 'Station Console', path: '/admin', match: ['/admin'], icon: Building2, show: isAdmin },
    { name: 'Platform Control', path: '/super-admin', match: ['/super-admin'], icon: ShieldCheck, show: isSuperAdmin },
  ].filter((l) => l.show);

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'Super Admin'
      : user?.role === 'ADMIN'
      ? 'Station Admin'
      : 'Car Owner';

  const renderNavContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-4 h-14 flex items-center justify-between border-b border-voltix-border">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 text-voltix-text"
        >
          <BrandMark size="sm" />
          <span className="text-[16px] font-bold tracking-[-0.02em]">Solis</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="md:hidden p-1.5 rounded-lg text-voltix-muted hover:text-voltix-text hover:bg-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
        <div className="space-y-0.5">
          {primaryLinks.map((item) => {
            const Icon = item.icon;
            const active = item.match.includes(location.pathname);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-white text-voltix-primary font-semibold shadow-surface-sm border border-voltix-border'
                    : 'text-voltix-muted hover:text-voltix-text hover:bg-white/60 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-voltix-primary' : 'text-voltix-dim'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {adminLinks.length > 0 && (
          <div className="space-y-1 pt-3 border-t border-voltix-border">
            <p className="px-3 pb-1 text-[11px] font-medium text-voltix-muted">Management</p>
            {adminLinks.map((item) => {
              const Icon = item.icon;
              const active = item.match.includes(location.pathname);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-voltix-primary font-semibold shadow-surface-sm border border-voltix-border'
                      : 'text-voltix-muted hover:text-voltix-text hover:bg-white/60 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-voltix-primary' : 'text-voltix-dim'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* Bottom Utility Section */}
      <div className="p-3 border-t border-voltix-border space-y-2">
        {activeSession && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              void openChargingModal();
            }}
            className="w-full px-3 py-2 rounded-lg bg-voltix-primarySoft border border-[#BFE2D1] text-voltix-primary text-xs font-semibold flex items-center justify-between hover:bg-[#DCF0E6] transition-colors"
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-voltix-primary animate-pulse" />
              <span>Charging active</span>
            </span>
            <span className="tabular-nums font-bold">{Math.round(activeSession.currentSoc)}%</span>
          </button>
        )}

        {/* Role switcher (tucked neatly at bottom) */}
        <div className="relative">
          {roleMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 bg-white border border-voltix-border rounded-xl shadow-surface-md p-1.5 z-50">
              <p className="px-2.5 py-1 text-[11px] font-medium text-voltix-dim">Switch demo role</p>
              {[
                { key: 'user' as const, role: 'USER', label: 'Car Owner', icon: UserIcon },
                { key: 'admin' as const, role: 'ADMIN', label: 'Station Admin', icon: Building2 },
                { key: 'superadmin' as const, role: 'SUPER_ADMIN', label: 'Super Admin', icon: ShieldCheck },
              ].map((opt) => {
                const Icon = opt.icon;
                const selected = user?.role === opt.role;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleRoleSwitch(opt.key)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-voltix-primarySoft text-voltix-primary font-semibold'
                        : 'text-voltix-text hover:bg-voltix-cardHover'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </span>
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-white border border-voltix-border hover:border-voltix-borderHighlight transition-colors text-left"
                title="Switch demo persona"
              >
                <div className="w-7 h-7 rounded-full bg-voltix-primarySoft text-voltix-primary text-xs font-semibold flex items-center justify-center shrink-0">
                  {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-voltix-text truncate">{user?.name}</p>
                  <p className="text-[11px] text-voltix-dim truncate">{roleLabel}</p>
                </div>
                <ChevronUp className={`w-3.5 h-3.5 text-voltix-dim shrink-0 transition-transform ${roleMenuOpen ? '' : 'rotate-180'}`} />
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg bg-white border border-voltix-border text-voltix-muted hover:text-voltix-danger hover:border-rose-200 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center justify-center transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-40 h-14 px-4 bg-voltix-surface border-b border-voltix-border flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-voltix-text">
          <BrandMark size="sm" />
          <span className="text-[16px] font-bold tracking-[-0.02em]">Solis</span>
        </Link>

        <div className="flex items-center gap-2">
          {activeSession && (
            <button
              type="button"
              onClick={() => void openChargingModal()}
              className="px-2.5 py-1 rounded-full bg-voltix-primarySoft text-voltix-primary text-xs font-semibold tabular-nums"
            >
              {Math.round(activeSession.currentSoc)}%
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-lg bg-white border border-voltix-border text-voltix-text"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-voltix-surface border-r border-voltix-border z-30">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-64 max-w-[82vw] bg-voltix-surface border-r border-voltix-border h-full shadow-surface-lg">
            {renderNavContent()}
          </div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/30"
          />
        </div>
      )}
    </>
  );
};

export const Footer: React.FC = () => null;
