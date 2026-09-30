import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Station } from '../../types';
import { Zap, Clock, DollarSign, ArrowRight } from 'lucide-react';

interface StationMapProps {
  stations: Station[];
  selectedStation: Station | null;
  onSelectStation: (station: Station) => void;
  onOpenDetails: (station: Station) => void;
  userLocation?: { lat: number; lng: number } | null;
  center?: [number, number];
  zoom?: number;
}

// Controller to fly to selected station or center
const MapController: React.FC<{
  center?: [number, number];
  zoom?: number;
  selectedStation: Station | null;
}> = ({ center, zoom = 12, selectedStation }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedStation) {
      map.flyTo([selectedStation.lat, selectedStation.lng], 15, {
        duration: 1.2,
      });
    } else if (center) {
      map.flyTo(center, zoom, { duration: 1.0 });
    }
  }, [center, zoom, selectedStation, map]);

  return null;
};

// Create custom glowing SVG map marker icons
const createCustomMarker = (status: string, isSelected: boolean) => {
  let bgColor = '#10B981'; // green available
  let glowColor = 'rgba(16, 185, 129, 0.5)';

  if (status === 'BUSY') {
    bgColor = '#F59E0B'; // amber busy
    glowColor = 'rgba(245, 158, 11, 0.5)';
  } else if (status === 'OFFLINE' || status === 'MAINTENANCE') {
    bgColor = '#64748B'; // dim slate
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

// User location marker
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

export const StationMap: React.FC<StationMapProps> = ({
  stations,
  selectedStation,
  onSelectStation,
  onOpenDetails,
  userLocation,
  center = [24.7136, 46.6753], // Default Riyadh
  zoom = 12,
}) => {
  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-voltix-border shadow-2xl bg-voltix-bg">
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="w-full h-full z-10"
        style={{ background: '#080C14' }}
      >
        {/* Dark Matter CartoDB Basemap */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        <MapController center={center} zoom={zoom} selectedStation={selectedStation} />

        {/* User Location Marker */}
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
            <Popup className="voltix-popup">
              <div className="text-xs font-semibold text-slate-200">You are here</div>
            </Popup>
          </Marker>
        )}

        {/* Station Markers */}
        {stations.map((station) => {
          const isSelected = selectedStation?.id === station.id;
          const markerIcon = createCustomMarker(station.status, isSelected);

          return (
            <Marker
              key={station.id}
              position={[station.lat, station.lng]}
              icon={markerIcon}
              eventHandlers={{
                click: () => onSelectStation(station),
              }}
            >
              <Popup className="voltix-popup" closeButton={false}>
                <div className="p-3 w-64 bg-[#0F1626] text-white rounded-xl border border-voltix-border shadow-2xl">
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
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {station.status}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-100 line-clamp-1 mb-1">
                    {station.name}
                  </h4>
                  <p className="text-[11px] text-voltix-dim line-clamp-1 mb-3">
                    {station.address}
                  </p>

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

                  <button
                    onClick={() => onOpenDetails(station)}
                    className="w-full py-1.5 rounded-lg bg-voltix-primary text-voltix-bg text-xs font-bold flex items-center justify-center space-x-1 shadow-glow-primary hover:bg-voltix-primaryHover transition-all"
                  >
                    <span>Inspect Station</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      <div className="absolute bottom-3 right-3 z-[400] px-2.5 py-1 rounded-full bg-voltix-card/90 border border-voltix-border text-[10px] font-medium text-voltix-dim backdrop-blur-md pointer-events-none">
        Use + / - buttons to zoom map
      </div>
    </div>
  );
};
