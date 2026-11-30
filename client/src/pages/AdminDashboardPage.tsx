import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, Plus, Star, MessageSquare, LayoutDashboard, List, RefreshCw, Trash2 } from 'lucide-react';
import api from '../services/api';
import { Station, StationAnalytics } from '../types';
import { StationFormModal } from '../components/station/StationFormModal';
import { StationInventory } from '../components/admin/StationInventory';
import { StationOperationsModal } from '../components/admin/StationOperationsModal';
import { AlertsPanel, KpiGrid, PerformanceTable, ReportExport } from '../components/admin/analytics/DashboardPanels';
import { OccupancyChart, PeakHourChart } from '../components/admin/analytics/UtilizationCharts';

type View = 'overview' | 'stations' | 'reviews';

const REFRESH_MS = 15_000;

/*
 * Station Manager dashboard — layout (S3-04 wireframe)
 *
 *  ┌ Header ──────────────────────────── [live ● updated hh:mm:ss] [+ New station] ┐
 *  ├ Tabs: Overview | Stations | Reviews                                           ┤
 *  │ OVERVIEW                                                                       │
 *  │  [Active stations] [Occupancy] [Charging now] [Energy] [Revenue]   ← KPI row   │
 *  │  [ Outages & incidents (2/3) ]  [ Station occupancy (1/3) ]                    │
 *  │  [ Peak-hour utilisation (full width) ]                                        │
 *  │  [ Performance summary (2/3) ]  [ Periodic reports + CSV export (1/3) ]        │
 *  │ STATIONS → inventory table (search · filter · sort · edit · ops · delete)      │
 *  │ REVIEWS  → driver review response desk                                         │
 *  └────────────────────────────────────────────────────────────────────────────────┘
 */
export const AdminDashboardPage: React.FC = () => {
  const [view, setView] = useState<View>('overview');
  const [stations, setStations] = useState<Station[]>([]);
  const [analytics, setAnalytics] = useState<StationAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Station | null>(null);
  const [opsStation, setOpsStation] = useState<Station | null>(null);

  const [replyReviewId, setReplyReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const mounted = useRef(true);

  const fetchAll = useCallback(async (quiet = false) => {
    try {
      quiet ? setRefreshing(true) : setLoading(true);
      const [dash, stats] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/analytics', { params: { tzOffset: new Date().getTimezoneOffset() } }),
      ]);
      if (!mounted.current) return;
      setStations(dash.data.stations);
      setAnalytics(stats.data);
      setError('');
    } catch (err: any) {
      if (mounted.current) setError(err.response?.data?.message || 'Could not load dashboard data');
    } finally {
      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Initial load + real-time polling (paused while the tab is hidden)
  useEffect(() => {
    mounted.current = true;
    fetchAll();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') fetchAll(true);
    }, REFRESH_MS);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
  }, [fetchAll]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleDelete = async (st: Station) => {
    if (!window.confirm(`Delete "${st.name}"? This also removes its charging history.`)) return;
    try {
      await api.delete(`/stations/${st.id}`);
      fetchAll(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete station');
    }
  };

  const handleSendReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      const res = await api.post(`/reviews/${reviewId}/reply`, { reply: replyText });
      if (res.data.success) {
        setReplyReviewId(null);
        setReplyText('');
        fetchAll(true);
      }
    } catch {
      alert('Failed to post reply');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm('Remove this driver review permanently?')) return;
    try {
      const res = await api.delete(`/reviews/${reviewId}`);
      if (res.data.success) {
        fetchAll(true);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const openOpsById = (stationId: string) => {
    const st = stations.find((s) => s.id === stationId);
    if (st) setOpsStation(st);
  };

  const reviews = stations.flatMap((s) => (s.reviews || []).map((r) => ({ ...r, stationName: s.name })));

  const TabBtn: React.FC<{ id: View; icon: React.ReactNode; label: string; count?: number }> = ({ id, icon, label, count }) => (
    <button
      onClick={() => setView(id)}
      aria-current={view === id ? 'page' : undefined}
      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
        view === id ? 'bg-voltix-cardHover text-white border border-voltix-borderHighlight' : 'text-voltix-dim hover:text-white border border-transparent'
      }`}
    >
      {icon}
      {label}
      {count !== undefined && <span className="px-1.5 rounded-md bg-voltix-bg text-[10px] text-voltix-muted">{count}</span>}
    </button>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Station Manager Operator Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Station Analytics & Operations</h1>
          <p className="text-xs text-voltix-dim flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-voltix-primary animate-pulse" /> Live
            </span>
            {analytics && <span>Updated {new Date(analytics.generatedAt).toLocaleTimeString()}</span>}
            <button onClick={() => fetchAll(true)} aria-label="Refresh now" className="text-voltix-dim hover:text-white">
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </p>
        </div>

        <button
          onClick={openCreate}
          className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-blue-900/40 transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Station</span>
        </button>
      </div>

      <nav className="flex flex-wrap gap-1" aria-label="Dashboard sections">
        <TabBtn id="overview" icon={<LayoutDashboard className="w-3.5 h-3.5" />} label="Overview" count={analytics?.alerts.length} />
        <TabBtn id="stations" icon={<List className="w-3.5 h-3.5" />} label="Stations" count={stations.length} />
        <TabBtn id="reviews" icon={<MessageSquare className="w-3.5 h-3.5" />} label="Reviews" count={reviews.length} />
      </nav>

      {error && <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">{error}</div>}

      {loading && !analytics ? (
        <div className="py-24 flex justify-center">
          <div className="w-8 h-8 border-2 border-voltix-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {view === 'overview' && analytics && (
            <div className="space-y-4">
              <KpiGrid kpis={analytics.kpis} />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <AlertsPanel alerts={analytics.alerts} onOpenStation={openOpsById} />
                </div>
                <OccupancyChart rows={analytics.occupancy} />
              </div>
              <PeakHourChart buckets={analytics.hourlyUtilization.buckets} peakHour={analytics.hourlyUtilization.peakHour} />
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2">
                  <PerformanceTable rows={analytics.performance} />
                </div>
                <ReportExport />
              </div>
            </div>
          )}

          {view === 'stations' && (
            <StationInventory
              stations={stations}
              onEdit={(st) => {
                setEditing(st);
                setFormOpen(true);
              }}
              onDelete={handleDelete}
              onOperations={setOpsStation}
            />
          )}

          {view === 'reviews' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
              <div>
                <h2 className="text-lg font-bold text-white">Driver Reviews & Response Desk</h2>
                <p className="text-xs text-voltix-dim">Manage public driver ratings and address maintenance comments</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-200">
                        {rev.user?.name} <span className="text-voltix-dim font-normal">· {rev.stationName}</span>
                      </span>
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center text-amber-400 text-xs">
                          <Star className="w-3.5 h-3.5 fill-amber-400 mr-1" />
                          <span>{rev.rating} / 5</span>
                        </div>
                        <button
                          onClick={() => handleDeleteReview(rev.id)}
                          title="Remove inappropriate review"
                          aria-label="Remove review"
                          className="p-1 rounded-lg text-voltix-dim hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
                          <button onClick={() => setReplyReviewId(null)} className="px-3 py-1 text-xs text-voltix-dim">Cancel</button>
                          <button onClick={() => handleSendReply(rev.id)} className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold">Submit Response</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => setReplyReviewId(rev.id)} className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center space-x-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Reply as Manager</span>
                      </button>
                    )}
                  </div>
                ))}
                {reviews.length === 0 && <p className="text-xs text-voltix-dim">No reviews yet.</p>}
              </div>
            </div>
          )}
        </>
      )}

      <StationFormModal
        isOpen={formOpen}
        station={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => fetchAll(true)}
      />
      <StationOperationsModal
        station={opsStation}
        onClose={() => setOpsStation(null)}
        onUpdated={() => fetchAll(true)}
      />
    </div>
  );
};
