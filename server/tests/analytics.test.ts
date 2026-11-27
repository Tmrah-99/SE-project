/**
 * S3-04 — Station analytics calculations (unit level).
 */
import { describe, expect, it } from 'vitest';
import {
  AnalyticsSession,
  AnalyticsStation,
  bucketStart,
  buildPeriodicReport,
  computeAlerts,
  computeHourlyUtilization,
  computeKpis,
  computeStationOccupancy,
  computeStationPerformance,
  reportToCsv,
} from '../src/services/analytics';

const NOW = new Date('2026-11-25T12:00:00+03:00'); // Wednesday noon, KSA
const ksa = (iso: string) => new Date(`${iso}+03:00`);

const connector = (id: string, total: number, available: number, status = 'AVAILABLE') => ({
  id,
  type: 'CCS2',
  powerKw: 150,
  pricePerKwh: 0.3,
  totalCount: total,
  availableCount: available,
  status,
});

const stations: AnalyticsStation[] = [
  { id: 'A', name: 'Alpha', city: 'Riyadh', status: 'AVAILABLE', connectors: [connector('a1', 4, 1), connector('a2', 2, 2)], reviews: [{ rating: 5, createdAt: NOW }, { rating: 4, createdAt: NOW }] },
  { id: 'B', name: 'Bravo', city: 'Jeddah', status: 'BUSY', connectors: [connector('b1', 2, 0)] },
  { id: 'C', name: 'Charlie', city: 'Dubai', status: 'MAINTENANCE', maintenanceReason: 'Inverter fault', maintenanceSince: new Date(NOW.getTime() - 30 * 3_600_000), connectors: [connector('c1', 2, 0, 'OUT_OF_SERVICE')] },
  { id: 'D', name: 'Delta', city: 'Riyadh', status: 'OFFLINE', connectors: [connector('d1', 2, 2)], reviews: [{ rating: 1, comment: 'Broken screen', createdAt: new Date(NOW.getTime() - 86_400_000) }] },
];

const session = (id: string, stationId: string, start: string, end: string | null, kwh: number, cost: number, status = 'COMPLETED'): AnalyticsSession => ({
  id,
  stationId,
  status: end ? status : 'CHARGING',
  startTime: ksa(start),
  endTime: end ? ksa(end) : null,
  kwhDelivered: kwh,
  cost,
  co2SavedKg: Math.round(kwh * 0.45 * 10) / 10,
});

const sessions: AnalyticsSession[] = [
  session('s1', 'A', '2026-11-25T08:00:00', '2026-11-25T09:00:00', 40, 12), // today
  session('s2', 'A', '2026-11-25T08:30:00', '2026-11-25T09:30:00', 30, 9), // today
  session('s3', 'B', '2026-11-24T18:00:00', '2026-11-24T19:00:00', 50, 15), // yesterday
  session('s4', 'A', '2026-11-10T08:15:00', '2026-11-10T08:45:00', 20, 6), // two weeks ago
  session('s5', 'B', '2026-11-25T10:00:00', '2026-11-25T11:00:00', 99, 99, 'CANCELLED'), // must be ignored
  session('s6', 'A', '2026-11-25T09:00:00', null, 10, 3), // active, started 3h ago
];

describe('computeKpis', () => {
  const k = computeKpis(stations, sessions, NOW);

  it('counts stations by operational state', () => {
    expect(k).toMatchObject({ totalStations: 4, activeStations: 2, busyStations: 1, offlineStations: 1, maintenanceStations: 1 });
  });

  it('counts plugs, excluding out-of-service chargers from capacity', () => {
    // in service: A 6 (3 free), B 2 (0 free), D 2 (2 free) → 10 total, 5 free
    expect(k).toMatchObject({ totalPlugs: 10, availablePlugs: 5, occupiedPlugs: 5, outOfServicePlugs: 2, occupancyRate: 50 });
  });

  it('aggregates energy and revenue, ignoring cancelled sessions', () => {
    expect(k.totalSessions).toBe(5);
    expect(k.totalEnergyKwh).toBe(150);
    expect(k.totalRevenue).toBe(45);
    expect(k.activeSessions).toBe(1);
  });

  it("computes today's figures in local time", () => {
    expect(k.sessionsToday).toBe(3); // s1, s2, s6
    expect(k.energyTodayKwh).toBe(80);
    expect(k.revenueToday).toBe(24);
  });
});

describe('computeHourlyUtilization', () => {
  const { buckets, peakHour } = computeHourlyUtilization(sessions, NOW);

  it('produces 24 hourly buckets', () => {
    expect(buckets).toHaveLength(24);
  });

  it('counts each session in every hour it overlaps', () => {
    // 08h: s1, s2, s4 | 09h: s2, s6 (s1 ends exactly at 09:00) | 10h, 11h: s6
    expect(buckets[8].sessions).toBe(3);
    expect(buckets[9].sessions).toBe(2);
    expect(buckets[10].sessions).toBe(1);
    expect(buckets[11].sessions).toBe(1);
    expect(buckets[18].sessions).toBe(1);
    expect(peakHour).toBe(8);
  });

  it('spreads energy proportionally and conserves the total', () => {
    expect(buckets[8].energyKwh).toBeCloseTo(40 + 15 + 20, 1);
    const total = buckets.reduce((a, b) => a + b.energyKwh, 0);
    expect(total).toBeCloseTo(150, 0);
  });

  it('returns no peak when there is no data', () => {
    expect(computeHourlyUtilization([], NOW).peakHour).toBeNull();
  });
});

describe('computeStationOccupancy', () => {
  it('ranks stations by occupancy', () => {
    const occ = computeStationOccupancy(stations);
    expect(occ.map((o) => o.stationId)).toEqual(['B', 'A', 'C', 'D']);
    expect(occ[0].occupancyRate).toBe(100);
    expect(occ[1]).toMatchObject({ totalPlugs: 6, occupiedPlugs: 3, occupancyRate: 50 });
  });
});

describe('computeStationPerformance', () => {
  const perf = computeStationPerformance(stations, sessions);

  it('summarises revenue and energy per station, ordered by revenue', () => {
    expect(perf[0]).toMatchObject({ stationId: 'A', sessions: 4, completedSessions: 3, energyKwh: 100, revenue: 30, revenueShare: 66.7, avgRating: 4.5 });
    expect(perf[1]).toMatchObject({ stationId: 'B', sessions: 1, energyKwh: 50, revenue: 15 });
  });

  it('per-station totals add up to the KPI totals', () => {
    const k = computeKpis(stations, sessions, NOW);
    expect(perf.reduce((a, p) => a + p.revenue, 0)).toBeCloseTo(k.totalRevenue, 2);
    expect(perf.reduce((a, p) => a + p.energyKwh, 0)).toBeCloseTo(k.totalEnergyKwh, 1);
  });
});

describe('computeAlerts', () => {
  const alerts = computeAlerts(stations, sessions, NOW);
  const types = alerts.map((a) => `${a.stationId}:${a.type}`);

  it('raises outage, maintenance, fault, capacity, overrun and low-rating alerts', () => {
    expect(types).toEqual(
      expect.arrayContaining(['D:OUTAGE', 'C:MAINTENANCE', 'C:CHARGER_FAULT', 'B:FULL_CAPACITY', 'A:SESSION_OVERRUN', 'D:LOW_RATING'])
    );
  });

  it('escalates long maintenance windows to critical and sorts critical first', () => {
    expect(alerts.find((a) => a.type === 'MAINTENANCE')!.severity).toBe('critical'); // 30h
    expect(alerts[0].severity).toBe('critical');
    expect(alerts[alerts.length - 1].severity).toBe('info');
  });

  it('does not alert on healthy stations', () => {
    const healthy = computeAlerts([{ ...stations[0], connectors: [connector('x', 4, 4)], reviews: [] }], [], NOW);
    expect(healthy).toEqual([]);
  });
});

describe('periodic reports', () => {
  it('computes bucket starts in local time', () => {
    expect(bucketStart(NOW, 'daily').toISOString()).toBe('2026-11-24T21:00:00.000Z'); // 00:00 KSA
    expect(bucketStart(NOW, 'weekly').toISOString()).toBe('2026-11-21T21:00:00.000Z'); // Sunday 22 Nov
    expect(bucketStart(NOW, 'monthly').toISOString()).toBe('2026-10-31T21:00:00.000Z'); // 1 Nov
  });

  it('daily report has 30 buckets and matches the totals', () => {
    const r = buildPeriodicReport(stations, sessions, 'daily', NOW);
    expect(r.summary).toHaveLength(30);
    expect(r.summary.at(-1)).toMatchObject({ period: '2026-11-25', sessions: 3, revenue: 24 });
    expect(r.summary.find((s) => s.period === '2026-11-24')).toMatchObject({ sessions: 1, revenue: 15 });
    expect(r.totals).toMatchObject({ sessions: 5, revenue: 45, energyKwh: 150 });
  });

  it('weekly and monthly reports group sessions correctly', () => {
    const w = buildPeriodicReport(stations, sessions, 'weekly', NOW);
    expect(w.summary).toHaveLength(12);
    expect(w.summary.at(-1)).toMatchObject({ period: '2026-11-22', sessions: 4 });
    expect(w.summary.find((s) => s.period === '2026-11-08')).toMatchObject({ sessions: 1 });

    const m = buildPeriodicReport(stations, sessions, 'monthly', NOW);
    expect(m.summary).toHaveLength(12);
    expect(m.summary.at(-1)).toMatchObject({ period: '2026-11', sessions: 5, revenue: 45 });
  });

  it('breaks rows down per station', () => {
    const r = buildPeriodicReport(stations, sessions, 'monthly', NOW);
    expect(r.rows).toEqual([
      expect.objectContaining({ period: '2026-11', stationId: 'A', sessions: 4, revenue: 30 }),
      expect.objectContaining({ period: '2026-11', stationId: 'B', sessions: 1, revenue: 15 }),
    ]);
  });

  it('exports CSV with a header, one line per row and a total line, escaping values', () => {
    const tricky: AnalyticsStation[] = [{ ...stations[0], name: 'Hub "One", =Olaya' }];
    const csv = reportToCsv(buildPeriodicReport(tricky, sessions.filter((s) => s.stationId === 'A'), 'monthly', NOW));
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe('Period,Station,Sessions,Energy (kWh),Revenue,CO2 Saved (kg)');
    expect(lines[1]).toBe('2026-11,"Hub ""One"", =Olaya",4,100,30,45');
    expect(lines.at(-1)).toMatch(/^TOTAL,monthly report,4,100,30,/);
  });

  it('neutralises spreadsheet formulas in station names', () => {
    const evil: AnalyticsStation[] = [{ ...stations[0], name: '=HYPERLINK("x")' }];
    const csv = reportToCsv(buildPeriodicReport(evil, sessions.filter((s) => s.stationId === 'A'), 'monthly', NOW));
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
