import type { User } from '@prisma/client';
import type { Request } from 'express';

export type RequestUser = Pick<User, 'id' | 'name' | 'email' | 'role' | 'createdAt'>;
export interface AuthenticatedRequest extends Request {
  user?: RequestUser;
}

export const COOKIE_NAME = 'mysouk_session';
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
