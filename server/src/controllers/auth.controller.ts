import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { AuthenticatedRequest } from '../types';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, carModel, carBatteryKwh, carRangeKm, carConnector } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'USER',
        carModel: carModel || 'Tesla Model 3 Long Range',
        carBatteryKwh: carBatteryKwh ? parseFloat(carBatteryKwh) : 75.0,
        carRangeKm: carRangeKm ? parseFloat(carRangeKm) : 480.0,
        carConnector: carConnector || 'CCS2',
      },
    });

    const token = generateToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or account deactivated.',
      });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    return res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const demoLogin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role } = req.params; // 'superadmin' | 'admin' | 'user'

    let targetRole = 'USER';
    if (role === 'superadmin') targetRole = 'SUPER_ADMIN';
    else if (role === 'admin') targetRole = 'ADMIN';

    const user = await prisma.user.findFirst({
      where: { role: targetRole },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `No demo account found for role ${targetRole}. Please run seed first.`,
      });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    return res.json({
      success: true,
      message: `Signed in as Demo ${user.role}!`,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        favorites: {
          include: {
            station: {
              include: { connectors: true },
            },
          },
        },
        sessions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { station: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Calculate aggregated carbon and energy metrics
    const allSessions = await prisma.chargingSession.findMany({
      where: { userId: user.id, status: 'COMPLETED' },
    });

    const totalKwh = allSessions.reduce((sum, s) => sum + s.kwhDelivered, 0);
    const totalCost = allSessions.reduce((sum, s) => sum + s.cost, 0);
    const totalCo2Saved = allSessions.reduce((sum, s) => sum + s.co2SavedKg, 0);

    return res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        carModel: user.carModel,
        carBatteryKwh: user.carBatteryKwh,
        carRangeKm: user.carRangeKm,
        carConnector: user.carConnector,
        createdAt: user.createdAt,
      },
      stats: {
        totalSessions: allSessions.length,
        totalKwhCharged: Math.round(totalKwh * 10) / 10,
        totalCost: Math.round(totalCost * 100) / 100,
        totalCo2SavedKg: Math.round(totalCo2Saved * 10) / 10,
        treesEquivalent: Math.round((totalCo2Saved / 21) * 10) / 10,
      },
      recentSessions: user.sessions,
      favorites: user.favorites.map((f) => f.station),
    });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { name, carModel, carBatteryKwh, carRangeKm, carConnector } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(carModel !== undefined && { carModel }),
        ...(carBatteryKwh !== undefined && { carBatteryKwh: parseFloat(carBatteryKwh) }),
        ...(carRangeKm !== undefined && { carRangeKm: parseFloat(carRangeKm) }),
        ...(carConnector !== undefined && { carConnector }),
      },
    });

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        carModel: updated.carModel,
        carBatteryKwh: updated.carBatteryKwh,
        carRangeKm: updated.carRangeKm,
        carConnector: updated.carConnector,
      },
    });
  } catch (err) {
    next(err);
  }
};
