import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Plus,
  Star,
  MessageSquare,
  LayoutDashboard,
  List,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { Station, StationAnalytics } from '../types';
import { StationFormModal } from '../components/station/StationFormModal';
import { StationInventory } from '../components/admin/StationInventory';
import { StationOperationsModal } from '../components/admin/StationOperationsModal';
import {
  AlertsPanel,
  KpiGrid,
  PerformanceTable,
  ReportExport,
} from '../components/admin/analytics/DashboardPanels';
import { OccupancyChart, PeakHourChart } from '../components/admin/analytics/UtilizationCharts';

type View = 'overview' | 'stations' | 'reviews';

const REFRESH_MS = 15_000;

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
      if (mounted.current)
        setError(err.response?.data?.message || 'Could not load dashboard data');
    } finally {
      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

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
      if (res.data.success) fetchAll(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const openOpsById = (stationId: string) => {
    const st = stations.find((s) => s.id === stationId);
    if (st) setOpsStation(st);
  };

  const reviews = stations.flatMap((s) =>
    (s.reviews || []).map((r) => ({ ...r, stationName: s.name }))
  );

  const TabBtn: React.FC<{ id: View; icon: React.ReactNode; label: string; count?: number }> = ({
    id,
    icon,
    label,
    count,
  }) => (
    <button
      type="button"
      onClick={() => setView(id)}
      aria-current={view === id ? 'page' : undefined}
      className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
        view === id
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
            Station console
          </h1>
          <p className="text-xs text-voltix-muted flex items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1.5 text-voltix-primary font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-voltix-primary" /> Live
            </span>
            {analytics && (
              <span className="tabular-nums">
                Updated {new Date(analytics.generatedAt).toLocaleTimeString()}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchAll(true)}
              aria-label="Refresh now"
              className="p-1 rounded text-voltix-dim hover:text-voltix-text"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Register station</span>
        </button>
      </div>

      <nav className="flex flex-wrap gap-1 p-1 rounded-xl bg-voltix-surface border border-voltix-border w-fit" aria-label="Dashboard sections">
        <TabBtn id="overview" icon={<LayoutDashboard className="w-3.5 h-3.5" />} label="Overview" count={analytics?.alerts.length} />
        <TabBtn id="stations" icon={<List className="w-3.5 h-3.5" />} label="Stations" count={stations.length} />
        <TabBtn id="reviews" icon={<MessageSquare className="w-3.5 h-3.5" />} label="Reviews" count={reviews.length} />
      </nav>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEE2E2] text-xs text-voltix-danger font-medium">{error}</div>
      )}

      {loading && !analytics ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-voltix-surface animate-pulse" />
            ))}
          </div>
          <div className="h-64 rounded-2xl bg-voltix-surface animate-pulse" />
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
              <PeakHourChart
                buckets={analytics.hourlyUtilization.buckets}
                peakHour={analytics.hourlyUtilization.peakHour}
              />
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
            <div className="p-6 rounded-2xl bg-white border border-voltix-border space-y-4">
              <div>
                <h2 className="text-base font-semibold text-voltix-text">Driver reviews</h2>
                <p className="text-xs text-voltix-dim mt-0.5">
                  Respond to driver feedback or remove inappropriate comments.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-voltix-bg border border-voltix-border space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-voltix-text">
                        {rev.user?.name}{' '}
                        <span className="text-voltix-dim font-normal">· {rev.stationName}</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="flex items-center text-voltix-warning text-xs font-medium tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 mr-1" />
                          {rev.rating}/5
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          title="Remove review"
                          aria-label="Remove review"
                          className="p-1 rounded-md text-voltix-dim hover:text-voltix-danger hover:bg-[#FEE2E2]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-voltix-muted">"{rev.comment}"</p>
                    {rev.reply ? (
                      <div className="p-2.5 rounded-lg bg-voltix-primarySoft/60 text-xs text-voltix-text">
                        <span className="font-semibold text-voltix-primary">Reply: </span>
                        <span>{rev.reply}</span>
                      </div>
                    ) : replyReviewId === rev.id ? (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write manager response..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-voltix-border text-xs text-voltix-text"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyReviewId(null)}
                            className="px-3 py-1 text-xs text-voltix-muted"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendReply(rev.id)}
                            className="px-3 py-1 rounded-lg bg-voltix-primary text-white text-xs font-semibold"
                          >
                            Submit
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReplyReviewId(rev.id)}
                        className="text-xs font-semibold text-voltix-primary hover:underline inline-flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Reply</span>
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
