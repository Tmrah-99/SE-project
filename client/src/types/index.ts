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
  contactPhone?: string | null;
  contactEmail?: string | null;
  is24Hours: boolean;
  parkingFee?: string;
  amenities?: string;
  powerCapacityKw?: number;
  gridConnection?: string | null;
  openingTime?: string;
  closingTime?: string;
  operatingDays?: string;
  maintenanceReason?: string | null;
  maintenanceSince?: string | null;
  maxConcurrentSessions?: number | null;
  maxSessionDurationMins?: number;
  maxKwhPerSession?: number;
  isOpenNow?: boolean;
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
  pricePerKwh?: number | null;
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
  unreachable?: boolean;
  warning?: string | null;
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

export const WEEK_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

export interface FieldError {
  field: string;
  message: string;
}

// ---- Station analytics (admin dashboard) ----

export interface DashboardKpis {
  totalStations: number;
  activeStations: number;
  busyStations: number;
  offlineStations: number;
  maintenanceStations: number;
  totalPlugs: number;
  availablePlugs: number;
  occupiedPlugs: number;
  outOfServicePlugs: number;
  occupancyRate: number;
  activeSessions: number;
  totalSessions: number;
  sessionsToday: number;
  energyTodayKwh: number;
  revenueToday: number;
  totalEnergyKwh: number;
  totalRevenue: number;
  totalCo2SavedKg: number;
}

export interface HourlyBucket {
  hour: number;
  sessions: number;
  energyKwh: number;
}

export interface StationOccupancy {
  stationId: string;
  name: string;
  status: string;
  totalPlugs: number;
  occupiedPlugs: number;
  availablePlugs: number;
  outOfServicePlugs: number;
  occupancyRate: number;
}

export interface StationPerformance {
  stationId: string;
  name: string;
  city: string;
  status: string;
  sessions: number;
  completedSessions: number;
  energyKwh: number;
  revenue: number;
  avgKwhPerSession: number;
  avgRevenuePerSession: number;
  revenueShare: number;
  avgRating: number | null;
}

export interface DashboardAlert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  type: 'OUTAGE' | 'MAINTENANCE' | 'CHARGER_FAULT' | 'FULL_CAPACITY' | 'SESSION_OVERRUN' | 'LOW_RATING';
  stationId: string;
  stationName: string;
  message: string;
  since?: string;
}

export interface StationAnalytics {
  generatedAt: string;
  kpis: DashboardKpis;
  hourlyUtilization: { buckets: HourlyBucket[]; peakHour: number | null };
  occupancy: StationOccupancy[];
  performance: StationPerformance[];
  alerts: DashboardAlert[];
}

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export interface PeriodicReport {
  period: ReportPeriod;
  from: string;
  to: string;
  generatedAt: string;
  summary: { period: string; sessions: number; energyKwh: number; revenue: number; co2SavedKg: number }[];
  rows: { period: string; stationId: string; stationName: string; sessions: number; energyKwh: number; revenue: number; co2SavedKg: number }[];
  totals: { sessions: number; energyKwh: number; revenue: number; co2SavedKg: number };
}

export interface Vehicle {
  id: string;
  userId: string;
  make: string;
  model: string;
  year?: number | null;
  licensePlate: string;
  batteryKwh: number;
  rangeKm: number;
  connectorType: ConnectorType;
  isPrimary: boolean;
  createdAt?: string;
}

export interface ActivityLogEntry {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
  createdAt: string;
  actor?: { id: string; name: string; email: string; role: string } | null;
}

export interface SystemSettings {
  id: string;
  platformName: string;
  maintenanceBanner?: string | null;
  allowPublicRegistration: boolean;
  defaultPricePerKwh: number;
  maxFailedLoginAttempts: number;
  lockoutDurationMins: number;
  sessionTimeoutMins: number;
  updatedAt?: string;
}
