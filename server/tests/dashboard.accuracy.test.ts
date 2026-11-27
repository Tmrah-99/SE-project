/**
 * S3-04 — Test dashboard visual data accuracy against the operational database.
 *
 * Seeds a database with known stations / sessions, then checks every number
 * the dashboard shows (via /admin/analytics and /admin/reports) against
 * independent Prisma aggregate queries on the same tables.
 */
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app';
import { createUser, prisma, resetDb } from './helpers';

let admin: Awaited<ReturnType<typeof createUser>>;
let otherAdmin: Awaited<ReturnType<typeof createUser>>;
let superAdmin: Awaited<ReturnType<typeof createUser>>;
let myStationIds: string[] = [];

const HOUR = 3_600_000;
// The dashboard shows energy to 0.1 kWh and money to 0.01 — compare with the same rounding.
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

beforeAll(async () => {
  await resetDb();
  admin = await createUser('ADMIN', 'dash-admin@test.io');
  otherAdmin = await createUser('ADMIN', 'dash-other@test.io');
  superAdmin = await createUser('SUPER_ADMIN', 'dash-super@test.io');
  const driver = await createUser('USER', 'dash-driver@test.io');

  const mk = (name: string, adminId: string, status: string, connectors: { totalCount: number; availableCount: number; status?: string }[]) =>
    prisma.station.create({
      data: {
        name,
        address: 'Somewhere 1',
        city: 'Riyadh',
        lat: 24.7,
        lng: 46.7,
        status,
        adminId,
        ...(status === 'MAINTENANCE' && { maintenanceReason: 'Cooling pump', maintenanceSince: new Date(Date.now() - 2 * HOUR) }),
        connectors: { create: connectors.map((c) => ({ type: 'CCS2', powerKw: 150, pricePerKwh: 0.3, status: 'AVAILABLE', ...c })) },
      },
      include: { connectors: true },
    });

  const s1 = await mk('Mine One', admin.user.id, 'AVAILABLE', [{ totalCount: 4, availableCount: 3 }, { totalCount: 2, availableCount: 2 }]);
  const s2 = await mk('Mine Two', admin.user.id, 'MAINTENANCE', [{ totalCount: 2, availableCount: 0, status: 'OUT_OF_SERVICE' }]);
  const s3 = await mk('Not Mine', otherAdmin.user.id, 'AVAILABLE', [{ totalCount: 4, availableCount: 4 }]);
  myStationIds = [s1.id, s2.id];

  const now = Date.now();
  const rows: [typeof s1, number, number, number, string, number | null][] = [
    // station, kwh, cost, hoursAgo, status, durationHours
    [s1, 42.5, 13.6, 3, 'COMPLETED', 1],
    [s1, 18.25, 5.84, 26, 'COMPLETED', 0.5],
    [s1, 60, 19.2, 24 * 9, 'COMPLETED', 1.5],
    [s1, 12, 3.84, 0.5, 'CHARGING', null],
    [s1, 70, 22.4, 5, 'CANCELLED', 1],
    [s2, 33.3, 9.99, 24 * 40, 'COMPLETED', 1],
    [s3, 100, 30, 2, 'COMPLETED', 1],
  ];
  for (const [st, kwh, cost, hoursAgo, status, dur] of rows) {
    const start = new Date(now - hoursAgo * HOUR);
    await prisma.chargingSession.create({
      data: {
        userId: driver.user.id,
        stationId: st.id,
        connectorId: st.connectors[0].id,
        startTime: start,
        endTime: dur === null ? null : new Date(start.getTime() + dur * HOUR),
        status,
        kwhDelivered: kwh,
        cost,
        co2SavedKg: Math.round(kwh * 0.45 * 10) / 10,
      },
    });
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

const notCancelled = { status: { not: 'CANCELLED' } };

describe('GET /admin/analytics matches the operational database', () => {
  it('requires an admin role', async () => {
    const driver = await createUser('USER', 'dash-driver2@test.io');
    expect((await request(app).get('/api/v1/admin/analytics')).status).toBe(401);
    expect((await request(app).get('/api/v1/admin/analytics').set('Authorization', driver.token)).status).toBe(403);
  });

  it('KPI totals equal Prisma aggregates for the admin’s own stations', async () => {
    const res = await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token);
    expect(res.status).toBe(200);
    const { kpis } = res.body;

    const agg = await prisma.chargingSession.aggregate({
      where: { stationId: { in: myStationIds }, ...notCancelled },
      _sum: { kwhDelivered: true, cost: true, co2SavedKg: true },
      _count: { _all: true },
    });
    const active = await prisma.chargingSession.count({ where: { stationId: { in: myStationIds }, status: 'CHARGING' } });

    expect(kpis.totalStations).toBe(2);
    expect(kpis.totalSessions).toBe(agg._count._all);
    expect(kpis.totalRevenue).toBe(r2(agg._sum.cost!));
    expect(kpis.totalEnergyKwh).toBe(r1(agg._sum.kwhDelivered!));
    expect(kpis.totalCo2SavedKg).toBe(r1(agg._sum.co2SavedKg!));
    expect(kpis.activeSessions).toBe(active);
  });

  it('plug counters equal the connector table (out-of-service excluded)', async () => {
    const { kpis } = (await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token)).body;
    const inService = await prisma.connector.aggregate({
      where: { stationId: { in: myStationIds }, status: { not: 'OUT_OF_SERVICE' } },
      _sum: { totalCount: true, availableCount: true },
    });
    expect(kpis.totalPlugs).toBe(inService._sum.totalCount);
    expect(kpis.availablePlugs).toBe(inService._sum.availableCount);
    expect(kpis.occupancyRate).toBe(Math.round(((kpis.totalPlugs - kpis.availablePlugs) / kpis.totalPlugs) * 100));
    expect(kpis.outOfServicePlugs).toBe(2);
  });

  it('performance table rows equal per-station groupBy aggregates', async () => {
    const { performance } = (await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token)).body;
    const grouped = await prisma.chargingSession.groupBy({
      by: ['stationId'],
      where: { stationId: { in: myStationIds }, ...notCancelled },
      _sum: { cost: true, kwhDelivered: true },
      _count: { _all: true },
    });
    expect(performance).toHaveLength(2);
    for (const g of grouped) {
      const row = performance.find((p: any) => p.stationId === g.stationId);
      expect(row.sessions).toBe(g._count._all);
      expect(row.revenue).toBe(r2(g._sum.cost!));
      expect(row.energyKwh).toBe(r1(g._sum.kwhDelivered!));
    }
  });

  it('hourly utilisation conserves the energy recorded in the database', async () => {
    const { hourlyUtilization } = (await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token)).body;
    const agg = await prisma.chargingSession.aggregate({ where: { stationId: { in: myStationIds }, ...notCancelled }, _sum: { kwhDelivered: true } });
    const charted = hourlyUtilization.buckets.reduce((a: number, b: any) => a + b.energyKwh, 0);
    expect(hourlyUtilization.buckets).toHaveLength(24);
    expect(charted).toBeCloseTo(agg._sum.kwhDelivered!, 0);
  });

  it('alerts reflect the stored maintenance and charger state', async () => {
    const { alerts } = (await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token)).body;
    const s2 = await prisma.station.findUnique({ where: { id: myStationIds[1] } });
    const maint = alerts.find((a: any) => a.type === 'MAINTENANCE');
    expect(maint.stationId).toBe(s2!.id);
    expect(maint.message).toContain(s2!.maintenanceReason);
    expect(alerts.some((a: any) => a.type === 'CHARGER_FAULT' && a.stationId === s2!.id)).toBe(true);
  });

  it('super admin sees the whole network', async () => {
    const { kpis } = (await request(app).get('/api/v1/admin/analytics').set('Authorization', superAdmin.token)).body;
    const agg = await prisma.chargingSession.aggregate({ where: notCancelled, _sum: { cost: true } });
    expect(kpis.totalStations).toBe(await prisma.station.count());
    expect(kpis.totalRevenue).toBe(r2(agg._sum.cost!));
  });

  it('refreshes immediately after an operational change', async () => {
    const before = (await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token)).body.kpis;
    await request(app).patch(`/api/v1/stations/${myStationIds[0]}/status`).set('Authorization', admin.token).send({ status: 'OFFLINE' });
    const after = (await request(app).get('/api/v1/admin/analytics').set('Authorization', admin.token)).body.kpis;
    expect(after.offlineStations).toBe(before.offlineStations + 1);
    expect(after.activeStations).toBe(before.activeStations - 1);
    await request(app).patch(`/api/v1/stations/${myStationIds[0]}/status`).set('Authorization', admin.token).send({ status: 'AVAILABLE' });
  });
});

describe('GET /admin/reports matches the operational database', () => {
  it('monthly totals equal the sessions inside the report window', async () => {
    const res = await request(app).get('/api/v1/admin/reports?period=monthly').set('Authorization', admin.token);
    expect(res.status).toBe(200);
    const { report } = res.body;
    const agg = await prisma.chargingSession.aggregate({
      where: { stationId: { in: myStationIds }, ...notCancelled, startTime: { gte: new Date(report.from), lt: new Date(report.to) } },
      _sum: { cost: true, kwhDelivered: true },
      _count: { _all: true },
    });
    expect(report.totals.sessions).toBe(agg._count._all);
    expect(report.totals.revenue).toBe(r2(agg._sum.cost!));
    expect(report.totals.energyKwh).toBe(r1(agg._sum.kwhDelivered!));
  });

  it('daily report window only includes the last 30 days', async () => {
    const { report } = (await request(app).get('/api/v1/admin/reports?period=daily').set('Authorization', admin.token)).body;
    expect(report.summary).toHaveLength(30);
    // The 40-day-old session must be excluded
    expect(report.totals.sessions).toBe(4);
  });

  it('downloads a CSV whose rows sum to the JSON totals', async () => {
    const json = (await request(app).get('/api/v1/admin/reports?period=weekly').set('Authorization', admin.token)).body.report;
    const res = await request(app).get('/api/v1/admin/reports?period=weekly&format=csv').set('Authorization', admin.token);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="voltix-weekly-report-/);
    const lines = res.text.replace(/^﻿/, '').trim().split('\r\n');
    const dataLines = lines.slice(1, -1).map((l) => l.split(','));
    const revenue = dataLines.reduce((a, cols) => a + Number(cols[4]), 0);
    expect(revenue).toBeCloseTo(json.totals.revenue, 2);
    expect(lines.at(-1)).toContain(String(json.totals.revenue));
  });

  it('rejects unknown periods and formats', async () => {
    expect((await request(app).get('/api/v1/admin/reports?period=yearly').set('Authorization', admin.token)).status).toBe(400);
    expect((await request(app).get('/api/v1/admin/reports?format=pdf').set('Authorization', admin.token)).status).toBe(400);
  });
});
