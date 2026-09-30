/**
 * Haversine formula to calculate great-circle distance between two points in kilometers
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // Rounded to 1 decimal place
}

/**
 * Calculates distance from a point to a line segment (between point A and point B) in km
 */
export function distanceToSegmentKm(
  pLat: number,
  pLng: number,
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
): number {
  const dAB = calculateDistanceKm(aLat, aLng, bLat, bLng);
  if (dAB === 0) return calculateDistanceKm(pLat, pLng, aLat, aLng);

  // Approximate projection
  const dAP = calculateDistanceKm(aLat, aLng, pLat, pLng);
  const dBP = calculateDistanceKm(bLat, bLng, pLat, pLng);

  // Heron's formula for triangle area
  const s = (dAB + dAP + dBP) / 2;
  const area = Math.sqrt(Math.max(0, s * (s - dAB) * (s - dAP) * (s - dBP)));
  const height = (2 * area) / dAB;

  return Math.round(height * 10) / 10;
}
