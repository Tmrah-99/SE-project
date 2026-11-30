import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';
import { vehicleSchema, updateVehicleSchema } from '../validation/auth.schema';
import { formatZodError } from '../validation/station.schema';

/** Keeps legacy User.car* fields aligned with the driver's primary vehicle. */
const syncPrimaryVehicleToUser = async (userId: string) => {
  const vehicles = await prisma.vehicle.findMany({
    where: { userId },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  });
  const primary = vehicles[0];
  if (!primary) return;

  await prisma.user.update({
    where: { id: userId },
    data: {
      carModel: `${primary.make} ${primary.model}`.trim(),
      carBatteryKwh: primary.batteryKwh,
      carRangeKm: primary.rangeKm,
      carConnector: primary.connectorType,
    },
  });
};

export const getMyVehicles = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const vehicles = await prisma.vehicle.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });

    return res.json({ success: true, count: vehicles.length, vehicles });
  } catch (err) {
    next(err);
  }
};

export const createVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const parsed = vehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vehicle details.',
        errors: formatZodError(parsed.error),
      });
    }

    const existingCount = await prisma.vehicle.count({ where: { userId: req.user.id } });
    const isPrimary = parsed.data.isPrimary ?? existingCount === 0;

    if (isPrimary) {
      await prisma.vehicle.updateMany({
        where: { userId: req.user.id },
        data: { isPrimary: false },
      });
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        userId: req.user.id,
        make: parsed.data.make,
        model: parsed.data.model,
        year: parsed.data.year ?? null,
        licensePlate: parsed.data.licensePlate.toUpperCase(),
        batteryKwh: parsed.data.batteryKwh,
        rangeKm: parsed.data.rangeKm,
        connectorType: parsed.data.connectorType,
        isPrimary,
      },
    });

    await syncPrimaryVehicleToUser(req.user.id);

    return res.status(201).json({
      success: true,
      message: 'Vehicle added to your garage.',
      vehicle,
    });
  } catch (err) {
    next(err);
  }
};

export const updateVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: you do not own this vehicle.' });
    }

    const parsed = updateVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vehicle details.',
        errors: formatZodError(parsed.error),
      });
    }

    if (parsed.data.isPrimary) {
      await prisma.vehicle.updateMany({
        where: { userId: req.user.id, NOT: { id } },
        data: { isPrimary: false },
      });
    }

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(parsed.data.make !== undefined && { make: parsed.data.make }),
        ...(parsed.data.model !== undefined && { model: parsed.data.model }),
        ...(parsed.data.year !== undefined && { year: parsed.data.year }),
        ...(parsed.data.licensePlate !== undefined && {
          licensePlate: parsed.data.licensePlate.toUpperCase(),
        }),
        ...(parsed.data.batteryKwh !== undefined && { batteryKwh: parsed.data.batteryKwh }),
        ...(parsed.data.rangeKm !== undefined && { rangeKm: parsed.data.rangeKm }),
        ...(parsed.data.connectorType !== undefined && { connectorType: parsed.data.connectorType }),
        ...(parsed.data.isPrimary !== undefined && { isPrimary: parsed.data.isPrimary }),
      },
    });

    await syncPrimaryVehicleToUser(req.user.id);

    return res.json({
      success: true,
      message: 'Vehicle updated successfully.',
      vehicle,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id } = req.params;
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: you do not own this vehicle.' });
    }

    await prisma.vehicle.delete({ where: { id } });

    if (existing.isPrimary) {
      const nextPrimary = await prisma.vehicle.findFirst({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'asc' },
      });
      if (nextPrimary) {
        await prisma.vehicle.update({
          where: { id: nextPrimary.id },
          data: { isPrimary: true },
        });
      }
    }

    await syncPrimaryVehicleToUser(req.user.id);

    return res.json({ success: true, message: 'Vehicle removed from your garage.' });
  } catch (err) {
    next(err);
  }
};
