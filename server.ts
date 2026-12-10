import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  type AuthUser,
  type CartMutationInput,
  type OrderedItemInput,
  type ServerOrderRecord,
  addUserCartItem,
  authenticateUser,
  clearUserCart,
  createUserAccount,
  getUserCart,
  getUserOrders,
  mergeGuestCartIntoUser,
  recordUserOrderAndDeductCart,
  removeUserCartItem,
  revokeSessionToken,
  switchUserCartItemSize,
  updateUserCartItemQuantity,
  verifySessionToken,
} from './server/store.ts';

const SESSION_COOKIE_NAME = 'aura_session';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
  authMethod?: 'bearer' | 'cookie';
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.secure;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function extractAuth(req: Request): { token: string; method: 'bearer' | 'cookie' } | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) {
      return { token: bearer, method: 'bearer' };
    }
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, method: 'cookie' };
  }
  return null;
}

function verifyCookieMutationOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const customHeader = req.headers['x-requested-with'];
  if (!customHeader) {
    return false;
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.length > 0) {
    const expectedHostRaw = req.headers['x-forwarded-host'] || req.headers.host;
    const expectedHost = Array.isArray(expectedHostRaw)
      ? expectedHostRaw[0]
      : expectedHostRaw;
    if (!expectedHost) return false;
    try {
      const originHost = new URL(origin).host;
      if (originHost !== expectedHost) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const extracted = extractAuth(req);
  if (!extracted) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  if (extracted.method === 'cookie' && !verifyCookieMutationOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin request rejected.' });
    return;
  }

  const user = verifySessionToken(extracted.token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }

  // Reject any attempt to supply a different userId via query or body
  const queryUserId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
  const bodyUserId =
    req.body && typeof req.body === 'object' && typeof (req.body as Record<string, unknown>).userId === 'string'
      ? ((req.body as Record<string, unknown>).userId as string)
      : undefined;

  if ((queryUserId && queryUserId !== user.id) || (bodyUserId && bodyUserId !== user.id)) {
    res.status(403).json({ error: 'Forbidden: cannot access another customer account.' });
    return;
  }

  req.authUser = user;
  req.authToken = extracted.token;
  req.authMethod = extracted.method;
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  /* --------------------------- Auth Routes --------------------------- */

  app.post('/api/auth/register', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Passcode must be between 6 and 128 characters.' });
      return;
    }

    try {
      const { user, token } = createUserAccount(name, email, password);
      setSessionCookie(req, res, token);
      res.status(201).json({ user, token });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }
      res.status(500).json({ error: 'Could not create account.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and passcode are required.' });
      return;
    }

    const authenticated = authenticateUser(email, password);
    if (!authenticated) {
      res.status(401).json({ error: 'Invalid email address or passcode.' });
      return;
    }

    setSessionCookie(req, res, authenticated.token);
    res.json({ user: authenticated.user, token: authenticated.token });
  });

  app.post('/api/auth/logout', (req, res) => {
    const extracted = extractAuth(req);
    if (extracted) {
      revokeSessionToken(extracted.token);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const extracted = extractAuth(req);
    if (!extracted) {
      res.json({ user: null });
      return;
    }
    const user = verifySessionToken(extracted.token);
    if (!user) {
      clearSessionCookie(req, res);
      res.json({ user: null });
      return;
    }
    res.json({ user, token: extracted.token });
  });

  /* --------------------------- Private Cart Routes --------------------------- */

  app.get('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const items = getUserCart(user.id);
    res.json({ items });
  });

  app.post('/api/cart/items', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const mutation: CartMutationInput = {
      type: body.type === 'discovery-trio' ? 'discovery-trio' : 'fragrance',
      fragranceId: typeof body.fragranceId === 'string' ? body.fragranceId : undefined,
      sizeMl: body.sizeMl === 100 ? 100 : 50,
      engraving: typeof body.engraving === 'string' ? body.engraving : undefined,
      discoverySelection: Array.isArray(body.discoverySelection)
        ? body.discoverySelection.filter((s): s is string => typeof s === 'string')
        : undefined,
      quantity: typeof body.quantity === 'number' ? body.quantity : 1,
    };

    const items = addUserCartItem(user.id, mutation);
    if (!items) {
      res.status(400).json({ error: 'Invalid fragrance or cart item payload.' });
      return;
    }
    res.json({ items });
  });

  app.patch('/api/cart/items/:key', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const itemKey = String(req.params.key || '');
    const body = (req.body ?? {}) as Record<string, unknown>;

    if (body.sizeMl === 50 || body.sizeMl === 100) {
      const result = switchUserCartItemSize(user.id, itemKey, body.sizeMl);
      if (!result.found) {
        res.status(404).json({ error: 'Cart item not found in your shopping bag.' });
        return;
      }
      res.json({ items: result.items });
      return;
    }

    if (typeof body.quantity !== 'number') {
      res.status(400).json({ error: 'Quantity or sizeMl update is required.' });
      return;
    }

    const result = updateUserCartItemQuantity(user.id, itemKey, body.quantity);
    if (!result.found) {
      res.status(404).json({ error: 'Cart item not found in your shopping bag.' });
      return;
    }
    res.json({ items: result.items });
  });

  app.delete('/api/cart/items/:key', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const itemKey = String(req.params.key || '');
    const result = removeUserCartItem(user.id, itemKey);
    if (!result.removed) {
      res.status(404).json({ error: 'Cart item not found in your shopping bag.' });
      return;
    }
    res.json({ items: result.items });
  });

  app.delete('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const items = clearUserCart(user.id);
    res.json({ items });
  });

  app.post('/api/cart/merge', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const mapped: CartMutationInput[] = rawItems.map((entry) => {
      const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      return {
        type: obj.type === 'discovery-trio' ? 'discovery-trio' : 'fragrance',
        fragranceId: typeof obj.fragranceId === 'string' ? obj.fragranceId : undefined,
        sizeMl: obj.sizeMl === 100 ? 100 : 50,
        engraving: typeof obj.engraving === 'string' ? obj.engraving : undefined,
        discoverySelection: Array.isArray(obj.discoverySelection)
          ? obj.discoverySelection.filter((s): s is string => typeof s === 'string')
          : undefined,
        quantity: typeof obj.quantity === 'number' ? obj.quantity : 1,
      };
    });

    const items = mergeGuestCartIntoUser(user.id, mapped);
    res.json({ items });
  });

  /* --------------------------- Private Orders Routes --------------------------- */

  app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const orders = getUserOrders(user.id);
    res.json({ orders });
  });

  app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawOrder = (body.order && typeof body.order === 'object' ? body.order : {}) as Record<
      string,
      unknown
    >;

    if (typeof rawOrder.orderNumber !== 'string' || !rawOrder.orderNumber.trim()) {
      res.status(400).json({ error: 'Valid orderNumber is required.' });
      return;
    }

    const order: ServerOrderRecord = {
      orderNumber: rawOrder.orderNumber.trim(),
      date:
        typeof rawOrder.date === 'string' && rawOrder.date.trim()
          ? rawOrder.date.trim()
          : new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
      customerName:
        typeof rawOrder.customerName === 'string' && rawOrder.customerName.trim()
          ? rawOrder.customerName.trim()
          : user.name,
      city: typeof rawOrder.city === 'string' ? rawOrder.city.trim() : '',
      totalUsd: Number(rawOrder.totalUsd) || 0,
      status:
        typeof rawOrder.status === 'string' && rawOrder.status.trim()
          ? rawOrder.status.trim()
          : 'Submitted via WhatsApp Concierge',
      itemsSummary:
        typeof rawOrder.itemsSummary === 'string' ? rawOrder.itemsSummary.trim() : '',
    };

    const orderedItems: OrderedItemInput[] | undefined = Array.isArray(body.orderedItems)
      ? body.orderedItems
          .map((e) => {
            const o = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
            return typeof o.key === 'string'
              ? { key: o.key, quantity: Math.max(1, Number(o.quantity) || 1) }
              : null;
          })
          .filter((x): x is OrderedItemInput => x !== null)
      : undefined;

    const result = recordUserOrderAndDeductCart(user.id, order, orderedItems);
    res.json({
      order: result.order,
      items: result.items,
      orders: getUserOrders(user.id),
    });
  });

  /* --------------------------- Frontend Serving --------------------------- */

  if (!IS_PRODUCTION) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distAssetsDir = path.join(distDir, 'assets');
    if (fs.existsSync(distAssetsDir)) {
      app.use(
        '/assets',
        express.static(distAssetsDir, {
          maxAge: '1y',
          immutable: true,
        })
      );
    }
    app.use(
      express.static(distDir, {
        index: false,
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AURA NOIR server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AURA NOIR server:', err);
  process.exit(1);
});
