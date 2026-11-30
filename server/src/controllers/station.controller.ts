import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { calculateDistanceKm } from '../utils/geo';
import { AuthenticatedRequest } from '../types';
import {
  createStationSchema,
  updateStationSchema,
  operationsSchema,
  maintenanceSchema,
  statusSchema,
  connectorAvailabilitySchema,
  pricingSchema,
  checkStationConsistency,
  formatZodError,
  FieldIssue,
} from '../validation/station.schema';
import {
  deriveAvailabilityStatus,
  isWithinOperatingHours,
  validateAvailabilityOverride,
} from '../services/stationRules';
import { recordActivity } from '../services/activityLog';

const DEFAULT_STATION_IMAGE =
  'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80';

const httpError = (statusCode: number, message: string) => Object.assign(new Error(message), { statusCode });

export const getStations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      q,
      city,
      connectorType,
      status,
      minPower,
      is24Hours,
      userLat,
      userLng,
    } = req.query;

    const where: any = {};

    if (q) {
      where.OR = [
        { name: { contains: String(q) } },
        { address: { contains: String(q) } },
        { city: { contains: String(q) } },
        { operator: { contains: String(q) } },
      ];
    }

    if (city) {
      where.city = { contains: String(city) };
    }

    if (status) {
      where.status = String(status);
    }

    if (is24Hours === 'true') {
      where.is24Hours = true;
    }

    if (connectorType || minPower) {
      where.connectors = {
        some: {
          ...(connectorType && { type: String(connectorType) }),
          ...(minPower && { powerKw: { gte: parseFloat(String(minPower)) } }),
        },
      };
    }

    const stations = await prisma.station.findMany({
      where,
      include: {
        connectors: true,
        reviews: {
          include: {
            user: {
              select: { id: true, name: true, avatar: true, carModel: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enrichedStations = stations.map((st) => {
      const avgRating =
        st.reviews.length > 0
          ? Math.round(
              (st.reviews.reduce((acc, r) => acc + r.rating, 0) /
                st.reviews.length) *
                10
            ) / 10
          : 4.8; // default realistic rating

      const totalConnectors = st.connectors.reduce((acc, c) => acc + c.totalCount, 0);
      const availableConnectors = st.connectors.reduce((acc, c) => acc + c.availableCount, 0);
      const maxPower = st.connectors.length > 0 ? Math.max(...st.connectors.map((c) => c.powerKw)) : 0;
      const minPrice = st.connectors.length > 0 ? Math.min(...st.connectors.map((c) => c.pricePerKwh)) : 0;

      let distanceKm: number | null = null;
      if (userLat && userLng) {
        distanceKm = calculateDistanceKm(
          parseFloat(String(userLat)),
          parseFloat(String(userLng)),
          st.lat,
          st.lng
        );
      }

      return {
        ...st,
        avgRating,
        reviewCount: st.reviews.length,
        totalConnectors,
        availableConnectors,
        maxPower,
        minPrice,
        distanceKm,
        isOpenNow: isWithinOperatingHours(st),
      };
    });

    // If user coordinates provided, sort by distance
    if (userLat && userLng) {
      enrichedStations.sort((a, b) => (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999));
    }

    return res.json({
      success: true,
      count: enrichedStations.length,
      stations: enrichedStations,
    });
  } catch (err) {
    next(err);
  }
};

export const getNearestStations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { lat, lng, radiusKm = 50, limit = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Coordinates (lat, lng) are required.',
      });
    }

    const userLat = parseFloat(String(lat));
    const userLng = parseFloat(String(lng));
    const maxRadius = parseFloat(String(radiusKm));
    const maxLimit = parseInt(String(limit), 10);

    const stations = await prisma.station.findMany({
      where: {
        status: { not: 'OFFLINE' },
      },
      include: {
        connectors: true,
        reviews: { select: { rating: true } },
      },
    });

    const nearby = stations
      .map((st) => {
        const distanceKm = calculateDistanceKm(userLat, userLng, st.lat, st.lng);
        const avgRating =
          st.reviews.length > 0
            ? Math.round(
                (st.reviews.reduce((acc, r) => acc + r.rating, 0) /
                  st.reviews.length) *
                  10
              ) / 10
            : 4.8;
        const totalConnectors = st.connectors.reduce((acc, c) => acc + c.totalCount, 0);
        const availableConnectors = st.connectors.reduce((acc, c) => acc + c.availableCount, 0);
        const maxPower = st.connectors.length > 0 ? Math.max(...st.connectors.map((c) => c.powerKw)) : 0;

        return {
          ...st,
          distanceKm,
          avgRating,
          reviewCount: st.reviews.length,
          totalConnectors,
          availableConnectors,
          maxPower,
          isOpenNow: isWithinOperatingHours(st),
        };
      })
      .filter((st) => st.distanceKm <= maxRadius)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, maxLimit);

    return res.json({
      success: true,
      count: nearby.length,
      stations: nearby,
    });
  } catch (err) {
    next(err);
  }
};

export const getStationById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const station = await prisma.station.findUnique({
      where: { id },
      include: {
        connectors: true,
        admin: {
          select: { id: true, name: true, email: true },
        },
        reviews: {
          include: {
            user: { select: { id: true, name: true, avatar: true, carModel: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { sessions: true },
        },
      },
    });

    if (!station) {
      return res.status(404).json({
        success: false,
        message: 'Station not found.',
      });
    }

    const avgRating =
      station.reviews.length > 0
        ? Math.round(
            (station.reviews.reduce((acc, r) => acc + r.rating, 0) /
              station.reviews.length) *
              10
          ) / 10
        : 4.8;

    return res.json({
      success: true,
      station: {
        ...station,
        avgRating,
        isOpenNow: isWithinOperatingHours(station),
      },
    });
  } catch (err) {
    next(err);
  }
};


// ============================================================================
// Station management (S1-02) & operations / availability control (S2-02)
// ============================================================================

type Tx = Prisma.TransactionClient;

const badRequest = (res: Response, errors: FieldIssue[], message = 'Validation failed') =>
  res.status(400).json({ success: false, message: errors[0]?.message || message, errors });

/** Loads a station and checks the caller may manage it (assigned admin or SUPER_ADMIN). */
const loadManagedStation = async (req: AuthenticatedRequest, res: Response, action: string) => {
  const station = await prisma.station.findUnique({
    where: { id: req.params.id },
    include: { connectors: true },
  });
  if (!station) {
    res.status(404).json({ success: false, message: 'Station not found.' });
    return null;
  }
  if (req.user?.role !== 'SUPER_ADMIN' && station.adminId !== req.user?.id) {
    res.status(403).json({ success: false, message: `You can only ${action} stations assigned to you.` });
    return null;
  }
  return station;
};

const activeSessionCounts = async (db: Tx | typeof prisma, stationId: string) => {
  const grouped = await db.chargingSession.groupBy({
    by: ['connectorId'],
    where: { stationId, status: 'CHARGING' },
    _count: { _all: true },
  });
  return new Map(grouped.map((g) => [g.connectorId, g._count._all]));
};

/** Recomputes AVAILABLE/BUSY from plug availability (never overrides OFFLINE/MAINTENANCE). */
const refreshDerivedStatus = async (db: Tx, stationId: string) => {
  const st = await db.station.findUnique({ where: { id: stationId }, include: { connectors: true } });
  if (!st) return;
  const next = deriveAvailabilityStatus(st.status, st.connectors);
  if (next !== st.status) await db.station.update({ where: { id: stationId }, data: { status: next } });
};

const withConnectors = (db: Tx | typeof prisma, id: string) =>
  db.station.findUnique({ where: { id }, include: { connectors: true } });

const maintenanceFields = (status: string, existingSince: Date | null) =>
  status === 'MAINTENANCE'
    ? { status, maintenanceSince: existingSince ?? new Date() }
    : { status, maintenanceReason: null, maintenanceSince: null };

export const createStation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = createStationSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));
    const data = parsed.data;

    const issues = checkStationConsistency(data);
    if (issues.length) return badRequest(res, issues);

    const { connectors, operatingDays, ...fields } = data;

    const station = await prisma.station.create({
      data: {
        ...fields,
        imageUrl: fields.imageUrl || DEFAULT_STATION_IMAGE,
        operator: fields.operator || 'Voltix SuperCharge',
        operatingDays: operatingDays.join(','),
        ...(fields.status === 'MAINTENANCE' && { maintenanceSince: new Date() }),
        adminId: req.user?.id,
        connectors: {
          create: connectors.map((c) => {
            const status = c.status || 'AVAILABLE';
            return {
              type: c.type,
              powerKw: c.powerKw,
              pricePerKwh: c.pricePerKwh,
              totalCount: c.totalCount,
              availableCount: status === 'OUT_OF_SERVICE' ? 0 : c.availableCount ?? c.totalCount,
              status,
            };
          }),
        },
      },
      include: { connectors: true },
    });

    await recordActivity({
      actor: req.user,
      action: 'STATION_CREATED',
      entityType: 'STATION',
      entityId: station.id,
      details: `Created station "${station.name}" (${station.city})`,
    });

    return res.status(201).json({ success: true, message: 'Station created successfully!', station });
  } catch (err) {
    next(err);
  }
};

export const updateStation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = updateStationSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));

    const existing = await loadManagedStation(req, res, 'update');
    if (!existing) return;

    const { connectors: incoming, operatingDays, status, ...fields } = parsed.data;

    // Cross-field rules are checked against the merged (stored + patch) state.
    const issues = checkStationConsistency({
      is24Hours: fields.is24Hours ?? existing.is24Hours,
      openingTime: fields.openingTime ?? existing.openingTime,
      closingTime: fields.closingTime ?? existing.closingTime,
      powerCapacityKw: fields.powerCapacityKw ?? existing.powerCapacityKw,
      maxConcurrentSessions:
        fields.maxConcurrentSessions !== undefined ? fields.maxConcurrentSessions : existing.maxConcurrentSessions,
      connectors: incoming ?? existing.connectors,
    });
    if (issues.length) return badRequest(res, issues);

    if (incoming) {
      const knownIds = new Set(existing.connectors.map((c) => c.id));
      const foreign = incoming.find((c) => c.id && !knownIds.has(c.id));
      if (foreign) {
        return badRequest(res, [{ field: 'connectors', message: `Connector ${foreign.id} does not belong to this station.` }]);
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.station.update({
        where: { id: existing.id },
        data: {
          ...fields,
          ...(status !== undefined && maintenanceFields(status, existing.maintenanceSince)),
          ...(operatingDays && { operatingDays: operatingDays.join(',') }),
        },
      });

      if (incoming) {
        const active = await activeSessionCounts(tx, existing.id);
        const keepIds = new Set(incoming.filter((c) => c.id).map((c) => c.id as string));

        // Remove chargers that were dropped from the form (only if they have no history)
        for (const c of existing.connectors.filter((c) => !keepIds.has(c.id))) {
          const history = await tx.chargingSession.count({ where: { connectorId: c.id } });
          if (history > 0) {
            throw httpError(
              409,
              `Cannot remove the ${c.type} ${c.powerKw} kW charger: it has ${history} recorded session(s). Mark it out of service instead.`
            );
          }
          await tx.connector.delete({ where: { id: c.id } });
        }

        for (const c of incoming) {
          const cStatus = c.status || 'AVAILABLE';
          if (!c.id) {
            await tx.connector.create({
              data: {
                stationId: existing.id,
                type: c.type,
                powerKw: c.powerKw,
                pricePerKwh: c.pricePerKwh,
                totalCount: c.totalCount,
                availableCount: cStatus === 'OUT_OF_SERVICE' ? 0 : c.availableCount ?? c.totalCount,
                status: cStatus,
              },
            });
            continue;
          }

          const current = existing.connectors.find((x) => x.id === c.id)!;
          const inUse = active.get(c.id) || 0;
          if (c.totalCount < inUse) {
            throw httpError(409, `${c.type} has ${inUse} active session(s); total plugs cannot be reduced below that.`);
          }
          // Keep the number of occupied plugs constant when capacity changes.
          const occupied = current.status === 'OUT_OF_SERVICE' ? inUse : Math.max(0, current.totalCount - current.availableCount);
          let available = c.availableCount ?? Math.max(0, c.totalCount - occupied);
          if (cStatus === 'OUT_OF_SERVICE') available = 0;
          const overrideError = validateAvailabilityOverride({ totalCount: c.totalCount }, inUse, available);
          if (overrideError) throw httpError(409, overrideError);

          await tx.connector.update({
            where: { id: c.id },
            data: {
              type: c.type,
              powerKw: c.powerKw,
              pricePerKwh: c.pricePerKwh,
              totalCount: c.totalCount,
              availableCount: available,
              status: cStatus,
            },
          });
        }
        await refreshDerivedStatus(tx, existing.id);
      }

      return withConnectors(tx, existing.id);
    });

    await recordActivity({
      actor: req.user,
      action: 'STATION_UPDATED',
      entityType: 'STATION',
      entityId: existing.id,
      details: `Updated station "${updated?.name ?? existing.name}"`,
    });

    return res.json({ success: true, message: 'Station updated successfully', station: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteStation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await loadManagedStation(req, res, 'delete');
    if (!existing) return;

    const active = await prisma.chargingSession.count({ where: { stationId: existing.id, status: 'CHARGING' } });
    if (active > 0) {
      return res.status(409).json({
        success: false,
        message: `Station has ${active} active charging session(s). Put it in maintenance mode and wait for them to finish before deleting.`,
      });
    }

    await prisma.station.delete({ where: { id: existing.id } });
    await recordActivity({
      actor: req.user,
      action: 'STATION_DELETED',
      entityType: 'STATION',
      entityId: existing.id,
      details: `Deleted station "${existing.name}" (${existing.city})`,
    });
    return res.json({ success: true, message: 'Station deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const updateStationStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));
    const { status } = parsed.data;

    const existing = await loadManagedStation(req, res, 'update');
    if (!existing) return;

    const updated = await prisma.station.update({
      where: { id: existing.id },
      data: maintenanceFields(status, existing.maintenanceSince),
      include: { connectors: true },
    });

    await recordActivity({
      actor: req.user,
      action: 'STATION_STATUS_CHANGED',
      entityType: 'STATION',
      entityId: existing.id,
      details: `Changed "${existing.name}" status to ${status}`,
    });

    return res.json({ success: true, message: `Station status changed to ${status}`, station: updated });
  } catch (err) {
    next(err);
  }
};

/** PATCH /stations/:id/maintenance — Active / Out of Service toggle. */
export const setMaintenanceMode = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = maintenanceSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));
    const { enabled, reason } = parsed.data;

    const existing = await loadManagedStation(req, res, 'update');
    if (!existing) return;

    const activeSessions = await prisma.chargingSession.count({
      where: { stationId: existing.id, status: 'CHARGING' },
    });

    const updated = await prisma.$transaction(async (tx) => {
      if (enabled) {
        await tx.station.update({
          where: { id: existing.id },
          data: {
            status: 'MAINTENANCE',
            maintenanceReason: reason || existing.maintenanceReason || 'Scheduled maintenance',
            maintenanceSince:
              existing.status === 'MAINTENANCE' && existing.maintenanceSince ? existing.maintenanceSince : new Date(),
          },
        });
      } else {
        // Back in service: AVAILABLE/BUSY follows plug availability.
        await tx.station.update({
          where: { id: existing.id },
          data: { status: 'AVAILABLE', maintenanceReason: null, maintenanceSince: null },
        });
        await refreshDerivedStatus(tx, existing.id);
      }
      return withConnectors(tx, existing.id);
    });

    await recordActivity({
      actor: req.user,
      action: enabled ? 'STATION_MAINTENANCE_ON' : 'STATION_MAINTENANCE_OFF',
      entityType: 'STATION',
      entityId: existing.id,
      details: enabled
        ? `Put "${existing.name}" in maintenance (${reason || 'Scheduled maintenance'})`
        : `Returned "${existing.name}" to service`,
    });

    return res.json({
      success: true,
      message: enabled
        ? `Station is now out of service.${
            activeSessions ? ` ${activeSessions} active session(s) may finish; no new sessions will start.` : ''
          }`
        : 'Station is back in service.',
      activeSessions,
      station: updated,
    });
  } catch (err) {
    next(err);
  }
};

/** PUT /stations/:id/operations — operating schedule & session thresholds. */
export const updateStationOperations = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = operationsSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));

    const existing = await loadManagedStation(req, res, 'configure');
    if (!existing) return;

    const { operatingDays, ...fields } = parsed.data;
    const issues = checkStationConsistency({
      is24Hours: fields.is24Hours ?? existing.is24Hours,
      openingTime: fields.openingTime ?? existing.openingTime,
      closingTime: fields.closingTime ?? existing.closingTime,
      maxConcurrentSessions:
        fields.maxConcurrentSessions !== undefined ? fields.maxConcurrentSessions : existing.maxConcurrentSessions,
      connectors: existing.connectors,
    });
    if (issues.length) return badRequest(res, issues);

    const station = await prisma.station.update({
      where: { id: existing.id },
      data: { ...fields, ...(operatingDays && { operatingDays: operatingDays.join(',') }) },
      include: { connectors: true },
    });

    await recordActivity({
      actor: req.user,
      action: 'STATION_OPERATIONS_UPDATED',
      entityType: 'STATION',
      entityId: existing.id,
      details: `Updated schedule/limits for "${existing.name}"`,
    });

    return res.json({
      success: true,
      message: 'Operating schedule and session limits saved.',
      station: { ...station, isOpenNow: isWithinOperatingHours(station) },
    });
  } catch (err) {
    next(err);
  }
};

/** PATCH /stations/:id/connectors/:connectorId/availability — manual availability override. */
export const overrideConnectorAvailability = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = connectorAvailabilitySchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));

    const existing = await loadManagedStation(req, res, 'update');
    if (!existing) return;

    const connector = existing.connectors.find((c) => c.id === req.params.connectorId);
    if (!connector) return res.status(404).json({ success: false, message: 'Connector not found on this station.' });

    const inUse = (await activeSessionCounts(prisma, existing.id)).get(connector.id) || 0;
    const status = parsed.data.status ?? connector.status;

    let availableCount: number;
    if (status === 'OUT_OF_SERVICE') {
      availableCount = 0;
    } else if (parsed.data.availableCount !== undefined) {
      availableCount = parsed.data.availableCount;
    } else if (connector.status === 'OUT_OF_SERVICE') {
      availableCount = connector.totalCount - inUse; // back in service: every idle plug is free
    } else {
      availableCount = connector.availableCount;
    }

    const overrideError = validateAvailabilityOverride(connector, inUse, availableCount);
    if (overrideError) return res.status(409).json({ success: false, message: overrideError });

    const station = await prisma.$transaction(async (tx) => {
      await tx.connector.update({ where: { id: connector.id }, data: { status, availableCount } });
      await refreshDerivedStatus(tx, existing.id);
      return withConnectors(tx, existing.id);
    });

    await recordActivity({
      actor: req.user,
      action: 'CONNECTOR_OVERRIDE',
      entityType: 'CONNECTOR',
      entityId: connector.id,
      details: `Set ${connector.type} on "${existing.name}" to ${status} (${availableCount}/${connector.totalCount} free)`,
    });

    return res.json({
      success: true,
      message:
        status === 'OUT_OF_SERVICE'
          ? `${connector.type} charger marked out of service.`
          : `${connector.type} availability set to ${availableCount}/${connector.totalCount}.`,
      station,
    });
  } catch (err) {
    next(err);
  }
};

/** PUT /stations/:id/pricing — per-kWh tariff management. */
export const updateStationPricing = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = pricingSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, formatZodError(parsed.error));

    const existing = await loadManagedStation(req, res, 'change pricing for');
    if (!existing) return;

    const { flatPricePerKwh, connectors = [] } = parsed.data;
    const knownIds = new Set(existing.connectors.map((c) => c.id));
    const foreign = connectors.find((c) => !knownIds.has(c.id));
    if (foreign) {
      return badRequest(res, [{ field: 'connectors', message: `Connector ${foreign.id} does not belong to this station.` }]);
    }

    const overrides = new Map(connectors.map((c) => [c.id, c.pricePerKwh]));

    const station = await prisma.$transaction(async (tx) => {
      for (const c of existing.connectors) {
        const price = overrides.get(c.id) ?? flatPricePerKwh;
        if (price !== undefined && price !== c.pricePerKwh) {
          await tx.connector.update({ where: { id: c.id }, data: { pricePerKwh: price } });
        }
      }
      return withConnectors(tx, existing.id);
    });

    await recordActivity({
      actor: req.user,
      action: 'STATION_PRICING_UPDATED',
      entityType: 'STATION',
      entityId: existing.id,
      details: `Updated tariff pricing for "${existing.name}"`,
    });

    return res.json({
      success: true,
      message: 'Tariffs updated. New prices apply to sessions started from now on.',
      station,
    });
  } catch (err) {
    next(err);
  }
};
