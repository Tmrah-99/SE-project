import { prisma } from '../src/config/prisma';
import { generateToken } from '../src/utils/jwt';
import { UserRole } from '../src/types';

export { prisma };

export const resetDb = async () => {
  await prisma.activityLog.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.systemSettings.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.chargingSession.deleteMany();
  await prisma.connector.deleteMany();
  await prisma.station.deleteMany();
  await prisma.user.deleteMany();
};

export const createUser = async (role: UserRole, email: string) => {
  const user = await prisma.user.create({
    data: { name: `${role} ${email}`, email, password: 'not-used-in-tests', role },
  });
  return { user, token: `Bearer ${generateToken({ id: user.id, email, name: user.name, role })}` };
};

export const validStationBody = (overrides: Record<string, unknown> = {}) => ({
  name: 'Test HyperHub Olaya',
  address: 'Olaya Street, Gate 2',
  city: 'Riyadh',
  lat: 24.71,
  lng: 46.67,
  powerCapacityKw: 1200,
  contactPhone: '+966 55 123 4567',
  contactEmail: 'ops@voltix.io',
  connectors: [
    { type: 'CCS2', powerKw: 350, pricePerKwh: 0.32, totalCount: 4 },
    { type: 'TYPE_2', powerKw: 22, pricePerKwh: 0.18, totalCount: 2 },
  ],
  ...overrides,
});
