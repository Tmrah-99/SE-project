import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { calculateDistanceKm } from '../utils/geo';
import { AuthenticatedRequest } from '../types';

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

    if (connectorType) {
      where.connectors = {
        some: {
          type: String(connectorType),
        },
      };
    }

    if (minPower) {
      where.connectors = {
        some: {
          powerKw: { gte: parseFloat(String(minPower)) },
        },
      };
    }

    const stations = await prisma.station.findMany({
      where,
      include: {
        connectors: true,
        reviews: {
          select: { rating: true },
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
      },
    });
  } catch (err) {
    next(err);
  }
};

export const createStation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const {
      name,
      description,
      address,
      city,
      country = 'Saudi Arabia',
      lat,
      lng,
      imageUrl,
      status = 'AVAILABLE',
      operator = 'Voltix SuperCharge',
      is24Hours = true,
      parkingFee = 'Free with charging',
      amenities = 'Cafe, WiFi, Restroom',
      connectors = [],
    } = req.body;

    if (!name || !address || !city || lat === undefined || lng === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, address, city, lat, and lng are required.',
      });
    }

    const station = await prisma.station.create({
      data: {
        name,
        description,
        address,
        city,
        country,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        imageUrl:
          imageUrl ||
          'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80',
        status,
        operator,
        is24Hours: Boolean(is24Hours),
        parkingFee,
        amenities,
        adminId: req.user?.id,
        connectors: {
          create: connectors.map((c: any) => ({
            type: c.type || 'CCS2',
            powerKw: parseFloat(c.powerKw || '150'),
            pricePerKwh: parseFloat(c.pricePerKwh || '0.28'),
            totalCount: parseInt(c.totalCount || '4', 10),
            availableCount: parseInt(c.availableCount || c.totalCount || '4', 10),
            status: c.status || 'AVAILABLE',
          })),
        },
      },
      include: {
        connectors: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Station created successfully!',
      station,
    });
  } catch (err) {
    next(err);
  }
};

export const updateStation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      address,
      city,
      lat,
      lng,
      imageUrl,
      status,
      operator,
      is24Hours,
      parkingFee,
      amenities,
    } = req.body;

    const existing = await prisma.station.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Station not found.' });
    }

    // Role check: Only assigned admin or SUPER_ADMIN can edit
    if (req.user?.role !== 'SUPER_ADMIN' && existing.adminId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only update stations assigned to you.',
      });
    }

    const updated = await prisma.station.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(address && { address }),
        ...(city && { city }),
        ...(lat !== undefined && { lat: parseFloat(lat) }),
        ...(lng !== undefined && { lng: parseFloat(lng) }),
        ...(imageUrl && { imageUrl }),
        ...(status && { status }),
        ...(operator && { operator }),
        ...(is24Hours !== undefined && { is24Hours: Boolean(is24Hours) }),
        ...(parkingFee && { parkingFee }),
        ...(amenities && { amenities }),
      },
      include: { connectors: true },
    });

    return res.json({
      success: true,
      message: 'Station updated successfully',
      station: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteStation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const existing = await prisma.station.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Station not found.' });
    }

    if (req.user?.role !== 'SUPER_ADMIN' && existing.adminId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete stations assigned to you.',
      });
    }

    await prisma.station.delete({ where: { id } });

    return res.json({
      success: true,
      message: 'Station deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

export const updateStationStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['AVAILABLE', 'BUSY', 'OFFLINE', 'MAINTENANCE'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be AVAILABLE, BUSY, OFFLINE, or MAINTENANCE',
      });
    }

    const updated = await prisma.station.update({
      where: { id },
      data: { status },
      include: { connectors: true },
    });

    return res.json({
      success: true,
      message: `Station status changed to ${status}`,
      station: updated,
    });
  } catch (err) {
    next(err);
  }
};
