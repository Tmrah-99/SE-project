import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { AuthenticatedRequest } from '../types';
import { loginSchema, registerSchema, updateProfileSchema } from '../validation/auth.schema';
import { formatZodError } from '../validation/station.schema';
import { getOrCreateSystemSettings, recordActivity } from '../services/activityLog';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await getOrCreateSystemSettings();
    if (!settings.allowPublicRegistration) {
      return res.status(403).json({
        success: false,
        message: 'Public registration is currently disabled by the administrator.',
      });
    }

    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid registration data.',
        errors: formatZodError(parsed.error),
      });
    }

    const { name, email, password, carModel, carBatteryKwh, carRangeKm, carConnector } = parsed.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'USER',
        carModel: carModel || 'Tesla Model 3 Long Range',
        carBatteryKwh: carBatteryKwh ?? 75.0,
        carRangeKm: carRangeKm ?? 480.0,
        carConnector: carConnector || 'CCS2',
      },
    });

    const token = generateToken(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as any,
      },
      settings.sessionTimeoutMins
    );

    await recordActivity({
      actor: { id: user.id, email: user.email, role: user.role as any },
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: user.id,
      details: `New driver account registered (${user.email})`,
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      sessionTimeoutMins: settings.sessionTimeoutMins,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Email and password are required.',
        errors: formatZodError(parsed.error),
      });
    }

    const { email, password } = parsed.data;
    const settings = await getOrCreateSystemSettings();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or account deactivated.',
      });
    }

    // Check temporary lockout from failed attempts (S3-01)
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMins = Math.max(
        1,
        Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)
      );
      return res.status(423).json({
        success: false,
        code: 'ACCOUNT_LOCKED',
        message: `Account locked due to multiple failed attempts. Try again in ${remainingMins} minute(s).`,
        lockedUntil: user.lockedUntil,
      });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= settings.maxFailedLoginAttempts;
      const lockedUntil = shouldLock
        ? new Date(Date.now() + settings.lockoutDurationMins * 60 * 1000)
        : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil,
        },
      });

      await recordActivity({
        actor: { id: user.id, email: user.email, role: user.role as any },
        action: shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user.id,
        details: shouldLock
          ? `Account locked for ${settings.lockoutDurationMins} mins after ${nextAttempts} failed login attempts`
          : `Failed login attempt (${nextAttempts}/${settings.maxFailedLoginAttempts})`,
      });

      if (shouldLock) {
        return res.status(423).json({
          success: false,
          code: 'ACCOUNT_LOCKED',
          message: `Account locked for ${settings.lockoutDurationMins} minutes after ${nextAttempts} failed login attempts.`,
          lockedUntil,
        });
      }

      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    // Reset failed login counter on successful sign-in
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    const token = generateToken(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as any,
      },
      settings.sessionTimeoutMins
    );

    return res.json({
      success: true,
      message: 'Login successful!',
      token,
      sessionTimeoutMins: settings.sessionTimeoutMins,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const demoLogin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role } = req.params; // 'superadmin' | 'admin' | 'user'

    let targetRole = 'USER';
    if (role === 'superadmin') targetRole = 'SUPER_ADMIN';
    else if (role === 'admin') targetRole = 'ADMIN';

    const user = await prisma.user.findFirst({
      where: { role: targetRole, isActive: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `No active demo account found for role ${targetRole}. Please run seed first.`,
      });
    }

    const settings = await getOrCreateSystemSettings();
    const token = generateToken(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as any,
      },
      settings.sessionTimeoutMins
    );

    return res.json({
      success: true,
      message: `Signed in as Demo ${user.role}!`,
      token,
      sessionTimeoutMins: settings.sessionTimeoutMins,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (req.user) {
      await recordActivity({
        actor: req.user,
        action: 'USER_LOGOUT',
        entityType: 'USER',
        entityId: req.user.id,
        details: `User signed out (${req.user.email})`,
      });
    }
    return res.json({ success: true, message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        favorites: {
          include: {
            station: {
              include: { connectors: true },
            },
          },
        },
        sessions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { station: true },
        },
        vehicles: {
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Calculate aggregated carbon and energy metrics
    const allSessions = await prisma.chargingSession.findMany({
      where: { userId: user.id, status: 'COMPLETED' },
    });

    const totalKwh = allSessions.reduce((sum, s) => sum + s.kwhDelivered, 0);
    const totalCost = allSessions.reduce((sum, s) => sum + s.cost, 0);
    const totalCo2Saved = allSessions.reduce((sum, s) => sum + s.co2SavedKg, 0);

    return res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
        createdAt: user.createdAt,
      },
      stats: {
        totalSessions: allSessions.length,
        totalKwhCharged: Math.round(totalKwh * 10) / 10,
        totalCost: Math.round(totalCost * 100) / 100,
        totalCo2SavedKg: Math.round(totalCo2Saved * 10) / 10,
        treesEquivalent: Math.round((totalCo2Saved / 21) * 10) / 10,
      },
      recentSessions: user.sessions,
      favorites: user.favorites.map((f) => f.station),
      vehicles: user.vehicles,
    });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid profile data.',
        errors: formatZodError(parsed.error),
      });
    }

    const { name, carModel, carBatteryKwh, carRangeKm, carConnector } = parsed.data;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name !== undefined && { name }),
        ...(carModel !== undefined && { carModel }),
        ...(carBatteryKwh !== undefined && { carBatteryKwh }),
        ...(carRangeKm !== undefined && { carRangeKm }),
        ...(carConnector !== undefined && { carConnector }),
      },
    });

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        carModel: updated.carModel,
        carBatteryKwh: updated.carBatteryKwh,
        carRangeKm: updated.carRangeKm,
        carConnector: updated.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};
