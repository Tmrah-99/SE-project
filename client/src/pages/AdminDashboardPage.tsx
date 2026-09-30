import React, { useEffect, useState } from 'react';
import {
  Building2,
  Zap,
  DollarSign,
  Plus,
  Edit2,
  Trash2,
  Star,
  Activity,
  CheckCircle2,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';
import api from '../services/api';
import { Station } from '../types';
import { AddStationModal } from '../components/station/AddStationModal';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [replyReviewId, setReplyReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/dashboard');
      if (res.data.success) {
        setStats(res.data.stats);
        setStations(res.data.stations);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleStatusChange = async (stationId: string, newStatus: string) => {
    try {
      const res = await api.patch(`/stations/${stationId}/status`, { status: newStatus });
      if (res.data.success) {
        fetchDashboard();
      }
    } catch (err) {
      alert('Failed to update station status');
    }
  };

  const handleDeleteStation = async (stationId: string) => {
    if (!window.confirm('Are you sure you want to decommission this charging station?')) return;
    try {
      const res = await api.delete(`/stations/${stationId}`);
      if (res.data.success) {
        fetchDashboard();
      }
    } catch (err) {
      alert('Failed to delete station');
    }
  };

  const handleSendReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      const res = await api.post(`/reviews/${reviewId}/reply`, { reply: replyText });
      if (res.data.success) {
        setReplyReviewId(null);
        setReplyText('');
        fetchDashboard();
      }
    } catch (err) {
      alert('Failed to post reply');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Station Manager Operator Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Infrastructure & Telemetry Control
          </h1>
          <p className="text-xs text-voltix-dim">
            Manage charging bays, live occupancy, power allocation, and driver feedback
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-blue-900/40 transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Provision New Station</span>
        </button>
      </div>

      {/* METRICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Managed Stations</span>
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-black text-white">
            {stats?.totalStations || stations.length}
          </p>
          <p className="text-[11px] text-voltix-dim">{stats?.totalConnectors || 24} total charging plugs</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Live Charger Occupancy</span>
            <Activity className="w-4 h-4 text-voltix-primary animate-pulse" />
          </div>
          <p className="text-3xl font-black text-voltix-primary">
            {stats?.occupancyRate || 28}%
          </p>
          <p className="text-[11px] text-voltix-dim">{stats?.availableConnectors || 17} plugs currently available</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Energy Dispensed</span>
            <Zap className="w-4 h-4 text-voltix-accent" />
          </div>
          <p className="text-3xl font-black text-white">
            {stats?.totalEnergyDeliveredKwh || 138.2} <span className="text-sm text-voltix-dim">kWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Across {stats?.totalSessions || 3} charging sessions</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-voltix-dim uppercase">Gross Hub Revenue</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-3xl font-black text-emerald-400">
            ${stats?.totalRevenue || 44.22}
          </p>
          <p className="text-[11px] text-voltix-dim">Auto-disbursed via smart contracts</p>
        </div>
      </div>

      {/* STATIONS MANAGEMENT TABLE */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Station Network Fleet</h2>
            <p className="text-xs text-voltix-dim">Real-time status, power ratings, and maintenance controls</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-voltix-border text-voltix-dim uppercase text-[10px] tracking-wider">
                <th className="pb-3">Station & Location</th>
                <th className="pb-3">Connectors</th>
                <th className="pb-3">Max Power</th>
                <th className="pb-3">Status Controller</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-voltix-border/60">
              {stations.map((st) => (
                <tr key={st.id} className="hover:bg-voltix-cardHover transition-colors">
                  <td className="py-3.5">
                    <p className="font-bold text-white text-sm">{st.name}</p>
                    <p className="text-[11px] text-voltix-dim">{st.address}, {st.city}</p>
                  </td>
                  <td className="py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {st.connectors?.map((c) => (
                        <span key={c.id} className="px-2 py-0.5 rounded-md bg-voltix-bg border border-voltix-border text-[10px] font-medium text-slate-300">
                          {c.type} ({c.availableCount}/{c.totalCount})
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 font-bold text-voltix-primary">
                    {st.connectors?.[0]?.powerKw || 150} kW DC
                  </td>
                  <td className="py-3.5">
                    <select
                      value={st.status}
                      onChange={(e) => handleStatusChange(st.id, e.target.value)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold focus:outline-none ${
                        st.status === 'AVAILABLE'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : st.status === 'BUSY'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      <option value="AVAILABLE" className="bg-voltix-card text-emerald-400">AVAILABLE</option>
                      <option value="BUSY" className="bg-voltix-card text-amber-400">BUSY</option>
                      <option value="OFFLINE" className="bg-voltix-card text-rose-400">OFFLINE</option>
                      <option value="MAINTENANCE" className="bg-voltix-card text-slate-400">MAINTENANCE</option>
                    </select>
                  </td>
                  <td className="py-3.5 text-right space-x-2">
                    <button
                      onClick={() => handleDeleteStation(st.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                      title="Decommission Station"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECENT REVIEWS & REPLIES SECTION */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">Driver Reviews & Response Desk</h2>
          <p className="text-xs text-voltix-dim">Manage public driver ratings and address maintenance comments</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stations.flatMap((s) => s.reviews || []).slice(0, 4).map((rev) => (
            <div key={rev.id} className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-200">{rev.user?.name}</span>
                <div className="flex items-center text-amber-400 text-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-400 mr-1" />
                  <span>{rev.rating} / 5</span>
                </div>
              </div>

              <p className="text-xs text-slate-300 italic">"{rev.comment}"</p>

              {rev.reply ? (
                <div className="p-2.5 rounded-xl bg-voltix-card border border-voltix-border text-[11px] text-voltix-primary">
                  <span className="font-bold">Manager Reply: </span>
                  <span className="text-slate-300">{rev.reply}</span>
                </div>
              ) : replyReviewId === rev.id ? (
                <div className="space-y-2 pt-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type official manager response..."
                    className="w-full px-3 py-1.5 rounded-xl bg-voltix-card border border-voltix-border text-xs text-white"
                  />
                  <div className="flex justify-end space-x-2">
                    <button
                      onClick={() => setReplyReviewId(null)}
                      className="px-3 py-1 text-xs text-voltix-dim"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSendReply(rev.id)}
                      className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold"
                    >
                      Submit Response
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setReplyReviewId(rev.id)}
                  className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center space-x-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Reply as Manager</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <AddStationModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onStationAdded={() => fetchDashboard()}
      />
    </div>
  );
};
