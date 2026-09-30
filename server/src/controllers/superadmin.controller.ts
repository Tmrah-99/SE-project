import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';

export const getPlatformOverview = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalAdmins = await prisma.user.count({ where: { role: 'ADMIN' } });
    const totalStations = await prisma.station.count();
    const activeStations = await prisma.station.count({ where: { status: 'AVAILABLE' } });
    const allSessions = await prisma.chargingSession.findMany();

    const totalEnergyKwh = allSessions.reduce((sum, s) => sum + s.kwhDelivered, 0);
    const totalRevenue = allSessions.reduce((sum, s) => sum + s.cost, 0);
    const totalCo2Offset = allSessions.reduce((sum, s) => sum + s.co2SavedKg, 0);
    const activeSessionsCount = allSessions.filter((s) => s.status === 'CHARGING').length;

    // Recent activity log
    const recentSessions = await prisma.chargingSession.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true, carModel: true } },
        station: { select: { name: true, city: true } },
      },
    });

    return res.json({
      success: true,
      stats: {
        totalUsers,
        totalAdmins,
        totalStations,
        activeStations,
        totalSessions: allSessions.length,
        activeSessionsCount,
        totalEnergyMwh: Math.round((totalEnergyKwh / 1000) * 100) / 100,
        totalRevenueUsd: Math.round(totalRevenue * 100) / 100,
        totalCo2OffsetTonnes: Math.round((totalCo2Offset / 1000) * 100) / 100,
      },
      recentSessions,
    });
  } catch (err) {
    next(err);
  }
};

export const getAllUsers = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { role, q } = req.query;

    const where: any = {};
    if (role) where.role = String(role);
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

export const updateUserRole = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['SUPER_ADMIN', 'ADMIN', 'USER'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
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
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { id: true, name: true, email: true, isActive: true },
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
