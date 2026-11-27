import { z } from 'zod';

/**
 * Charging station data schema & validation rules (S1-02).
 *
 * Field-level rules live in the zod objects below. Rules that span several
 * fields (e.g. "a connector cannot draw more than the site's grid capacity")
 * live in `checkStationConsistency`, so they can be applied both on create
 * and on partial updates after merging the patch with the stored station.
 */

export const CONNECTOR_TYPES = ['CCS2', 'CHAdeMO', 'TYPE_2', 'TESLA_SUPERCHARGER', 'GB_T'] as const;
export const STATION_STATUSES = ['AVAILABLE', 'BUSY', 'OFFLINE', 'MAINTENANCE'] as const;
export const CONNECTOR_STATUSES = ['AVAILABLE', 'OUT_OF_SERVICE'] as const;
export const WEEK_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE = /^\+?[0-9][0-9\s-]{6,19}$/;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .nullable();

/** Empty strings from HTML forms are treated as "not provided". */
const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v);

export const connectorSchema = z
  .object({
    id: z.string().optional(),
    type: z.enum(CONNECTOR_TYPES, {
      errorMap: () => ({ message: `Connector type must be one of ${CONNECTOR_TYPES.join(', ')}` }),
    }),
    powerKw: z.coerce.number().positive('Power must be greater than 0 kW').max(1000, 'Power cannot exceed 1000 kW'),
    pricePerKwh: z.coerce.number().min(0, 'Price cannot be negative').max(10, 'Price per kWh cannot exceed 10'),
    totalCount: z.coerce.number().int('Plug count must be a whole number').min(1, 'At least 1 plug is required').max(50),
    availableCount: z.coerce.number().int().min(0).optional(),
    status: z.enum(CONNECTOR_STATUSES).optional(),
  })
  .refine((c) => c.availableCount === undefined || c.availableCount <= c.totalCount, {
    message: 'Available plugs cannot exceed total plugs',
    path: ['availableCount'],
  });

export type ConnectorInput = z.infer<typeof connectorSchema>;

/** Operating schedule & session thresholds (S2-02). */
export const operationsShape = {
  is24Hours: z.boolean(),
  openingTime: z.string().regex(TIME_24H, 'Opening time must be HH:mm (24h)'),
  closingTime: z.string().regex(TIME_24H, 'Closing time must be HH:mm (24h)'),
  operatingDays: z
    .array(z.enum(WEEK_DAYS))
    .min(1, 'Select at least one operating day')
    .transform((days) => WEEK_DAYS.filter((d) => days.includes(d))), // de-dupe + canonical order
  maxConcurrentSessions: z.coerce.number().int().min(1, 'Must allow at least 1 concurrent session').max(500).nullable(),
  maxSessionDurationMins: z.coerce.number().int().min(10, 'Minimum session limit is 10 minutes').max(1440, 'Maximum session limit is 24 hours'),
  maxKwhPerSession: z.coerce.number().min(1, 'Minimum energy cap is 1 kWh').max(1000, 'Energy cap cannot exceed 1000 kWh'),
};

const stationShape = {
  name: z.string().trim().min(3, 'Station name must be at least 3 characters').max(100),
  description: optionalText(1000),
  address: z.string().trim().min(3, 'Address must be at least 3 characters').max(200),
  city: z.string().trim().min(2, 'City is required').max(80),
  country: z.string().trim().min(2).max(80),
  lat: z.coerce.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90'),
  lng: z.coerce.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180'),
  imageUrl: z.preprocess(emptyToUndefined, z.string().url('Image must be a valid URL').optional()),
  status: z.enum(STATION_STATUSES),
  operator: optionalText(100),
  contactPhone: z.preprocess(emptyToUndefined, z.string().trim().regex(PHONE, 'Invalid phone number').optional().nullable()),
  contactEmail: z.preprocess(emptyToUndefined, z.string().trim().email('Invalid contact email').optional().nullable()),
  parkingFee: optionalText(100),
  amenities: optionalText(300),
  powerCapacityKw: z.coerce.number().positive('Grid capacity must be greater than 0').max(100000),
  gridConnection: optionalText(100),
  ...operationsShape,
};

export const createStationSchema = z.object({
  ...stationShape,
  country: stationShape.country.default('Saudi Arabia'),
  status: stationShape.status.default('AVAILABLE'),
  is24Hours: stationShape.is24Hours.default(true),
  openingTime: stationShape.openingTime.default('06:00'),
  closingTime: stationShape.closingTime.default('23:00'),
  operatingDays: z
    .array(z.enum(WEEK_DAYS))
    .min(1, 'Select at least one operating day')
    .default([...WEEK_DAYS])
    .transform((days) => WEEK_DAYS.filter((d) => days.includes(d))),
  maxConcurrentSessions: stationShape.maxConcurrentSessions.optional().default(null),
  maxSessionDurationMins: stationShape.maxSessionDurationMins.default(120),
  maxKwhPerSession: stationShape.maxKwhPerSession.default(150),
  powerCapacityKw: stationShape.powerCapacityKw.default(1000),
  connectors: z.array(connectorSchema).min(1, 'A station needs at least one connector').max(20),
});

export const updateStationSchema = z
  .object({
    ...stationShape,
    connectors: z.array(connectorSchema).min(1, 'A station needs at least one connector').max(20),
  })
  .partial();

export const operationsSchema = z.object(operationsShape).partial();

export const maintenanceSchema = z.object({
  enabled: z.boolean({ required_error: '`enabled` (true/false) is required' }),
  reason: z.string().trim().max(300).optional(),
});

export const statusSchema = z.object({
  status: z.enum(STATION_STATUSES, {
    errorMap: () => ({ message: `Invalid status. Must be ${STATION_STATUSES.join(', ')}` }),
  }),
});

export const connectorAvailabilitySchema = z
  .object({
    status: z.enum(CONNECTOR_STATUSES).optional(),
    availableCount: z.coerce.number().int().min(0).optional(),
  })
  .refine((v) => v.status !== undefined || v.availableCount !== undefined, {
    message: 'Provide a status and/or availableCount override',
  });

export const pricingSchema = z
  .object({
    flatPricePerKwh: z.coerce.number().min(0).max(10).optional(),
    connectors: z
      .array(
        z.object({
          id: z.string().min(1),
          pricePerKwh: z.coerce.number().min(0, 'Price cannot be negative').max(10, 'Price per kWh cannot exceed 10'),
        })
      )
      .optional(),
  })
  .refine((v) => v.flatPricePerKwh !== undefined || (v.connectors && v.connectors.length > 0), {
    message: 'Provide flatPricePerKwh or a list of connector prices',
  });

export interface StationConsistencyInput {
  is24Hours?: boolean;
  openingTime?: string;
  closingTime?: string;
  powerCapacityKw?: number;
  maxConcurrentSessions?: number | null;
  connectors?: { powerKw: number; totalCount: number }[];
}

export interface FieldIssue {
  field: string;
  message: string;
}

/** Cross-field rules shared by create, update and operations endpoints. */
export const checkStationConsistency = (s: StationConsistencyInput): FieldIssue[] => {
  const issues: FieldIssue[] = [];

  if (s.is24Hours === false && s.openingTime && s.openingTime === s.closingTime) {
    issues.push({ field: 'closingTime', message: 'Opening and closing time cannot be the same (use 24-hour mode instead)' });
  }

  if (s.connectors && s.powerCapacityKw !== undefined) {
    const strongest = Math.max(0, ...s.connectors.map((c) => c.powerKw));
    if (strongest > s.powerCapacityKw) {
      issues.push({
        field: 'powerCapacityKw',
        message: `Grid capacity (${s.powerCapacityKw} kW) is lower than the most powerful connector (${strongest} kW)`,
      });
    }
  }

  if (s.connectors && s.maxConcurrentSessions != null) {
    const plugs = s.connectors.reduce((acc, c) => acc + c.totalCount, 0);
    if (s.maxConcurrentSessions > plugs) {
      issues.push({
        field: 'maxConcurrentSessions',
        message: `Concurrent session limit (${s.maxConcurrentSessions}) cannot exceed total plugs (${plugs})`,
      });
    }
  }

  return issues;
};

/** Flattens a ZodError into `{ field, message }[]` for API responses. */
export const formatZodError = (err: z.ZodError): FieldIssue[] =>
  err.issues.map((i) => ({ field: i.path.join('.') || 'body', message: i.message }));
