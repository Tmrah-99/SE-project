import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Building2,
  Zap,
  DollarSign,
  Leaf,
  Activity,
  CheckCircle2,
  XCircle,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';

export const SuperAdminPage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const [resOverview, resUsers] = await Promise.all([
        api.get('/superadmin/overview'),
        api.get('/superadmin/users'),
      ]);

      if (resOverview.data.success) setOverview(resOverview.data);
      if (resUsers.data.success) setUsers(resUsers.data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await api.patch(`/superadmin/users/${userId}/role`, { role: newRole });
      if (res.data.success) {
        fetchOverview();
      }
    } catch (err) {
      alert('Failed to update role');
    }
  };

  const handleToggleActive = async (userId: string) => {
    try {
      const res = await api.patch(`/superadmin/users/${userId}/status`);
      if (res.data.success) {
        fetchOverview();
      }
    } catch (err) {
      alert('Failed to update user status');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-bold mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Voltix Global Master Console</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Platform-Wide Governance & Analytics
        </h1>
        <p className="text-xs text-voltix-dim">
          Full oversight over all user accounts, role escalations, network revenue, and audit trails
        </p>
      </div>

      {/* MACRO METRICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Total EV Drivers</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-3xl font-black text-white">{overview?.stats?.totalUsers || users.length}</p>
          <p className="text-[11px] text-voltix-dim">{overview?.stats?.totalAdmins || 2} station managers appointed</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Network Stations</span>
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-black text-white">{overview?.stats?.totalStations || 6}</p>
          <p className="text-[11px] text-emerald-400 font-semibold">{overview?.stats?.activeStations || 5} operational hubs</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Platform Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-emerald-400">
            ${overview?.stats?.totalRevenueUsd || 44.22}
          </p>
          <p className="text-[11px] text-voltix-dim">Gross transaction volume</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Energy Dispensed</span>
            <Zap className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-3xl font-black text-voltix-primary">
            {overview?.stats?.totalEnergyMwh || 0.14} <span className="text-sm font-normal text-voltix-dim">MWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim">+{overview?.stats?.totalCo2OffsetTonnes || 0.06} tonnes CO₂ prevented</p>
        </div>
      </div>

      {/* USER MANAGEMENT & ROLE CONTROL TABLE */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">User Accounts & Role Permissions</h2>
            <p className="text-xs text-voltix-dim">Assign Station Admin privileges or manage account credentials</p>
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
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-voltix-cardHover transition-colors">
                  <td className="py-3.5">
                    <p className="font-bold text-white">{u.name}</p>
                    <p className="text-[11px] text-voltix-dim">{u.email}</p>
                  </td>
                  <td className="py-3.5 text-slate-300">
                    {u.carModel || 'Standard EV'}
                  </td>
                  <td className="py-3.5">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold focus:outline-none ${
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
                    <button
                      onClick={() => handleToggleActive(u.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                        u.isActive
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                  <td className="py-3.5 text-right">
                    <span className="text-[11px] text-voltix-dim">
                      {u._count?.sessions || 0} sessions
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PLATFORM AUDIT TRAIL LOGS */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">Live Platform Activity Log</h2>
          <p className="text-xs text-voltix-dim">Real-time audit log of public charging activations</p>
        </div>

        <div className="space-y-2">
          {overview?.recentSessions?.map((s: any) => (
            <div key={s.id} className="p-3.5 rounded-2xl bg-voltix-bg border border-voltix-border flex items-center justify-between text-xs">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
                  <Zap className="w-4 h-4 fill-voltix-primary" />
                </div>
                <div>
                  <p className="font-bold text-white">{s.user?.name} initiated charge at {s.station?.name}</p>
                  <p className="text-[11px] text-voltix-dim">{s.user?.carModel} • {new Date(s.createdAt).toLocaleString()}</p>
                </div>
              </div>

              <div className="text-right">
                <span className="font-bold text-voltix-primary">{s.kwhDelivered} kWh</span>
                <p className="text-[10px] text-voltix-dim">${s.cost}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
