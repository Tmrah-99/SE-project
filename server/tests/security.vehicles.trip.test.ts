import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { createUser, prisma, resetDb, validStationBody } from './helpers';

describe('S1-01 / S2-01 / S3-01 Auth, Security & Super Admin Governance', () => {
  beforeEach(resetDb);

  it('enforces password policy on registration and rejects duplicate emails with 409', async () => {
    const weak = await request(app).post('/api/v1/auth/register').send({
      name: 'Weak User',
      email: 'weak@voltix.io',
      password: '123',
    });
    expect(weak.status).toBe(400);
    expect(weak.body.errors.some((e: any) => e.field === 'password')).toBe(true);

    const ok = await request(app).post('/api/v1/auth/register').send({
      name: 'Strong Driver',
      email: 'driver@voltix.io',
      password: 'Password123',
    });
    expect(ok.status).toBe(201);
    expect(ok.body.token).toBeTruthy();

    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate Driver',
      email: 'driver@voltix.io',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);
  });

  it('locks account after configured failed login attempts and unlocks via Super Admin', async () => {
    const sa = await createUser('SUPER_ADMIN', 'sa@voltix.io');

    // Configure lockout after 3 attempts
    const cfg = await request(app)
      .put('/api/v1/superadmin/settings')
      .set('Authorization', sa.token)
      .send({ maxFailedLoginAttempts: 3, lockoutDurationMins: 15 });
    expect(cfg.status).toBe(200);

    await request(app).post('/api/v1/auth/register').send({
      name: 'Lock Target',
      email: 'lock@voltix.io',
      password: 'Password123',
    });

    const a1 = await request(app).post('/api/v1/auth/login').send({ email: 'lock@voltix.io', password: 'Wrong1' });
    expect(a1.status).toBe(401);
    const a2 = await request(app).post('/api/v1/auth/login').send({ email: 'lock@voltix.io', password: 'Wrong2' });
    expect(a2.status).toBe(401);
    const a3 = await request(app).post('/api/v1/auth/login').send({ email: 'lock@voltix.io', password: 'Wrong3' });
    expect(a3.status).toBe(423);
    expect(a3.body.code).toBe('ACCOUNT_LOCKED');

    // Even the correct password is rejected while locked
    const blocked = await request(app).post('/api/v1/auth/login').send({ email: 'lock@voltix.io', password: 'Password123' });
    expect(blocked.status).toBe(423);

    const target = await prisma.user.findUniqueOrThrow({ where: { email: 'lock@voltix.io' } });
    const unlocked = await request(app)
      .patch(`/api/v1/superadmin/users/${target.id}/unlock`)
      .set('Authorization', sa.token);
    expect(unlocked.status).toBe(200);

    const afterUnlock = await request(app).post('/api/v1/auth/login').send({ email: 'lock@voltix.io', password: 'Password123' });
    expect(afterUnlock.status).toBe(200);
  });

  it('immediately blocks an existing JWT once a user is suspended', async () => {
    const sa = await createUser('SUPER_ADMIN', 'sa@voltix.io');
    const driver = await createUser('USER', 'driver@voltix.io');

    const before = await request(app).get('/api/v1/auth/profile').set('Authorization', driver.token);
    expect(before.status).toBe(200);

    const suspend = await request(app)
      .patch(`/api/v1/superadmin/users/${driver.user.id}/status`)
      .set('Authorization', sa.token);
    expect(suspend.status).toBe(200);
    expect(suspend.body.user.isActive).toBe(false);

    const after = await request(app).get('/api/v1/auth/profile').set('Authorization', driver.token);
    expect(after.status).toBe(401);
  });

  it('supports creating admin accounts, resetting passwords, and blocks self-modification', async () => {
    const sa = await createUser('SUPER_ADMIN', 'sa@voltix.io');

    const selfDemote = await request(app)
      .patch(`/api/v1/superadmin/users/${sa.user.id}/role`)
      .set('Authorization', sa.token)
      .send({ role: 'USER' });
    expect(selfDemote.status).toBe(409);

    const selfSuspend = await request(app)
      .patch(`/api/v1/superadmin/users/${sa.user.id}/status`)
      .set('Authorization', sa.token);
    expect(selfSuspend.status).toBe(409);

    const created = await request(app)
      .post('/api/v1/superadmin/users')
      .set('Authorization', sa.token)
      .send({ name: 'New Ops Admin', email: 'ops@voltix.io', password: 'Password123', role: 'ADMIN' });
    expect(created.status).toBe(201);
    expect(created.body.user.role).toBe('ADMIN');

    const reset = await request(app)
      .patch(`/api/v1/superadmin/users/${created.body.user.id}/reset-password`)
      .set('Authorization', sa.token)
      .send({ newPassword: 'NewPassword456' });
    expect(reset.status).toBe(200);

    const loginNew = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ops@voltix.io', password: 'NewPassword456' });
    expect(loginNew.status).toBe(200);
  });

  it('persists system settings, blocks registration when disabled, and records admin activity logs', async () => {
    const sa = await createUser('SUPER_ADMIN', 'sa@voltix.io');

    const upd = await request(app)
      .put('/api/v1/superadmin/settings')
      .set('Authorization', sa.token)
      .send({ allowPublicRegistration: false, platformName: 'ChargeSpot Pro' });
    expect(upd.status).toBe(200);
    expect(upd.body.settings.platformName).toBe('ChargeSpot Pro');

    const blockedReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Blocked User',
      email: 'blocked@voltix.io',
      password: 'Password123',
    });
    expect(blockedReg.status).toBe(403);

    const stRes = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', sa.token)
      .send(validStationBody());
    expect(stRes.status).toBe(201);

    const logs = await request(app)
      .get('/api/v1/superadmin/activity-log')
      .set('Authorization', sa.token);
    expect(logs.status).toBe(200);
    const actions = logs.body.logs.map((l: any) => l.action);
    expect(actions).toContain('SETTINGS_UPDATED');
    expect(actions).toContain('STATION_CREATED');
  });
});

describe('S1-05 Driver Vehicle CRUD API', () => {
  beforeEach(resetDb);

  it('allows drivers to add, edit, set primary, and delete vehicles while blocking admins and non-owners', async () => {
    const driver1 = await createUser('USER', 'd1@voltix.io');
    const driver2 = await createUser('USER', 'd2@voltix.io');
    const admin = await createUser('ADMIN', 'admin@voltix.io');

    const adminBlocked = await request(app).get('/api/v1/vehicles').set('Authorization', admin.token);
    expect(adminBlocked.status).toBe(403);

    const v1 = await request(app)
      .post('/api/v1/vehicles')
      .set('Authorization', driver1.token)
      .send({
        make: 'Tesla',
        model: 'Model Y',
        year: 2026,
        licensePlate: 'ksa 9090',
        batteryKwh: 81,
        rangeKm: 510,
        connectorType: 'CCS2',
      });
    expect(v1.status).toBe(201);
    expect(v1.body.vehicle.licensePlate).toBe('KSA 9090');
    expect(v1.body.vehicle.isPrimary).toBe(true);

    // Other driver cannot modify driver1's vehicle
    const hijack = await request(app)
      .put(`/api/v1/vehicles/${v1.body.vehicle.id}`)
      .set('Authorization', driver2.token)
      .send({ make: 'Hacked' });
    expect(hijack.status).toBe(403);

    const list = await request(app).get('/api/v1/vehicles').set('Authorization', driver1.token);
    expect(list.status).toBe(200);
    expect(list.body.count).toBe(1);

    const del = await request(app)
      .delete(`/api/v1/vehicles/${v1.body.vehicle.id}`)
      .set('Authorization', driver1.token);
    expect(del.status).toBe(200);
  });
});

describe('Bug-fix regressions: Trip Planner, Reviews, Filters & Receipt Tariff', () => {
  beforeEach(resetDb);

  it('recommends highway stop on Riyadh->Qassim and warns when Riyadh->Jeddah is unreachable', async () => {
    const admin = await createUser('ADMIN', 'admin@voltix.io');
    await request(app)
      .post('/api/v1/stations')
      .set('Authorization', admin.token)
      .send(
        validStationBody({
          name: 'Al Majmaah Rest Station',
          city: 'Al Majmaah',
          lat: 25.9042,
          lng: 45.3421,
        })
      );

    const qassim = await request(app).post('/api/v1/trip/plan').send({
      originName: 'Riyadh KAFD',
      originLat: 24.7648,
      originLng: 46.6432,
      destName: 'Buraidah',
      destLat: 26.326,
      destLng: 43.975,
      batteryCapacityKwh: 75,
      currentSoc: 50,
      efficiencyKwhPer100Km: 18,
    });
    expect(qassim.status).toBe(200);
    expect(qassim.body.trip.stopsCount).toBe(1);
    expect(qassim.body.trip.unreachable).toBe(false);

    const jeddah = await request(app).post('/api/v1/trip/plan').send({
      originName: 'Riyadh',
      originLat: 24.7136,
      originLng: 46.6753,
      destName: 'Jeddah',
      destLat: 21.6169,
      destLng: 39.1084,
      batteryCapacityKwh: 75,
      currentSoc: 50,
      efficiencyKwhPer100Km: 18,
    });
    expect(jeddah.status).toBe(200);
    expect(jeddah.body.trip.unreachable).toBe(true);
    expect(jeddah.body.trip.warning).toBeTruthy();
  });

  it('returns locked session tariff in receipt, full review details on GET /stations, and lets admin delete reviews', async () => {
    const admin = await createUser('ADMIN', 'admin@voltix.io');
    const driver = await createUser('USER', 'driver@voltix.io');

    const st = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', admin.token)
      .send(validStationBody());
    const stationId = st.body.station.id;
    const ccs = st.body.station.connectors.find((c: any) => c.type === 'CCS2');

    // Start session at $0.32/kWh, change price to $0.90/kWh mid-session, stop session
    const started = await request(app)
      .post('/api/v1/sessions/start')
      .set('Authorization', driver.token)
      .send({ stationId, connectorId: ccs.id });
    expect(started.status).toBe(201);

    await request(app)
      .put(`/api/v1/stations/${stationId}/pricing`)
      .set('Authorization', admin.token)
      .send({ flatPricePerKwh: 0.9 });

    const stopped = await request(app)
      .post(`/api/v1/sessions/${started.body.session.id}/stop`)
      .set('Authorization', driver.token)
      .send({ finalKwh: 20, finalSoc: 80 });
    expect(stopped.status).toBe(200);
    expect(stopped.body.receipt.pricePerKwh).toBe(0.32);
    expect(stopped.body.receipt.totalCost).toBe(6.4);

    // Post review & verify GET /stations includes comment + user
    const rev = await request(app)
      .post(`/api/v1/reviews/station/${stationId}`)
      .set('Authorization', driver.token)
      .send({ rating: 5, comment: 'Ultra fast!' });
    expect(rev.status).toBe(201);

    const list = await request(app).get('/api/v1/stations?connectorType=CCS2&minPower=300');
    expect(list.status).toBe(200);
    expect(list.body.stations[0].reviews[0].comment).toBe('Ultra fast!');
    expect(list.body.stations[0].reviews[0].user.name).toBeTruthy();

    // Admin deletes review
    const delRev = await request(app)
      .delete(`/api/v1/reviews/${rev.body.review.id}`)
      .set('Authorization', admin.token);
    expect(delRev.status).toBe(200);
  });

  it('blocks removed demo login endpoints, sets security headers, and auto-provisions primary vehicle on registration', async () => {
    for (const role of ['superadmin', 'admin', 'user']) {
      const demoRes = await request(app).get(`/api/v1/auth/demo/${role}`);
      expect(demoRes.status).toBe(404);
    }

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-frame-options']).toBe('DENY');
    expect(health.headers['x-powered-by']).toBeUndefined();

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Public Driver',
      email: 'public.driver@example.com',
      password: 'Password123',
      carModel: 'Lucid Air Grand Touring',
      carBatteryKwh: 112,
      carRangeKm: 680,
      carConnector: 'CCS2',
    });
    expect(reg.status).toBe(201);

    const vehiclesRes = await request(app)
      .get('/api/v1/vehicles')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(vehiclesRes.status).toBe(200);
    expect(vehiclesRes.body.vehicles.length).toBe(1);
    expect(vehiclesRes.body.vehicles[0].make).toBe('Lucid');
    expect(vehiclesRes.body.vehicles[0].rangeKm).toBe(680);
    expect(vehiclesRes.body.vehicles[0].isPrimary).toBe(true);
  });

  it('refuses to run without JWT_SECRET configured', async () => {
    const { assertJwtSecret } = await import('../src/utils/jwt');
    const prev = process.env.JWT_SECRET;
    try {
      delete process.env.JWT_SECRET;
      expect(() => assertJwtSecret()).toThrow(/JWT_SECRET/);
    } finally {
      process.env.JWT_SECRET = prev;
    }
  });
});
