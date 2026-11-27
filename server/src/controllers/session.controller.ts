import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';
import { applyEnergyCap, deriveAvailabilityStatus, evaluateSessionAdmission } from '../services/stationRules';

/** Keeps AVAILABLE/BUSY in step with plug availability (OFFLINE/MAINTENANCE are left alone). */
const syncStationAvailability = async (stationId: string) => {
  const st = await prisma.station.findUnique({ where: { id: stationId }, include: { connectors: true } });
  if (!st) return;
  const next = deriveAvailabilityStatus(st.status, st.connectors);
  if (next !== st.status) await prisma.station.update({ where: { id: stationId }, data: { status: next } });
};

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
    if (!station) {
      return res.status(400).json({
        success: false,
        message: 'Station is currently unavailable.',
      });
    }

    const connector = await prisma.connector.findUnique({ where: { id: connectorId } });
    if (!connector || connector.stationId !== stationId) {
      return res.status(400).json({
        success: false,
        message: 'Selected connector is not available.',
      });
    }

    // Operational rules: maintenance, opening hours, charger faults, capacity thresholds
    const activeAtStation = await prisma.chargingSession.count({ where: { stationId, status: 'CHARGING' } });
    const admission = evaluateSessionAdmission(station, connector, activeAtStation);
    if (!admission.allowed) {
      return res.status(400).json({ success: false, code: admission.code, message: admission.reason });
    }

    // Decrement available count
    await prisma.connector.update({
      where: { id: connectorId },
      data: { availableCount: Math.max(0, connector.availableCount - 1) },
    });
    await syncStationAvailability(stationId);

    const session = await prisma.chargingSession.create({
      data: {
        userId: req.user.id,
        stationId,
        connectorId,
        startSoc: parseFloat(String(startSoc)),
        currentSoc: parseFloat(String(startSoc)),
        targetSoc: parseFloat(String(targetSoc)),
        chargingPowerKw: connector.powerKw,
        pricePerKwh: connector.pricePerKwh,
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
      include: { connector: true, station: true },
    });

    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    const price = session.pricePerKwh ?? session.connector.pricePerKwh;
    const requested = kwhDelivered !== undefined ? parseFloat(String(kwhDelivered)) : session.kwhDelivered;
    const { kwh: delivered } = applyEnergyCap(requested, session.station.maxKwhPerSession);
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

    if (session.status !== 'CHARGING') {
      return res.status(400).json({ success: false, message: 'Session has already ended.' });
    }

    const requested = finalKwh !== undefined ? parseFloat(String(finalKwh)) : session.kwhDelivered || 32.5;
    const { kwh: delivered } = applyEnergyCap(requested, session.station.maxKwhPerSession);
    const price = session.pricePerKwh ?? session.connector.pricePerKwh;
    const cost = Math.round(delivered * price * 100) / 100;
    const co2SavedKg = Math.round(delivered * 0.45 * 10) / 10;

    // Release the plug (unless the charger was taken out of service meanwhile)
    if (session.connector.status !== 'OUT_OF_SERVICE') {
      await prisma.connector.update({
        where: { id: session.connectorId },
        data: {
          availableCount: Math.min(session.connector.totalCount, session.connector.availableCount + 1),
        },
      });
    }
    await syncStationAvailability(session.stationId);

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
