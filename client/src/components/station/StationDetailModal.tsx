import React, { useEffect, useState } from 'react';
import { Station, Connector, Review } from '../../types';
import {
  X,
  Zap,
  MapPin,
  Star,
  Navigation,
  Coffee,
  ShieldCheck,
  Send,
  Heart,
  ExternalLink,
  Wrench,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

interface StationDetailModalProps {
  station: Station | null;
  onClose: () => void;
  onStartCharging: (station: Station, connector: Connector) => void;
  onRefresh?: () => void;
}

export const StationDetailModal: React.FC<StationDetailModalProps> = ({
  station,
  onClose,
  onStartCharging,
  onRefresh,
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

    // Load fresh station details (including full reviews & latest plug counts)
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

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${liveStation.lat},${liveStation.lng}&travelmode=driving`;
  const computedAvgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;
  const availablePlugs =
    liveStation.connectors
      ?.filter((c) => c.status !== 'OUT_OF_SERVICE')
      .reduce((acc, c) => acc + c.availableCount, 0) ?? 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-voltix-card border border-voltix-border rounded-3xl shadow-glow-card overflow-hidden my-6">
        <button
          onClick={onClose}
          aria-label="Close station details"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/60 text-slate-300 hover:text-white hover:bg-black/80 flex items-center justify-center border border-white/10 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <button
          onClick={handleToggleFavorite}
          className={`absolute top-4 right-16 z-20 w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-all ${
            isFavorited
              ? 'bg-rose-500/20 text-rose-500 border-rose-500/40'
              : 'bg-black/60 text-slate-300 hover:text-rose-400 border-white/10'
          }`}
          title="Save station"
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-500' : ''}`} />
        </button>

        {/* Hero Header */}
        <div className="relative h-64 w-full bg-slate-900">
          <img
            src={
              liveStation.imageUrl ||
              'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80'
            }
            alt={liveStation.name}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-voltix-card via-voltix-card/30 to-transparent" />

          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-voltix-primary/20 text-voltix-primary border border-voltix-primary/40 backdrop-blur-md">
                {liveStation.operator || 'Voltix SuperCharge'}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-md ${
                  liveStation.status === 'AVAILABLE'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : liveStation.status === 'BUSY'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}
              >
                {liveStation.status}
              </span>
              {liveStation.isOpenNow === false && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Closed now
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {liveStation.name}
            </h2>
            <p className="text-xs sm:text-sm text-voltix-muted flex items-center space-x-1.5 mt-1">
              <MapPin className="w-3.5 h-3.5 text-voltix-primary shrink-0" />
              <span>{liveStation.address}, {liveStation.city}, {liveStation.country}</span>
            </p>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {liveStation.status === 'MAINTENANCE' && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
              <Wrench className="w-4 h-4 shrink-0" />
              <span>
                <strong>Station Under Maintenance:</strong>{' '}
                {liveStation.maintenanceReason || 'Temporarily out of service. New sessions are paused.'}
              </span>
            </div>
          )}

          {/* Quick Metrics & Actions Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col">
              <span className="text-[10px] font-bold text-voltix-dim uppercase">Max Speed</span>
              <span className="text-lg font-black text-voltix-primary flex items-center space-x-1 mt-0.5">
                <Zap className="w-4 h-4 fill-voltix-primary" />
                <span>{liveStation.maxPower ?? 0} kW</span>
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col">
              <span className="text-[10px] font-bold text-voltix-dim uppercase">Energy Rate</span>
              <span className="text-lg font-black text-voltix-accent mt-0.5">
                ${(liveStation.minPrice ?? 0).toFixed(2)} <span className="text-xs font-normal text-voltix-dim">/kWh</span>
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col">
              <span className="text-[10px] font-bold text-voltix-dim uppercase">Rating</span>
              <span className="text-lg font-black text-amber-400 flex items-center space-x-1 mt-0.5">
                <Star className="w-4 h-4 fill-amber-400" />
                <span>{computedAvgRating ?? 'New'}</span>
                <span className="text-xs font-normal text-voltix-dim">({reviews.length})</span>
              </span>
            </div>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl bg-voltix-bg hover:bg-voltix-cardHover border border-voltix-border hover:border-voltix-accent flex flex-col justify-center items-center text-voltix-muted hover:text-voltix-accent transition-all group"
            >
              <Navigation className="w-4 h-4 text-voltix-accent group-hover:scale-110 transition-transform mb-0.5" />
              <span className="text-xs font-bold flex items-center space-x-1">
                <span>Directions</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>
          </div>

          {liveStation.description && (
            <div className="p-4 rounded-2xl bg-voltix-bg/50 border border-voltix-border/70 text-xs text-slate-300 leading-relaxed">
              {liveStation.description}
            </div>
          )}

          {liveStation.amenities && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-voltix-dim mb-2">
                Available Amenities
              </h4>
              <div className="flex flex-wrap gap-2">
                {liveStation.amenities.split(',').map((amenity, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-xl text-xs font-medium bg-voltix-bg border border-voltix-border text-slate-300 flex items-center space-x-1.5"
                  >
                    <Coffee className="w-3 h-3 text-voltix-primary" />
                    <span>{amenity.trim()}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Connectors & Plugs */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-voltix-dim">
                {isDriver ? 'Select Connector & Start Charging' : 'Installed Charging Connectors'}
              </h4>
              <span className="text-xs text-voltix-primary font-semibold">
                {availablePlugs} available now
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {liveStation.connectors?.map((conn) => {
                const isOutOfService = conn.status === 'OUT_OF_SERVICE';
                const canPlugIn = !stationBlockedReason && !isOutOfService && conn.availableCount > 0;
                const buttonLabel = stationBlockedReason
                  ? stationBlockedReason
                  : isOutOfService
                  ? 'Out of Service'
                  : conn.availableCount > 0
                  ? 'Plug In'
                  : 'Occupied';

                return (
                  <div
                    key={conn.id}
                    className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border flex items-center justify-between hover:border-voltix-borderHighlight transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-sm text-slate-100">
                          {conn.type.replace('_', ' ')}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-voltix-primary/10 text-voltix-primary border border-voltix-primary/30">
                          {conn.powerKw} kW
                        </span>
                      </div>
                      <div className="text-xs text-voltix-dim">
                        ${conn.pricePerKwh.toFixed(2)} / kWh •{' '}
                        <span
                          className={
                            isOutOfService
                              ? 'text-rose-400 font-semibold'
                              : conn.availableCount > 0
                              ? 'text-emerald-400 font-semibold'
                              : 'text-amber-400'
                          }
                        >
                          {isOutOfService
                            ? 'Out of Service'
                            : `${conn.availableCount} of ${conn.totalCount} open`}
                        </span>
                      </div>
                    </div>

                    {(!isAuthenticated || isDriver) && (
                      <button
                        disabled={!canPlugIn}
                        onClick={() => onStartCharging(liveStation, conn)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                          canPlugIn
                            ? 'bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg shadow-glow-primary'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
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
          </div>

          {/* Driver Community Reviews */}
          <div className="pt-4 border-t border-voltix-border space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-voltix-dim">
              Driver Community Reviews ({reviews.length})
            </h4>

            {isAuthenticated ? (
              <form onSubmit={handleReviewSubmit} className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">Share your experience</span>
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 focus:outline-none"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Fast charging speeds, clean area, accessible parking..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-voltix-card border border-voltix-border text-xs text-slate-200 placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview || !comment.trim()}
                    className="px-4 py-2 rounded-xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-bold disabled:opacity-50 flex items-center space-x-1 transition-all"
                  >
                    <span>Post</span>
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-voltix-dim">Sign in to leave a review.</p>
            )}

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {reviews.length > 0 ? (
                reviews.map((rev, idx) => (
                  <div
                    key={rev.id || idx}
                    className="p-3.5 rounded-2xl bg-voltix-bg/70 border border-voltix-border/70 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-full bg-voltix-primary/20 text-voltix-primary font-bold text-[10px] flex items-center justify-center border border-voltix-primary/30">
                          {rev.user?.name?.charAt(0) || 'D'}
                        </div>
                        <span className="text-xs font-bold text-slate-200">
                          {rev.user?.name || 'EV Driver'}
                        </span>
                        {rev.user?.carModel && (
                          <span className="text-[10px] text-voltix-dim font-medium">
                            • {rev.user.carModel}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-0.5 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="text-xs text-slate-300 leading-relaxed pl-8">
                        {rev.comment}
                      </p>
                    )}
                    {rev.reply && (
                      <div className="ml-8 mt-2 p-2 rounded-xl bg-voltix-card border border-voltix-border text-[11px] text-voltix-primary flex items-start space-x-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Station Manager reply: </span>
                          <span className="text-slate-300">{rev.reply}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-voltix-dim">No reviews yet for this station.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
