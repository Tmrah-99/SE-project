import { WEEK_DAYS, WeekDay } from '../validation/station.schema';

/**
 * Station operation & availability rules (S2-02).
 * Pure functions: no database access, so they are easy to unit test.
 */

export interface ScheduleFields {
  is24Hours: boolean;
  openingTime: string; // "HH:mm"
  closingTime: string; // "HH:mm"
  operatingDays: string; // "MON,TUE,..."
}

export interface AdmissionStation extends ScheduleFields {
  status: string;
  maintenanceReason?: string | null;
  maxConcurrentSessions?: number | null;
}

export interface AdmissionConnector {
  status: string;
  availableCount: number;
}

export interface AdmissionResult {
  allowed: boolean;
  code?: 'STATION_OFFLINE' | 'STATION_MAINTENANCE' | 'CLOSED' | 'CONNECTOR_OUT_OF_SERVICE' | 'NO_FREE_PLUG' | 'CAPACITY_REACHED';
  reason?: string;
}

// JS getUTCDay(): 0 = Sunday
const JS_DAY_TO_WEEKDAY: WeekDay[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const parseOperatingDays = (days: string | null | undefined): WeekDay[] =>
  String(days || '')
    .split(',')
    .map((d) => d.trim().toUpperCase())
    .filter((d): d is WeekDay => (WEEK_DAYS as readonly string[]).includes(d));

/**
 * Is the station open at `now`?
 * `tzOffsetMinutes` is the station's local offset from UTC (KSA = +180).
 * Supports overnight windows such as 22:00 → 06:00; in that case the
 * after-midnight part belongs to the previous day's opening.
 */
export const isWithinOperatingHours = (
  station: ScheduleFields,
  now: Date = new Date(),
  tzOffsetMinutes = 180
): boolean => {
  if (station.is24Hours) return true;

  const local = new Date(now.getTime() + tzOffsetMinutes * 60_000);
  const minuteOfDay = local.getUTCHours() * 60 + local.getUTCMinutes();
  const today = JS_DAY_TO_WEEKDAY[local.getUTCDay()];
  const yesterday = JS_DAY_TO_WEEKDAY[(local.getUTCDay() + 6) % 7];
  const days = parseOperatingDays(station.operatingDays);

  const open = toMinutes(station.openingTime);
  const close = toMinutes(station.closingTime);

  if (open < close) {
    return days.includes(today) && minuteOfDay >= open && minuteOfDay < close;
  }

  // Overnight window (e.g. 22:00 - 06:00)
  if (minuteOfDay >= open) return days.includes(today);
  if (minuteOfDay < close) return days.includes(yesterday);
  return false;
};

/** Decide whether a new charging session may start on this station/connector. */
export const evaluateSessionAdmission = (
  station: AdmissionStation,
  connector: AdmissionConnector,
  activeSessionsAtStation: number,
  now: Date = new Date(),
  tzOffsetMinutes = 180
): AdmissionResult => {
  if (station.status === 'OFFLINE') {
    return { allowed: false, code: 'STATION_OFFLINE', reason: 'Station is currently offline.' };
  }
  if (station.status === 'MAINTENANCE') {
    return {
      allowed: false,
      code: 'STATION_MAINTENANCE',
      reason: `Station is under maintenance${station.maintenanceReason ? `: ${station.maintenanceReason}` : '.'}`,
    };
  }
  if (!isWithinOperatingHours(station, now, tzOffsetMinutes)) {
    return {
      allowed: false,
      code: 'CLOSED',
      reason: `Station is closed. Operating hours: ${station.openingTime} - ${station.closingTime} (${station.operatingDays}).`,
    };
  }
  if (connector.status === 'OUT_OF_SERVICE') {
    return { allowed: false, code: 'CONNECTOR_OUT_OF_SERVICE', reason: 'Selected charger is out of service.' };
  }
  if (connector.availableCount <= 0) {
    return { allowed: false, code: 'NO_FREE_PLUG', reason: 'Selected connector is not available.' };
  }
  if (station.maxConcurrentSessions != null && activeSessionsAtStation >= station.maxConcurrentSessions) {
    return {
      allowed: false,
      code: 'CAPACITY_REACHED',
      reason: `Station has reached its limit of ${station.maxConcurrentSessions} concurrent charging sessions.`,
    };
  }
  return { allowed: true };
};

/** Caps delivered energy at the station's per-session threshold. */
export const applyEnergyCap = (requestedKwh: number, maxKwhPerSession: number | null | undefined) => {
  if (maxKwhPerSession == null || requestedKwh <= maxKwhPerSession) {
    return { kwh: requestedKwh, capped: false };
  }
  return { kwh: maxKwhPerSession, capped: true };
};

/**
 * Derives the station status that follows from plug availability, unless an
 * operator has forced OFFLINE / MAINTENANCE (those are never auto-overridden).
 */
export const deriveAvailabilityStatus = (
  currentStatus: string,
  connectors: { status: string; availableCount: number }[]
): string => {
  if (currentStatus === 'OFFLINE' || currentStatus === 'MAINTENANCE') return currentStatus;
  const inService = connectors.filter((c) => c.status !== 'OUT_OF_SERVICE');
  if (inService.length === 0) return 'OFFLINE';
  const free = inService.reduce((acc, c) => acc + c.availableCount, 0);
  return free > 0 ? 'AVAILABLE' : 'BUSY';
};

/** Validates a manual availability override against the connector's capacity. */
export const validateAvailabilityOverride = (
  connector: { totalCount: number },
  activeSessionsOnConnector: number,
  availableCount: number
): string | null => {
  if (availableCount > connector.totalCount) {
    return `Available plugs (${availableCount}) cannot exceed total plugs (${connector.totalCount}).`;
  }
  if (availableCount > connector.totalCount - activeSessionsOnConnector) {
    return `${activeSessionsOnConnector} plug(s) are in use by active sessions; at most ${
      connector.totalCount - activeSessionsOnConnector
    } can be marked available.`;
  }
  return null;
};
