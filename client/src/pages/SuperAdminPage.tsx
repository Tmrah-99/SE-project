import React, { useEffect, useState } from 'react';
import {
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

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary';

export const SuperAdminPage: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const [tab, setTab] = useState<Tab>('users');
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [logEntityFilter, setLogEntityFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'ADMIN' });

  const [resetTarget, setResetTarget] = useState<{ id: string; email: string; name: string } | null>(
    null
  );
  const [resetPassword, setResetPassword] = useState('');

  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [resOverview, resUsers, resLogs, resSettings] = await Promise.all([
        api.get('/superadmin/overview'),
        api.get('/superadmin/users', { params: { role: roleFilter, q: userSearch || undefined } }),
        api.get('/superadmin/activity-log', {
          params: { entityType: logEntityFilter, q: logSearch || undefined, limit: 60 },
        }),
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

  const TabBtn: React.FC<{ id: Tab; icon: React.ReactNode; label: string; count?: number }> = ({
    id,
    icon,
    label,
    count,
  }) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
        tab === id
          ? 'bg-white text-voltix-text font-semibold border border-voltix-border shadow-surface-sm'
          : 'text-voltix-muted hover:text-voltix-text border border-transparent'
      }`}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && (
        <span className="px-1.5 py-0.5 rounded bg-voltix-surface text-[11px] text-voltix-dim tabular-nums">
          {count}
        </span>
      )}
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-voltix-text tracking-tight">
            Platform control
          </h1>
          <p className="text-sm text-voltix-muted mt-1">
            Accounts, access policies, audit activity log, and global settings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create account</span>
        </button>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Accounts</span>
            <Users className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1">
            {overview?.stats?.totalUsers ?? users.length}
          </p>
          <p className="text-[11px] text-voltix-dim">{overview?.stats?.totalAdmins ?? 0} station admins</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Stations</span>
            <Building2 className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1">
            {overview?.stats?.totalStations ?? 0}
          </p>
          <p className="text-[11px] text-voltix-primary font-medium">
            {overview?.stats?.activeStations ?? 0} operational
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Platform revenue</span>
            <DollarSign className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1">
            ${(overview?.stats?.totalRevenueUsd ?? 0).toFixed(2)}
          </p>
          <p className="text-[11px] text-voltix-dim">
            {overview?.stats?.totalSessions ?? 0} billable sessions
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Energy dispensed</span>
            <Zap className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1">
            {overview?.stats?.totalEnergyMwh ?? 0}{' '}
            <span className="text-xs font-normal text-voltix-dim">MWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim">
            +{overview?.stats?.totalCo2OffsetTonnes ?? 0} t CO₂ avoided
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-voltix-primarySoft text-voltix-primary'
              : 'bg-[#FEE2E2] text-voltix-danger'
          }`}
        >
          {notice.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <nav className="flex flex-wrap gap-1 p-1 rounded-xl bg-voltix-surface border border-voltix-border w-fit">
        <TabBtn id="users" icon={<Users className="w-3.5 h-3.5" />} label="Users & roles" count={users.length} />
        <TabBtn id="audit" icon={<ClipboardList className="w-3.5 h-3.5" />} label="Activity log" count={logs.length} />
        <TabBtn id="settings" icon={<Settings className="w-3.5 h-3.5" />} label="System settings" />
      </nav>

      {/* TAB 1: USERS */}
      {tab === 'users' && (
        <div className="p-6 rounded-2xl bg-white border border-voltix-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-voltix-text">User directory</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-voltix-dim absolute left-3 top-2.5" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                  placeholder="Search name or email..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text"
              >
                <option value="ALL">All roles</option>
                <option value="USER">Car Owners</option>
                <option value="ADMIN">Station Admins</option>
                <option value="SUPER_ADMIN">Super Admins</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-voltix-border text-voltix-dim font-medium">
                  <th className="pb-2.5 pr-4">User</th>
                  <th className="pb-2.5 pr-4">Vehicle</th>
                  <th className="pb-2.5 pr-4">Role</th>
                  <th className="pb-2.5 pr-4">Status</th>
                  <th className="pb-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-voltix-border">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const isLocked = u.lockedUntil && new Date(u.lockedUntil) > new Date();
                  return (
                    <tr key={u.id} className="hover:bg-voltix-cardHover/60">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-voltix-text">
                          {u.name}{' '}
                          {isSelf && <span className="text-[11px] font-medium text-voltix-primary">(You)</span>}
                        </p>
                        <p className="text-[11px] text-voltix-dim">{u.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-voltix-muted">
                        {u.role === 'USER' ? u.carModel || 'None' : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-voltix-bg border border-voltix-border text-xs font-medium text-voltix-text disabled:opacity-50"
                        >
                          <option value="USER">Car Owner</option>
                          <option value="ADMIN">Station Admin</option>
                          <option value="SUPER_ADMIN">Super Admin</option>
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u.id)}
                            className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border transition-colors disabled:opacity-50 ${
                              u.isActive
                                ? 'bg-voltix-primarySoft text-voltix-primary border-[#BFE2D1]'
                                : 'bg-[#FEE2E2] text-voltix-danger border-[#FECACA]'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </button>
                          {isLocked && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#FEF3C7] text-voltix-warning">
                              Locked
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        {isLocked && (
                          <button
                            type="button"
                            onClick={() => handleUnlock(u.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-voltix-warning text-xs font-medium"
                          >
                            <Unlock className="w-3 h-3" /> Unlock
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget({ id: u.id, email: u.email, name: u.name });
                            setResetPassword('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-voltix-border text-voltix-text hover:bg-voltix-cardHover text-xs font-medium"
                        >
                          <KeyRound className="w-3 h-3 text-voltix-muted" /> Reset password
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

      {/* TAB 2: ACTIVITY LOG */}
      {tab === 'audit' && (
        <div className="p-6 rounded-2xl bg-white border border-voltix-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-voltix-text">Activity log</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-voltix-dim absolute left-3 top-2.5" />
                <input
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                  placeholder="Filter by actor or details..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary"
                />
              </div>
              <select
                value={logEntityFilter}
                onChange={(e) => setLogEntityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text"
              >
                <option value="ALL">All categories</option>
                <option value="STATION">Stations</option>
                <option value="CONNECTOR">Chargers</option>
                <option value="USER">Users & security</option>
                <option value="REVIEW">Reviews</option>
                <option value="SYSTEM">System settings</option>
              </select>
              <button
                type="button"
                onClick={fetchAll}
                aria-label="Refresh activity log"
                className="p-2 rounded-lg bg-voltix-bg border border-voltix-border text-voltix-muted hover:text-voltix-text"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="divide-y divide-voltix-border rounded-xl border border-voltix-border max-h-[500px] overflow-y-auto">
            {logs.length > 0 ? (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-voltix-surface text-voltix-text font-mono text-[11px] font-medium">
                        {log.action}
                      </span>
                      <span className="text-voltix-text font-medium">
                        {log.actor?.name || log.actorEmail || 'System'}
                      </span>
                      {log.actorRole && <span className="text-voltix-dim">({log.actorRole})</span>}
                    </div>
                    {log.details && <p className="text-voltix-muted">{log.details}</p>}
                  </div>
                  <span className="text-[11px] text-voltix-dim whitespace-nowrap tabular-nums">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-voltix-dim">No activity records match.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SYSTEM SETTINGS */}
      {tab === 'settings' && settings && (
        <form
          onSubmit={handleSaveSettings}
          className="p-6 rounded-2xl bg-white border border-voltix-border space-y-5 max-w-3xl"
        >
          <div>
            <h2 className="text-base font-semibold text-voltix-text">System & security settings</h2>
            <p className="text-xs text-voltix-dim mt-0.5">
              Configure lockout thresholds, session expiry, registration, and default pricing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-voltix-muted">Platform name</span>
              <input
                value={settings.platformName}
                onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                className={inputCls}
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-voltix-muted">Default tariff ($ / kWh)</span>
              <input
                type="number"
                step="0.01"
                min={0.01}
                max={10}
                value={settings.defaultPricePerKwh}
                onChange={(e) => setSettings({ ...settings, defaultPricePerKwh: Number(e.target.value) })}
                className={inputCls}
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-voltix-muted">Max failed login attempts</span>
              <input
                type="number"
                min={3}
                max={20}
                value={settings.maxFailedLoginAttempts}
                onChange={(e) =>
                  setSettings({ ...settings, maxFailedLoginAttempts: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-voltix-muted">Lockout duration (minutes)</span>
              <input
                type="number"
                min={1}
                max={1440}
                value={settings.lockoutDurationMins}
                onChange={(e) =>
                  setSettings({ ...settings, lockoutDurationMins: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-voltix-muted">Session timeout (minutes)</span>
              <input
                type="number"
                min={15}
                max={10080}
                value={settings.sessionTimeoutMins}
                onChange={(e) =>
                  setSettings({ ...settings, sessionTimeoutMins: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-voltix-muted">Maintenance banner (optional)</span>
              <input
                value={settings.maintenanceBanner || ''}
                onChange={(e) => setSettings({ ...settings, maintenanceBanner: e.target.value })}
                placeholder="Leave blank when operating normally"
                className={inputCls}
              />
            </label>

            <label className="sm:col-span-2 flex items-center gap-2 pt-1 text-voltix-text">
              <input
                type="checkbox"
                checked={settings.allowPublicRegistration}
                onChange={(e) =>
                  setSettings({ ...settings, allowPublicRegistration: e.target.checked })
                }
                className="accent-[#0D7A52]"
              />
              <span>Allow new EV drivers to self-register public accounts</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* CREATE ACCOUNT MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateAccount}
            className="w-full max-w-md p-6 rounded-2xl bg-white border border-voltix-border space-y-4 shadow-surface-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-voltix-text">Create account</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-voltix-dim hover:text-voltix-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-voltix-muted">Full name *</span>
                <input
                  required
                  value={newUser.name}
                  onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                  placeholder="Omar Al-Harbi"
                  className={inputCls}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-voltix-muted">Email *</span>
                <input
                  required
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                  placeholder="admin.jeddah@voltix.io"
                  className={inputCls}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-voltix-muted">Initial password *</span>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={newUser.password}
                  onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                  placeholder="Min 8 chars, letters & numbers"
                  className={inputCls}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-voltix-muted">Role *</span>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                  className={inputCls}
                >
                  <option value="ADMIN">Station Admin</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                  <option value="USER">Car Owner</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-voltix-border text-xs font-medium text-voltix-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md p-6 rounded-2xl bg-white border border-voltix-border space-y-4 shadow-surface-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-voltix-text">Reset password</h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 text-voltix-dim hover:text-voltix-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-voltix-muted">
              Set a new password for <strong className="text-voltix-text">{resetTarget.name}</strong> (
              {resetTarget.email}). Any active lockout will be cleared.
            </p>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-voltix-muted">New password *</span>
              <input
                required
                type="password"
                minLength={8}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Min 8 chars, letters & numbers"
                className={inputCls}
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-lg border border-voltix-border text-xs font-medium text-voltix-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold disabled:opacity-50"
              >
                {saving ? 'Resetting...' : 'Save password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
