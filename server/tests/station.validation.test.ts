/**
 * S1-02 — Charging station data schema & validation rules.
 */
import { describe, expect, it } from 'vitest';
import {
  checkStationConsistency,
  connectorAvailabilitySchema,
  createStationSchema,
  operationsSchema,
  pricingSchema,
  updateStationSchema,
} from '../src/validation/station.schema';
import { validStationBody } from './helpers';

describe('createStationSchema', () => {
  it('accepts a valid station and fills in defaults', () => {
    const r = createStationSchema.safeParse(validStationBody());
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.country).toBe('Saudi Arabia');
    expect(r.data.status).toBe('AVAILABLE');
    expect(r.data.is24Hours).toBe(true);
    expect(r.data.operatingDays).toEqual(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);
    expect(r.data.maxSessionDurationMins).toBe(120);
    expect(r.data.maxConcurrentSessions).toBeNull();
  });

  it('coerces numeric strings coming from HTML forms', () => {
    const r = createStationSchema.safeParse(
      validStationBody({ lat: '24.5', lng: '46.1', connectors: [{ type: 'CCS2', powerKw: '150', pricePerKwh: '0.3', totalCount: '2' }] })
    );
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.connectors[0].powerKw).toBe(150);
  });

  it.each([
    ['name too short', { name: 'ab' }, 'name'],
    ['missing address', { address: undefined }, 'address'],
    ['latitude out of range', { lat: 91 }, 'lat'],
    ['longitude out of range', { lng: -181 }, 'lng'],
    ['bad email', { contactEmail: 'not-an-email' }, 'contactEmail'],
    ['bad phone', { contactPhone: 'call me' }, 'contactPhone'],
    ['bad image url', { imageUrl: 'nope' }, 'imageUrl'],
    ['unknown status', { status: 'BROKEN' }, 'status'],
    ['no connectors', { connectors: [] }, 'connectors'],
    ['bad opening time', { openingTime: '25:00' }, 'openingTime'],
    ['no operating days', { operatingDays: [] }, 'operatingDays'],
    ['session limit too short', { maxSessionDurationMins: 5 }, 'maxSessionDurationMins'],
  ])('rejects %s', (_label, override, field) => {
    const r = createStationSchema.safeParse(validStationBody(override));
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0])).toContain(field);
  });

  it('treats empty optional strings from the form as "not provided"', () => {
    const r = createStationSchema.safeParse(validStationBody({ contactEmail: '', contactPhone: '', imageUrl: '' }));
    expect(r.success).toBe(true);
  });

  it.each([
    ['unknown connector type', { type: 'USB_C', powerKw: 50, pricePerKwh: 0.2, totalCount: 1 }],
    ['zero power', { type: 'CCS2', powerKw: 0, pricePerKwh: 0.2, totalCount: 1 }],
    ['negative price', { type: 'CCS2', powerKw: 50, pricePerKwh: -1, totalCount: 1 }],
    ['fractional plug count', { type: 'CCS2', powerKw: 50, pricePerKwh: 0.2, totalCount: 1.5 }],
    ['more available than total', { type: 'CCS2', powerKw: 50, pricePerKwh: 0.2, totalCount: 2, availableCount: 3 }],
  ])('rejects connector with %s', (_label, connector) => {
    expect(createStationSchema.safeParse(validStationBody({ connectors: [connector] })).success).toBe(false);
  });

  it('normalises operating days to a de-duplicated canonical order', () => {
    const r = createStationSchema.safeParse(validStationBody({ operatingDays: ['SUN', 'MON', 'SUN'] }));
    expect(r.success && r.data.operatingDays).toEqual(['MON', 'SUN']);
  });
});

describe('updateStationSchema', () => {
  it('accepts partial updates without applying create defaults', () => {
    const r = updateStationSchema.safeParse({ name: 'Renamed Station' });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).toEqual({ name: 'Renamed Station' });
    }
  });

  it('still validates the fields that are sent', () => {
    expect(updateStationSchema.safeParse({ lat: 200 }).success).toBe(false);
  });
});

describe('checkStationConsistency (cross-field rules)', () => {
  it('passes a consistent station', () => {
    expect(checkStationConsistency({ powerCapacityKw: 400, connectors: [{ powerKw: 350, totalCount: 4 }] })).toEqual([]);
  });

  it('rejects a connector more powerful than the grid capacity', () => {
    const issues = checkStationConsistency({ powerCapacityKw: 100, connectors: [{ powerKw: 350, totalCount: 1 }] });
    expect(issues[0].field).toBe('powerCapacityKw');
  });

  it('rejects a concurrent session limit above the number of plugs', () => {
    const issues = checkStationConsistency({ maxConcurrentSessions: 10, connectors: [{ powerKw: 50, totalCount: 3 }] });
    expect(issues[0].field).toBe('maxConcurrentSessions');
  });

  it('rejects identical opening/closing times for a non-24h station', () => {
    const issues = checkStationConsistency({ is24Hours: false, openingTime: '08:00', closingTime: '08:00' });
    expect(issues[0].field).toBe('closingTime');
  });
});

describe('operations / pricing / availability payloads', () => {
  it('operationsSchema allows clearing the concurrent session limit', () => {
    const r = operationsSchema.safeParse({ maxConcurrentSessions: null });
    expect(r.success && r.data.maxConcurrentSessions).toBeNull();
  });

  it('pricingSchema requires a flat price or connector prices', () => {
    expect(pricingSchema.safeParse({}).success).toBe(false);
    expect(pricingSchema.safeParse({ flatPricePerKwh: 0.25 }).success).toBe(true);
    expect(pricingSchema.safeParse({ connectors: [{ id: 'c1', pricePerKwh: 11 }] }).success).toBe(false);
  });

  it('connectorAvailabilitySchema requires at least one override', () => {
    expect(connectorAvailabilitySchema.safeParse({}).success).toBe(false);
    expect(connectorAvailabilitySchema.safeParse({ status: 'OUT_OF_SERVICE' }).success).toBe(true);
    expect(connectorAvailabilitySchema.safeParse({ status: 'BROKEN' }).success).toBe(false);
  });
});
