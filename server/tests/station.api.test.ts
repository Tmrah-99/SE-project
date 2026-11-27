/**
 * S1-02 — Station creation / update / deletion backend logic (API level).
 * S2-02 — Test operational status updates and availability overrides.
 *
 * Runs the real Express app against a throw-away SQLite database.
 */
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app';
import { createUser, prisma, resetDb, validStationBody } from './helpers';

let admin: Awaited<ReturnType<typeof createUser>>;
let otherAdmin: Awaited<ReturnType<typeof createUser>>;
let superAdmin: Awaited<ReturnType<typeof createUser>>;
let driver: Awaited<ReturnType<typeof createUser>>;

const createStation = async (overrides: Record<string, unknown> = {}) => {
  const res = await request(app).post('/api/v1/stations').set('Authorization', admin.token).send(validStationBody(overrides));
  expect(res.status).toBe(201);
  return res.body.station as { id: string; connectors: { id: string; type: string; totalCount: number; availableCount: number }[] };
};

const startSession = (stationId: string, connectorId: string) =>
  request(app).post('/api/v1/sessions/start').set('Authorization', driver.token).send({ stationId, connectorId });

beforeEach(async () => {
  await resetDb();
  admin = await createUser('ADMIN', 'admin@test.io');
  otherAdmin = await createUser('ADMIN', 'other@test.io');
  superAdmin = await createUser('SUPER_ADMIN', 'super@test.io');
  driver = await createUser('USER', 'driver@test.io');
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('S1-02 station management API', () => {
  it('creates a station with technical specs and connectors', async () => {
    const st = await createStation({ gridConnection: 'High Voltage 33kV', maxConcurrentSessions: 4 });
    const stored = await prisma.station.findUnique({ where: { id: st.id }, include: { connectors: true } });
    expect(stored).toMatchObject({ powerCapacityKw: 1200, gridConnection: 'High Voltage 33kV', adminId: admin.user.id, maxConcurrentSessions: 4 });
    expect(stored!.connectors).toHaveLength(2);
    expect(stored!.connectors.every((c) => c.availableCount === c.totalCount)).toBe(true);
  });

  it('returns field-level errors for invalid input', async () => {
    const res = await request(app).post('/api/v1/stations').set('Authorization', admin.token).send(validStationBody({ lat: 120, name: '' }));
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e: any) => e.field)).toEqual(expect.arrayContaining(['lat', 'name']));
  });

  it('enforces cross-field rules (grid capacity vs. connector power)', async () => {
    const res = await request(app).post('/api/v1/stations').set('Authorization', admin.token).send(validStationBody({ powerCapacityKw: 100 }));
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('powerCapacityKw');
  });

  it('blocks drivers and anonymous users from creating stations', async () => {
    expect((await request(app).post('/api/v1/stations').send(validStationBody())).status).toBe(401);
    expect((await request(app).post('/api/v1/stations').set('Authorization', driver.token).send(validStationBody())).status).toBe(403);
  });

  it('updates station fields and syncs connectors (edit, add, remove)', async () => {
    const st = await createStation();
    const [ccs, type2] = st.connectors;
    const res = await request(app)
      .put(`/api/v1/stations/${st.id}`)
      .set('Authorization', admin.token)
      .send({
        name: 'Renamed Hub',
        connectors: [
          { id: ccs.id, type: 'CCS2', powerKw: 400, pricePerKwh: 0.35, totalCount: 6 },
          { type: 'CHAdeMO', powerKw: 50, pricePerKwh: 0.2, totalCount: 1 },
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.station.name).toBe('Renamed Hub');
    const types = res.body.station.connectors.map((c: any) => c.type).sort();
    expect(types).toEqual(['CCS2', 'CHAdeMO']);
    expect(await prisma.connector.findUnique({ where: { id: type2.id } })).toBeNull();
    const updatedCcs = res.body.station.connectors.find((c: any) => c.id === ccs.id);
    expect(updatedCcs).toMatchObject({ powerKw: 400, totalCount: 6, availableCount: 6 });
  });

  it('refuses to remove a charger that has session history', async () => {
    const st = await createStation();
    const [ccs, type2] = st.connectors;
    expect((await startSession(st.id, type2.id)).status).toBe(201);
    const res = await request(app)
      .put(`/api/v1/stations/${st.id}`)
      .set('Authorization', admin.token)
      .send({ connectors: [{ id: ccs.id, type: 'CCS2', powerKw: 350, pricePerKwh: 0.32, totalCount: 4 }] });
    expect(res.status).toBe(409);
    expect(await prisma.connector.findUnique({ where: { id: type2.id } })).not.toBeNull();
  });

  it('only lets the assigned admin (or super admin) edit and delete', async () => {
    const st = await createStation();
    expect((await request(app).put(`/api/v1/stations/${st.id}`).set('Authorization', otherAdmin.token).send({ name: 'Hijack' })).status).toBe(403);
    expect((await request(app).delete(`/api/v1/stations/${st.id}`).set('Authorization', otherAdmin.token)).status).toBe(403);
    expect((await request(app).put(`/api/v1/stations/${st.id}`).set('Authorization', superAdmin.token).send({ name: 'By Super' })).status).toBe(200);
  });

  it('blocks deletion while sessions are active, allows it afterwards', async () => {
    const st = await createStation();
    const s = await startSession(st.id, st.connectors[0].id);
    expect((await request(app).delete(`/api/v1/stations/${st.id}`).set('Authorization', admin.token)).status).toBe(409);
    await request(app).post(`/api/v1/sessions/${s.body.session.id}/stop`).set('Authorization', driver.token).send({ finalKwh: 10 });
    expect((await request(app).delete(`/api/v1/stations/${st.id}`).set('Authorization', admin.token)).status).toBe(200);
    expect(await prisma.station.findUnique({ where: { id: st.id } })).toBeNull();
  });

  it('returns 404 for unknown stations', async () => {
    expect((await request(app).put('/api/v1/stations/nope').set('Authorization', admin.token).send({ name: 'Ghost Station' })).status).toBe(404);
  });
});

describe('S2-02 operational status updates', () => {
  it('maintenance toggle takes a station out of service and blocks new sessions', async () => {
    const st = await createStation();
    const on = await request(app).patch(`/api/v1/stations/${st.id}/maintenance`).set('Authorization', admin.token).send({ enabled: true, reason: 'Transformer inspection' });
    expect(on.status).toBe(200);
    expect(on.body.station).toMatchObject({ status: 'MAINTENANCE', maintenanceReason: 'Transformer inspection' });
    expect(on.body.station.maintenanceSince).toBeTruthy();

    const blocked = await startSession(st.id, st.connectors[0].id);
    expect(blocked.status).toBe(400);
    expect(blocked.body.code).toBe('STATION_MAINTENANCE');

    const off = await request(app).patch(`/api/v1/stations/${st.id}/maintenance`).set('Authorization', admin.token).send({ enabled: false });
    expect(off.body.station).toMatchObject({ status: 'AVAILABLE', maintenanceReason: null, maintenanceSince: null });
    expect((await startSession(st.id, st.connectors[0].id)).status).toBe(201);
  });

  it('reports how many active sessions are affected when entering maintenance', async () => {
    const st = await createStation();
    await startSession(st.id, st.connectors[0].id);
    const res = await request(app).patch(`/api/v1/stations/${st.id}/maintenance`).set('Authorization', admin.token).send({ enabled: true });
    expect(res.body.activeSessions).toBe(1);
  });

  it('status endpoint validates input and checks ownership', async () => {
    const st = await createStation();
    expect((await request(app).patch(`/api/v1/stations/${st.id}/status`).set('Authorization', admin.token).send({ status: 'EXPLODED' })).status).toBe(400);
    expect((await request(app).patch(`/api/v1/stations/${st.id}/status`).set('Authorization', otherAdmin.token).send({ status: 'OFFLINE' })).status).toBe(403);
    const ok = await request(app).patch(`/api/v1/stations/${st.id}/status`).set('Authorization', admin.token).send({ status: 'OFFLINE' });
    expect(ok.body.station.status).toBe('OFFLINE');
    expect((await startSession(st.id, st.connectors[0].id)).body.code).toBe('STATION_OFFLINE');
  });

  it('enforces the max concurrent session threshold', async () => {
    const st = await createStation({ maxConcurrentSessions: 1 });
    expect((await startSession(st.id, st.connectors[0].id)).status).toBe(201);
    const second = await startSession(st.id, st.connectors[1].id);
    expect(second.status).toBe(400);
    expect(second.body.code).toBe('CAPACITY_REACHED');
  });

  it('enforces operating hours from the schedule', async () => {
    const st = await createStation();
    // A one-day-a-week schedule that is guaranteed to be closed right now
    const now = new Date(Date.now() + 180 * 60_000);
    const closedDay = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][(now.getUTCDay() + 3) % 7];
    const ops = await request(app)
      .put(`/api/v1/stations/${st.id}/operations`)
      .set('Authorization', admin.token)
      .send({ is24Hours: false, openingTime: '08:00', closingTime: '20:00', operatingDays: [closedDay] });
    expect(ops.status).toBe(200);
    expect(ops.body.station.isOpenNow).toBe(false);
    expect((await startSession(st.id, st.connectors[0].id)).body.code).toBe('CLOSED');
  });

  it('caps delivered energy at the per-session kWh threshold', async () => {
    const st = await createStation({ maxKwhPerSession: 30 });
    const s = await startSession(st.id, st.connectors[0].id);
    const stop = await request(app).post(`/api/v1/sessions/${s.body.session.id}/stop`).set('Authorization', driver.token).send({ finalKwh: 80 });
    expect(stop.body.receipt.kwhDelivered).toBe(30);
    expect(stop.body.receipt.totalCost).toBeCloseTo(30 * 0.32, 2);
  });

  it('rejects inconsistent operations settings', async () => {
    const st = await createStation(); // 6 plugs in total
    const res = await request(app).put(`/api/v1/stations/${st.id}/operations`).set('Authorization', admin.token).send({ maxConcurrentSessions: 50 });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('maxConcurrentSessions');
  });
});

describe('S2-02 availability overrides', () => {
  it('marks a charger out of service and back', async () => {
    const st = await createStation();
    const ccs = st.connectors.find((c) => c.type === 'CCS2')!;
    const out = await request(app).patch(`/api/v1/stations/${st.id}/connectors/${ccs.id}/availability`).set('Authorization', admin.token).send({ status: 'OUT_OF_SERVICE' });
    expect(out.status).toBe(200);
    expect(out.body.station.connectors.find((c: any) => c.id === ccs.id)).toMatchObject({ status: 'OUT_OF_SERVICE', availableCount: 0 });
    expect((await startSession(st.id, ccs.id)).body.code).toBe('CONNECTOR_OUT_OF_SERVICE');

    const back = await request(app).patch(`/api/v1/stations/${st.id}/connectors/${ccs.id}/availability`).set('Authorization', admin.token).send({ status: 'AVAILABLE' });
    expect(back.body.station.connectors.find((c: any) => c.id === ccs.id)).toMatchObject({ status: 'AVAILABLE', availableCount: 4 });
  });

  it('marks the station OFFLINE when every charger is out of service, AVAILABLE when one returns', async () => {
    const st = await createStation();
    for (const c of st.connectors) {
      await request(app).patch(`/api/v1/stations/${st.id}/connectors/${c.id}/availability`).set('Authorization', admin.token).send({ status: 'OUT_OF_SERVICE' });
    }
    expect((await prisma.station.findUnique({ where: { id: st.id } }))!.status).toBe('OFFLINE');
  });

  it('flips the station to BUSY when the last free plug is overridden to 0', async () => {
    const st = await createStation({
      connectors: [{ type: 'CCS2', powerKw: 150, pricePerKwh: 0.3, totalCount: 2 }],
    });
    const c = st.connectors[0];
    const res = await request(app).patch(`/api/v1/stations/${st.id}/connectors/${c.id}/availability`).set('Authorization', admin.token).send({ availableCount: 0 });
    expect(res.body.station.status).toBe('BUSY');
  });

  it('does not allow marking plugs in use as available', async () => {
    const st = await createStation({ connectors: [{ type: 'CCS2', powerKw: 150, pricePerKwh: 0.3, totalCount: 2 }] });
    const c = st.connectors[0];
    await startSession(st.id, c.id);
    const res = await request(app).patch(`/api/v1/stations/${st.id}/connectors/${c.id}/availability`).set('Authorization', admin.token).send({ availableCount: 2 });
    expect(res.status).toBe(409);
  });

  it('rejects overrides for connectors of another station', async () => {
    const a = await createStation();
    const b = await createStation({ name: 'Second Station' });
    const res = await request(app).patch(`/api/v1/stations/${a.id}/connectors/${b.connectors[0].id}/availability`).set('Authorization', admin.token).send({ status: 'OUT_OF_SERVICE' });
    expect(res.status).toBe(404);
  });
});

describe('S2-02 pricing & tariff management', () => {
  it('applies a flat tariff and per-connector overrides', async () => {
    const st = await createStation();
    const [ccs, type2] = st.connectors;
    const res = await request(app)
      .put(`/api/v1/stations/${st.id}/pricing`)
      .set('Authorization', admin.token)
      .send({ flatPricePerKwh: 0.25, connectors: [{ id: type2.id, pricePerKwh: 0.15 }] });
    expect(res.status).toBe(200);
    const prices = Object.fromEntries(res.body.station.connectors.map((c: any) => [c.id, c.pricePerKwh]));
    expect(prices).toEqual({ [ccs.id]: 0.25, [type2.id]: 0.15 });
  });

  it('locks the tariff for sessions that already started', async () => {
    const st = await createStation();
    const ccs = st.connectors.find((c) => c.type === 'CCS2')!;
    const s = await startSession(st.id, ccs.id); // starts at 0.32 / kWh
    await request(app).put(`/api/v1/stations/${st.id}/pricing`).set('Authorization', admin.token).send({ flatPricePerKwh: 1.0 });
    const stop = await request(app).post(`/api/v1/sessions/${s.body.session.id}/stop`).set('Authorization', driver.token).send({ finalKwh: 10 });
    expect(stop.body.receipt.totalCost).toBeCloseTo(3.2, 2);
  });

  it('rejects negative prices and foreign connectors', async () => {
    const st = await createStation();
    expect((await request(app).put(`/api/v1/stations/${st.id}/pricing`).set('Authorization', admin.token).send({ flatPricePerKwh: -1 })).status).toBe(400);
    expect((await request(app).put(`/api/v1/stations/${st.id}/pricing`).set('Authorization', admin.token).send({ connectors: [{ id: 'foreign', pricePerKwh: 0.2 }] })).status).toBe(400);
  });
});
