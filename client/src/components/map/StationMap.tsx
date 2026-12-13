import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { Station } from '../../types';
import { StationRoute } from '../../services/routing';
import { StationQuickActions } from '../station/StationQuickActions';
import { Zap, ArrowRight, X } from 'lucide-react';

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
    const container = map.getContainer();
    const invalidate = () => map.invalidateSize();
    // Ensure Leaflet measures real dimensions right after mobile layout/orientation settles
    const t = window.setTimeout(invalidate, 150);
    window.addEventListener('orientationchange', invalidate);
    if (typeof ResizeObserver === 'undefined' || !container) {
      return () => {
        window.clearTimeout(t);
        window.removeEventListener('orientationchange', invalidate);
      };
    }
    const ro = new ResizeObserver(invalidate);
    ro.observe(container);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('orientationchange', invalidate);
      ro.disconnect();
    };
  }, [map]);

  useEffect(() => {
    if (route && route.positions.length > 1 && selectedStation?.id === route.stationId) {
      map.fitBounds(L.latLngBounds(route.positions), {
        padding: [48, 48],
        maxZoom: 14,
        animate: true,
      });
      return;
    }

    if (selectedStation) {
      map.flyTo([selectedStation.lat, selectedStation.lng], 14, { duration: 0.9 });
    } else if (center) {
      map.flyTo(center, zoom, { duration: 0.8 });
    }
  }, [center, zoom, selectedStation, route, map]);

  return null;
};

const createCustomMarker = (
  status: string,
  freePlugs: number,
  isSelected: boolean,
  isOpenNow?: boolean,
) => {
  const unavailable = status === 'OFFLINE' || status === 'MAINTENANCE' || isOpenNow === false;
  let fill = isSelected ? '#095C3D' : '#0D7A52';
  let halo = 'rgba(13, 122, 82, 0.24)';

  if (unavailable || freePlugs <= 0) {
    fill = isSelected ? '#B91C1C' : '#DC2626';
    halo = 'rgba(185, 28, 28, 0.24)';
  } else if (status === 'BUSY') {
    fill = isSelected ? '#B45309' : '#D97706';
    halo = 'rgba(180, 83, 9, 0.24)';
  }

  const width = isSelected ? 48 : 36;
  const height = isSelected ? 60 : 45;
  const countLabel = unavailable ? '0' : String(freePlugs);
  const subLabel = unavailable ? 'closed' : 'free';

  const html = `
    <div style="
      position: relative;
      width: ${width}px;
      height: ${height}px;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      filter: drop-shadow(0 ${isSelected ? 6 : 3}px ${isSelected ? 10 : 6}px rgba(17, 24, 28, ${isSelected ? 0.28 : 0.2}));
      transition: transform 0.16s ease;
    ">
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 44 56" fill="none" style="overflow: visible;" aria-hidden="true">
        ${
          isSelected
            ? `<circle cx="22" cy="21" r="19" fill="${fill}" class="solis-pin-pulse" />
               <circle cx="22" cy="21" r="20.5" fill="${halo}" />`
            : ''
        }
        <path
          d="M22 3C12.06 3 4 11.06 4 21C4 33.4 18.8 48.2 21.1 51.9C21.52 52.58 22.48 52.58 22.9 51.9C25.2 48.2 40 33.4 40 21C40 11.06 31.94 3 22 3Z"
          fill="${fill}"
          stroke="#FFFFFF"
          stroke-width="${isSelected ? 3 : 2.6}"
          stroke-linejoin="round"
        />
        <text
          x="22"
          y="${isSelected ? 22 : 25}"
          text-anchor="middle"
          fill="#FFFFFF"
          font-family="'Sora', 'Public Sans', system-ui, sans-serif"
          font-size="${countLabel.length > 1 ? (isSelected ? 15 : 14.5) : (isSelected ? 17 : 16)}"
          font-weight="700"
          style="font-variant-numeric: tabular-nums;"
        >${countLabel}</text>
        ${
          isSelected
            ? `<text
                x="22"
                y="32.5"
                text-anchor="middle"
                fill="rgba(255,255,255,0.88)"
                font-family="'Public Sans', system-ui, sans-serif"
                font-size="7.5"
                font-weight="600"
                letter-spacing="0.02em"
              >${subLabel}</text>`
            : ''
        }
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-ev-marker',
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 2],
    popupAnchor: [0, -(height - 6)],
  });
};

const markerIconCache = new Map<string, L.DivIcon>();

function getMarkerIcon(
  status: string,
  freePlugs: number,
  isSelected: boolean,
  isOpenNow?: boolean,
): L.DivIcon {
  const key = `${status}:${isOpenNow === false ? '0' : '1'}:${freePlugs}:${isSelected ? '1' : '0'}`;
  const cached = markerIconCache.get(key);
  if (cached) return cached;
  const icon = createCustomMarker(status, freePlugs, isSelected, isOpenNow);
  markerIconCache.set(key, icon);
  return icon;
}

const userLocationIcon = L.divIcon({
  html: `
    <div style="
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #1D4ED8;
      border: 3px solid #FFFFFF;
      box-shadow: 0 2px 8px rgba(29, 78, 216, 0.45);
    "></div>
  `,
  className: 'user-location-marker',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function paddedBounds(map: L.Map): L.LatLngBounds {
  try {
    const bounds = map.getBounds();
    if (bounds.isValid()) return bounds.pad(0.25);
  } catch {
    // Map size not ready on first paint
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
  const freePlugs = useMemo(
    () =>
      station.connectors
        ?.filter((c) => c.status !== 'OUT_OF_SERVICE')
        .reduce((sum, c) => sum + c.availableCount, 0) ?? 0,
    [station.connectors],
  );
  const icon = useMemo(
    () => getMarkerIcon(station.status, freePlugs, isSelected, station.isOpenNow),
    [station.status, freePlugs, isSelected, station.isOpenNow],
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
        <div className="p-3.5 w-72 bg-white text-voltix-text rounded-xl border border-voltix-border shadow-surface-lg">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-medium text-voltix-dim truncate">
              {station.operator || 'Solis'}
            </span>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                station.status === 'AVAILABLE'
                  ? 'bg-voltix-primarySoft text-voltix-primary'
                  : station.status === 'BUSY'
                  ? 'bg-[#FEF3C7] text-voltix-warning'
                  : 'bg-[#FEE2E2] text-voltix-danger'
              }`}
            >
              {station.status}
            </span>
          </div>

          <h4 className="font-semibold text-sm text-voltix-text line-clamp-1">{station.name}</h4>
          <p className="text-xs text-voltix-dim line-clamp-1 mt-0.5 mb-2.5">
            {station.address}
            {station.distanceKm !== null && station.distanceKm !== undefined && (
              <span className="text-voltix-primary font-medium"> · {station.distanceKm} km</span>
            )}
          </p>

          {(station.isOpenNow === false || (station.status === 'MAINTENANCE' && station.maintenanceReason)) && (
            <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-voltix-danger text-[11px] font-medium">
              {station.status === 'MAINTENANCE' && station.maintenanceReason
                ? `Maintenance: ${station.maintenanceReason}`
                : 'Closed now (outside operating hours)'}
            </div>
          )}

          <div className="flex items-center justify-between text-xs py-2 border-y border-voltix-border mb-2.5 tabular-nums">
            <span className="flex items-center gap-1 font-medium text-voltix-text">
              <Zap className="w-3.5 h-3.5 text-voltix-primary" />
              {station.maxPower ?? 0} kW
            </span>
            <span className="font-medium text-voltix-muted">${(station.minPrice ?? 0).toFixed(2)} / kWh</span>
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
            type="button"
            onClick={() => onOpenDetails(station)}
            className="mt-2 w-full py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
          >
            <span>Inspect station</span>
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
    <div className="relative w-full h-full overflow-hidden bg-voltix-surface">
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full z-10"
        style={{ width: '100%', height: '100%', background: '#EEF1EC' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapController center={center} zoom={zoom} selectedStation={selectedStation} route={route} />

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
            <Popup className="voltix-popup">
              <div className="px-3 py-1.5 rounded-lg bg-white border border-voltix-border text-xs font-medium text-voltix-text shadow-surface-sm">
                Your location
              </div>
            </Popup>
          </Marker>
        )}

        {routePositions && routePositions.length > 1 && (
          <>
            <Polyline
              positions={routePositions}
              pathOptions={{ color: '#FFFFFF', weight: 8, opacity: 0.9 }}
            />
            <Polyline
              positions={routePositions}
              pathOptions={{
                color: '#1D4ED8',
                weight: 4.5,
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
        <div className="absolute top-3 right-3 z-[400] max-w-[250px] rounded-xl bg-white border border-voltix-border text-voltix-text shadow-surface-md p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-voltix-accent">
                {route.fallback ? 'Straight-line estimate' : 'Driving route'}
              </p>
              <p className="text-xs font-semibold mt-0.5 line-clamp-2">{route.stationName}</p>
            </div>
            <button
              type="button"
              onClick={onClearRoute}
              aria-label="Clear route"
              className="p-1 rounded-md text-voltix-dim hover:text-voltix-text hover:bg-voltix-cardHover"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-voltix-muted mt-1.5 tabular-nums font-medium">
            {route.distanceKm.toFixed(1)} km · {route.durationMin} min
          </p>
          {route.fallback && (
            <p className="text-[11px] text-voltix-dim mt-1">
              Road routing unavailable; showing straight-line distance.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
