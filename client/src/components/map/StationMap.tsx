import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { Station } from '../../types';
import { StationRoute } from '../../services/routing';
import { StationQuickActions } from '../station/StationQuickActions';
import { Zap, DollarSign, ArrowRight, X } from 'lucide-react';

interface StationMapProps {
  stations: Station[];
  selectedStation: Station | null;
  onSelectStation: (station: Station) => void;
  onOpenDetails: (station: Station) => void;
  userLocation?: { lat: number; lng: number } | null;
  center?: [number, number];
  zoom?: number;
  route?: StationRoute | null;
  onShowRoute?: (station: Station) => void;
  onClearRoute?: () => void;
  routeLoadingId?: string | null;
}

const MapController: React.FC<{
  center?: [number, number];
  zoom?: number;
  selectedStation: Station | null;
  route?: StationRoute | null;
}> = ({ center, zoom = 12, selectedStation, route }) => {
  const map = useMap();

  useEffect(() => {
    if (
      route &&
      route.positions.length > 1 &&
      selectedStation?.id === route.stationId
    ) {
      map.fitBounds(L.latLngBounds(route.positions), {
        padding: [48, 48],
        maxZoom: 14,
        animate: true,
      });
      return;
    }

    if (selectedStation) {
      map.flyTo([selectedStation.lat, selectedStation.lng], 15, {
        duration: 1.2,
      });
    } else if (center) {
      map.flyTo(center, zoom, { duration: 1.0 });
    }
  }, [center, zoom, selectedStation, route, map]);

  return null;
};

const createCustomMarker = (status: string, isSelected: boolean) => {
  let bgColor = '#10B981';
  let glowColor = 'rgba(16, 185, 129, 0.5)';

  if (status === 'BUSY') {
    bgColor = '#F59E0B';
    glowColor = 'rgba(245, 158, 11, 0.5)';
  } else if (status === 'OFFLINE' || status === 'MAINTENANCE') {
    bgColor = '#64748B';
    glowColor = 'rgba(100, 116, 139, 0.3)';
  }

  const size = isSelected ? 42 : 34;

  const html = `
    <div style="
      position: relative;
      width: ${size}px;
      height: ${size}px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        position: absolute;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: ${bgColor};
        opacity: ${isSelected ? '0.35' : '0.2'};
        box-shadow: 0 0 ${isSelected ? '20px' : '10px'} ${glowColor};
        animation: pulse 2s infinite;
      "></div>
      <div style="
        position: relative;
        width: ${size - 8}px;
        height: ${size - 8}px;
        border-radius: 50%;
        background: #0B0F19;
        border: 2px solid ${bgColor};
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0,0,0,0.8);
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="${size - 18}" height="${size - 18}" viewBox="0 0 24 24" fill="${bgColor}" stroke="${bgColor}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-ev-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

const markerIconCache = new Map<string, L.DivIcon>();

function getMarkerIcon(status: string, isSelected: boolean): L.DivIcon {
  const key = `${status}:${isSelected ? '1' : '0'}`;
  const cached = markerIconCache.get(key);
  if (cached) return cached;
  const icon = createCustomMarker(status, isSelected);
  markerIconCache.set(key, icon);
  return icon;
}

const userLocationIcon = L.divIcon({
  html: `
    <div style="
      position: relative;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        position: absolute;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: #3B82F6;
        opacity: 0.4;
        animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
      "></div>
      <div style="
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #3B82F6;
        border: 2px solid #FFFFFF;
        box-shadow: 0 0 10px rgba(59, 130, 246, 0.8);
      "></div>
    </div>
  `,
  className: 'user-location-marker',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function paddedBounds(map: L.Map): L.LatLngBounds {
  try {
    const bounds = map.getBounds();
    if (bounds.isValid()) return bounds.pad(0.25);
  } catch {
    // Map size is not ready on the first paint.
  }
  return L.latLngBounds(L.latLng(-85, -180), L.latLng(85, 180));
}

interface StationMarkerProps {
  station: Station;
  isSelected: boolean;
  onSelectStation: (station: Station) => void;
  onOpenDetails: (station: Station) => void;
  onShowRoute?: (station: Station) => void;
  routeLoading: boolean;
  routeSummary?: StationRoute | null;
}

const StationMarker = React.memo(function StationMarker({
  station,
  isSelected,
  onSelectStation,
  onOpenDetails,
  onShowRoute,
  routeLoading,
  routeSummary,
}: StationMarkerProps) {
  const icon = useMemo(
    () => getMarkerIcon(station.status, isSelected),
    [station.status, isSelected],
  );
  const eventHandlers = useMemo(
    () => ({
      click: () => onSelectStation(station),
    }),
    [onSelectStation, station],
  );

  return (
    <Marker position={[station.lat, station.lng]} icon={icon} eventHandlers={eventHandlers}>
      <Popup className="voltix-popup" closeButton={false}>
        <div className="p-3 w-72 bg-[#0F1626] text-white rounded-xl border border-voltix-border shadow-2xl">
          {station.imageUrl && (
            <img
              src={station.imageUrl}
              alt={station.name}
              className="w-full h-24 object-cover rounded-lg mb-2 border border-voltix-border"
            />
          )}
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-voltix-primary">
              {station.operator || 'Voltix SuperCharge'}
            </span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                station.status === 'AVAILABLE'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : station.status === 'BUSY'
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {station.status}
            </span>
          </div>

          <h4 className="font-bold text-sm text-slate-100 line-clamp-1 mb-1">{station.name}</h4>
          <p className="text-[11px] text-voltix-dim line-clamp-1 mb-2">
            {station.address}
            {station.distanceKm !== null && station.distanceKm !== undefined && (
              <span className="text-voltix-accent font-semibold"> · {station.distanceKm} km away</span>
            )}
          </p>

          {(station.isOpenNow === false || (station.status === 'MAINTENANCE' && station.maintenanceReason)) && (
            <div className="mb-2 px-2 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[10px] text-rose-300">
              {station.status === 'MAINTENANCE' && station.maintenanceReason
                ? `Maintenance: ${station.maintenanceReason}`
                : 'Closed now (outside operating hours)'}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-[11px] py-2 border-y border-voltix-border/60 mb-3 text-voltix-muted">
            <div className="flex items-center space-x-1">
              <Zap className="w-3.5 h-3.5 text-voltix-primary" />
              <span>{station.maxPower || 150} kW DC</span>
            </div>
            <div className="flex items-center space-x-1">
              <DollarSign className="w-3.5 h-3.5 text-voltix-accent" />
              <span>${station.minPrice || 0.28}/kWh</span>
            </div>
          </div>

          <StationQuickActions
            station={station}
            variant="popup"
            onShowRoute={onShowRoute}
            routeLoading={routeLoading}
            routeSummary={
              routeSummary
                ? {
                    distanceKm: routeSummary.distanceKm,
                    durationMin: routeSummary.durationMin,
                    fallback: routeSummary.fallback,
                  }
                : null
            }
          />

          <button
            onClick={() => onOpenDetails(station)}
            className="mt-1.5 w-full py-1.5 rounded-lg bg-voltix-primary text-voltix-bg text-xs font-bold flex items-center justify-center space-x-1 shadow-glow-primary hover:bg-voltix-primaryHover transition-all"
          >
            <span>Inspect Station</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </Popup>
    </Marker>
  );
});

const StationMarkers: React.FC<{
  stations: Station[];
  selectedStation: Station | null;
  onSelectStation: (station: Station) => void;
  onOpenDetails: (station: Station) => void;
  onShowRoute?: (station: Station) => void;
  route?: StationRoute | null;
  routeLoadingId?: string | null;
}> = ({
  stations,
  selectedStation,
  onSelectStation,
  onOpenDetails,
  onShowRoute,
  route,
  routeLoadingId,
}) => {
  const map = useMap();
  const [bounds, setBounds] = useState<L.LatLngBounds>(() => paddedBounds(map));

  useMapEvents({
    moveend: () => setBounds(paddedBounds(map)),
    zoomend: () => setBounds(paddedBounds(map)),
  });

  useEffect(() => {
    setBounds(paddedBounds(map));
  }, [map]);

  const visibleStations = useMemo(
    () =>
      stations.filter((station) => {
        if (selectedStation?.id === station.id) return true;
        if (route?.stationId === station.id) return true;
        return bounds.contains(L.latLng(station.lat, station.lng));
      }),
    [stations, bounds, selectedStation, route],
  );

  return (
    <MarkerClusterGroup
      chunkedLoading
      maxClusterRadius={48}
      spiderfyOnMaxZoom
      showCoverageOnHover={false}
      disableClusteringAtZoom={16}
    >
      {visibleStations.map((station) => (
        <StationMarker
          key={station.id}
          station={station}
          isSelected={selectedStation?.id === station.id}
          onSelectStation={onSelectStation}
          onOpenDetails={onOpenDetails}
          onShowRoute={onShowRoute}
          routeLoading={routeLoadingId === station.id}
          routeSummary={route?.stationId === station.id ? route : null}
        />
      ))}
    </MarkerClusterGroup>
  );
};

export const StationMap: React.FC<StationMapProps> = ({
  stations,
  selectedStation,
  onSelectStation,
  onOpenDetails,
  userLocation,
  center = [24.7136, 46.6753],
  zoom = 12,
  route = null,
  onShowRoute,
  onClearRoute,
  routeLoadingId = null,
}) => {
  const routePositions = route?.positions;

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-voltix-border shadow-2xl bg-voltix-bg">
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="w-full h-full z-10"
        style={{ background: '#080C14' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapController
          center={center}
          zoom={zoom}
          selectedStation={selectedStation}
          route={route}
        />

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
            <Popup className="voltix-popup">
              <div className="text-xs font-semibold text-slate-200">You are here</div>
            </Popup>
          </Marker>
        )}

        {routePositions && routePositions.length > 1 && (
          <>
            <Polyline
              positions={routePositions}
              pathOptions={{ color: '#082033', weight: 9, opacity: 0.9 }}
            />
            <Polyline
              positions={routePositions}
              pathOptions={{
                color: '#3B82F6',
                weight: 5,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round',
                dashArray: route?.fallback ? '8 10' : undefined,
              }}
            />
          </>
        )}

        <StationMarkers
          stations={stations}
          selectedStation={selectedStation}
          onSelectStation={onSelectStation}
          onOpenDetails={onOpenDetails}
          onShowRoute={onShowRoute}
          route={route}
          routeLoadingId={routeLoadingId}
        />
      </MapContainer>

      {route && (
        <div className="absolute top-3 right-3 z-[400] max-w-[240px] rounded-xl bg-[#0F1626]/95 border border-blue-400/40 text-slate-100 shadow-2xl backdrop-blur-md p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
            {route.fallback ? 'Straight-line estimate' : 'Driving route'}
          </div>
          <div className="text-sm font-bold mt-0.5 line-clamp-2">{route.stationName}</div>
          <div className="text-xs text-slate-200 mt-1">
            {route.distanceKm.toFixed(1)} km · {route.durationMin} min
          </div>
          {route.fallback && (
            <p className="text-[10px] text-voltix-dim mt-1">
              Road network unavailable. Distance uses a straight line.
            </p>
          )}
          <button
            type="button"
            onClick={onClearRoute}
            className="mt-2 w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center justify-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Clear Route
          </button>
        </div>
      )}

      <div className="absolute bottom-3 right-3 z-[400] px-2.5 py-1 rounded-full bg-voltix-card/90 border border-voltix-border text-[10px] font-medium text-voltix-dim backdrop-blur-md pointer-events-none">
        Use + / - buttons to zoom map
      </div>
    </div>
  );
};
