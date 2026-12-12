import React, { useEffect, useState } from 'react';
import { Station, Connector, Review } from '../../types';
import {
  X,
  Zap,
  MapPin,
  Star,
  Coffee,
  ShieldCheck,
  Send,
  Heart,
  Wrench,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { StationQuickActions } from './StationQuickActions';

interface StationDetailModalProps {
  station: Station | null;
  onClose: () => void;
  onStartCharging: (station: Station, connector: Connector) => void;
  onRefresh?: () => void;
  onShowRoute?: (station: Station) => void;
  routeLoading?: boolean;
  routeSummary?: { distanceKm: number; durationMin: number; fallback: boolean } | null;
}

export const StationDetailModal: React.FC<StationDetailModalProps> = ({
  station,
  onClose,
  onStartCharging,
  onRefresh,
  onShowRoute,
  routeLoading = false,
  routeSummary = null,
}) => {
  const { user, isAuthenticated } = useAuthStore();
  const [liveStation, setLiveStation] = useState<Station | null>(station);
  const [reviews, setReviews] = useState<Review[]>(station?.reviews || []);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [isFavorited, setIsFavorited] = useState(station?.isFavorite || false);

  useEffect(() => {
    if (!station) {
      setLiveStation(null);
      setReviews([]);
      return;
    }

    setLiveStation(station);
    setReviews(station.reviews || []);
    setIsFavorited(Boolean(station.isFavorite));

    let cancelled = false;
    api
      .get(`/stations/${station.id}`)
      .then((res) => {
        if (!cancelled && res.data.success && res.data.station) {
          setLiveStation({ ...station, ...res.data.station });
          setReviews(res.data.station.reviews || []);
        }
      })
      .catch(() => {
        // Keep passed-in station data as fallback
      });

    return () => {
      cancelled = true;
    };
  }, [station?.id]);

  if (!station || !liveStation) return null;

  const isDriver = user?.role === 'USER';
  const stationBlockedReason =
    liveStation.status === 'MAINTENANCE'
      ? 'Maintenance'
      : liveStation.status === 'OFFLINE'
      ? 'Offline'
      : liveStation.isOpenNow === false
      ? 'Closed'
      : null;

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      alert('Please sign in to save favorite stations.');
      return;
    }
    try {
      const res = await api.post(`/favorites/toggle/${liveStation.id}`);
      if (res.data.success) {
        setIsFavorited(res.data.isFavorite);
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    try {
      setSubmittingReview(true);
      const res = await api.post(`/reviews/station/${liveStation.id}`, {
        rating,
        comment,
      });

      if (res.data.success) {
        if (res.data.review) {
          setReviews((prev) => [res.data.review, ...prev]);
        }
        setComment('');
        if (onRefresh) onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not post review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const computedAvgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;
  const availablePlugs =
    liveStation.connectors
      ?.filter((c) => c.status !== 'OUT_OF_SERVICE')
      .reduce((acc, c) => acc + c.availableCount, 0) ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25">
      <button
        type="button"
        aria-label="Close drawer backdrop"
        onClick={onClose}
        className="flex-1 cursor-default"
      />

      <aside
        role="dialog"
        aria-label={liveStation.name}
        className="relative w-full max-w-lg h-full bg-white border-l border-voltix-border shadow-surface-lg flex flex-col overflow-hidden"
      >
        {/* Sticky Drawer Header */}
        <div className="px-5 py-4 border-b border-voltix-border flex items-start justify-between gap-3 bg-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                  liveStation.status === 'AVAILABLE'
                    ? 'bg-voltix-primarySoft text-voltix-primary'
                    : liveStation.status === 'BUSY'
                    ? 'bg-[#FEF3C7] text-voltix-warning'
                    : 'bg-[#FEE2E2] text-voltix-danger'
                }`}
              >
                {liveStation.status}
              </span>
              {liveStation.isOpenNow === false && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#FEE2E2] text-voltix-danger inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Closed now
                </span>
              )}
              {liveStation.distanceKm !== null && liveStation.distanceKm !== undefined && (
                <span className="text-xs font-medium text-voltix-muted tabular-nums">
                  {liveStation.distanceKm} km away
                </span>
              )}
            </div>
            <h2 className="text-lg font-semibold text-voltix-text leading-snug">
              {liveStation.name}
            </h2>
            <p className="text-xs text-voltix-dim flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {liveStation.address}, {liveStation.city}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label="Save favorite"
              className={`p-2 rounded-lg border transition-colors ${
                isFavorited
                  ? 'bg-[#FEE2E2] text-voltix-danger border-rose-200'
                  : 'bg-white text-voltix-muted border-voltix-border hover:text-voltix-text'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-voltix-danger' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close station details"
              className="p-2 rounded-lg border border-voltix-border text-voltix-muted hover:text-voltix-text hover:bg-voltix-cardHover"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Quick Actions: Route, Google Maps, Share */}
          <StationQuickActions
            station={liveStation}
            onShowRoute={onShowRoute}
            routeLoading={routeLoading}
            routeSummary={routeSummary}
          />

          {/* Compact Key Metrics */}
          <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
            <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">Max power</p>
              <p className="text-base font-semibold text-voltix-text mt-0.5">{liveStation.maxPower ?? 0} kW</p>
            </div>
            <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">From</p>
              <p className="text-base font-semibold text-voltix-text mt-0.5">
                ${(liveStation.minPrice ?? 0).toFixed(2)}<span className="text-xs font-normal text-voltix-dim">/kWh</span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">Rating</p>
              <p className="text-base font-semibold text-voltix-text mt-0.5 flex items-center justify-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>{computedAvgRating ?? 'New'}</span>
                <span className="text-xs font-normal text-voltix-dim">({reviews.length})</span>
              </p>
            </div>
          </div>

          {liveStation.status === 'MAINTENANCE' && (
            <div className="p-3 rounded-xl bg-[#FEF3C7] text-voltix-warning text-xs flex items-start gap-2">
              <Wrench className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Station under maintenance:</strong>{' '}
                {liveStation.maintenanceReason || 'Temporarily out of service. New sessions are paused.'}
              </span>
            </div>
          )}

          {/* Connectors & Plug In */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
                {isDriver ? 'Chargers' : 'Installed Chargers'}
              </h3>
              <span className="text-xs font-medium text-voltix-primary tabular-nums">
                {availablePlugs} available
              </span>
            </div>

            <div className="divide-y divide-voltix-border rounded-xl border border-voltix-border bg-white overflow-hidden">
              {liveStation.connectors?.map((conn) => {
                const isOutOfService = conn.status === 'OUT_OF_SERVICE';
                const canPlugIn = !stationBlockedReason && !isOutOfService && conn.availableCount > 0;
                const buttonLabel = stationBlockedReason
                  ? stationBlockedReason
                  : isOutOfService
                  ? 'Out of service'
                  : conn.availableCount > 0
                  ? isAuthenticated
                    ? 'Plug in'
                    : 'Sign in to charge'
                  : 'Occupied';

                return (
                  <div key={conn.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-voltix-text">
                          {conn.type.replace('_', ' ')}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-voltix-surface text-voltix-muted tabular-nums">
                          {conn.powerKw} kW
                        </span>
                      </div>
                      <p className="text-xs text-voltix-dim mt-0.5 tabular-nums">
                        ${conn.pricePerKwh.toFixed(2)}/kWh ·{' '}
                        <span
                          className={
                            isOutOfService
                              ? 'text-voltix-danger font-medium'
                              : conn.availableCount > 0
                              ? 'text-voltix-primary font-medium'
                              : 'text-voltix-warning font-medium'
                          }
                        >
                          {isOutOfService
                            ? 'Out of service'
                            : `${conn.availableCount} of ${conn.totalCount} open`}
                        </span>
                      </p>
                    </div>

                    {(!isAuthenticated || isDriver) && (
                      <button
                        type="button"
                        disabled={!canPlugIn}
                        onClick={() => onStartCharging(liveStation, conn)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                          canPlugIn
                            ? 'bg-voltix-primary hover:bg-voltix-primaryHover text-white'
                            : 'bg-voltix-surface text-voltix-dim cursor-not-allowed'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        <span>{buttonLabel}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Station Info & Amenities */}
          {(liveStation.description || liveStation.amenities) && (
            <section className="space-y-2.5 pt-2 border-t border-voltix-border">
              <h3 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
                Site details
              </h3>
              {liveStation.description && (
                <p className="text-xs text-voltix-muted leading-relaxed">{liveStation.description}</p>
              )}
              {liveStation.amenities && (
                <div className="flex flex-wrap gap-1.5">
                  {liveStation.amenities.split(',').map((amenity, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md text-xs bg-voltix-bg border border-voltix-border text-voltix-muted inline-flex items-center gap-1"
                    >
                      <Coffee className="w-3 h-3 text-voltix-dim" />
                      <span>{amenity.trim()}</span>
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Driver Reviews */}
          <section className="space-y-3 pt-2 border-t border-voltix-border">
            <h3 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
              Reviews ({reviews.length})
            </h3>

            {isAuthenticated ? (
              <form onSubmit={handleReviewSubmit} className="p-3.5 rounded-xl bg-voltix-bg border border-voltix-border space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-voltix-text">Rate this station</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= rating ? 'text-amber-500 fill-amber-500' : 'text-voltix-borderHighlight'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share charger speed or accessibility notes..."
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-voltix-border text-xs text-voltix-text placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview || !comment.trim()}
                    className="px-3.5 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                  >
                    <span>Post</span>
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-voltix-dim">Sign in to leave a review.</p>
            )}

            <div className="space-y-2.5">
              {reviews.length > 0 ? (
                reviews.map((rev, idx) => (
                  <div
                    key={rev.id || idx}
                    className="p-3.5 rounded-xl bg-white border border-voltix-border space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-voltix-surface text-voltix-text text-[11px] font-semibold flex items-center justify-center shrink-0">
                          {rev.user?.name?.charAt(0) || 'D'}
                        </span>
                        <span className="text-xs font-semibold text-voltix-text truncate">
                          {rev.user?.name || 'EV Driver'}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-500" />
                        ))}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="text-xs text-voltix-muted leading-relaxed pl-8">{rev.comment}</p>
                    )}
                    {rev.reply && (
                      <div className="ml-8 mt-1.5 p-2.5 rounded-lg bg-voltix-primarySoft/60 text-xs text-voltix-text flex items-start gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-voltix-primary shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-voltix-primary">Manager: </span>
                          <span>{rev.reply}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-voltix-dim">No reviews yet for this station.</p>
              )}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
