import type { Request, Response } from 'express';
import { createApiApp } from '../server/app.ts';

const apiApp = createApiApp();

/**
 * Vercel serverless entrypoint for all /api/* routes.
 * Reuses the exact shared Express application from server/app.ts so there are no duplicate routes.
 */
export default function handler(req: Request, res: Response) {
  if (typeof req.url === 'string' && !req.url.startsWith('/api')) {
    req.url = req.url.startsWith('/') ? `/api${req.url}` : `/api/${req.url}`;
  }
  return apiApp(req, res);
}
