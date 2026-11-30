import React, { useEffect, useState } from 'react';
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
  ChevronRight,
  Menu,
  X,
  User as UserIcon,
  Check,
  Plug,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useAuthStore } from '../../store/authStore';
import { useChargingStore } from '../../store/chargingStore';
import api from '../../services/api';
import { ConnectorType, Vehicle } from '../../types';

const formatConnectorLabel = (type: ConnectorType | string) => {
  if (type === 'TESLA_SUPERCHARGER') return 'Tesla';
  if (type === 'TYPE_2') return 'Type 2';
  if (type === 'GB_T') return 'GB/T';
  return type.replace('_', ' ');
};

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, demoLogin } = useAuthStore();
  const { activeSession, openChargingModal, clearActiveSession, fetchActiveSession } = useChargingStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [primaryCar, setPrimaryCar] = useState<Vehicle | null>(null);
  const [loadingCar, setLoadingCar] = useState(false);

  const isDriver = user?.role === 'USER';

  useEffect(() => {
    if (!isAuthenticated || !isDriver || !user?.id) {
      setPrimaryCar(null);
      return;
    }
    let active = true;
    setLoadingCar(true);
    api
      .get('/vehicles')
      .then((res) => {
        if (!active || !res.data?.success) return;
        const list: Vehicle[] = res.data.vehicles || [];
        setPrimaryCar(list.find((v) => v.isPrimary) || list[0] || null);
      })
      .catch(() => {
        if (active) setPrimaryCar(null);
      })
      .finally(() => {
        if (active) setLoadingCar(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, isDriver, user?.id, location.pathname]);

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
      <div className="px-4 h-14 flex items-center justify-between border-b border-[#DCE7E0]">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 text-voltix-text"
        >
          <BrandMark size="sm" />
          <span className="font-display text-[17px] font-bold tracking-[-0.03em]">Solis</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="md:hidden p-1.5 rounded-lg text-[#435C52] hover:text-voltix-text hover:bg-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
        <div className="space-y-1">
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
                    ? 'bg-[#E1F3EA] text-[#095C3D] font-semibold shadow-surface-sm border border-[#B5DECB]'
                    : 'text-[#3F564D] hover:text-[#11181C] hover:bg-[#E7F2EC] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0D7A52]' : 'text-[#547065]'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {adminLinks.length > 0 && (
          <div className="space-y-1 pt-3 border-t border-[#DCE7E0]">
            <p className="px-3 pb-1 text-[11px] font-medium text-[#466156]">Management</p>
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
                      ? 'bg-[#E1F3EA] text-[#095C3D] font-semibold shadow-surface-sm border border-[#B5DECB]'
                      : 'text-[#3F564D] hover:text-[#11181C] hover:bg-[#E7F2EC] border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0D7A52]' : 'text-[#547065]'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* Compact "Your car" card (drivers) */}
      {isAuthenticated && isDriver && (
        <div className="px-3 pb-3">
          {primaryCar ? (
            <Link
              to="/eco-impact"
              onClick={() => setMobileOpen(false)}
              className="block p-3 rounded-xl bg-white border border-[#D4E3DA] hover:border-[#0D7A52]/50 hover:bg-[#FAFDFB] transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#446357]">
                  <Car className="w-3.5 h-3.5 text-[#0D7A52]" />
                  <span>Your car</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#7A9488]" />
              </div>

              <p className="font-display text-[13px] font-bold tracking-[-0.015em] text-voltix-text truncate leading-snug">
                {primaryCar.make} {primaryCar.model}
              </p>

              <div className="flex items-center justify-between gap-2 pt-0.5 tabular-nums">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E5F4EC] text-[#095C3D] text-[10.5px] font-semibold">
                  <Plug className="w-3 h-3 shrink-0" />
                  <span>{formatConnectorLabel(primaryCar.connectorType)}</span>
                </span>
                <span className="font-display text-[12px] font-bold text-[#1F4A3B]">
                  {primaryCar.rangeKm}
                  <span className="font-sans text-[10.5px] font-normal text-[#526D62] ml-0.5">km</span>
                </span>
              </div>
            </Link>
          ) : loadingCar ? (
            <div className="p-3 rounded-xl bg-white/80 border border-[#DCE7E0] space-y-2 animate-pulse">
              <div className="h-3 w-16 rounded bg-[#E4EFE9]" />
              <div className="h-4 w-3/4 rounded bg-[#E4EFE9]" />
              <div className="h-5 w-1/2 rounded bg-[#E4EFE9]" />
            </div>
          ) : (
            <Link
              to="/eco-impact"
              onClick={() => setMobileOpen(false)}
              className="block p-3 rounded-xl bg-[#F7FBF9] border border-dashed border-[#B7D8C7] hover:border-[#0D7A52] hover:bg-white transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#446357]">
                  <Car className="w-3.5 h-3.5 text-[#0D7A52]" />
                  <span>Your car</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#0D7A52]" />
              </div>
              <p className="text-[11.5px] text-[#3F564D] leading-snug">
                Add your EV in <span className="font-semibold text-[#0D7A52]">My Garage</span> to see plug &amp; range here.
              </p>
            </Link>
          )}
        </div>
      )}

      {/* Bottom Utility Section */}
      <div className="p-3 border-t border-[#DCE7E0] space-y-2">
        {activeSession && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              void openChargingModal();
            }}
            className="w-full px-3 py-2 rounded-lg bg-[#E1F3EA] border border-[#AEDBC6] text-[#095C3D] text-xs font-semibold flex items-center justify-between hover:bg-[#D5EDE1] transition-colors"
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-voltix-primary animate-pulse" />
              <span>Charging active</span>
            </span>
            <span className="font-display tabular-nums font-bold">{Math.round(activeSession.currentSoc)}%</span>
          </button>
        )}

        {/* Role switcher (tucked neatly at bottom) */}
        <div className="relative">
          {roleMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 bg-white border border-[#D4E2DA] rounded-xl shadow-surface-md p-1.5 z-50">
              <p className="px-2.5 py-1 text-[11px] font-medium text-[#4A6359]">Switch demo role</p>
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
                        ? 'bg-[#E1F3EA] text-[#095C3D] font-semibold'
                        : 'text-voltix-text hover:bg-[#F2F7F4]'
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
                className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-white border border-[#D6E3DC] hover:border-[#0D7A52]/50 transition-colors text-left"
                title="Switch demo persona"
              >
                <div className="w-7 h-7 rounded-full bg-voltix-primary text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-voltix-text truncate">{user?.name}</p>
                  <p className="text-[11px] text-[#4E675D] truncate">{roleLabel}</p>
                </div>
                <ChevronUp className={`w-3.5 h-3.5 text-[#526D62] shrink-0 transition-transform ${roleMenuOpen ? '' : 'rotate-180'}`} />
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg bg-white border border-[#D6E3DC] text-[#4A6359] hover:text-voltix-danger hover:border-rose-200 transition-colors shrink-0"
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
      <header className="md:hidden sticky top-0 z-40 h-14 px-4 bg-[#F1F6F3] border-b border-[#DCE7E0] flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-voltix-text">
          <BrandMark size="sm" />
          <span className="font-display text-[17px] font-bold tracking-[-0.03em]">Solis</span>
        </Link>

        <div className="flex items-center gap-2">
          {activeSession && (
            <button
              type="button"
              onClick={() => void openChargingModal()}
              className="px-2.5 py-1 rounded-full bg-[#E1F3EA] border border-[#B5DECB] text-[#095C3D] font-display text-xs font-semibold tabular-nums"
            >
              {Math.round(activeSession.currentSoc)}%
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-lg bg-white border border-[#D6E3DC] text-voltix-text"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-[#F1F6F3] border-r border-[#DCE7E0] z-30">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-64 max-w-[82vw] bg-[#F1F6F3] border-r border-[#DCE7E0] h-full shadow-surface-lg">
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
