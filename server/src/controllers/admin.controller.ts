import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';

export const getStationManagerDashboard = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    // If Super Admin, can see all stations, else only their managed stations
    const stationFilter = isSuperAdmin ? {} : { adminId: req.user.id };

    const stations = await prisma.station.findMany({
      where: stationFilter,
      include: {
        connectors: true,
        reviews: {
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        sessions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            user: { select: { name: true, carModel: true } },
            connector: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const stationIds = stations.map((s) => s.id);

    const allSessions = await prisma.chargingSession.findMany({
      where: {
        stationId: { in: stationIds },
      },
    });

    const totalSessions = allSessions.length;
    const completedSessions = allSessions.filter((s) => s.status === 'COMPLETED');
    const activeSessions = allSessions.filter((s) => s.status === 'CHARGING');
    const totalEnergyDeliveredKwh = Math.round(allSessions.reduce((acc, s) => acc + s.kwhDelivered, 0) * 10) / 10;
    const totalRevenue = Math.round(allSessions.reduce((acc, s) => acc + s.cost, 0) * 100) / 100;
    const totalCo2SavedKg = Math.round(allSessions.reduce((acc, s) => acc + s.co2SavedKg, 0) * 10) / 10;

    const totalConnectors = stations.reduce((acc, s) => acc + s.connectors.reduce((cAcc, c) => cAcc + c.totalCount, 0), 0);
    const availableConnectors = stations.reduce((acc, s) => acc + s.connectors.reduce((cAcc, c) => cAcc + c.availableCount, 0), 0);
    const occupancyRate = totalConnectors > 0 ? Math.round(((totalConnectors - availableConnectors) / totalConnectors) * 100) : 0;

    return res.json({
      success: true,
      stats: {
        totalStations: stations.length,
        totalConnectors,
        availableConnectors,
        occupancyRate,
        totalSessions,
        activeSessions: activeSessions.length,
        totalEnergyDeliveredKwh,
        totalRevenue,
        totalCo2SavedKg,
      },
      stations,
    });
  } catch (err) {
    next(err);
  }
};
