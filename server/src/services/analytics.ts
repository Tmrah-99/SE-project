/**
 * Station analytics & reporting (S3-04).
 *
 * Every function here is a pure transformation of station / session rows that
 * were already loaded from the database. Keeping them pure lets the test suite
 * verify that the numbers drawn on the dashboard match the operational data.
 */

export interface AnalyticsConnector {
  id: string;
  type: string;
  powerKw: number;
  pricePerKwh: number;
  totalCount: number;
  availableCount: number;
  status: string;
}

export interface AnalyticsStation {
  id: string;
  name: string;
  city: string;
  status: string;
  maintenanceReason?: string | null;
  maintenanceSince?: Date | string | null;
  maxSessionDurationMins?: number | null;
  connectors: AnalyticsConnector[];
  reviews?: { rating: number; comment?: string | null; createdAt: Date | string }[];
}

export interface AnalyticsSession {
  id: string;
  stationId: string;
  status: string; // CHARGING | COMPLETED | CANCELLED
  startTime: Date | string;
  endTime?: Date | string | null;
  kwhDelivered: number;
  cost: number;
  co2SavedKg: number;
}

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

const round = (n: number, dp = 2) => Math.round(n * 10 ** dp) / 10 ** dp;
const ms = (d: Date | string) => new Date(d).getTime();

/** Cancelled sessions never generate revenue or energy. */
export const countsTowardsTotals = (s: AnalyticsSession) => s.status !== 'CANCELLED';

const plugsOf = (st: AnalyticsStation) => {
  const inService = st.connectors.filter((c) => c.status !== 'OUT_OF_SERVICE');
  const total = inService.reduce((a, c) => a + c.totalCount, 0);
  const available = inService.reduce((a, c) => a + Math.min(c.availableCount, c.totalCount), 0);
  const outOfService = st.connectors
    .filter((c) => c.status === 'OUT_OF_SERVICE')
    .reduce((a, c) => a + c.totalCount, 0);
  return { total, available, occupied: total - available, outOfService };
};

/** Start of the local day containing `date` (returned as a UTC instant). */
const startOfLocalDay = (date: Date, tzOffsetMinutes: number) => {
  const local = new Date(date.getTime() + tzOffsetMinutes * 60_000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - tzOffsetMinutes * 60_000);
};

// ---------------------------------------------------------------- KPIs ----

export const computeKpis = (
  stations: AnalyticsStation[],
  sessions: AnalyticsSession[],
  now: Date = new Date(),
  tzOffsetMinutes = 180
) => {
  const counted = sessions.filter(countsTowardsTotals);
  const todayStart = startOfLocalDay(now, tzOffsetMinutes).getTime();
  const today = counted.filter((s) => ms(s.startTime) >= todayStart);

  const plugs = stations.map(plugsOf);
  const totalPlugs = plugs.reduce((a, p) => a + p.total, 0);
  const availablePlugs = plugs.reduce((a, p) => a + p.available, 0);

  const sum = (rows: AnalyticsSession[], key: 'kwhDelivered' | 'cost' | 'co2SavedKg') =>
    rows.reduce((a, s) => a + s[key], 0);

  return {
    totalStations: stations.length,
    activeStations: stations.filter((s) => s.status === 'AVAILABLE' || s.status === 'BUSY').length,
    busyStations: stations.filter((s) => s.status === 'BUSY').length,
    offlineStations: stations.filter((s) => s.status === 'OFFLINE').length,
    maintenanceStations: stations.filter((s) => s.status === 'MAINTENANCE').length,
    totalPlugs,
    availablePlugs,
    occupiedPlugs: totalPlugs - availablePlugs,
    outOfServicePlugs: plugs.reduce((a, p) => a + p.outOfService, 0),
    occupancyRate: totalPlugs > 0 ? Math.round(((totalPlugs - availablePlugs) / totalPlugs) * 100) : 0,
    activeSessions: sessions.filter((s) => s.status === 'CHARGING').length,
    totalSessions: counted.length,
    sessionsToday: today.length,
    energyTodayKwh: round(sum(today, 'kwhDelivered'), 1),
    revenueToday: round(sum(today, 'cost')),
    totalEnergyKwh: round(sum(counted, 'kwhDelivered'), 1),
    totalRevenue: round(sum(counted, 'cost')),
    totalCo2SavedKg: round(sum(counted, 'co2SavedKg'), 1),
  };
};

// ------------------------------------------------- Peak-hour utilisation ----

/**
 * For each local hour of the day (0-23): how many sessions were charging
 * during that hour, and how much energy was delivered in it. A session that
 * spans several hours counts in each hour it overlaps and its energy is
 * spread proportionally to the time spent in each hour.
 */
export const computeHourlyUtilization = (
  sessions: AnalyticsSession[],
  now: Date = new Date(),
  tzOffsetMinutes = 180
) => {
  const buckets = Array.from({ length: 24 }, (_, hour) => ({ hour, sessions: 0, energyKwh: 0 }));
  const HOUR = 3_600_000;

  const offset = tzOffsetMinutes * 60_000;
  const localHour = (t: number) => new Date(t + offset).getUTCHours();

  for (const s of sessions.filter(countsTowardsTotals)) {
    const start = ms(s.startTime);
    // Open sessions are measured up to "now"; cap at 7 days to bound the loop.
    const end = Math.min(s.endTime ? ms(s.endTime) : now.getTime(), start + 7 * 24 * HOUR);
    const duration = end - start;

    if (duration <= 0) {
      buckets[localHour(start)].sessions += 1;
      buckets[localHour(start)].energyKwh += s.kwhDelivered;
      continue;
    }

    // Walk the local-time hour slots the session overlaps
    for (let slot = Math.floor((start + offset) / HOUR) * HOUR - offset; slot < end; slot += HOUR) {
      const overlap = Math.min(end, slot + HOUR) - Math.max(start, slot);
      if (overlap <= 0) continue;
      const b = buckets[localHour(slot)];
      b.sessions += 1;
      b.energyKwh += (s.kwhDelivered * overlap) / duration;
    }
  }

  const rounded = buckets.map((b) => ({ ...b, energyKwh: round(b.energyKwh, 1) }));
  const peak = rounded.reduce((best, b) => (b.sessions > best.sessions ? b : best), rounded[0]);
  return { buckets: rounded, peakHour: peak.sessions > 0 ? peak.hour : null };
};

// ------------------------------------------------------- Occupancy graph ----

export const computeStationOccupancy = (stations: AnalyticsStation[]) =>
  stations
    .map((st) => {
      const p = plugsOf(st);
      return {
        stationId: st.id,
        name: st.name,
        status: st.status,
        totalPlugs: p.total,
        occupiedPlugs: p.occupied,
        availablePlugs: p.available,
        outOfServicePlugs: p.outOfService,
        occupancyRate: p.total > 0 ? Math.round((p.occupied / p.total) * 100) : 0,
      };
    })
    .sort((a, b) => b.occupancyRate - a.occupancyRate);

// --------------------------------------------- Performance summary table ----

export const computeStationPerformance = (stations: AnalyticsStation[], sessions: AnalyticsSession[]) => {
  const totalRevenue = sessions.filter(countsTowardsTotals).reduce((a, s) => a + s.cost, 0);

  return stations
    .map((st) => {
      const rows = sessions.filter((s) => s.stationId === st.id && countsTowardsTotals(s));
      const revenue = rows.reduce((a, s) => a + s.cost, 0);
      const energy = rows.reduce((a, s) => a + s.kwhDelivered, 0);
      const ratings = st.reviews || [];
      return {
        stationId: st.id,
        name: st.name,
        city: st.city,
        status: st.status,
        sessions: rows.length,
        completedSessions: rows.filter((s) => s.status === 'COMPLETED').length,
        energyKwh: round(energy, 1),
        revenue: round(revenue),
        avgKwhPerSession: rows.length ? round(energy / rows.length, 1) : 0,
        avgRevenuePerSession: rows.length ? round(revenue / rows.length) : 0,
        revenueShare: totalRevenue > 0 ? round((revenue / totalRevenue) * 100, 1) : 0,
        avgRating: ratings.length ? round(ratings.reduce((a, r) => a + r.rating, 0) / ratings.length, 1) : null,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
};

// ------------------------------------------------ Outage & incident alerts ----

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface DashboardAlert {
  id: string;
  severity: AlertSeverity;
  type: 'OUTAGE' | 'MAINTENANCE' | 'CHARGER_FAULT' | 'FULL_CAPACITY' | 'SESSION_OVERRUN' | 'LOW_RATING';
  stationId: string;
  stationName: string;
  message: string;
  since?: string;
}

const SEVERITY_ORDER: Record<AlertSeverity, number> = { critical: 0, warning: 1, info: 2 };

export const computeAlerts = (
  stations: AnalyticsStation[],
  sessions: AnalyticsSession[],
  now: Date = new Date()
): DashboardAlert[] => {
  const alerts: DashboardAlert[] = [];
  const weekAgo = now.getTime() - 7 * 86_400_000;

  for (const st of stations) {
    const base = { stationId: st.id, stationName: st.name };

    if (st.status === 'OFFLINE') {
      alerts.push({ ...base, id: `outage-${st.id}`, severity: 'critical', type: 'OUTAGE', message: 'Station is offline — drivers cannot charge here.' });
    }

    if (st.status === 'MAINTENANCE') {
      const since = st.maintenanceSince ? new Date(st.maintenanceSince) : null;
      const hours = since ? Math.floor((now.getTime() - since.getTime()) / 3_600_000) : null;
      alerts.push({
        ...base,
        id: `maint-${st.id}`,
        severity: hours !== null && hours >= 24 ? 'critical' : 'warning',
        type: 'MAINTENANCE',
        message: `Under maintenance${st.maintenanceReason ? `: ${st.maintenanceReason}` : ''}${
          hours !== null ? ` (${hours}h)` : ''
        }`,
        since: since?.toISOString(),
      });
    }

    for (const c of st.connectors.filter((c) => c.status === 'OUT_OF_SERVICE')) {
      alerts.push({
        ...base,
        id: `fault-${c.id}`,
        severity: 'warning',
        type: 'CHARGER_FAULT',
        message: `${c.type} ${c.powerKw} kW charger (${c.totalCount} plug${c.totalCount > 1 ? 's' : ''}) is out of service.`,
      });
    }

    const p = plugsOf(st);
    if ((st.status === 'AVAILABLE' || st.status === 'BUSY') && p.total > 0 && p.available === 0) {
      alerts.push({ ...base, id: `full-${st.id}`, severity: 'info', type: 'FULL_CAPACITY', message: `All ${p.total} plugs are occupied.` });
    }

    const limit = st.maxSessionDurationMins ?? 120;
    for (const s of sessions.filter((s) => s.stationId === st.id && s.status === 'CHARGING')) {
      const mins = Math.floor((now.getTime() - ms(s.startTime)) / 60_000);
      if (mins > limit) {
        alerts.push({
          ...base,
          id: `overrun-${s.id}`,
          severity: 'warning',
          type: 'SESSION_OVERRUN',
          message: `Session running for ${mins} min exceeds the ${limit} min limit.`,
          since: new Date(s.startTime).toISOString(),
        });
      }
    }

    for (const r of (st.reviews || []).filter((r) => r.rating <= 2 && ms(r.createdAt) >= weekAgo)) {
      alerts.push({
        ...base,
        id: `review-${st.id}-${ms(r.createdAt)}`,
        severity: 'info',
        type: 'LOW_RATING',
        message: `Driver reported a problem (${r.rating}★)${r.comment ? `: "${r.comment}"` : ''}`,
        since: new Date(r.createdAt).toISOString(),
      });
    }
  }

  return alerts.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
};

// ------------------------------------------------ Periodic report export ----

const PERIOD_BUCKETS: Record<ReportPeriod, number> = { daily: 30, weekly: 12, monthly: 12 };

/** Local-time start of the bucket that contains `date`. Weeks start on Sunday. */
export const bucketStart = (date: Date, period: ReportPeriod, tzOffsetMinutes = 180): Date => {
  const local = new Date(date.getTime() + tzOffsetMinutes * 60_000);
  local.setUTCHours(0, 0, 0, 0);
  if (period === 'weekly') local.setUTCDate(local.getUTCDate() - local.getUTCDay());
  if (period === 'monthly') local.setUTCDate(1);
  return new Date(local.getTime() - tzOffsetMinutes * 60_000);
};

const shiftBucket = (start: Date, period: ReportPeriod, n: number, tzOffsetMinutes: number) => {
  const local = new Date(start.getTime() + tzOffsetMinutes * 60_000);
  if (period === 'daily') local.setUTCDate(local.getUTCDate() + n);
  if (period === 'weekly') local.setUTCDate(local.getUTCDate() + 7 * n);
  if (period === 'monthly') local.setUTCMonth(local.getUTCMonth() + n);
  return new Date(local.getTime() - tzOffsetMinutes * 60_000);
};

const bucketLabel = (start: Date, period: ReportPeriod, tzOffsetMinutes: number) => {
  const iso = new Date(start.getTime() + tzOffsetMinutes * 60_000).toISOString();
  return period === 'monthly' ? iso.slice(0, 7) : iso.slice(0, 10);
};

export interface ReportRow {
  period: string;
  stationId: string;
  stationName: string;
  sessions: number;
  energyKwh: number;
  revenue: number;
  co2SavedKg: number;
}

export const buildPeriodicReport = (
  stations: AnalyticsStation[],
  sessions: AnalyticsSession[],
  period: ReportPeriod,
  now: Date = new Date(),
  tzOffsetMinutes = 180
) => {
  const count = PERIOD_BUCKETS[period];
  const current = bucketStart(now, period, tzOffsetMinutes);
  const first = shiftBucket(current, period, -(count - 1), tzOffsetMinutes);
  const end = shiftBucket(current, period, 1, tzOffsetMinutes);

  const names = new Map(stations.map((s) => [s.id, s.name]));
  const inRange = sessions.filter(
    (s) => countsTowardsTotals(s) && names.has(s.stationId) && ms(s.startTime) >= first.getTime() && ms(s.startTime) < end.getTime()
  );

  const totals = new Map<string, { sessions: number; energyKwh: number; revenue: number; co2SavedKg: number }>();
  const rows = new Map<string, ReportRow>();

  for (let i = 0; i < count; i++) {
    const label = bucketLabel(shiftBucket(first, period, i, tzOffsetMinutes), period, tzOffsetMinutes);
    totals.set(label, { sessions: 0, energyKwh: 0, revenue: 0, co2SavedKg: 0 });
  }

  for (const s of inRange) {
    const label = bucketLabel(bucketStart(new Date(s.startTime), period, tzOffsetMinutes), period, tzOffsetMinutes);
    const key = `${label}|${s.stationId}`;
    const row = rows.get(key) || {
      period: label,
      stationId: s.stationId,
      stationName: names.get(s.stationId)!,
      sessions: 0,
      energyKwh: 0,
      revenue: 0,
      co2SavedKg: 0,
    };
    row.sessions += 1;
    row.energyKwh += s.kwhDelivered;
    row.revenue += s.cost;
    row.co2SavedKg += s.co2SavedKg;
    rows.set(key, row);

    const t = totals.get(label)!;
    t.sessions += 1;
    t.energyKwh += s.kwhDelivered;
    t.revenue += s.cost;
    t.co2SavedKg += s.co2SavedKg;
  }

  const fix = <T extends { energyKwh: number; revenue: number; co2SavedKg: number }>(r: T): T => ({
    ...r,
    energyKwh: round(r.energyKwh, 1),
    revenue: round(r.revenue),
    co2SavedKg: round(r.co2SavedKg, 1),
  });

  const summary = [...totals.entries()].map(([label, t]) => fix({ period: label, ...t }));
  const grand = fix(
    summary.reduce(
      (a, r) => ({ sessions: a.sessions + r.sessions, energyKwh: a.energyKwh + r.energyKwh, revenue: a.revenue + r.revenue, co2SavedKg: a.co2SavedKg + r.co2SavedKg }),
      { sessions: 0, energyKwh: 0, revenue: 0, co2SavedKg: 0 }
    )
  );

  return {
    period,
    from: first.toISOString(),
    to: end.toISOString(),
    generatedAt: now.toISOString(),
    summary,
    rows: [...rows.values()].map(fix).sort((a, b) => (a.period === b.period ? b.revenue - a.revenue : a.period.localeCompare(b.period))),
    totals: grand,
  };
};

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Quote when needed; neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const reportToCsv = (report: ReturnType<typeof buildPeriodicReport>) => {
  const lines = [
    ['Period', 'Station', 'Sessions', 'Energy (kWh)', 'Revenue', 'CO2 Saved (kg)'].map(csvCell).join(','),
    ...report.rows.map((r) => [r.period, r.stationName, r.sessions, r.energyKwh, r.revenue, r.co2SavedKg].map(csvCell).join(',')),
    ['TOTAL', `${report.period} report`, report.totals.sessions, report.totals.energyKwh, report.totals.revenue, report.totals.co2SavedKg]
      .map(csvCell)
      .join(','),
  ];
  return lines.join('\r\n') + '\r\n';
};
