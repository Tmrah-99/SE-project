import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';
import { hashPassword } from '../utils/password';
import {
  createUserAccountSchema,
  resetPasswordSchema,
  systemSettingsSchema,
} from '../validation/auth.schema';
import { formatZodError } from '../validation/station.schema';
import { getOrCreateSystemSettings, recordActivity } from '../services/activityLog';

export const getPlatformOverview = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalAdmins = await prisma.user.count({ where: { role: 'ADMIN' } });
    const totalStations = await prisma.station.count();
    const activeStations = await prisma.station.count({
      where: { status: { in: ['AVAILABLE', 'BUSY'] } },
    });
    const allSessions = await prisma.chargingSession.findMany();
    const billableSessions = allSessions.filter((s) => s.status !== 'CANCELLED');

    const totalEnergyKwh = billableSessions.reduce((sum, s) => sum + s.kwhDelivered, 0);
    const totalRevenue = billableSessions.reduce((sum, s) => sum + s.cost, 0);
    const totalCo2Offset = billableSessions.reduce((sum, s) => sum + s.co2SavedKg, 0);
    const activeSessionsCount = allSessions.filter((s) => s.status === 'CHARGING').length;

    const recentSessions = await prisma.chargingSession.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true, carModel: true } },
        station: { select: { name: true, city: true } },
      },
    });

    const recentLogs = await prisma.activityLog.findMany({
      take: 15,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return res.json({
      success: true,
      stats: {
        totalUsers,
        totalAdmins,
        totalStations,
        activeStations,
        totalSessions: billableSessions.length,
        activeSessionsCount,
        totalEnergyMwh: Math.round((totalEnergyKwh / 1000) * 100) / 100,
        totalRevenueUsd: Math.round(totalRevenue * 100) / 100,
        totalCo2OffsetTonnes: Math.round((totalCo2Offset / 1000) * 100) / 100,
      },
      recentSessions,
      recentLogs,
    });
  } catch (err) {
    next(err);
  }
};

export const getAllUsers = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { role, q } = req.query;

    const where: any = {};
    if (role && role !== 'ALL') where.role = String(role);
    if (q) {
      where.OR = [
        { name: { contains: String(q) } },
        { email: { contains: String(q) } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        carModel: true,
        carConnector: true,
        isActive: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        createdAt: true,
        _count: {
          select: {
            sessions: true,
            managedStations: true,
            reviews: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    next(err);
  }
};

export const createUserAccount = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = createUserAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid user account details.',
        errors: formatZodError(parsed.error),
      });
    }

    const { name, email, password, role } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    const hashedPassword = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        ...(role === 'USER'
          ? { carModel: 'Tesla Model 3 Long Range', carBatteryKwh: 75, carRangeKm: 480, carConnector: 'CCS2' }
          : { carModel: null }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await recordActivity({
      actor: req.user,
      action: role === 'USER' ? 'USER_CREATED' : 'ADMIN_CREATED',
      entityType: 'USER',
      entityId: created.id,
      details: `Created ${role} account for ${created.name} (${created.email})`,
    });

    return res.status(201).json({
      success: true,
      message: `${role} account created successfully.`,
      user: created,
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['SUPER_ADMIN', 'ADMIN', 'USER'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    if (req.user?.id === id) {
      return res.status(409).json({
        success: false,
        message: 'You cannot change your own role.',
      });
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });

    await recordActivity({
      actor: req.user,
      action: 'USER_ROLE_UPDATED',
      entityType: 'USER',
      entityId: id,
      details: `Changed ${updated.email} role from ${existing.role} to ${role}`,
    });

    return res.json({
      success: true,
      message: `User role changed to ${role}`,
      user: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const toggleUserStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    if (req.user?.id === id) {
      return res.status(409).json({
        success: false,
        message: 'You cannot suspend or deactivate your own account.',
      });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const nextActive = !user.isActive;
    const updated = await prisma.user.update({
      where: { id },
      data: {
        isActive: nextActive,
        ...(nextActive && { failedLoginAttempts: 0, lockedUntil: null }),
      },
      select: { id: true, name: true, email: true, isActive: true },
    });

    await recordActivity({
      actor: req.user,
      action: nextActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
      entityType: 'USER',
      entityId: id,
      details: `${nextActive ? 'Activated' : 'Suspended'} account ${updated.email}`,
    });

    return res.json({
      success: true,
      message: `User ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
      user: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const resetUserPassword = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid password.',
        errors: formatZodError(parsed.error),
      });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const hashedPassword = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id },
      data: {
        password: hashedPassword,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await recordActivity({
      actor: req.user,
      action: 'PASSWORD_RESET',
      entityType: 'USER',
      entityId: id,
      details: `Reset password and cleared lockouts for ${user.email}`,
    });

    return res.json({
      success: true,
      message: `Password reset successfully for ${user.email}.`,
    });
  } catch (err) {
    next(err);
  }
};

export const unlockUserAccount = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await prisma.user.update({
      where: { id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });

    await recordActivity({
      actor: req.user,
      action: 'ACCOUNT_UNLOCKED',
      entityType: 'USER',
      entityId: id,
      details: `Manually unlocked account ${user.email}`,
    });

    return res.json({
      success: true,
      message: `Account ${user.email} unlocked.`,
    });
  } catch (err) {
    next(err);
  }
};

export const getActivityLogs = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { action, entityType, q, limit = '50' } = req.query;
    const where: any = {};

    if (action && action !== 'ALL') where.action = String(action);
    if (entityType && entityType !== 'ALL') where.entityType = String(entityType);
    if (q) {
      where.OR = [
        { actorEmail: { contains: String(q) } },
        { details: { contains: String(q) } },
        { action: { contains: String(q) } },
      ];
    }

    const take = Math.min(200, Math.max(1, parseInt(String(limit), 10) || 50));

    const logs = await prisma.activityLog.findMany({
      where,
      include: {
        actor: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take,
    });

    return res.json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (err) {
    next(err);
  }
};

export const getSystemSettings = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const settings = await getOrCreateSystemSettings();
    return res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
};

export const updateSystemSettings = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = systemSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid system settings.',
        errors: formatZodError(parsed.error),
      });
    }

    await getOrCreateSystemSettings();
    const settings = await prisma.systemSettings.update({
      where: { id: 'default' },
      data: parsed.data,
    });

    await recordActivity({
      actor: req.user,
      action: 'SETTINGS_UPDATED',
      entityType: 'SYSTEM',
      entityId: 'default',
      details: `Updated platform settings (${Object.keys(parsed.data).join(', ')})`,
    });

    return res.json({
      success: true,
      message: 'System settings saved successfully.',
      settings,
    });
  } catch (err) {
    next(err);
  }
};
