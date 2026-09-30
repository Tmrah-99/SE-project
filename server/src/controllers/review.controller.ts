import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../types';

export const addReview = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { stationId } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5 stars.',
      });
    }

    const review = await prisma.review.create({
      data: {
        userId: req.user.id,
        stationId,
        rating: parseInt(String(rating), 10),
        comment,
      },
      include: {
        user: { select: { id: true, name: true, avatar: true, carModel: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Review posted successfully!',
      review,
    });
  } catch (err) {
    next(err);
  }
};

export const replyToReview = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { reviewId } = req.params;
    const { reply } = req.body;

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: { station: true },
    });

    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });

    // Station manager or Super Admin only
    if (req.user.role !== 'SUPER_ADMIN' && review.station.adminId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: not station manager.' });
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { reply },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    return res.json({
      success: true,
      message: 'Manager reply submitted',
      review: updated,
    });
  } catch (err) {
    next(err);
  }
};
