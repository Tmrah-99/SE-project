export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'USER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  carModel?: string;
  carBatteryKwh?: number;
  carRangeKm?: number;
  carConnector?: string;
  createdAt?: string;
}

export type ConnectorType = 'CCS2' | 'CHAdeMO' | 'TYPE_2' | 'TESLA_SUPERCHARGER' | 'GB_T';

export interface Connector {
  id: string;
  stationId: string;
  type: ConnectorType;
  powerKw: number;
  pricePerKwh: number;
  totalCount: number;
  availableCount: number;
  status: string;
}

export interface Review {
  id: string;
  userId: string;
  stationId: string;
  rating: number;
  comment?: string;
  reply?: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    avatar?: string;
    carModel?: string;
  };
}

export interface Station {
  id: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  imageUrl?: string;
  status: 'AVAILABLE' | 'BUSY' | 'OFFLINE' | 'MAINTENANCE';
  operator?: string;
  is24Hours: boolean;
  parkingFee?: string;
  amenities?: string;
  adminId?: string;
  connectors: Connector[];
  reviews?: Review[];
  avgRating?: number;
  reviewCount?: number;
  totalConnectors?: number;
  availableConnectors?: number;
  maxPower?: number;
  minPrice?: number;
  distanceKm?: number | null;
  isFavorite?: boolean;
}

export interface ChargingSession {
  id: string;
  userId: string;
  stationId: string;
  connectorId: string;
  startTime: string;
  endTime?: string;
  status: 'CHARGING' | 'COMPLETED' | 'CANCELLED';
  startSoc: number;
  currentSoc: number;
  targetSoc: number;
  kwhDelivered: number;
  cost: number;
  co2SavedKg: number;
  chargingPowerKw: number;
  station?: Station;
  connector?: Connector;
}

export interface UserStats {
  totalSessions: number;
  totalKwhCharged: number;
  totalCost: number;
  totalCo2SavedKg: number;
  treesEquivalent: number;
}

export interface TripPlanResult {
  origin: { name: string; lat: number; lng: number };
  destination: { name: string; lat: number; lng: number };
  totalDistanceKm: number;
  initialRangeKm: number;
  fullRangeKm: number;
  needsCharging: boolean;
  stopsCount: number;
  estimatedDrivingTimeMinutes: number;
  totalChargingTimeMinutes: number;
  totalTripTimeMinutes: number;
  recommendedStops: {
    station: {
      id: string;
      name: string;
      address: string;
      city: string;
      lat: number;
      lng: number;
      operator?: string;
      fastestKw: number;
      connectorTypes: string[];
    };
    distanceFromOriginKm: number;
    batterySocOnArrival: number;
    recommendedChargeDurationMins: number;
    chargeToSoc: number;
  }[];
}
