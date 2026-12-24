import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  type AuthUser,
  type CartMutationInput,
  type OrderedItemInput,
  type ProductUpsertInput,
  type ServerOrderRecord,
  addUserCartItem,
  authenticateAdmin,
  authenticateUser,
  clearUserCart,
  createCategory,
  createProduct,
  createReview,
  createUserAccount,
  deleteCategory,
  deleteCustomerAdmin,
  deleteOrderAdmin,
  deleteProduct,
  deleteReview,
  getAdminAuthStatus,
  getAdminDashboardMetrics,
  getSiteContent,
  getUserCart,
  getUserOrders,
  listAllOrdersAdmin,
  listCategories,
  listCustomersAdmin,
  listProducts,
  listReviews,
  mergeGuestCartIntoUser,
  recordUserOrderAndDeductCart,
  removeUserCartItem,
  revokeAdminSessionToken,
  revokeSessionToken,
  setupInitialAdmin,
  switchUserCartItemSize,
  updateCategory,
  updateCustomerAdmin,
  updateOrderAdmin,
  updateProduct,
  updateReview,
  updateSiteContentSection,
  updateUserCartItemQuantity,
  verifyAdminSessionToken,
  verifySessionToken,
} from './server/store.ts';

// Load server-only env files (.env.local takes priority over .env, never overrides injected secrets)
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SESSION_COOKIE_NAME = 'aura_session';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const ADMIN_COOKIE_NAME = 'aura_admin_session';
const ADMIN_MAX_AGE_SECONDS = 24 * 60 * 60;
const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Lightweight in-memory rate limiter for admin authentication endpoints
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 12;
const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkAdminLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    adminLoginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clearAdminLoginRateLimit(ip: string): void {
  adminLoginAttempts.delete(ip);
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
  authMethod?: 'bearer' | 'cookie';
}

interface AdminRequest extends Request {
  adminEmail?: string;
  adminToken?: string;
  adminMethod?: 'header' | 'cookie';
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

function setNamedCookie(
  req: Request,
  res: Response,
  name: string,
  value: string,
  maxAgeSeconds: number
): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.append('Set-Cookie', attrs.join('; '));
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  setNamedCookie(req, res, SESSION_COOKIE_NAME, token, SESSION_MAX_AGE_SECONDS);
}

function clearSessionCookie(req: Request, res: Response): void {
  setNamedCookie(req, res, SESSION_COOKIE_NAME, '', 0);
}

function setAdminCookie(req: Request, res: Response, token: string): void {
  setNamedCookie(req, res, ADMIN_COOKIE_NAME, token, ADMIN_MAX_AGE_SECONDS);
}

function clearAdminCookie(req: Request, res: Response): void {
  setNamedCookie(req, res, ADMIN_COOKIE_NAME, '', 0);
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

function extractAdminAuth(req: Request): { token: string; method: 'header' | 'cookie' } | null {
  const adminHeader = req.headers['x-admin-token'];
  if (typeof adminHeader === 'string' && adminHeader.trim().length > 0) {
    return { token: adminHeader.trim(), method: 'header' };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[ADMIN_COOKIE_NAME];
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
    req.body &&
    typeof req.body === 'object' &&
    typeof (req.body as Record<string, unknown>).userId === 'string'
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

function requireAdmin(req: AdminRequest, res: Response, next: NextFunction): void {
  const extracted = extractAdminAuth(req);
  if (!extracted) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }

  if (extracted.method === 'cookie' && !verifyCookieMutationOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin admin request rejected.' });
    return;
  }

  const admin = verifyAdminSessionToken(extracted.token);
  if (!admin) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }

  req.adminEmail = admin.email;
  req.adminToken = extracted.token;
  req.adminMethod = extracted.method;
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseProductInput(body: Record<string, unknown>): ProductUpsertInput {
  const notesRaw =
    body.notes && typeof body.notes === 'object' && !Array.isArray(body.notes)
      ? (body.notes as Record<string, unknown>)
      : undefined;

  const parseStringArray = (val: unknown): string[] => {
    if (Array.isArray(val)) {
      return val
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (typeof val === 'string') {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  return {
    id: typeof body.id === 'string' ? body.id : undefined,
    name: typeof body.name === 'string' ? body.name : '',
    subtitle: typeof body.subtitle === 'string' ? body.subtitle : undefined,
    family: typeof body.family === 'string' ? body.family : 'Woody',
    concentration:
      typeof body.concentration === 'string' ? body.concentration : 'Extrait de Parfum',
    concentrationPct:
      body.concentrationPct !== undefined ? Number(body.concentrationPct) : undefined,
    characters: body.characters !== undefined ? parseStringArray(body.characters) : undefined,
    sillage: typeof body.sillage === 'string' ? body.sillage : undefined,
    price50Usd: Number(body.price50Usd),
    price100Usd: Number(body.price100Usd),
    stock: body.stock !== undefined ? Number(body.stock) : undefined,
    accords: body.accords !== undefined ? parseStringArray(body.accords) : undefined,
    notes: notesRaw
      ? {
          top: parseStringArray(notesRaw.top),
          heart: parseStringArray(notesRaw.heart),
          base: parseStringArray(notesRaw.base),
        }
      : undefined,
    year: body.year !== undefined ? Number(body.year) : undefined,
    macerationDays: body.macerationDays !== undefined ? Number(body.macerationDays) : undefined,
    batchCode: typeof body.batchCode === 'string' ? body.batchCode : undefined,
    perfumerNote: typeof body.perfumerNote === 'string' ? body.perfumerNote : undefined,
    image: typeof body.image === 'string' ? body.image : undefined,
    isNewAcquisition:
      typeof body.isNewAcquisition === 'boolean' ? body.isNewAcquisition : undefined,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  /* --------------------------- Public Storefront API --------------------------- */

  app.get('/api/storefront', (_req, res) => {
    res.json({
      products: listProducts(false),
      categories: listCategories(),
      reviews: listReviews(false),
      content: getSiteContent(),
    });
  });

  app.post('/api/reviews', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const fragranceId = typeof body.fragranceId === 'string' ? body.fragranceId.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const rating = Number(body.rating);

    if (!authorName || !comment || !fragranceId) {
      res.status(400).json({ error: 'Name, fragrance, and review comment are required.' });
      return;
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }

    const review = createReview({
      authorName,
      fragranceId,
      rating,
      comment,
      isApproved: true,
    });
    res.status(201).json({ review });
  });

  /* --------------------------- Customer Auth Routes --------------------------- */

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
        res
          .status(409)
          .json({ error: 'An account with this email already exists. Please sign in.' });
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

    try {
      const authenticated = authenticateUser(email, password);
      if (!authenticated) {
        res.status(401).json({ error: 'Invalid email address or passcode.' });
        return;
      }
      setSessionCookie(req, res, authenticated.token);
      res.json({ user: authenticated.user, token: authenticated.token });
    } catch (err) {
      if (err instanceof Error && err.message === 'ACCOUNT_DISABLED') {
        res
          .status(403)
          .json({ error: 'This account has been suspended. Please contact Client Concierge.' });
        return;
      }
      res.status(500).json({ error: 'Unable to sign in.' });
    }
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
    res.json({ items: getUserCart(user.id) });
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
    res.json({ items: clearUserCart(user.id) });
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

    res.json({ items: mergeGuestCartIntoUser(user.id, mapped) });
  });

  /* --------------------------- Private Orders Routes --------------------------- */

  app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ orders: getUserOrders(req.authUser!.id) });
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
      customerEmail:
        typeof rawOrder.customerEmail === 'string' && rawOrder.customerEmail.trim()
          ? rawOrder.customerEmail.trim()
          : user.email,
      customerPhone:
        typeof rawOrder.customerPhone === 'string' ? rawOrder.customerPhone.trim() : '',
      address: typeof rawOrder.address === 'string' ? rawOrder.address.trim() : '',
      postalCode: typeof rawOrder.postalCode === 'string' ? rawOrder.postalCode.trim() : '',
      notes: typeof rawOrder.notes === 'string' ? rawOrder.notes.trim() : '',
      city: typeof rawOrder.city === 'string' ? rawOrder.city.trim() : '',
      totalUsd: Number(rawOrder.totalUsd) || 0,
      status:
        typeof rawOrder.status === 'string' && rawOrder.status.trim()
          ? rawOrder.status.trim()
          : 'Submitted via WhatsApp Concierge',
      paymentStatus: 'Pending',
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

  /* --------------------------- Admin Auth Routes --------------------------- */

  app.get('/api/admin/auth/me', (req, res) => {
    const status = getAdminAuthStatus();
    const extracted = extractAdminAuth(req);
    if (!extracted) {
      res.json({
        authenticated: false,
        admin: null,
        envConfigured: status.envConfigured,
        setupRequired: status.setupRequired,
      });
      return;
    }

    const admin = verifyAdminSessionToken(extracted.token);
    if (!admin) {
      clearAdminCookie(req, res);
      res.json({
        authenticated: false,
        admin: null,
        envConfigured: status.envConfigured,
        setupRequired: status.setupRequired,
      });
      return;
    }

    res.json({
      authenticated: true,
      admin,
      token: extracted.token,
      envConfigured: status.envConfigured,
      setupRequired: status.setupRequired,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkAdminLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait before trying again.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    try {
      const { email: adminEmail, token } = setupInitialAdmin(email, password);
      clearAdminLoginRateLimit(ip);
      setAdminCookie(req, res, token);
      res.status(201).json({ admin: { email: adminEmail }, token });
    } catch (err) {
      if (err instanceof Error && err.message === 'ADMIN_ALREADY_CONFIGURED') {
        res.status(403).json({ error: 'Admin account is already configured. Please log in.' });
        return;
      }
      res.status(500).json({ error: 'Could not initialize admin account.' });
    }
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkAdminLoginRateLimit(ip)) {
      res
        .status(429)
        .json({ error: 'Too many failed login attempts. Please try again in 15 minutes.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Admin email and password are required.' });
      return;
    }

    const status = getAdminAuthStatus();
    if (!status.envConfigured && status.setupRequired) {
      res.status(400).json({
        error: 'No admin account configured yet. Complete first-run admin setup first.',
      });
      return;
    }

    const authenticated = authenticateAdmin(email, password);
    if (!authenticated) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    clearAdminLoginRateLimit(ip);
    setAdminCookie(req, res, authenticated.token);
    res.json({ admin: { email: authenticated.email }, token: authenticated.token });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    const extracted = extractAdminAuth(req);
    if (extracted) {
      revokeAdminSessionToken(extracted.token);
    }
    clearAdminCookie(req, res);
    res.json({ ok: true });
  });

  /* --------------------------- Protected Admin APIs --------------------------- */

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    res.json({ metrics: getAdminDashboardMetrics() });
  });

  // Products CRUD
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    res.json({ products: listProducts(true) });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const parsed = parseProductInput(body);
    if (!parsed.name.trim()) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    if (!Number.isFinite(parsed.price50Usd) || parsed.price50Usd <= 0) {
      res.status(400).json({ error: 'Valid 50 ML price is required.' });
      return;
    }
    try {
      const product = createProduct(parsed);
      res.status(201).json({ product });
    } catch {
      res.status(400).json({ error: 'Could not create product.' });
    }
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const parsed = parseProductInput(body);
    const patch: Partial<ProductUpsertInput> = {};

    if (body.name !== undefined) patch.name = parsed.name;
    if (body.subtitle !== undefined) patch.subtitle = parsed.subtitle;
    if (body.family !== undefined) patch.family = parsed.family;
    if (body.concentration !== undefined) patch.concentration = parsed.concentration;
    if (body.concentrationPct !== undefined) patch.concentrationPct = parsed.concentrationPct;
    if (body.characters !== undefined) patch.characters = parsed.characters;
    if (body.sillage !== undefined) patch.sillage = parsed.sillage;
    if (body.price50Usd !== undefined) patch.price50Usd = parsed.price50Usd;
    if (body.price100Usd !== undefined) patch.price100Usd = parsed.price100Usd;
    if (body.stock !== undefined) patch.stock = parsed.stock;
    if (body.accords !== undefined) patch.accords = parsed.accords;
    if (body.notes !== undefined) patch.notes = parsed.notes;
    if (body.year !== undefined) patch.year = parsed.year;
    if (body.macerationDays !== undefined) patch.macerationDays = parsed.macerationDays;
    if (body.batchCode !== undefined) patch.batchCode = parsed.batchCode;
    if (body.perfumerNote !== undefined) patch.perfumerNote = parsed.perfumerNote;
    if (body.image !== undefined) patch.image = parsed.image;
    if (body.isNewAcquisition !== undefined) patch.isNewAcquisition = parsed.isNewAcquisition;
    if (body.isActive !== undefined) patch.isActive = parsed.isActive;

    const updated = updateProduct(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const ok = deleteProduct(id);
    if (!ok) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Categories CRUD
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    res.json({ categories: listCategories() });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name : '';
    if (!name.trim()) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    try {
      const category = createCategory({
        name,
        roman: typeof body.roman === 'string' ? body.roman : undefined,
        tagline: typeof body.tagline === 'string' ? body.tagline : undefined,
        description: typeof body.description === 'string' ? body.description : undefined,
        heroProductId: typeof body.heroProductId === 'string' ? body.heroProductId : undefined,
        sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      });
      res.status(201).json({ category });
    } catch (err) {
      if (err instanceof Error && err.message === 'CATEGORY_EXISTS') {
        res.status(409).json({ error: 'A category with this name already exists.' });
        return;
      }
      res.status(400).json({ error: 'Could not create category.' });
    }
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    try {
      const category = updateCategory(id, {
        name: typeof body.name === 'string' ? body.name : undefined,
        roman: typeof body.roman === 'string' ? body.roman : undefined,
        tagline: typeof body.tagline === 'string' ? body.tagline : undefined,
        description: typeof body.description === 'string' ? body.description : undefined,
        heroProductId: typeof body.heroProductId === 'string' ? body.heroProductId : undefined,
        sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      });
      if (!category) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      res.json({ category });
    } catch (err) {
      if (err instanceof Error && err.message === 'CATEGORY_EXISTS') {
        res.status(409).json({ error: 'A category with this name already exists.' });
        return;
      }
      res.status(400).json({ error: 'Could not update category.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    if (!deleteCategory(id)) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Orders Management
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: listAllOrdersAdmin() });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = updateOrderAdmin(id, {
      status: typeof body.status === 'string' ? body.status : undefined,
      paymentStatus: typeof body.paymentStatus === 'string' ? body.paymentStatus : undefined,
      adminNotes: typeof body.adminNotes === 'string' ? body.adminNotes : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    if (!deleteOrderAdmin(id)) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Customers Management
  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    res.json({ customers: listCustomersAdmin() });
  });

  app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = updateCustomerAdmin(id, {
      name: typeof body.name === 'string' ? body.name : undefined,
      isDisabled: typeof body.isDisabled === 'boolean' ? body.isDisabled : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: updated });
  });

  app.delete('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    if (!deleteCustomerAdmin(id)) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Reviews Management
  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    res.json({ reviews: listReviews(true) });
  });

  app.post('/api/admin/reviews', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const fragranceId = typeof body.fragranceId === 'string' ? body.fragranceId.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    if (!authorName || !comment || !fragranceId) {
      res.status(400).json({ error: 'Author, fragrance, and comment are required.' });
      return;
    }
    const review = createReview({
      authorName,
      fragranceId,
      rating: Number(body.rating) || 5,
      comment,
      isApproved: body.isApproved !== false,
    });
    res.status(201).json({ review });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = updateReview(id, {
      authorName: typeof body.authorName === 'string' ? body.authorName : undefined,
      fragranceId: typeof body.fragranceId === 'string' ? body.fragranceId : undefined,
      rating: body.rating !== undefined ? Number(body.rating) : undefined,
      comment: typeof body.comment === 'string' ? body.comment : undefined,
      isApproved: typeof body.isApproved === 'boolean' ? body.isApproved : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review: updated });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    if (!deleteReview(id)) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Website Content Management
  app.get('/api/admin/content', requireAdmin, (_req, res) => {
    res.json({ content: getSiteContent() });
  });

  app.put('/api/admin/content/:section', requireAdmin, (req, res) => {
    const section = String(req.params.section || '');
    const updated = updateSiteContentSection(section, req.body);
    if (!updated) {
      res.status(400).json({ error: 'Invalid content section or payload.' });
      return;
    }
    res.json({ content: updated });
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
