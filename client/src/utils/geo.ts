export interface LatLng {
  lat: number;
  lng: number;
}

export const RIYADH_CENTER: LatLng = { lat: 24.7136, lng: 46.6753 };

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function haversineKm(from: LatLng, to: LatLng): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function resolveOrigin(existing: LatLng | null): Promise<LatLng> {
  if (existing) return Promise.resolve(existing);
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(RIYADH_CENTER);
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      () => resolve(RIYADH_CENTER),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60_000 },
    );
  });
}
