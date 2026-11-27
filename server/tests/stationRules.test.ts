/**
 * S2-02 — Station operation & availability rules (pure logic).
 */
import { describe, expect, it } from 'vitest';
import {
  applyEnergyCap,
  deriveAvailabilityStatus,
  evaluateSessionAdmission,
  isWithinOperatingHours,
  validateAvailabilityOverride,
} from '../src/services/stationRules';

// 2026-11-25 is a Wednesday. Times below are given in KSA local time (UTC+3).
const ksa = (hhmm: string, day = '2026-11-25') => new Date(`${day}T${hhmm}:00+03:00`);

const schedule = {
  is24Hours: false,
  openingTime: '08:00',
  closingTime: '22:00',
  operatingDays: 'SUN,MON,TUE,WED,THU',
};

const station = { ...schedule, status: 'AVAILABLE', maxConcurrentSessions: null as number | null };
const connector = { status: 'AVAILABLE', availableCount: 2 };

describe('isWithinOperatingHours', () => {
  it('is always open in 24h mode', () => {
    expect(isWithinOperatingHours({ ...schedule, is24Hours: true }, ksa('03:00', '2026-11-28'))).toBe(true);
  });

  it('respects opening and closing time', () => {
    expect(isWithinOperatingHours(schedule, ksa('07:59'))).toBe(false);
    expect(isWithinOperatingHours(schedule, ksa('08:00'))).toBe(true);
    expect(isWithinOperatingHours(schedule, ksa('21:59'))).toBe(true);
    expect(isWithinOperatingHours(schedule, ksa('22:00'))).toBe(false);
  });

  it('respects operating days (closed on Friday/Saturday)', () => {
    expect(isWithinOperatingHours(schedule, ksa('12:00', '2026-11-27'))).toBe(false); // Friday
    expect(isWithinOperatingHours(schedule, ksa('12:00', '2026-11-29'))).toBe(true); // Sunday
  });

  it('handles overnight windows, attributing after-midnight hours to the previous day', () => {
    const night = { ...schedule, openingTime: '22:00', closingTime: '06:00', operatingDays: 'WED' };
    expect(isWithinOperatingHours(night, ksa('23:00'))).toBe(true); // Wed night
    expect(isWithinOperatingHours(night, ksa('05:00', '2026-11-26'))).toBe(true); // Thu early = Wed shift
    expect(isWithinOperatingHours(night, ksa('05:00'))).toBe(false); // Wed early = Tue shift
    expect(isWithinOperatingHours(night, ksa('12:00'))).toBe(false);
  });

  it('uses the supplied time-zone offset', () => {
    const utcNoon = new Date('2026-11-25T06:30:00Z'); // 09:30 KSA, 06:30 UTC
    expect(isWithinOperatingHours(schedule, utcNoon, 180)).toBe(true);
    expect(isWithinOperatingHours(schedule, utcNoon, 0)).toBe(false);
  });
});

describe('evaluateSessionAdmission', () => {
  const open = ksa('12:00');

  it('admits a session at an open, available station', () => {
    expect(evaluateSessionAdmission(station, connector, 0, open)).toEqual({ allowed: true });
  });

  it.each([
    ['offline station', { ...station, status: 'OFFLINE' }, connector, 0, 'STATION_OFFLINE'],
    ['maintenance mode', { ...station, status: 'MAINTENANCE', maintenanceReason: 'Cable swap' }, connector, 0, 'STATION_MAINTENANCE'],
    ['charger out of service', station, { status: 'OUT_OF_SERVICE', availableCount: 2 }, 0, 'CONNECTOR_OUT_OF_SERVICE'],
    ['no free plug', station, { status: 'AVAILABLE', availableCount: 0 }, 0, 'NO_FREE_PLUG'],
    ['concurrency threshold reached', { ...station, maxConcurrentSessions: 3 }, connector, 3, 'CAPACITY_REACHED'],
  ])('rejects: %s', (_label, st, c, active, code) => {
    const r = evaluateSessionAdmission(st, c, active, open);
    expect(r.allowed).toBe(false);
    expect(r.code).toBe(code);
  });

  it('includes the maintenance reason in the message', () => {
    const r = evaluateSessionAdmission({ ...station, status: 'MAINTENANCE', maintenanceReason: 'Cable swap' }, connector, 0, open);
    expect(r.reason).toContain('Cable swap');
  });

  it('rejects outside operating hours', () => {
    expect(evaluateSessionAdmission(station, connector, 0, ksa('23:30')).code).toBe('CLOSED');
  });

  it('allows sessions below the concurrency threshold', () => {
    expect(evaluateSessionAdmission({ ...station, maxConcurrentSessions: 3 }, connector, 2, open).allowed).toBe(true);
  });
});

describe('applyEnergyCap', () => {
  it('passes values below the cap through', () => {
    expect(applyEnergyCap(40, 150)).toEqual({ kwh: 40, capped: false });
  });
  it('caps energy above the per-session threshold', () => {
    expect(applyEnergyCap(180, 150)).toEqual({ kwh: 150, capped: true });
  });
});

describe('deriveAvailabilityStatus', () => {
  it('never overrides operator-forced OFFLINE / MAINTENANCE', () => {
    expect(deriveAvailabilityStatus('MAINTENANCE', [{ status: 'AVAILABLE', availableCount: 4 }])).toBe('MAINTENANCE');
    expect(deriveAvailabilityStatus('OFFLINE', [{ status: 'AVAILABLE', availableCount: 4 }])).toBe('OFFLINE');
  });
  it('is BUSY when every in-service plug is taken', () => {
    expect(deriveAvailabilityStatus('AVAILABLE', [{ status: 'AVAILABLE', availableCount: 0 }, { status: 'OUT_OF_SERVICE', availableCount: 0 }])).toBe('BUSY');
  });
  it('is AVAILABLE when at least one plug is free', () => {
    expect(deriveAvailabilityStatus('BUSY', [{ status: 'AVAILABLE', availableCount: 1 }])).toBe('AVAILABLE');
  });
  it('is OFFLINE when all chargers are out of service', () => {
    expect(deriveAvailabilityStatus('AVAILABLE', [{ status: 'OUT_OF_SERVICE', availableCount: 0 }])).toBe('OFFLINE');
  });
});

describe('validateAvailabilityOverride', () => {
  it('accepts a value within free capacity', () => {
    expect(validateAvailabilityOverride({ totalCount: 4 }, 1, 3)).toBeNull();
  });
  it('rejects more than total plugs', () => {
    expect(validateAvailabilityOverride({ totalCount: 4 }, 0, 5)).toMatch(/cannot exceed/);
  });
  it('rejects marking plugs used by active sessions as available', () => {
    expect(validateAvailabilityOverride({ totalCount: 4 }, 2, 3)).toMatch(/in use/);
  });
});
