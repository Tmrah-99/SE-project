import jwt, { SignOptions } from 'jsonwebtoken';
import { AuthUser } from '../types';

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Resolve JWT_SECRET strictly from the environment — never fall back to a hardcoded string.
 * Refuses to run if missing (or shorter than 32 chars in production).
 */
export const assertJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET?.trim();
  const minLength = process.env.NODE_ENV === 'production' ? 32 : 16;

  if (!secret || secret.length < minLength) {
    throw new Error(
      `FATAL: JWT_SECRET environment variable must be set and at least ${minLength} characters long.`
    );
  }
  return secret;
};

export const generateToken = (user: AuthUser, expiresInMinutes?: number): string => {
  const secret = assertJwtSecret();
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
    secret,
    options
  );
};

export const verifyToken = (token: string): AuthUser => {
  const secret = assertJwtSecret();
  return jwt.verify(token, secret) as AuthUser;
};
