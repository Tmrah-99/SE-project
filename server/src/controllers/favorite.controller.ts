import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';

export const toggleFavorite = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { stationId } = req.params;

    const existing = await prisma.favorite.findUnique({
      where: {
        userId_stationId: {
          userId: req.user.id,
          stationId,
        },
      },
    });

    if (existing) {
      await prisma.favorite.delete({
        where: {
          userId_stationId: {
            userId: req.user.id,
            stationId,
          },
        },
      });

      return res.json({
        success: true,
        isFavorite: false,
        message: 'Station removed from favorites',
      });
    } else {
      await prisma.favorite.create({
        data: {
          userId: req.user.id,
          stationId,
        },
      });

      return res.json({
        success: true,
        isFavorite: true,
        message: 'Station saved to favorites!',
      });
    }
  } catch (err) {
    next(err);
  }
};

export const getUserFavorites = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      include: {
        station: {
          include: {
            connectors: true,
            reviews: { select: { rating: true } },
          },
        },
      },
    });

    const stations = favorites.map((f) => ({
      ...f.station,
      isFavorite: true,
    }));

    return res.json({
      success: true,
      count: stations.length,
      stations,
    });
  } catch (err) {
    next(err);
  }
};
