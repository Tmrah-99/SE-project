export interface ShareableStation {
  name: string;
  lat: number;
  lng: number;
}

export function googleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}

export function googleMapsPointUrl(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat},${lng}`;
}

export function stationShareText(station: ShareableStation): string {
  const link = googleMapsPointUrl(station.lat, station.lng);
  return `${station.name}\n${station.lat}, ${station.lng}\n${link}`;
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

export async function shareStationLocation(station: ShareableStation): Promise<ShareResult> {
  const url = googleMapsPointUrl(station.lat, station.lng);
  const text = stationShareText(station);

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: station.name, text, url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  try {
    if (!navigator.clipboard?.writeText) return 'failed';
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
