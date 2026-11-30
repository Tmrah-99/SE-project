import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Zap,
  MapPin,
  ListFilter,
  Navigation2,
  Leaf,
  ShieldCheck,
  Building2,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Gauge,
  User as UserIcon,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useChargingStore } from '../../store/chargingStore';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, demoLogin } = useAuthStore();
  const { activeSession, openChargingModal, clearActiveSession, fetchActiveSession } = useChargingStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  const handleRoleSwitch = async (role: 'superadmin' | 'admin' | 'user') => {
    setRoleSwitcherOpen(false);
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
    await logout();
    navigate('/login');
  };

  const profileDestination =
    user?.role === 'SUPER_ADMIN'
      ? '/super-admin'
      : user?.role === 'ADMIN'
      ? '/admin'
      : '/eco-impact';

  const isDriver = user?.role === 'USER';

  const navLinks = [
    { name: 'Home', path: '/', icon: Gauge, driverOnly: false },
    { name: 'Live Map', path: '/explore', icon: MapPin, driverOnly: false },
    { name: 'Stations', path: '/stations', icon: ListFilter, driverOnly: false },
    { name: 'Trip Planner', path: '/trip-planner', icon: Navigation2, driverOnly: true },
    { name: 'My Garage', path: '/eco-impact', icon: Leaf, driverOnly: true },
  ].filter(link => !link.driverOnly || isDriver);

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return { label: 'Super Admin', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' };
      case 'ADMIN':
        return { label: 'Station Admin', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' };
      default:
        return { label: 'Car Owner', color: 'bg-voltix-primary/20 text-voltix-primary border-voltix-primary/30' };
    }
  };

  const roleBadge = getRoleBadge(user?.role);

  return (
    <header className="sticky top-0 z-50 bg-voltix-bg/80 backdrop-blur-xl border-b border-voltix-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-6">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-voltix-primary to-voltix-accent p-[2px] shadow-glow-primary transition-transform group-hover:scale-105">
                <div className="w-full h-full bg-voltix-bg rounded-[10px] flex items-center justify-center">
                  <Zap className="w-5 h-5 text-voltix-primary fill-voltix-primary transition-transform group-hover:rotate-12" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-voltix-muted bg-clip-text text-transparent">
                  Voltix<span className="text-voltix-primary font-black">.</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-voltix-dim -mt-1">
                  EV Network
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-voltix-border/60">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                      isActive
                        ? 'bg-voltix-card text-voltix-primary border border-voltix-border shadow-inner'
                        : 'text-voltix-muted hover:text-white hover:bg-voltix-card/50'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-voltix-primary' : 'text-voltix-dim'}`} />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Header Section: Active Session, Role Switcher, Profile */}
          <div className="flex items-center space-x-3">
            
            {/* Active Session Pill (if charging) */}
            {activeSession && (
              <button
                onClick={() => openChargingModal()}
                className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-voltix-primary/10 border border-voltix-primary/30 text-voltix-primary text-xs font-bold animate-pulse hover:bg-voltix-primary/20 transition-all cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-voltix-primary animate-ping" />
                <span>Charging: {activeSession.currentSoc}%</span>
              </button>
            )}

            {/* Role-Specific Portal Links */}
            {user?.role === 'SUPER_ADMIN' && (
              <Link
                to="/super-admin"
                className={`hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  location.pathname === '/super-admin'
                    ? 'bg-purple-600/20 text-purple-300 border-purple-500/40'
                    : 'bg-voltix-card text-purple-400 border-purple-500/20 hover:bg-purple-600/10'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Super Admin</span>
              </Link>
            )}

            {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
              <Link
                to="/admin"
                className={`hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  location.pathname === '/admin'
                    ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                    : 'bg-voltix-card text-blue-400 border-blue-500/20 hover:bg-blue-600/10'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Station Manager</span>
              </Link>
            )}

            {/* Quick Demo Role Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setRoleSwitcherOpen(!roleSwitcherOpen)}
                className={`flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium bg-voltix-card hover:bg-voltix-cardHover transition-all ${roleBadge.color}`}
                title="Switch demo user role instantly"
              >
                <span>{roleBadge.label}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {roleSwitcherOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-voltix-card border border-voltix-border rounded-xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-2 py-1 text-[10px] font-bold text-voltix-dim uppercase tracking-wider">
                    Switch Test Persona
                  </div>
                  <button
                    onClick={() => handleRoleSwitch('user')}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium hover:bg-voltix-cardHover flex items-center justify-between text-slate-200"
                  >
                    <span>🚗 Car Owner</span>
                    {user?.role === 'USER' && <span className="text-voltix-primary text-xs">●</span>}
                  </button>
                  <button
                    onClick={() => handleRoleSwitch('admin')}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium hover:bg-voltix-cardHover flex items-center justify-between text-slate-200"
                  >
                    <span>🛠️ Station Admin</span>
                    {user?.role === 'ADMIN' && <span className="text-blue-400 text-xs">●</span>}
                  </button>
                  <button
                    onClick={() => handleRoleSwitch('superadmin')}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium hover:bg-voltix-cardHover flex items-center justify-between text-slate-200"
                  >
                    <span>👑 Super Admin</span>
                    {user?.role === 'SUPER_ADMIN' && <span className="text-purple-400 text-xs">●</span>}
                  </button>
                </div>
              )}
            </div>

            {/* User Profile or Login */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => navigate(profileDestination)}
                  className="flex items-center space-x-2 p-1.5 rounded-lg bg-voltix-card hover:bg-voltix-cardHover border border-voltix-border transition-all"
                  title={isDriver ? 'My Garage & Profile' : 'Open Management Portal'}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-voltix-primary/30 to-voltix-accent/30 flex items-center justify-center text-xs font-bold text-voltix-text border border-voltix-primary/40 overflow-hidden">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      user?.name?.charAt(0) || 'U'
                    )}
                  </div>
                  <span className="hidden xl:inline text-xs font-medium text-slate-300 max-w-[100px] truncate">
                    {user?.name}
                  </span>
                </button>
                <button
                  onClick={handleLogout}
                  className="p-1.5 text-voltix-dim hover:text-red-400 rounded-lg hover:bg-voltix-card transition-all"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-1.5 rounded-lg bg-voltix-primary text-voltix-bg text-xs font-bold shadow-glow-primary hover:bg-voltix-primaryHover transition-all"
              >
                Sign In
              </Link>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-voltix-muted hover:text-white hover:bg-voltix-card"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-voltix-card border-b border-voltix-border px-4 pt-2 pb-4 space-y-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-voltix-primary/10 text-voltix-primary'
                    : 'text-voltix-muted hover:bg-voltix-cardHover text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{link.name}</span>
              </Link>
            );
          })}
          {user?.role === 'SUPER_ADMIN' && (
            <Link
              to="/super-admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-purple-400 hover:bg-voltix-cardHover"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Super Admin Portal</span>
            </Link>
          )}
          {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-blue-400 hover:bg-voltix-cardHover"
            >
              <Building2 className="w-4 h-4" />
              <span>Station Manager Console</span>
            </Link>
          )}
        </div>
      )}
    </header>
  );
};

export const Footer: React.FC = () => {
  return (
    <footer className="bg-voltix-bg border-t border-voltix-border py-8 mt-16 text-voltix-muted text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <Zap className="w-4 h-4 text-voltix-primary" />
          <span className="font-bold text-voltix-text">Voltix EV Platform</span>
          <span className="text-voltix-dim">| Intelligent Electric Mobility Network</span>
        </div>
        <div className="flex items-center space-x-6 text-voltix-dim">
          <span>Real-time Telemetry</span>
          <span>•</span>
          <span>Ultra-Fast 350kW DC</span>
          <span>•</span>
          <span>Role Architecture: Super Admin · Admin · Driver</span>
        </div>
      </div>
    </footer>
  );
};
