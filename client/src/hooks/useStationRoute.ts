import { useCallback, useState } from 'react';
import { fetchDrivingRoute, StationRoute } from '../services/routing';
import { Station } from '../types';
import { LatLng, resolveOrigin } from '../utils/geo';

export function useStationRoute(
  userLocation: LatLng | null,
  setUserLocation: (location: LatLng) => void,
) {
  const [route, setRoute] = useState<StationRoute | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const showRoute = useCallback(
    async (station: Station) => {
      setLoadingId(station.id);
      try {
        const origin = await resolveOrigin(userLocation);
        setUserLocation(origin);
        const path = await fetchDrivingRoute(origin, { lat: station.lat, lng: station.lng });
        setRoute({
          ...path,
          stationId: station.id,
          stationName: station.name,
        });
      } finally {
        setLoadingId(null);
      }
    },
    [setUserLocation, userLocation],
  );

  const clearRoute = useCallback(() => setRoute(null), []);

  return { route, showRoute, clearRoute, loadingId };
}
