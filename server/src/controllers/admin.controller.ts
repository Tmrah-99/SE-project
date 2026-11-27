import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';
import {
  buildPeriodicReport,
  computeAlerts,
  computeHourlyUtilization,
  computeKpis,
  computeStationOccupancy,
  computeStationPerformance,
  reportToCsv,
  ReportPeriod,
} from '../services/analytics';

/** Client sends JS `getTimezoneOffset()` (minutes behind UTC); we use minutes ahead of UTC. */
const parseTzOffset = (raw: unknown): number => {
  const n = Number(raw);
  if (raw === undefined || raw === '' || !Number.isFinite(n) || Math.abs(n) > 14 * 60) return 180; // default KSA (UTC+3)
  return -n;
};

/** Loads the stations the caller manages plus their sessions, in the shape analytics expects. */
const loadAnalyticsData = async (req: AuthenticatedRequest) => {
  const stationFilter = req.user!.role === 'SUPER_ADMIN' ? {} : { adminId: req.user!.id };
  const stations = await prisma.station.findMany({
    where: stationFilter,
    include: {
      connectors: true,
      reviews: { select: { rating: true, comment: true, createdAt: true } },
    },
    orderBy: { name: 'asc' },
  });
  const sessions = await prisma.chargingSession.findMany({
    where: { stationId: { in: stations.map((s) => s.id) } },
    select: {
      id: true,
      stationId: true,
      status: true,
      startTime: true,
      endTime: true,
      kwhDelivered: true,
      cost: true,
      co2SavedKg: true,
    },
  });
  return { stations, sessions };
};

/** GET /admin/analytics — KPIs, utilisation graphs, performance table and alerts. */
export const getStationAnalytics = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const tz = parseTzOffset(req.query.tzOffset);
    const now = new Date();
    const { stations, sessions } = await loadAnalyticsData(req);

    return res.json({
      success: true,
      generatedAt: now.toISOString(),
      kpis: computeKpis(stations, sessions, now, tz),
      hourlyUtilization: computeHourlyUtilization(sessions, now, tz),
      occupancy: computeStationOccupancy(stations),
      performance: computeStationPerformance(stations, sessions),
      alerts: computeAlerts(stations, sessions, now),
    });
  } catch (err) {
    next(err);
  }
};

/** GET /admin/reports?period=daily|weekly|monthly&format=json|csv */
export const exportStationReport = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const period = String(req.query.period || 'daily') as ReportPeriod;
    if (!['daily', 'weekly', 'monthly'].includes(period)) {
      return res.status(400).json({ success: false, message: 'period must be daily, weekly or monthly' });
    }
    const format = String(req.query.format || 'json');
    if (!['json', 'csv'].includes(format)) {
      return res.status(400).json({ success: false, message: 'format must be json or csv' });
    }

    const { stations, sessions } = await loadAnalyticsData(req);
    const report = buildPeriodicReport(stations, sessions, period, new Date(), parseTzOffset(req.query.tzOffset));

    if (format === 'csv') {
      const filename = `voltix-${period}-report-${report.generatedAt.slice(0, 10)}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send('﻿' + reportToCsv(report)); // BOM so Excel detects UTF-8 (Arabic names)
    }

    return res.json({ success: true, report });
  } catch (err) {
    next(err);
  }
};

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
