import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';

export const startSession = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { stationId, connectorId, startSoc = 20, targetSoc = 80 } = req.body;

    if (!stationId || !connectorId) {
      return res.status(400).json({
        success: false,
        message: 'stationId and connectorId are required.',
      });
    }

    const station = await prisma.station.findUnique({ where: { id: stationId } });
    if (!station || station.status === 'OFFLINE') {
      return res.status(400).json({
        success: false,
        message: 'Station is currently unavailable.',
      });
    }

    const connector = await prisma.connector.findUnique({ where: { id: connectorId } });
    if (!connector || connector.availableCount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Selected connector is not available.',
      });
    }

    // Decrement available count
    await prisma.connector.update({
      where: { id: connectorId },
      data: { availableCount: Math.max(0, connector.availableCount - 1) },
    });

    const session = await prisma.chargingSession.create({
      data: {
        userId: req.user.id,
        stationId,
        connectorId,
        startSoc: parseFloat(String(startSoc)),
        currentSoc: parseFloat(String(startSoc)),
        targetSoc: parseFloat(String(targetSoc)),
        chargingPowerKw: connector.powerKw,
        status: 'CHARGING',
      },
      include: {
        station: true,
        connector: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Charging session started!',
      session,
    });
  } catch (err) {
    next(err);
  }
};

export const updateTelemetry = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const { currentSoc, kwhDelivered } = req.body;

    const session = await prisma.chargingSession.findUnique({
      where: { id },
      include: { connector: true },
    });

    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    const price = session.connector.pricePerKwh;
    const delivered = kwhDelivered !== undefined ? parseFloat(String(kwhDelivered)) : session.kwhDelivered;
    const cost = Math.round(delivered * price * 100) / 100;
    // Average ICE car emits ~0.21 kg CO2 per km, EV saves approx 0.45 kg CO2 per kWh
    const co2SavedKg = Math.round(delivered * 0.45 * 10) / 10;

    const updated = await prisma.chargingSession.update({
      where: { id },
      data: {
        ...(currentSoc !== undefined && { currentSoc: parseFloat(String(currentSoc)) }),
        kwhDelivered: delivered,
        cost,
        co2SavedKg,
      },
      include: {
        station: true,
        connector: true,
      },
    });

    return res.json({
      success: true,
      session: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const stopSession = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const { finalKwh, finalSoc } = req.body;

    const session = await prisma.chargingSession.findUnique({
      where: { id },
      include: { connector: true, station: true },
    });

    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    const delivered = finalKwh !== undefined ? parseFloat(String(finalKwh)) : session.kwhDelivered || 32.5;
    const price = session.connector.pricePerKwh;
    const cost = Math.round(delivered * price * 100) / 100;
    const co2SavedKg = Math.round(delivered * 0.45 * 10) / 10;

    // Restore connector count
    await prisma.connector.update({
      where: { id: session.connectorId },
      data: {
        availableCount: {
          increment: 1,
        },
      },
    });

    const completed = await prisma.chargingSession.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        endTime: new Date(),
        currentSoc: finalSoc !== undefined ? parseFloat(String(finalSoc)) : session.targetSoc,
        kwhDelivered: delivered,
        cost,
        co2SavedKg,
      },
      include: {
        station: true,
        connector: true,
      },
    });

    return res.json({
      success: true,
      message: 'Charging session completed! Thank you for going electric.',
      receipt: {
        sessionId: completed.id,
        stationName: completed.station.name,
        address: completed.station.address,
        connectorType: completed.connector.type,
        powerKw: completed.connector.powerKw,
        durationMinutes: Math.round((new Date().getTime() - new Date(completed.startTime).getTime()) / 60000) || 28,
        kwhDelivered: completed.kwhDelivered,
        pricePerKwh: completed.connector.pricePerKwh,
        totalCost: completed.cost,
        co2SavedKg: completed.co2SavedKg,
        endSoc: completed.currentSoc,
      },
      session: completed,
    });
  } catch (err) {
    next(err);
  }
};

export const getUserSessions = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const sessions = await prisma.chargingSession.findMany({
      where: { userId: req.user.id },
      include: {
        station: true,
        connector: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      success: true,
      count: sessions.length,
      sessions,
    });
  } catch (err) {
    next(err);
  }
};

export const getActiveSession = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const activeSession = await prisma.chargingSession.findFirst({
      where: {
        userId: req.user.id,
        status: 'CHARGING',
      },
      include: {
        station: true,
        connector: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      success: true,
      hasActiveSession: !!activeSession,
      session: activeSession || null,
    });
  } catch (err) {
    next(err);
  }
};
