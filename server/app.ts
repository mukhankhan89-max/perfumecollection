import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { isSafeImageUrl } from '../src/data/siteContent.ts';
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
  deleteUploadedImage,
  getAdminAuthStatus,
  getAdminDashboardMetrics,
  getSiteContent,
  getUploadedImageData,
  getUserCart,
  getUserOrders,
  listAdminActivity,
  listAllOrdersAdmin,
  listCategories,
  listCustomersAdmin,
  listProducts,
  listReviews,
  listUploadedImages,
  logAdminActivity,
  mergeGuestCartIntoUser,
  recordUserOrderAndDeductCart,
  removeUserCartItem,
  revokeAdminSessionToken,
  revokeSessionToken,
  saveUploadedImage,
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
} from './store.ts';

// Load server-only env files (.env.local takes priority over .env, never overrides injected secrets)
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SESSION_COOKIE_NAME = 'aura_session';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const ADMIN_COOKIE_NAME = 'aura_admin_session';
const ADMIN_MAX_AGE_SECONDS = 24 * 60 * 60;

// Lightweight in-memory rate limiter for admin authentication endpoints
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 12;
const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkAdminLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  // Prune expired buckets periodically so memory stays bounded
  if (adminLoginAttempts.size > 500) {
    for (const [key, val] of adminLoginAttempts.entries()) {
      if (val.resetAt <= now) {
        adminLoginAttempts.delete(key);
      }
    }
  }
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
    const expectedHostFirst = (
      Array.isArray(expectedHostRaw) ? expectedHostRaw[0] : expectedHostRaw
    )
      ?.split(',')[0]
      .trim()
      .toLowerCase();
    if (!expectedHostFirst) return false;
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== expectedHostFirst) {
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

function safeLogAdminActivity(
  adminEmail: string | undefined,
  action: string,
  target: string,
  details = ''
): void {
  try {
    logAdminActivity(adminEmail || 'admin', action, target, details);
  } catch {
    // Audit logging must never disrupt a successful admin operation
  }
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

/**
 * Shared Express application mounting all AURA NOIR /api/* routes.
 * Used directly by server.ts (AI Studio / Node server) and api/index.ts (Vercel serverless)
 * so routes are never duplicated.
 */
export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  // Allow larger JSON payloads strictly on the admin media upload endpoint (base64 for max 2 MB images)
  app.use('/api/admin/media', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '512kb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public read route for admin-uploaded PNG/JPEG/WebP images stored in SQLite
  app.get('/api/media/:id', (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const image = getUploadedImageData(id);
      if (!image) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }
      res.setHeader('Content-Type', image.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.removeHeader('Pragma');
      res.send(image.buffer);
    } catch {
      res.status(500).json({ error: 'Unable to load image.' });
    }
  });

  /* --------------------------- Public Storefront API --------------------------- */

  app.get('/api/storefront', (_req, res) => {
    try {
      res.json({
        products: listProducts(false),
        categories: listCategories(),
        reviews: listReviews(false),
        content: getSiteContent(),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load storefront data.' });
    }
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
    try {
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
    } catch {
      res.status(500).json({ error: 'Unable to verify session.' });
    }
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
    try {
      const status = getAdminAuthStatus();
      const extracted = extractAdminAuth(req);
      if (!extracted) {
        res.json({
          authenticated: false,
          admin: null,
          envConfigured: status.envConfigured,
          setupRequired: status.setupRequired,
          envPartial: status.envPartial,
          envHashInvalid: status.envHashInvalid,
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
          envPartial: status.envPartial,
          envHashInvalid: status.envHashInvalid,
        });
        return;
      }

      res.json({
        authenticated: true,
        admin,
        token: extracted.token,
        envConfigured: status.envConfigured,
        setupRequired: status.setupRequired,
        envPartial: status.envPartial,
        envHashInvalid: status.envHashInvalid,
      });
    } catch {
      res.status(500).json({ error: 'Unable to verify admin session.' });
    }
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
      safeLogAdminActivity(adminEmail, 'Admin Setup', adminEmail, 'Initial administrator account configured');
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

    try {
      const status = getAdminAuthStatus();
      if (status.envPartial) {
        res.status(500).json({
          error: 'Both ADMIN_EMAIL and ADMIN_PASSWORD_HASH must be configured in environment variables.',
        });
        return;
      }
      if (status.envHashInvalid) {
        res.status(500).json({
          error: 'ADMIN_PASSWORD_HASH is invalid. Use scrypt$<salt_hex>$<128_hex_hash> format.',
        });
        return;
      }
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
      safeLogAdminActivity(authenticated.email, 'Admin Login', authenticated.email, 'Signed in to Admin Panel');
      res.json({ admin: { email: authenticated.email }, token: authenticated.token });
    } catch {
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    try {
      const extracted = extractAdminAuth(req);
      if (extracted?.method === 'cookie' && !verifyCookieMutationOrigin(req)) {
        res.status(403).json({ error: 'Cross-origin logout request rejected.' });
        return;
      }
      if (extracted) {
        const currentAdmin = verifyAdminSessionToken(extracted.token);
        revokeAdminSessionToken(extracted.token);
        if (currentAdmin) {
          safeLogAdminActivity(currentAdmin.email, 'Admin Logout', currentAdmin.email, 'Signed out of Admin Panel');
        }
      }
      clearAdminCookie(req, res);
      res.json({ ok: true });
    } catch {
      clearAdminCookie(req, res);
      res.status(500).json({ error: 'Unable to complete logout.' });
    }
  });

  /* --------------------------- Protected Admin APIs --------------------------- */

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    try {
      res.json({ metrics: getAdminDashboardMetrics() });
    } catch {
      res.status(500).json({ error: 'Failed to load dashboard metrics.' });
    }
  });

  // Products CRUD
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    try {
      res.json({ products: listProducts(true) });
    } catch {
      res.status(500).json({ error: 'Failed to load products.' });
    }
  });

  app.post('/api/admin/products', requireAdmin, (req: AdminRequest, res) => {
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
    if (body.price100Usd !== undefined && (!Number.isFinite(parsed.price100Usd) || parsed.price100Usd <= 0)) {
      res.status(400).json({ error: 'Valid 100 ML price is required.' });
      return;
    }
    if (parsed.stock !== undefined && (!Number.isFinite(parsed.stock) || parsed.stock < 0)) {
      res.status(400).json({ error: 'Stock must be 0 or greater.' });
      return;
    }
    if (
      parsed.concentrationPct !== undefined &&
      (!Number.isFinite(parsed.concentrationPct) || parsed.concentrationPct < 1 || parsed.concentrationPct > 100)
    ) {
      res.status(400).json({ error: 'Concentration % must be between 1 and 100.' });
      return;
    }
    if (parsed.image && parsed.image.trim() !== '' && !isSafeImageUrl(parsed.image)) {
      res.status(400).json({ error: 'Product image URL must start with https://, http://, or /.' });
      return;
    }
    try {
      const product = createProduct(parsed);
      safeLogAdminActivity(req.adminEmail, 'Product Created', product.name, `${product.family} · $${product.price50Usd}`);
      res.status(201).json({ product });
    } catch {
      res.status(500).json({ error: 'Could not create product.' });
    }
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const parsed = parseProductInput(body);
    const patch: Partial<ProductUpsertInput> = {};

    if (body.name !== undefined) {
      if (!parsed.name.trim()) {
        res.status(400).json({ error: 'Product name cannot be empty.' });
        return;
      }
      patch.name = parsed.name;
    }
    if (body.subtitle !== undefined) patch.subtitle = parsed.subtitle;
    if (body.family !== undefined) patch.family = parsed.family;
    if (body.concentration !== undefined) patch.concentration = parsed.concentration;
    if (body.concentrationPct !== undefined) {
      if (!Number.isFinite(parsed.concentrationPct) || parsed.concentrationPct! < 1 || parsed.concentrationPct! > 100) {
        res.status(400).json({ error: 'Concentration % must be between 1 and 100.' });
        return;
      }
      patch.concentrationPct = parsed.concentrationPct;
    }
    if (body.characters !== undefined) patch.characters = parsed.characters;
    if (body.sillage !== undefined) patch.sillage = parsed.sillage;
    if (body.price50Usd !== undefined) {
      if (!Number.isFinite(parsed.price50Usd) || parsed.price50Usd <= 0) {
        res.status(400).json({ error: 'Valid 50 ML price is required.' });
        return;
      }
      patch.price50Usd = parsed.price50Usd;
    }
    if (body.price100Usd !== undefined) {
      if (!Number.isFinite(parsed.price100Usd) || parsed.price100Usd <= 0) {
        res.status(400).json({ error: 'Valid 100 ML price is required.' });
        return;
      }
      patch.price100Usd = parsed.price100Usd;
    }
    if (body.stock !== undefined) {
      if (!Number.isFinite(parsed.stock) || parsed.stock! < 0) {
        res.status(400).json({ error: 'Stock must be 0 or greater.' });
        return;
      }
      patch.stock = parsed.stock;
    }
    if (body.accords !== undefined) patch.accords = parsed.accords;
    if (body.notes !== undefined) patch.notes = parsed.notes;
    if (body.year !== undefined) {
      if (!Number.isFinite(parsed.year) || parsed.year! < 1900 || parsed.year! > 2100) {
        res.status(400).json({ error: 'Year must be between 1900 and 2100.' });
        return;
      }
      patch.year = parsed.year;
    }
    if (body.macerationDays !== undefined) {
      if (!Number.isFinite(parsed.macerationDays) || parsed.macerationDays! < 1 || parsed.macerationDays! > 2000) {
        res.status(400).json({ error: 'Maceration days must be between 1 and 2000.' });
        return;
      }
      patch.macerationDays = parsed.macerationDays;
    }
    if (body.batchCode !== undefined) patch.batchCode = parsed.batchCode;
    if (body.perfumerNote !== undefined) patch.perfumerNote = parsed.perfumerNote;
    if (body.image !== undefined) {
      if (typeof body.image !== 'string') {
        res.status(400).json({ error: 'Product image must be a valid URL string.' });
        return;
      }
      if (body.image.trim() !== '' && !isSafeImageUrl(body.image)) {
        res.status(400).json({ error: 'Product image URL must start with https://, http://, or /.' });
        return;
      }
      patch.image = body.image;
    }
    if (body.isNewAcquisition !== undefined) patch.isNewAcquisition = parsed.isNewAcquisition;
    if (body.isActive !== undefined) patch.isActive = parsed.isActive;

    try {
      const updated = updateProduct(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      const toggleOnly =
        Object.keys(patch).length === 1 && patch.isActive !== undefined;
      safeLogAdminActivity(
        req.adminEmail,
        toggleOnly ? (updated.isActive ? 'Product Activated' : 'Product Deactivated') : 'Product Updated',
        updated.name,
        toggleOnly ? `Visibility set to ${updated.isActive ? 'Active' : 'Hidden'}` : `${updated.family} · $${updated.price50Usd}`
      );
      res.json({ product: updated });
    } catch {
      res.status(500).json({ error: 'Could not update product.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    try {
      const ok = deleteProduct(id);
      if (!ok) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Product Deleted', id, 'Removed from catalog and storefront references');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not delete product.' });
    }
  });

  // Categories CRUD
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    try {
      res.json({ categories: listCategories() });
    } catch {
      res.status(500).json({ error: 'Failed to load categories.' });
    }
  });

  app.post('/api/admin/categories', requireAdmin, (req: AdminRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name : '';
    if (!name.trim()) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const sortOrder = body.sortOrder !== undefined ? Number(body.sortOrder) : undefined;
    if (sortOrder !== undefined && !Number.isFinite(sortOrder)) {
      res.status(400).json({ error: 'Sort order must be a valid number.' });
      return;
    }
    if (body.image !== undefined) {
      if (typeof body.image !== 'string') {
        res.status(400).json({ error: 'Category image must be a valid URL string.' });
        return;
      }
      if (body.image.trim() !== '' && !isSafeImageUrl(body.image)) {
        res.status(400).json({ error: 'Category image URL must start with https://, http://, or /.' });
        return;
      }
    }
    try {
      const category = createCategory({
        name,
        roman: typeof body.roman === 'string' ? body.roman : undefined,
        tagline: typeof body.tagline === 'string' ? body.tagline : undefined,
        description: typeof body.description === 'string' ? body.description : undefined,
        heroProductId: typeof body.heroProductId === 'string' ? body.heroProductId : undefined,
        image: typeof body.image === 'string' ? body.image.trim() : undefined,
        sortOrder,
      });
      safeLogAdminActivity(req.adminEmail, 'Category Created', category.name, `House ${category.roman}`);
      res.status(201).json({ category });
    } catch (err) {
      if (err instanceof Error && err.message === 'CATEGORY_EXISTS') {
        res.status(409).json({ error: 'A category with this name already exists.' });
        return;
      }
      res.status(500).json({ error: 'Could not create category.' });
    }
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
      res.status(400).json({ error: 'Category name cannot be empty.' });
      return;
    }
    const sortOrder = body.sortOrder !== undefined ? Number(body.sortOrder) : undefined;
    if (sortOrder !== undefined && !Number.isFinite(sortOrder)) {
      res.status(400).json({ error: 'Sort order must be a valid number.' });
      return;
    }
    if (body.image !== undefined) {
      if (typeof body.image !== 'string') {
        res.status(400).json({ error: 'Category image must be a valid URL string.' });
        return;
      }
      if (body.image.trim() !== '' && !isSafeImageUrl(body.image)) {
        res.status(400).json({ error: 'Category image URL must start with https://, http://, or /.' });
        return;
      }
    }
    try {
      const category = updateCategory(id, {
        name: typeof body.name === 'string' ? body.name : undefined,
        roman: typeof body.roman === 'string' ? body.roman : undefined,
        tagline: typeof body.tagline === 'string' ? body.tagline : undefined,
        description: typeof body.description === 'string' ? body.description : undefined,
        heroProductId: typeof body.heroProductId === 'string' ? body.heroProductId : undefined,
        image: typeof body.image === 'string' ? body.image.trim() : undefined,
        sortOrder,
      });
      if (!category) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Category Updated', category.name, `Order #${category.sortOrder}`);
      res.json({ category });
    } catch (err) {
      if (err instanceof Error && err.message === 'CATEGORY_EXISTS') {
        res.status(409).json({ error: 'A category with this name already exists.' });
        return;
      }
      res.status(500).json({ error: 'Could not update category.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    try {
      if (!deleteCategory(id)) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Category Deleted', id, 'Removed olfactory family');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not delete category.' });
    }
  });

  // Orders Management
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    try {
      res.json({ orders: listAllOrdersAdmin() });
    } catch {
      res.status(500).json({ error: 'Failed to load orders.' });
    }
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.status !== undefined && (typeof body.status !== 'string' || !body.status.trim())) {
      res.status(400).json({ error: 'Order status cannot be empty.' });
      return;
    }
    if (body.paymentStatus !== undefined && (typeof body.paymentStatus !== 'string' || !body.paymentStatus.trim())) {
      res.status(400).json({ error: 'Payment status cannot be empty.' });
      return;
    }
    try {
      const updated = updateOrderAdmin(id, {
        status: typeof body.status === 'string' ? body.status : undefined,
        paymentStatus: typeof body.paymentStatus === 'string' ? body.paymentStatus : undefined,
        adminNotes: typeof body.adminNotes === 'string' ? body.adminNotes : undefined,
      });
      if (!updated) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      safeLogAdminActivity(
        req.adminEmail,
        'Order Updated',
        `#${updated.orderNumber}`,
        `${updated.status} · Payment: ${updated.paymentStatus || 'Pending'}`
      );
      res.json({ order: updated });
    } catch {
      res.status(500).json({ error: 'Could not update order.' });
    }
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    try {
      if (!deleteOrderAdmin(id)) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Order Deleted', `Order ID ${id}`, 'Removed from order archive');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not delete order.' });
    }
  });

  // Customers Management
  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    try {
      res.json({ customers: listCustomersAdmin() });
    } catch {
      res.status(500).json({ error: 'Failed to load customers.' });
    }
  });

  app.patch('/api/admin/customers/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
      res.status(400).json({ error: 'Customer name cannot be empty.' });
      return;
    }
    try {
      const updated = updateCustomerAdmin(id, {
        name: typeof body.name === 'string' ? body.name : undefined,
        isDisabled: typeof body.isDisabled === 'boolean' ? body.isDisabled : undefined,
      });
      if (!updated) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      safeLogAdminActivity(
        req.adminEmail,
        updated.isDisabled ? 'Customer Suspended' : 'Customer Updated',
        updated.email,
        updated.isDisabled ? 'Active sessions revoked' : `Name: ${updated.name}`
      );
      res.json({ customer: updated });
    } catch {
      res.status(500).json({ error: 'Could not update customer.' });
    }
  });

  app.delete('/api/admin/customers/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    try {
      if (!deleteCustomerAdmin(id)) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Customer Deleted', id, 'Account and active sessions removed');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not delete customer.' });
    }
  });

  // Reviews Management
  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    try {
      res.json({ reviews: listReviews(true) });
    } catch {
      res.status(500).json({ error: 'Failed to load reviews.' });
    }
  });

  app.post('/api/admin/reviews', requireAdmin, (req: AdminRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const fragranceId = typeof body.fragranceId === 'string' ? body.fragranceId.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const rating = body.rating !== undefined ? Number(body.rating) : 5;
    if (!authorName || !comment || !fragranceId) {
      res.status(400).json({ error: 'Author, fragrance, and comment are required.' });
      return;
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    try {
      const review = createReview({
        authorName,
        fragranceId,
        rating,
        comment,
        isApproved: body.isApproved !== false,
      });
      safeLogAdminActivity(req.adminEmail, 'Review Created', review.authorName, `${review.rating}/5 stars`);
      res.status(201).json({ review });
    } catch {
      res.status(500).json({ error: 'Could not create review.' });
    }
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.authorName !== undefined && (typeof body.authorName !== 'string' || !body.authorName.trim())) {
      res.status(400).json({ error: 'Author name cannot be empty.' });
      return;
    }
    if (body.comment !== undefined && (typeof body.comment !== 'string' || !body.comment.trim())) {
      res.status(400).json({ error: 'Review comment cannot be empty.' });
      return;
    }
    if (body.rating !== undefined) {
      const ratingNum = Number(body.rating);
      if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        res.status(400).json({ error: 'Rating must be between 1 and 5.' });
        return;
      }
    }
    try {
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
      safeLogAdminActivity(
        req.adminEmail,
        'Review Updated',
        updated.authorName,
        updated.isApproved ? 'Published' : 'Hidden'
      );
      res.json({ review: updated });
    } catch {
      res.status(500).json({ error: 'Could not update review.' });
    }
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    try {
      if (!deleteReview(id)) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Review Deleted', id, 'Removed client testimonial');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not delete review.' });
    }
  });

  // Website Content Management
  app.get('/api/admin/content', requireAdmin, (_req, res) => {
    try {
      res.json({ content: getSiteContent() });
    } catch {
      res.status(500).json({ error: 'Failed to load website content.' });
    }
  });

  app.put('/api/admin/content/:section', requireAdmin, (req: AdminRequest, res) => {
    const section = String(req.params.section || '').trim();
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      const obj = req.body as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) {
        if (k.toLowerCase().includes('image') && typeof v === 'string' && v.trim() !== '' && !isSafeImageUrl(v)) {
          res.status(400).json({ error: `${k} must start with https://, http://, or /.` });
          return;
        }
      }
    }
    try {
      const updated = updateSiteContentSection(section, req.body);
      if (!updated) {
        res.status(400).json({ error: 'Invalid content section or payload.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Content Updated', section, 'Published live to storefront');
      res.json({ content: updated });
    } catch {
      res.status(500).json({ error: 'Could not save website content.' });
    }
  });

  // Media Library Management (SQLite-backed PNG/JPEG/WebP storage)
  app.get('/api/admin/media', requireAdmin, (_req, res) => {
    try {
      res.json({ items: listUploadedImages() });
    } catch {
      res.status(500).json({ error: 'Failed to load media library.' });
    }
  });

  app.post('/api/admin/media', requireAdmin, (req: AdminRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';

    if (!mimeType || !dataBase64) {
      res.status(400).json({ error: 'Image MIME type and base64 payload are required.' });
      return;
    }

    try {
      const item = saveUploadedImage({
        filename: filename || 'upload.png',
        declaredMimeType: mimeType,
        dataBase64,
      });
      safeLogAdminActivity(
        req.adminEmail,
        'Image Uploaded',
        item.filename,
        `${item.mimeType} · ${Math.max(1, Math.round(item.sizeBytes / 1024))} KB`
      );
      res.status(201).json({ item });
    } catch (err) {
      if (err instanceof Error) {
        if (err.message === 'INVALID_IMAGE_TYPE') {
          res.status(400).json({ error: 'Only valid PNG, JPEG, and WebP image files are permitted.' });
          return;
        }
        if (err.message === 'INVALID_IMAGE_SIZE') {
          res.status(400).json({ error: 'Image file must be between 1 byte and 2 MB.' });
          return;
        }
        if (err.message === 'INVALID_IMAGE_DATA') {
          res.status(400).json({ error: 'Malformed image data.' });
          return;
        }
      }
      res.status(500).json({ error: 'Could not save uploaded image.' });
    }
  });

  app.delete('/api/admin/media/:id', requireAdmin, (req: AdminRequest, res) => {
    const id = String(req.params.id || '').trim();
    try {
      if (!deleteUploadedImage(id)) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }
      safeLogAdminActivity(req.adminEmail, 'Image Deleted', id, 'Removed from media library');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not delete image.' });
    }
  });

  // Admin Activity Log
  app.get('/api/admin/activity', requireAdmin, (_req, res) => {
    try {
      res.json({ activity: listAdminActivity(60) });
    } catch {
      res.status(500).json({ error: 'Failed to load admin activity log.' });
    }
  });

  // Return clean JSON 404 for unknown /api/* routes instead of HTML fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized error handler for /api/* routes (never leaks internals or stack traces)
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err && typeof err === 'object') {
      const e = err as { status?: number; type?: string };
      if (e.type === 'entity.too.large' || e.status === 413) {
        res.status(413).json({ error: 'Request payload is too large. Images must be 2 MB or smaller.' });
        return;
      }
      if (err instanceof SyntaxError && e.status === 400) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
