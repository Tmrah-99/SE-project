import jwt, { SignOptions } from 'jsonwebtoken';
import { AuthUser } from '../types';

const DEFAULT_DEV_SECRET = 'solis_local_dev_jwt_secret_change_in_production';
const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_DEV_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24)) {
  console.warn(
    '⚠️  [Solis Security] Set a strong random JWT_SECRET (24+ chars) in your production environment!'
  );
}

export const generateToken = (user: AuthUser, expiresInMinutes?: number): string => {
  const options: SignOptions = {
    expiresIn: expiresInMinutes ? `${expiresInMinutes}m` : (JWT_EXPIRES_IN as any),
  };

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    JWT_SECRET,
    options
  );
};

export const verifyToken = (token: string): AuthUser => {
  return jwt.verify(token, JWT_SECRET) as AuthUser;
};
