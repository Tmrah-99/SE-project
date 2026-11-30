import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Building2,
  Zap,
  DollarSign,
  Plus,
  KeyRound,
  Unlock,
  Settings,
  ClipboardList,
  Search,
  RefreshCw,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { ActivityLogEntry, SystemSettings } from '../types';

type Tab = 'users' | 'audit' | 'settings';

export const SuperAdminPage: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const [tab, setTab] = useState<Tab>('users');
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [logEntityFilter, setLogEntityFilter] = useState('ALL');

  // Create account modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'ADMIN' });

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<{ id: string; email: string; name: string } | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  // Saving state
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [resOverview, resUsers, resLogs, resSettings] = await Promise.all([
        api.get('/superadmin/overview'),
        api.get('/superadmin/users', { params: { role: roleFilter, q: userSearch || undefined } }),
        api.get('/superadmin/activity-log', { params: { entityType: logEntityFilter, q: logSearch || undefined, limit: 60 } }),
        api.get('/superadmin/settings'),
      ]);

      if (resOverview.data.success) setOverview(resOverview.data);
      if (resUsers.data.success) setUsers(resUsers.data.users);
      if (resLogs.data.success) setLogs(resLogs.data.logs);
      if (resSettings.data.success) setSettings(resSettings.data.settings);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [roleFilter, logEntityFilter]);

  const showNotice = (kind: 'ok' | 'error', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await api.patch(`/superadmin/users/${userId}/role`, { role: newRole });
      if (res.data.success) {
        showNotice('ok', res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      showNotice('error', err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleToggleActive = async (userId: string) => {
    try {
      const res = await api.patch(`/superadmin/users/${userId}/status`);
      if (res.data.success) {
        showNotice('ok', res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      showNotice('error', err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleUnlock = async (userId: string) => {
    try {
      const res = await api.patch(`/superadmin/users/${userId}/unlock`);
      if (res.data.success) {
        showNotice('ok', res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      showNotice('error', err.response?.data?.message || 'Failed to unlock user');
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/superadmin/users', newUser);
      if (res.data.success) {
        setCreateOpen(false);
        setNewUser({ name: '', email: '', password: '', role: 'ADMIN' });
        showNotice('ok', res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      showNotice('error', err.response?.data?.message || 'Could not create account');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSaving(true);
    try {
      const res = await api.patch(`/superadmin/users/${resetTarget.id}/reset-password`, {
        newPassword: resetPassword,
      });
      if (res.data.success) {
        setResetTarget(null);
        setResetPassword('');
        showNotice('ok', res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      showNotice('error', err.response?.data?.message || 'Failed to reset password');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await api.put('/superadmin/settings', {
        platformName: settings.platformName,
        maintenanceBanner: settings.maintenanceBanner || null,
        allowPublicRegistration: settings.allowPublicRegistration,
        defaultPricePerKwh: Number(settings.defaultPricePerKwh),
        maxFailedLoginAttempts: Number(settings.maxFailedLoginAttempts),
        lockoutDurationMins: Number(settings.lockoutDurationMins),
        sessionTimeoutMins: Number(settings.sessionTimeoutMins),
      });
      if (res.data.success) {
        setSettings(res.data.settings);
        showNotice('ok', res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      showNotice('error', err.response?.data?.message || 'Failed to save system settings');
    } finally {
      setSaving(false);
    }
  };

  const TabBtn: React.FC<{ id: Tab; icon: React.ReactNode; label: string; count?: number }> = ({ id, icon, label, count }) => (
    <button
      onClick={() => setTab(id)}
      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
        tab === id
          ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40'
          : 'text-voltix-dim hover:text-white border border-transparent'
      }`}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && (
        <span className="px-1.5 rounded-md bg-voltix-bg text-[10px] text-voltix-muted">{count}</span>
      )}
    </button>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Voltix Global Master Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Platform-Wide Governance & System Control
          </h1>
          <p className="text-xs text-voltix-dim">
            Manage accounts, security policies, admin audit trails, and global platform settings
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-purple-900/40 transition-all flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Account</span>
        </button>
      </div>

      {/* MACRO METRICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Total Accounts</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-3xl font-black text-white">{overview?.stats?.totalUsers ?? users.length}</p>
          <p className="text-[11px] text-voltix-dim">{overview?.stats?.totalAdmins ?? 0} station managers appointed</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Network Stations</span>
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-black text-white">{overview?.stats?.totalStations ?? 0}</p>
          <p className="text-[11px] text-emerald-400 font-semibold">{overview?.stats?.activeStations ?? 0} operational hubs</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Platform Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-emerald-400">
            ${(overview?.stats?.totalRevenueUsd ?? 0).toFixed(2)}
          </p>
          <p className="text-[11px] text-voltix-dim">{overview?.stats?.totalSessions ?? 0} billable sessions</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Energy Dispensed</span>
            <Zap className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-3xl font-black text-voltix-primary">
            {overview?.stats?.totalEnergyMwh ?? 0} <span className="text-sm font-normal text-voltix-dim">MWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim">+{overview?.stats?.totalCo2OffsetTonnes ?? 0} tonnes CO₂ prevented</p>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-2xl border text-xs flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* TABS */}
      <nav className="flex flex-wrap gap-2">
        <TabBtn id="users" icon={<Users className="w-3.5 h-3.5" />} label="Users & Roles" count={users.length} />
        <TabBtn id="audit" icon={<ClipboardList className="w-3.5 h-3.5" />} label="Activity Log" count={logs.length} />
        <TabBtn id="settings" icon={<Settings className="w-3.5 h-3.5" />} label="System Settings" />
      </nav>

      {/* TAB 1: USER MANAGEMENT */}
      {tab === 'users' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">User Accounts & Access Control</h2>
              <p className="text-xs text-voltix-dim">Promote admins, suspend accounts, unlock lockouts, or reset passwords</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-voltix-dim absolute left-3 top-2.5" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                  placeholder="Search name or email..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white"
              >
                <option value="ALL">All Roles</option>
                <option value="USER">Car Owners</option>
                <option value="ADMIN">Station Admins</option>
                <option value="SUPER_ADMIN">Super Admins</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-voltix-border text-voltix-dim uppercase text-[10px] tracking-wider">
                  <th className="pb-3">User & Email</th>
                  <th className="pb-3">Vehicle</th>
                  <th className="pb-3">Role Authority</th>
                  <th className="pb-3">Account Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-voltix-border/60">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const isLocked = u.lockedUntil && new Date(u.lockedUntil) > new Date();
                  return (
                    <tr key={u.id} className="hover:bg-voltix-cardHover transition-colors">
                      <td className="py-3.5">
                        <p className="font-bold text-white">
                          {u.name} {isSelf && <span className="text-[10px] text-purple-400">(You)</span>}
                        </p>
                        <p className="text-[11px] text-voltix-dim">{u.email}</p>
                      </td>
                      <td className="py-3.5 text-slate-300">
                        {u.role === 'USER' ? u.carModel || 'No vehicle' : '—'}
                      </td>
                      <td className="py-3.5">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold focus:outline-none disabled:opacity-50 ${
                            u.role === 'SUPER_ADMIN'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                              : u.role === 'ADMIN'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                              : 'bg-voltix-primary/10 text-voltix-primary border-voltix-primary/30'
                          }`}
                        >
                          <option value="USER" className="bg-voltix-card text-voltix-primary">Car Owner (USER)</option>
                          <option value="ADMIN" className="bg-voltix-card text-blue-400">Station Manager (ADMIN)</option>
                          <option value="SUPER_ADMIN" className="bg-voltix-card text-purple-400">Super Administrator</option>
                        </select>
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u.id)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all disabled:opacity-50 ${
                              u.isActive
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </button>
                          {isLocked && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              Locked
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap space-x-1">
                        {isLocked && (
                          <button
                            onClick={() => handleUnlock(u.id)}
                            title="Unlock account"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 text-[11px] font-bold"
                          >
                            <Unlock className="w-3 h-3" /> Unlock
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setResetTarget({ id: u.id, email: u.email, name: u.name });
                            setResetPassword('');
                          }}
                          title="Reset password"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-voltix-bg text-slate-300 border border-voltix-border hover:border-purple-400 hover:text-white text-[11px] font-bold"
                        >
                          <KeyRound className="w-3 h-3" /> Reset Password
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ACTIVITY LOG (S3-02) */}
      {tab === 'audit' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Administrative & Security Activity Log</h2>
              <p className="text-xs text-voltix-dim">Audit trail of station operations, user governance, security events, and settings updates</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-voltix-dim absolute left-3 top-2.5" />
                <input
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                  placeholder="Filter by actor or details..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>
              <select
                value={logEntityFilter}
                onChange={(e) => setLogEntityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white"
              >
                <option value="ALL">All Categories</option>
                <option value="STATION">Stations</option>
                <option value="CONNECTOR">Chargers</option>
                <option value="USER">Users & Security</option>
                <option value="REVIEW">Reviews</option>
                <option value="SYSTEM">System Settings</option>
              </select>
              <button
                onClick={fetchAll}
                aria-label="Refresh activity log"
                className="p-2 rounded-xl bg-voltix-bg border border-voltix-border text-voltix-dim hover:text-white"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {logs.length > 0 ? (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 border border-purple-500/30 font-mono text-[10px] font-bold">
                        {log.action}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-voltix-card border border-voltix-border text-voltix-dim text-[10px] font-bold uppercase">
                        {log.entityType}
                      </span>
                      <span className="text-slate-300 font-semibold">
                        {log.actor?.name || log.actorEmail || 'System'}
                      </span>
                      {log.actorRole && (
                        <span className="text-[10px] text-voltix-dim">({log.actorRole})</span>
                      )}
                    </div>
                    {log.details && <p className="text-slate-300">{log.details}</p>}
                  </div>
                  <span className="text-[11px] text-voltix-dim whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-voltix-dim">No audit records match your filter.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SYSTEM SETTINGS (S3-02) */}
      {tab === 'settings' && settings && (
        <form onSubmit={handleSaveSettings} className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">Global Platform & Security Settings</h2>
            <p className="text-xs text-voltix-dim">Configure authentication lockout rules, session expiry, registration, and default tariffs</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">Platform Name</span>
              <input
                value={settings.platformName}
                onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white focus:outline-none focus:border-purple-500"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">Default Tariff ($ / kWh)</span>
              <input
                type="number"
                step="0.01"
                min={0.01}
                max={10}
                value={settings.defaultPricePerKwh}
                onChange={(e) => setSettings({ ...settings, defaultPricePerKwh: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white focus:outline-none focus:border-purple-500"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">Max Failed Login Attempts</span>
              <input
                type="number"
                min={3}
                max={20}
                value={settings.maxFailedLoginAttempts}
                onChange={(e) => setSettings({ ...settings, maxFailedLoginAttempts: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white focus:outline-none focus:border-purple-500"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">Lockout Duration (minutes)</span>
              <input
                type="number"
                min={1}
                max={1440}
                value={settings.lockoutDurationMins}
                onChange={(e) => setSettings({ ...settings, lockoutDurationMins: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white focus:outline-none focus:border-purple-500"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">Session Timeout (minutes)</span>
              <input
                type="number"
                min={15}
                max={10080}
                value={settings.sessionTimeoutMins}
                onChange={(e) => setSettings({ ...settings, sessionTimeoutMins: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white focus:outline-none focus:border-purple-500"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">Maintenance Banner (optional)</span>
              <input
                value={settings.maintenanceBanner || ''}
                onChange={(e) => setSettings({ ...settings, maintenanceBanner: e.target.value })}
                placeholder="Leave blank when operating normally"
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white focus:outline-none focus:border-purple-500"
              />
            </label>

            <label className="sm:col-span-2 flex items-center gap-2.5 pt-2 text-slate-200">
              <input
                type="checkbox"
                checked={settings.allowPublicRegistration}
                onChange={(e) => setSettings({ ...settings, allowPublicRegistration: e.target.checked })}
                className="accent-purple-500"
              />
              <span>Allow new EV drivers to self-register public accounts</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save System Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* CREATE ACCOUNT MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateAccount}
            className="w-full max-w-md p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">Create User / Admin Account</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-voltix-dim hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Full Name *</span>
                <input
                  required
                  value={newUser.name}
                  onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                  placeholder="e.g. Omar Al-Harbi"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Email *</span>
                <input
                  required
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                  placeholder="admin.jeddah@voltix.io"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Initial Password *</span>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={newUser.password}
                  onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                  placeholder="Min 8 chars, letters & numbers"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Role *</span>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white"
                >
                  <option value="ADMIN">Station Manager (ADMIN)</option>
                  <option value="SUPER_ADMIN">Super Administrator (SUPER_ADMIN)</option>
                  <option value="USER">Car Owner (USER)</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl border border-voltix-border text-xs text-voltix-dim hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">Reset User Password</h3>
              <button type="button" onClick={() => setResetTarget(null)} className="text-voltix-dim hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-voltix-dim">
              Setting a new password for <strong className="text-white">{resetTarget.name}</strong> ({resetTarget.email}). This also clears any active login lockout.
            </p>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-voltix-dim uppercase text-[10px]">New Password *</span>
              <input
                required
                type="password"
                minLength={8}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Min 8 chars, letters & numbers"
                className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-white"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-voltix-border text-xs text-voltix-dim hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold disabled:opacity-50"
              >
                {saving ? 'Resetting...' : 'Save New Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
