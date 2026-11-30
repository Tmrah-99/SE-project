import { haversineKm, LatLng } from '../utils/geo';

export interface DrivingPath {
  positions: [number, number][];
  distanceKm: number;
  durationMin: number;
  fallback: boolean;
}

export interface StationRoute extends DrivingPath {
  stationId: string;
  stationName: string;
}

const OSRM_TIMEOUT_MS = 8000;

interface OsrmResponse {
  code?: string;
  routes?: Array<{
    distance?: number;
    duration?: number;
    geometry?: { coordinates?: [number, number][] };
  }>;
}

function straightLine(origin: LatLng, destination: LatLng): DrivingPath {
  const distanceKm = haversineKm(origin, destination);
  const durationMin = Math.max(1, Math.round((distanceKm / 45) * 60));
  return {
    positions: [
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
    ],
    distanceKm,
    durationMin,
    fallback: true,
  };
}

export async function fetchDrivingRoute(origin: LatLng, destination: LatLng): Promise<DrivingPath> {
  const fallback = straightLine(origin, destination);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${origin.lng},${origin.lat};${destination.lng},${destination.lat}` +
      `?overview=full&geometries=geojson`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return fallback;

    const data = (await response.json()) as OsrmResponse;
    const route = data.routes?.[0];
    const coordinates = route?.geometry?.coordinates;
    if (data.code !== 'Ok' || !route || !coordinates || coordinates.length < 2) {
      return fallback;
    }

    const distanceKm =
      typeof route.distance === 'number' ? route.distance / 1000 : fallback.distanceKm;
    const durationMin =
      typeof route.duration === 'number'
        ? Math.max(1, Math.round(route.duration / 60))
        : fallback.durationMin;

    return {
      positions: coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm,
      durationMin,
      fallback: false,
    };
  } catch {
    return fallback;
  } finally {
    window.clearTimeout(timer);
  }
}
