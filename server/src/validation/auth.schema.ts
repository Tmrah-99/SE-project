import { z } from 'zod';
import { CONNECTOR_TYPES } from './station.schema';

/** Password policy (S3-01): min 8 chars, at least one letter and one digit. */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must be at most 128 characters.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: passwordSchema,
  carModel: z.string().trim().max(120).optional(),
  carBatteryKwh: z.coerce.number().min(10).max(300).optional(),
  carRangeKm: z.coerce.number().min(50).max(1500).optional(),
  carConnector: z.enum(CONNECTOR_TYPES).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  carModel: z.string().trim().max(120).optional(),
  carBatteryKwh: z.coerce.number().min(10).max(300).optional(),
  carRangeKm: z.coerce.number().min(50).max(1500).optional(),
  carConnector: z.enum(CONNECTOR_TYPES).optional(),
});

export const createUserAccountSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: passwordSchema,
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'USER']).default('ADMIN'),
});

export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
});

export const systemSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(100).optional(),
  maintenanceBanner: z.string().trim().max(300).nullable().optional(),
  allowPublicRegistration: z.boolean().optional(),
  defaultPricePerKwh: z.coerce.number().min(0.01).max(10).optional(),
  maxFailedLoginAttempts: z.coerce.number().int().min(3).max(20).optional(),
  lockoutDurationMins: z.coerce.number().int().min(1).max(1440).optional(),
  sessionTimeoutMins: z.coerce.number().int().min(15).max(10080).optional(),
});

export const vehicleSchema = z.object({
  make: z.string().trim().min(1, 'Vehicle make is required.').max(60),
  model: z.string().trim().min(1, 'Vehicle model is required.').max(80),
  year: z.coerce.number().int().min(2005).max(2030).nullable().optional(),
  licensePlate: z
    .string()
    .trim()
    .min(2, 'License plate must be at least 2 characters.')
    .max(20, 'License plate must be at most 20 characters.'),
  batteryKwh: z.coerce.number().min(10, 'Battery capacity must be at least 10 kWh.').max(300),
  rangeKm: z.coerce.number().min(50, 'Range must be at least 50 km.').max(1500),
  connectorType: z.enum(CONNECTOR_TYPES),
  isPrimary: z.boolean().optional(),
});

export const updateVehicleSchema = vehicleSchema.partial();
