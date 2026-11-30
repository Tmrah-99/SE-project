import jwt, { SignOptions } from 'jsonwebtoken';
import { AuthUser } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'voltix_ultra_secure_jwt_token_secret_key_2026_super_charged';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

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
