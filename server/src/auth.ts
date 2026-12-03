import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from './models.js';

export interface AuthIdentity {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthIdentity;
    }
  }
}

export function createToken(identity: AuthIdentity): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured.');
  return jwt.sign({ role: identity.role }, secret, { subject: identity.id, expiresIn: '7d' });
}

export function requireAuth(request: Request, response: Response, next: NextFunction) {
  const authorization = request.header('authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) {
    response.status(401).json({ error: 'Sign in to continue.' });
    return;
  }

  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string' || (payload.role !== 'client' && payload.role !== 'lawyer')) {
      response.status(401).json({ error: 'Your session is invalid. Sign in again.' });
      return;
    }
    request.auth = { id: payload.sub, role: payload.role };
    next();
  } catch {
    response.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
}
