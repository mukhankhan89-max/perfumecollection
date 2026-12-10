import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { FRAGRANCES } from '../src/data/fragrances.ts';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface ServerBagItem {
  key: string;
  type: 'fragrance' | 'discovery-trio';
  fragranceId?: string;
  sizeMl?: 50 | 100;
  engraving?: string;
  discoverySelection?: string[];
  unitPriceUsd: number;
  quantity: number;
}

export interface ServerOrderRecord {
  orderNumber: string;
  date: string;
  customerName: string;
  city: string;
  totalUsd: number;
  status: string;
  itemsSummary: string;
}

export interface OrderedItemInput {
  key: string;
  quantity: number;
}

export interface CartMutationInput {
  type: 'fragrance' | 'discovery-trio';
  fragranceId?: string;
  sizeMl?: 50 | 100;
  engraving?: string;
  discoverySelection?: string[];
  quantity?: number;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DISCOVERY_TRIO_PRICE_USD = 65;

const dataDir = path.resolve(process.cwd(), '.data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'aura-noir.sqlite');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    item_key TEXT NOT NULL,
    item_type TEXT NOT NULL,
    fragrance_id TEXT,
    size_ml INTEGER,
    engraving TEXT,
    discovery_selection TEXT,
    unit_price_usd REAL NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    updated_at INTEGER NOT NULL,
    UNIQUE(user_id, item_key),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON cart_items(user_id);

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    order_number TEXT NOT NULL,
    date TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    city TEXT NOT NULL,
    total_usd REAL NOT NULL,
    status TEXT NOT NULL,
    items_summary TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE(user_id, order_number),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
`);

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function sanitizeEngraving(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : undefined;
}

function resolveCanonicalCartItem(input: CartMutationInput): Omit<ServerBagItem, 'quantity'> & { quantity: number } | null {
  const qty = Math.max(1, Math.min(50, Math.floor(Number(input.quantity) || 1)));

  if (input.type === 'discovery-trio') {
    const validNames = (Array.isArray(input.discoverySelection) ? input.discoverySelection : [])
      .filter((n): n is string => typeof n === 'string')
      .map((n) => n.trim())
      .filter((n) => FRAGRANCES.some((f) => f.name === n))
      .slice(0, 5);

    if (validNames.length === 0) return null;
    const key = `discovery-${validNames.join('-')}`;
    return {
      key,
      type: 'discovery-trio',
      discoverySelection: validNames,
      unitPriceUsd: DISCOVERY_TRIO_PRICE_USD,
      quantity: qty,
    };
  }

  if (typeof input.fragranceId !== 'string') return null;
  const frag = FRAGRANCES.find((f) => f.id === input.fragranceId);
  if (!frag) return null;

  const sizeMl: 50 | 100 = input.sizeMl === 100 ? 100 : 50;
  const engraving = sanitizeEngraving(input.engraving);
  const key = `${frag.id}-${sizeMl}-${engraving ?? 'plain'}`;
  const unitPriceUsd = sizeMl === 100 ? frag.price100Usd : frag.price50Usd;

  return {
    key,
    type: 'fragrance',
    fragranceId: frag.id,
    sizeMl,
    engraving,
    unitPriceUsd,
    quantity: qty,
  };
}

export function createUserAccount(name: string, email: string, password: string): { user: AuthUser; token: string } {
  const normalizedEmail = normalizeEmail(email);
  const cleanName = name.trim().slice(0, 80) || normalizedEmail.split('@')[0] || 'Collector';

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as { id: string } | undefined;
  if (existing) {
    throw new Error('EMAIL_EXISTS');
  }

  const userId = `usr_${crypto.randomUUID()}`;
  const passwordHash = hashPassword(password);
  const now = Date.now();

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, cleanName, normalizedEmail, passwordHash, now);

  const token = createSession(userId);
  return {
    user: { id: userId, name: cleanName, email: normalizedEmail },
    token,
  };
}

export function authenticateUser(email: string, password: string): { user: AuthUser; token: string } | null {
  const normalizedEmail = normalizeEmail(email);
  const row = db
    .prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?')
    .get(normalizedEmail) as { id: string; name: string; email: string; password_hash: string } | undefined;

  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;

  const token = createSession(row.id);
  return {
    user: { id: row.id, name: row.name, email: row.email },
    token,
  };
}

export function createSession(userId: string): string {
  const now = Date.now();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, now, now + SESSION_TTL_MS);
  return token;
}

export function verifySessionToken(token: string): AuthUser | null {
  if (!token || typeof token !== 'string') return null;
  const tokenHash = hashToken(token);
  const now = Date.now();

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as { id: string; name: string; email: string; expires_at: number } | undefined;

  if (!row) return null;
  if (row.expires_at <= now) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return { id: row.id, name: row.name, email: row.email };
}

export function revokeSessionToken(token: string): void {
  if (!token || typeof token !== 'string') return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function getUserCart(userId: string): ServerBagItem[] {
  const rows = db
    .prepare(
      `SELECT item_key, item_type, fragrance_id, size_ml, engraving, discovery_selection, unit_price_usd, quantity
       FROM cart_items
       WHERE user_id = ?
       ORDER BY id ASC`
    )
    .all(userId) as Array<{
      item_key: string;
      item_type: string;
      fragrance_id: string | null;
      size_ml: number | null;
      engraving: string | null;
      discovery_selection: string | null;
      unit_price_usd: number;
      quantity: number;
    }>;

  return rows.map((row) => ({
    key: row.item_key,
    type: row.item_type === 'discovery-trio' ? 'discovery-trio' : 'fragrance',
    fragranceId: row.fragrance_id ?? undefined,
    sizeMl: row.size_ml === 100 ? 100 : row.size_ml === 50 ? 50 : undefined,
    engraving: row.engraving ?? undefined,
    discoverySelection: row.discovery_selection
      ? (JSON.parse(row.discovery_selection) as string[])
      : undefined,
    unitPriceUsd: row.unit_price_usd,
    quantity: row.quantity,
  }));
}

function upsertCanonicalItemForUser(userId: string, item: Omit<ServerBagItem, 'quantity'> & { quantity: number }): void {
  const now = Date.now();
  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND item_key = ?')
    .get(userId, item.key) as { id: number; quantity: number } | undefined;

  if (existing) {
    const nextQty = Math.min(99, existing.quantity + item.quantity);
    db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ? AND user_id = ?').run(
      nextQty,
      now,
      existing.id,
      userId
    );
    return;
  }

  db.prepare(
    `INSERT INTO cart_items (
      user_id, item_key, item_type, fragrance_id, size_ml, engraving, discovery_selection, unit_price_usd, quantity, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    item.key,
    item.type,
    item.fragranceId ?? null,
    item.sizeMl ?? null,
    item.engraving ?? null,
    item.discoverySelection ? JSON.stringify(item.discoverySelection) : null,
    item.unitPriceUsd,
    item.quantity,
    now
  );
}

export function addUserCartItem(userId: string, input: CartMutationInput): ServerBagItem[] | null {
  const canonical = resolveCanonicalCartItem(input);
  if (!canonical) return null;
  upsertCanonicalItemForUser(userId, canonical);
  return getUserCart(userId);
}

export function updateUserCartItemQuantity(
  userId: string,
  itemKey: string,
  quantity: number
): { found: boolean; items: ServerBagItem[] } {
  const existing = db
    .prepare('SELECT id FROM cart_items WHERE user_id = ? AND item_key = ?')
    .get(userId, itemKey) as { id: number } | undefined;

  if (!existing) {
    return { found: false, items: getUserCart(userId) };
  }

  const normalizedQty = Math.floor(Number(quantity));
  if (!Number.isFinite(normalizedQty) || normalizedQty <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(existing.id, userId);
  } else {
    const clamped = Math.min(99, normalizedQty);
    db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ? AND user_id = ?').run(
      clamped,
      Date.now(),
      existing.id,
      userId
    );
  }

  return { found: true, items: getUserCart(userId) };
}

export function switchUserCartItemSize(
  userId: string,
  itemKey: string,
  nextSizeMl: 50 | 100
): { found: boolean; items: ServerBagItem[] } {
  const target = db
    .prepare(
      'SELECT id, item_type, fragrance_id, size_ml, engraving, quantity FROM cart_items WHERE user_id = ? AND item_key = ?'
    )
    .get(userId, itemKey) as
    | {
        id: number;
        item_type: string;
        fragrance_id: string | null;
        size_ml: number | null;
        engraving: string | null;
        quantity: number;
      }
    | undefined;

  if (!target || target.item_type !== 'fragrance' || !target.fragrance_id) {
    return { found: false, items: getUserCart(userId) };
  }

  if (target.size_ml === nextSizeMl) {
    return { found: true, items: getUserCart(userId) };
  }

  const frag = FRAGRANCES.find((f) => f.id === target.fragrance_id);
  if (!frag) {
    return { found: false, items: getUserCart(userId) };
  }

  const nextPrice = nextSizeMl === 100 ? frag.price100Usd : frag.price50Usd;
  const nextKey = `${frag.id}-${nextSizeMl}-${target.engraving ?? 'plain'}`;
  const now = Date.now();

  db.exec('BEGIN IMMEDIATE');
  try {
    const existingNext = db
      .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND item_key = ?')
      .get(userId, nextKey) as { id: number; quantity: number } | undefined;

    if (existingNext) {
      db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ? AND user_id = ?').run(
        Math.min(99, existingNext.quantity + target.quantity),
        now,
        existingNext.id,
        userId
      );
      db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(target.id, userId);
    } else {
      db.prepare(
        'UPDATE cart_items SET item_key = ?, size_ml = ?, unit_price_usd = ?, updated_at = ? WHERE id = ? AND user_id = ?'
      ).run(nextKey, nextSizeMl, nextPrice, now, target.id, userId);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { found: true, items: getUserCart(userId) };
}

export function removeUserCartItem(
  userId: string,
  itemKey: string
): { removed: boolean; items: ServerBagItem[] } {
  const result = db
    .prepare('DELETE FROM cart_items WHERE user_id = ? AND item_key = ?')
    .run(userId, itemKey);

  return {
    removed: Number(result.changes) > 0,
    items: getUserCart(userId),
  };
}

export function clearUserCart(userId: string): ServerBagItem[] {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
  return [];
}

export function mergeGuestCartIntoUser(userId: string, guestItems: CartMutationInput[]): ServerBagItem[] {
  if (!Array.isArray(guestItems) || guestItems.length === 0) {
    return getUserCart(userId);
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const rawItem of guestItems.slice(0, 50)) {
      const canonical = resolveCanonicalCartItem(rawItem);
      if (canonical) {
        upsertCanonicalItemForUser(userId, canonical);
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getUserCart(userId);
}

export function getUserOrders(userId: string): ServerOrderRecord[] {
  const rows = db
    .prepare(
      `SELECT order_number, date, customer_name, city, total_usd, status, items_summary
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(userId) as Array<{
      order_number: string;
      date: string;
      customer_name: string;
      city: string;
      total_usd: number;
      status: string;
      items_summary: string;
    }>;

  return rows.map((r) => ({
    orderNumber: r.order_number,
    date: r.date,
    customerName: r.customer_name,
    city: r.city,
    totalUsd: r.total_usd,
    status: r.status,
    itemsSummary: r.items_summary,
  }));
}

export function recordUserOrderAndDeductCart(
  userId: string,
  order: ServerOrderRecord,
  orderedItems?: OrderedItemInput[]
): { order: ServerOrderRecord; items: ServerBagItem[] } {
  const now = Date.now();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT OR IGNORE INTO orders (
        user_id, order_number, date, customer_name, city, total_usd, status, items_summary, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      String(order.orderNumber).slice(0, 40),
      String(order.date).slice(0, 40),
      String(order.customerName).slice(0, 100),
      String(order.city).slice(0, 80),
      Number(order.totalUsd) || 0,
      String(order.status).slice(0, 120),
      String(order.itemsSummary).slice(0, 500),
      now
    );

    if (!orderedItems || orderedItems.length === 0) {
      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
    } else {
      const qtyByKey = new Map<string, number>();
      for (const entry of orderedItems) {
        if (!entry || typeof entry.key !== 'string') continue;
        const q = Math.max(1, Math.floor(Number(entry.quantity) || 1));
        qtyByKey.set(entry.key, (qtyByKey.get(entry.key) ?? 0) + q);
      }

      for (const [key, orderedQty] of qtyByKey.entries()) {
        const current = db
          .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND item_key = ?')
          .get(userId, key) as { id: number; quantity: number } | undefined;

        if (!current) continue;
        const remaining = current.quantity - orderedQty;
        if (remaining <= 0) {
          db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(current.id, userId);
        } else {
          db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ? AND user_id = ?').run(
            remaining,
            now,
            current.id,
            userId
          );
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    order,
    items: getUserCart(userId),
  };
}
