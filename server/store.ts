import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { FRAGRANCES } from '../src/data/fragrances.ts';
import type {
  CharacterType,
  ConcentrationType,
  Fragrance,
  OlfactoryFamily,
  SillageLevel,
} from '../src/data/fragrances.ts';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_CONTENT,
  isSafeImageUrl,
} from '../src/data/siteContent.ts';
import type {
  SiteContentBundle,
  StorefrontCategory,
} from '../src/data/siteContent.ts';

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
  id?: number;
  userId?: string;
  userEmail?: string;
  orderNumber: string;
  date: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  address?: string;
  postalCode?: string;
  notes?: string;
  adminNotes?: string;
  city: string;
  totalUsd: number;
  status: string;
  paymentStatus?: string;
  itemsSummary: string;
  createdAt?: number;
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

export interface ManagedProduct extends Fragrance {
  stock: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface ManagedReview {
  id: string;
  authorName: string;
  fragranceId: string;
  rating: number;
  comment: string;
  date: string;
  isApproved: boolean;
  createdAt: number;
}

export interface ManagedCustomer {
  id: string;
  name: string;
  email: string;
  isDisabled: boolean;
  orderCount: number;
  totalSpentUsd: number;
  createdAt: number;
}

export interface AdminActivityEntry {
  id: number;
  adminEmail: string;
  action: string;
  target: string;
  details: string;
  createdAt: number;
}

export interface UploadedImageMeta {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: number;
}

export interface AdminDashboardMetrics {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  totalCategories: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenueUsd: number;
  recentOrders: ServerOrderRecord[];
  recentActivity: AdminActivityEntry[];
  ordersByStatus: Array<{ status: string; count: number }>;
  revenueByCategory: Array<{ category: string; count: number }>;
  salesOverview: Array<{ label: string; revenueUsd: number; orders: number }>;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const DISCOVERY_TRIO_PRICE_USD = 65;

const explicitDbPath = process.env.AURA_DB_PATH?.trim();
const dataDir = explicitDbPath
  ? path.dirname(path.resolve(explicitDbPath))
  : process.env.VERCEL
  ? path.join('/tmp', 'aura-noir-data')
  : path.resolve(process.cwd(), '.data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = explicitDbPath
  ? path.resolve(explicitDbPath)
  : path.join(dataDir, 'aura-noir.sqlite');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    is_disabled INTEGER NOT NULL DEFAULT 0,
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
    payment_status TEXT NOT NULL DEFAULT 'Pending',
    customer_email TEXT NOT NULL DEFAULT '',
    customer_phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    admin_notes TEXT NOT NULL DEFAULT '',
    items_summary TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE(user_id, order_number),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);

  CREATE TABLE IF NOT EXISTS admin_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    admin_email TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    name TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    family TEXT NOT NULL,
    concentration TEXT NOT NULL,
    concentration_pct REAL NOT NULL,
    characters_json TEXT NOT NULL,
    sillage TEXT NOT NULL,
    price_50_usd REAL NOT NULL,
    price_100_usd REAL NOT NULL,
    stock INTEGER NOT NULL DEFAULT 25,
    accords_json TEXT NOT NULL,
    notes_json TEXT NOT NULL,
    year INTEGER NOT NULL,
    maceration_days INTEGER NOT NULL,
    batch_code TEXT NOT NULL,
    perfumer_note TEXT NOT NULL,
    image TEXT NOT NULL DEFAULT '',
    visual_spec_json TEXT NOT NULL,
    is_new_acquisition INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    roman TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    hero_product_id TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    author_name TEXT NOT NULL,
    fragrance_id TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    date TEXT NOT NULL,
    is_approved INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_content (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS uploaded_images (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_email TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_admin_activity_created_at ON admin_activity_log(created_at DESC);
`);

function ensureColumn(table: string, column: string, definition: string): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!columns.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

// Idempotent column migrations for existing databases
ensureColumn('users', 'is_disabled', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('categories', 'image', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'payment_status', "TEXT NOT NULL DEFAULT 'Pending'");
ensureColumn('orders', 'customer_email', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'customer_phone', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'address', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'postal_code', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'notes', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'admin_notes', "TEXT NOT NULL DEFAULT ''");

function seedInitialDataOnce(): void {
  const now = Date.now();
  const seededMarker = db
    .prepare("SELECT value FROM admin_settings WHERE key = 'catalog_seeded_v1'")
    .get() as { value: string } | undefined;

  if (!seededMarker) {
    const productCount = (
      db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number }
    ).cnt;

    if (productCount === 0) {
      const insertProduct = db.prepare(`
        INSERT OR IGNORE INTO products (
          id, sort_order, name, subtitle, family, concentration, concentration_pct,
          characters_json, sillage, price_50_usd, price_100_usd, stock,
          accords_json, notes_json, year, maceration_days, batch_code,
          perfumer_note, image, visual_spec_json, is_new_acquisition, is_active,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      FRAGRANCES.forEach((f, idx) => {
        insertProduct.run(
          f.id,
          idx,
          f.name,
          f.subtitle,
          f.family,
          f.concentration,
          f.concentrationPct,
          JSON.stringify(f.characters),
          f.sillage,
          f.price50Usd,
          f.price100Usd,
          24,
          JSON.stringify(f.accords),
          JSON.stringify(f.notes),
          f.year,
          f.macerationDays,
          f.batchCode,
          f.perfumerNote,
          f.image ?? '',
          JSON.stringify(f.visualSpec),
          f.isNewAcquisition ? 1 : 0,
          1,
          now,
          now
        );
      });
    }

    const catCount = (
      db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number }
    ).cnt;

    if (catCount === 0) {
      const insertCat = db.prepare(`
        INSERT OR IGNORE INTO categories (
          id, name, roman, tagline, description, hero_product_id, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const cat of DEFAULT_CATEGORIES) {
        insertCat.run(
          cat.id,
          cat.name,
          cat.roman,
          cat.tagline,
          cat.description,
          cat.heroProductId,
          cat.sortOrder,
          now,
          now
        );
      }
    }

    const insertContent = db.prepare(`
      INSERT OR IGNORE INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?)
    `);
    for (const [k, v] of Object.entries(DEFAULT_SITE_CONTENT)) {
      insertContent.run(k, JSON.stringify(v), now);
    }

    db.prepare(
      "INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('catalog_seeded_v1', '1', ?)"
    ).run(now);
  }
}

seedInitialDataOnce();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function isValidScryptHash(storedHash: string): boolean {
  const delimiter = storedHash.includes('$') ? '$' : storedHash.includes(':') ? ':' : null;
  if (!delimiter) return false;
  const parts = storedHash.split(delimiter);
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  if (!/^[0-9a-fA-F]{128}$/.test(hashHex)) return false;
  return true;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!isValidScryptHash(storedHash)) return false;
  const delimiter = storedHash.includes('$') ? '$' : ':';
  const [, salt, hashHex] = storedHash.split(delimiter);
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

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function sanitizeEngraving(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : undefined;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/* -------------------------------------------------------------------------- */
/* Products DB Helpers                                                        */
/* -------------------------------------------------------------------------- */

interface ProductRow {
  id: string;
  sort_order: number;
  name: string;
  subtitle: string;
  family: string;
  concentration: string;
  concentration_pct: number;
  characters_json: string;
  sillage: string;
  price_50_usd: number;
  price_100_usd: number;
  stock: number;
  accords_json: string;
  notes_json: string;
  year: number;
  maceration_days: number;
  batch_code: string;
  perfumer_note: string;
  image: string;
  visual_spec_json: string;
  is_new_acquisition: number;
  is_active: number;
  created_at: number;
  updated_at: number;
}

function rowToProduct(row: ProductRow): ManagedProduct {
  return {
    id: row.id,
    sortOrder: row.sort_order,
    name: row.name,
    subtitle: row.subtitle,
    family: row.family as OlfactoryFamily,
    concentration: row.concentration as ConcentrationType,
    concentrationPct: row.concentration_pct,
    characters: safeJsonParse<CharacterType[]>(row.characters_json, ['Unisex']),
    sillage: row.sillage as SillageLevel,
    price50Usd: row.price_50_usd,
    price100Usd: row.price_100_usd,
    stock: row.stock,
    accords: safeJsonParse<string[]>(row.accords_json, []),
    notes: safeJsonParse<{ top: string[]; heart: string[]; base: string[] }>(row.notes_json, {
      top: [],
      heart: [],
      base: [],
    }),
    year: row.year,
    macerationDays: row.maceration_days,
    batchCode: row.batch_code,
    perfumerNote: row.perfumer_note,
    image: row.image || undefined,
    visualSpec: safeJsonParse<Fragrance['visualSpec']>(row.visual_spec_json, {
      silhouette: 'monolith',
      elixirColor: '#8c5a2b',
      capTone: 'gold',
      accentColor: '#efb75a',
    }),
    isNewAcquisition: row.is_new_acquisition === 1,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listProducts(includeInactive = false): ManagedProduct[] {
  const query = includeInactive
    ? 'SELECT * FROM products ORDER BY sort_order ASC, created_at DESC'
    : 'SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, created_at DESC';
  const rows = db.prepare(query).all() as unknown as ProductRow[];
  return rows.map(rowToProduct);
}

export function getProductById(id: string): ManagedProduct | null {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as
    | ProductRow
    | undefined;
  return row ? rowToProduct(row) : null;
}

export interface ProductUpsertInput {
  id?: string;
  name: string;
  subtitle?: string;
  family: string;
  concentration: string;
  concentrationPct?: number;
  characters?: string[];
  sillage?: string;
  price50Usd: number;
  price100Usd: number;
  stock?: number;
  accords?: string[];
  notes?: { top: string[]; heart: string[]; base: string[] };
  year?: number;
  macerationDays?: number;
  batchCode?: string;
  perfumerNote?: string;
  image?: string;
  visualSpec?: Fragrance['visualSpec'];
  isNewAcquisition?: boolean;
  isActive?: boolean;
}

export function createProduct(input: ProductUpsertInput): ManagedProduct {
  const cleanName = input.name.trim().slice(0, 120);
  if (!cleanName) throw new Error('PRODUCT_NAME_REQUIRED');

  const baseId = sanitizeSlug(input.id || cleanName) || `parfum-${Date.now()}`;
  let finalId = baseId;
  let counter = 2;
  while (db.prepare('SELECT id FROM products WHERE id = ?').get(finalId)) {
    finalId = `${baseId}-${counter++}`;
  }

  const maxSort = (
    db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM products').get() as { m: number }
  ).m;

  const safeImage = input.image && isSafeImageUrl(input.image) ? input.image.trim() : '';
  const price50 = Math.max(0, Number(input.price50Usd) || 0);
  const price100 = Math.max(0, Number(input.price100Usd) || Math.round(price50 * 1.4));
  const stock = Math.max(0, Math.min(100000, Math.floor(Number(input.stock ?? 20))));
  const now = Date.now();

  const visualSpec = input.visualSpec ?? {
    silhouette: 'monolith',
    elixirColor: '#8c5a2b',
    capTone: 'gold',
    accentColor: '#efb75a',
  };

  db.prepare(`
    INSERT INTO products (
      id, sort_order, name, subtitle, family, concentration, concentration_pct,
      characters_json, sillage, price_50_usd, price_100_usd, stock,
      accords_json, notes_json, year, maceration_days, batch_code,
      perfumer_note, image, visual_spec_json, is_new_acquisition, is_active,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    finalId,
    maxSort + 1,
    cleanName,
    (input.subtitle ?? '').trim().slice(0, 180) || `${input.family} Signature Composition`,
    input.family.trim().slice(0, 60) || 'Woody',
    input.concentration.trim().slice(0, 60) || 'Extrait de Parfum',
    Math.max(1, Math.min(100, Number(input.concentrationPct) || 30)),
    JSON.stringify(
      Array.isArray(input.characters) && input.characters.length > 0
        ? input.characters.slice(0, 4)
        : ['Unisex']
    ),
    (input.sillage ?? 'Intense Projection').trim().slice(0, 60),
    price50,
    price100,
    stock,
    JSON.stringify(Array.isArray(input.accords) ? input.accords.slice(0, 8) : []),
    JSON.stringify(input.notes ?? { top: [], heart: [], base: [] }),
    Math.max(1900, Math.min(2100, Math.floor(Number(input.year) || 2026))),
    Math.max(1, Math.min(2000, Math.floor(Number(input.macerationDays) || 160))),
    (input.batchCode ?? `AN-26-${String(Math.floor(100 + Math.random() * 899))}`)
      .trim()
      .slice(0, 32),
    (input.perfumerNote ?? '').trim().slice(0, 800),
    safeImage,
    JSON.stringify(visualSpec),
    input.isNewAcquisition ? 1 : 0,
    input.isActive === false ? 0 : 1,
    now,
    now
  );

  return getProductById(finalId)!;
}

export function updateProduct(
  id: string,
  patch: Partial<ProductUpsertInput>
): ManagedProduct | null {
  const existing = getProductById(id);
  if (!existing) return null;

  const nextName =
    typeof patch.name === 'string' && patch.name.trim()
      ? patch.name.trim().slice(0, 120)
      : existing.name;
  const nextImage =
    typeof patch.image === 'string'
      ? patch.image.trim() === ''
        ? ''
        : isSafeImageUrl(patch.image)
        ? patch.image.trim()
        : existing.image ?? ''
      : existing.image ?? '';

  const price50 =
    patch.price50Usd !== undefined ? Math.max(0, Number(patch.price50Usd) || 0) : existing.price50Usd;
  const price100 =
    patch.price100Usd !== undefined
      ? Math.max(0, Number(patch.price100Usd) || 0)
      : existing.price100Usd;
  const stock =
    patch.stock !== undefined
      ? Math.max(0, Math.min(100000, Math.floor(Number(patch.stock) || 0)))
      : existing.stock;

  db.prepare(`
    UPDATE products SET
      name = ?,
      subtitle = ?,
      family = ?,
      concentration = ?,
      concentration_pct = ?,
      characters_json = ?,
      sillage = ?,
      price_50_usd = ?,
      price_100_usd = ?,
      stock = ?,
      accords_json = ?,
      notes_json = ?,
      year = ?,
      maceration_days = ?,
      batch_code = ?,
      perfumer_note = ?,
      image = ?,
      visual_spec_json = ?,
      is_new_acquisition = ?,
      is_active = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    nextName,
    typeof patch.subtitle === 'string' ? patch.subtitle.trim().slice(0, 180) : existing.subtitle,
    typeof patch.family === 'string' && patch.family.trim()
      ? patch.family.trim().slice(0, 60)
      : existing.family,
    typeof patch.concentration === 'string' && patch.concentration.trim()
      ? patch.concentration.trim().slice(0, 60)
      : existing.concentration,
    patch.concentrationPct !== undefined
      ? Math.max(1, Math.min(100, Number(patch.concentrationPct) || existing.concentrationPct))
      : existing.concentrationPct,
    JSON.stringify(
      Array.isArray(patch.characters) && patch.characters.length > 0
        ? patch.characters.slice(0, 4)
        : existing.characters
    ),
    typeof patch.sillage === 'string' && patch.sillage.trim()
      ? patch.sillage.trim().slice(0, 60)
      : existing.sillage,
    price50,
    price100,
    stock,
    JSON.stringify(Array.isArray(patch.accords) ? patch.accords.slice(0, 8) : existing.accords),
    JSON.stringify(patch.notes ?? existing.notes),
    patch.year !== undefined
      ? Math.max(1900, Math.min(2100, Math.floor(Number(patch.year) || existing.year)))
      : existing.year,
    patch.macerationDays !== undefined
      ? Math.max(1, Math.min(2000, Math.floor(Number(patch.macerationDays) || existing.macerationDays)))
      : existing.macerationDays,
    typeof patch.batchCode === 'string' ? patch.batchCode.trim().slice(0, 32) : existing.batchCode,
    typeof patch.perfumerNote === 'string'
      ? patch.perfumerNote.trim().slice(0, 800)
      : existing.perfumerNote,
    nextImage,
    JSON.stringify(patch.visualSpec ?? existing.visualSpec),
    patch.isNewAcquisition !== undefined
      ? patch.isNewAcquisition
        ? 1
        : 0
      : existing.isNewAcquisition
      ? 1
      : 0,
    patch.isActive !== undefined ? (patch.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
    Date.now(),
    id
  );

  return getProductById(id);
}

export function deleteProduct(id: string): boolean {
  db.exec('BEGIN IMMEDIATE');
  try {
    const res = db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (Number(res.changes) === 0) {
      db.exec('COMMIT');
      return false;
    }

    const fallback = db
      .prepare('SELECT id FROM products ORDER BY is_active DESC, sort_order ASC LIMIT 1')
      .get() as { id: string } | undefined;
    const fallbackId = fallback?.id ?? '';

    // Keep category hero references pointing to a valid product
    if (fallbackId) {
      db.prepare('UPDATE categories SET hero_product_id = ?, updated_at = ? WHERE hero_product_id = ?').run(
        fallbackId,
        Date.now(),
        id
      );
    }

    // Prune deleted product ID from site_content bestSellerIds and promoBanners
    const bestRow = db
      .prepare("SELECT value_json FROM site_content WHERE key = 'bestSellerIds'")
      .get() as { value_json: string } | undefined;
    if (bestRow) {
      const parsed = safeJsonParse<unknown>(bestRow.value_json, []);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter((item): item is string => typeof item === 'string' && item !== id);
        if (filtered.length !== parsed.length) {
          db.prepare(
            "INSERT OR REPLACE INTO site_content (key, value_json, updated_at) VALUES ('bestSellerIds', ?, ?)"
          ).run(JSON.stringify(filtered), Date.now());
        }
      }
    }

    const promoRow = db
      .prepare("SELECT value_json FROM site_content WHERE key = 'promoBanners'")
      .get() as { value_json: string } | undefined;
    if (promoRow && fallbackId) {
      const parsed = safeJsonParse<Record<string, unknown>>(promoRow.value_json, {});
      if (parsed && parsed.leftProductId === id) {
        parsed.leftProductId = fallbackId;
        db.prepare(
          "INSERT OR REPLACE INTO site_content (key, value_json, updated_at) VALUES ('promoBanners', ?, ?)"
        ).run(JSON.stringify(parsed), Date.now());
      }
    }

    db.exec('COMMIT');
    return true;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/* Categories DB Helpers                                                      */
/* -------------------------------------------------------------------------- */

interface CategoryRow {
  id: string;
  name: string;
  roman: string;
  tagline: string;
  description: string;
  hero_product_id: string;
  image: string;
  sort_order: number;
}

function rowToCategory(r: CategoryRow): StorefrontCategory {
  return {
    id: r.id,
    name: r.name,
    roman: r.roman,
    tagline: r.tagline,
    description: r.description,
    heroProductId: r.hero_product_id,
    image: r.image || undefined,
    sortOrder: r.sort_order,
  };
}

export function listCategories(): StorefrontCategory[] {
  const rows = db
    .prepare('SELECT id, name, roman, tagline, description, hero_product_id, image, sort_order FROM categories ORDER BY sort_order ASC, name ASC')
    .all() as unknown as CategoryRow[];
  return rows.map(rowToCategory);
}

export function createCategory(input: {
  name: string;
  roman?: string;
  tagline?: string;
  description?: string;
  heroProductId?: string;
  image?: string;
  sortOrder?: number;
}): StorefrontCategory {
  const cleanName = input.name.trim().slice(0, 60);
  if (!cleanName) throw new Error('CATEGORY_NAME_REQUIRED');
  const existingName = db.prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)').get(cleanName);
  if (existingName) throw new Error('CATEGORY_EXISTS');

  const id = sanitizeSlug(cleanName) || `cat-${Date.now()}`;
  let finalId = id;
  let counter = 2;
  while (db.prepare('SELECT id FROM categories WHERE id = ?').get(finalId)) {
    finalId = `${id}-${counter++}`;
  }
  const now = Date.now();
  const maxSort = (
    db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM categories').get() as { m: number }
  ).m;
  const safeImage = input.image && isSafeImageUrl(input.image) ? input.image.trim() : '';

  db.prepare(`
    INSERT INTO categories (id, name, roman, tagline, description, hero_product_id, image, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    finalId,
    cleanName,
    (input.roman ?? 'VI').trim().slice(0, 10),
    (input.tagline ?? '').trim().slice(0, 140),
    (input.description ?? '').trim().slice(0, 500),
    (input.heroProductId ?? 'oud-celeste').trim().slice(0, 64),
    safeImage,
    Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : maxSort + 1,
    now,
    now
  );

  const row = db
    .prepare('SELECT id, name, roman, tagline, description, hero_product_id, image, sort_order FROM categories WHERE id = ?')
    .get(finalId) as unknown as CategoryRow;
  return rowToCategory(row);
}

export function updateCategory(
  id: string,
  patch: Partial<{
    name: string;
    roman: string;
    tagline: string;
    description: string;
    heroProductId: string;
    image: string;
    sortOrder: number;
  }>
): StorefrontCategory | null {
  const existing = db
    .prepare('SELECT id, name, roman, tagline, description, hero_product_id, image, sort_order FROM categories WHERE id = ?')
    .get(id) as unknown as CategoryRow | undefined;
  if (!existing) return null;

  const nextName =
    typeof patch.name === 'string' && patch.name.trim()
      ? patch.name.trim().slice(0, 60)
      : existing.name;

  if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
    const dup = db
      .prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?')
      .get(nextName, id);
    if (dup) throw new Error('CATEGORY_EXISTS');
  }

  const nextImage =
    typeof patch.image === 'string'
      ? patch.image.trim() === ''
        ? ''
        : isSafeImageUrl(patch.image)
        ? patch.image.trim()
        : existing.image
      : existing.image;

  const now = Date.now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      UPDATE categories SET name = ?, roman = ?, tagline = ?, description = ?, hero_product_id = ?, image = ?, sort_order = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextName,
      typeof patch.roman === 'string' ? patch.roman.trim().slice(0, 10) : existing.roman,
      typeof patch.tagline === 'string' ? patch.tagline.trim().slice(0, 140) : existing.tagline,
      typeof patch.description === 'string'
        ? patch.description.trim().slice(0, 500)
        : existing.description,
      typeof patch.heroProductId === 'string' && patch.heroProductId.trim()
        ? patch.heroProductId.trim().slice(0, 64)
        : existing.hero_product_id,
      nextImage,
      patch.sortOrder !== undefined && Number.isFinite(patch.sortOrder)
        ? Math.floor(patch.sortOrder)
        : existing.sort_order,
      now,
      id
    );

    if (nextName !== existing.name) {
      db.prepare('UPDATE products SET family = ?, updated_at = ? WHERE LOWER(family) = LOWER(?)').run(
        nextName,
        now,
        existing.name
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const row = db
    .prepare('SELECT id, name, roman, tagline, description, hero_product_id, image, sort_order FROM categories WHERE id = ?')
    .get(id) as unknown as CategoryRow;
  return rowToCategory(row);
}

export function deleteCategory(id: string): boolean {
  const res = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

/* -------------------------------------------------------------------------- */
/* Reviews DB Helpers                                                         */
/* -------------------------------------------------------------------------- */

interface ReviewRow {
  id: string;
  author_name: string;
  fragrance_id: string;
  rating: number;
  comment: string;
  date: string;
  is_approved: number;
  created_at: number;
}

function rowToReview(r: ReviewRow): ManagedReview {
  return {
    id: r.id,
    authorName: r.author_name,
    fragranceId: r.fragrance_id,
    rating: r.rating,
    comment: r.comment,
    date: r.date,
    isApproved: r.is_approved === 1,
    createdAt: r.created_at,
  };
}

export function listReviews(includeUnapproved = false): ManagedReview[] {
  const query = includeUnapproved
    ? 'SELECT * FROM reviews ORDER BY created_at DESC'
    : 'SELECT * FROM reviews WHERE is_approved = 1 ORDER BY created_at DESC';
  const rows = db.prepare(query).all() as unknown as ReviewRow[];
  return rows.map(rowToReview);
}

export function createReview(input: {
  authorName: string;
  fragranceId: string;
  rating: number;
  comment: string;
  isApproved?: boolean;
}): ManagedReview {
  const id = `rev_${crypto.randomUUID()}`;
  const now = Date.now();
  const dateStr = new Date(now).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const rating = Math.max(1, Math.min(5, Math.floor(Number(input.rating) || 5)));

  db.prepare(`
    INSERT INTO reviews (id, author_name, fragrance_id, rating, comment, date, is_approved, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.authorName.trim().slice(0, 80),
    input.fragranceId.trim().slice(0, 64),
    rating,
    input.comment.trim().slice(0, 800),
    dateStr,
    input.isApproved === false ? 0 : 1,
    now
  );

  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as ReviewRow;
  return rowToReview(row);
}

export function updateReview(
  id: string,
  patch: Partial<{ authorName: string; fragranceId: string; rating: number; comment: string; isApproved: boolean }>
): ManagedReview | null {
  const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as
    | ReviewRow
    | undefined;
  if (!existing) return null;

  db.prepare(`
    UPDATE reviews SET author_name = ?, fragrance_id = ?, rating = ?, comment = ?, is_approved = ?
    WHERE id = ?
  `).run(
    typeof patch.authorName === 'string' && patch.authorName.trim()
      ? patch.authorName.trim().slice(0, 80)
      : existing.author_name,
    typeof patch.fragranceId === 'string' && patch.fragranceId.trim()
      ? patch.fragranceId.trim().slice(0, 64)
      : existing.fragrance_id,
    patch.rating !== undefined
      ? Math.max(1, Math.min(5, Math.floor(Number(patch.rating) || existing.rating)))
      : existing.rating,
    typeof patch.comment === 'string' && patch.comment.trim()
      ? patch.comment.trim().slice(0, 800)
      : existing.comment,
    patch.isApproved !== undefined ? (patch.isApproved ? 1 : 0) : existing.is_approved,
    id
  );

  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as ReviewRow;
  return rowToReview(row);
}

export function deleteReview(id: string): boolean {
  const res = db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

/* -------------------------------------------------------------------------- */
/* Site Content DB Helpers                                                    */
/* -------------------------------------------------------------------------- */

export function getSiteContent(): SiteContentBundle {
  const rows = db.prepare('SELECT key, value_json FROM site_content').all() as Array<{
    key: string;
    value_json: string;
  }>;
  const map = new Map<string, unknown>();
  for (const r of rows) {
    map.set(r.key, safeJsonParse(r.value_json, null));
  }

  return {
    hero: {
      ...DEFAULT_SITE_CONTENT.hero,
      ...((map.get('hero') as Partial<SiteContentBundle['hero']>) || {}),
    },
    announcement: {
      ...DEFAULT_SITE_CONTENT.announcement,
      ...((map.get('announcement') as Partial<SiteContentBundle['announcement']>) || {}),
    },
    promoBanners: {
      ...DEFAULT_SITE_CONTENT.promoBanners,
      ...((map.get('promoBanners') as Partial<SiteContentBundle['promoBanners']>) || {}),
    },
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      ...((map.get('about') as Partial<SiteContentBundle['about']>) || {}),
    },
    contact: {
      ...DEFAULT_SITE_CONTENT.contact,
      ...((map.get('contact') as Partial<SiteContentBundle['contact']>) || {}),
    },
    bestSellerIds: Array.isArray(map.get('bestSellerIds'))
      ? (map.get('bestSellerIds') as string[]).filter((s) => typeof s === 'string').slice(0, 8)
      : DEFAULT_SITE_CONTENT.bestSellerIds,
  };
}

const VALID_CONTENT_SECTIONS = new Set([
  'hero',
  'announcement',
  'promoBanners',
  'about',
  'contact',
  'bestSellerIds',
]);

export function updateSiteContentSection(
  section: string,
  payload: unknown
): SiteContentBundle | null {
  if (!VALID_CONTENT_SECTIONS.has(section)) return null;
  const current = getSiteContent();
  let nextValue: unknown;

  if (section === 'bestSellerIds') {
    if (!Array.isArray(payload)) return null;
    nextValue = payload.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 8);
  } else {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    const obj = payload as Record<string, unknown>;
    const existingObj = current[section as Exclude<keyof SiteContentBundle, 'bestSellerIds'>] as unknown as Record<string, string>;
    const cleaned: Record<string, string> = { ...existingObj };
    for (const [k, defaultVal] of Object.entries(existingObj)) {
      if (typeof obj[k] === 'string') {
        const str = (obj[k] as string).trim().slice(0, 1000);
        if (k.toLowerCase().includes('image')) {
          cleaned[k] = str && isSafeImageUrl(str) ? str : defaultVal;
        } else {
          cleaned[k] = str;
        }
      }
    }
    nextValue = cleaned;
  }

  db.prepare(
    'INSERT OR REPLACE INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?)'
  ).run(section, JSON.stringify(nextValue), Date.now());

  return getSiteContent();
}

/* -------------------------------------------------------------------------- */
/* Admin Authentication & Sessions                                            */
/* -------------------------------------------------------------------------- */

function getEnvAdminStatus(): {
  creds: { email: string; passwordHash: string } | null;
  envPartial: boolean;
  envHashInvalid: boolean;
} {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  if (!email && !passwordHash) {
    return { creds: null, envPartial: false, envHashInvalid: false };
  }
  if (!email || !passwordHash) {
    return { creds: null, envPartial: true, envHashInvalid: false };
  }
  const envHashInvalid = !isValidScryptHash(passwordHash);
  return { creds: { email, passwordHash }, envPartial: false, envHashInvalid };
}

function getEnvAdminCredentials(): { email: string; passwordHash: string } | null {
  return getEnvAdminStatus().creds;
}

function getClaimedAdminCredentials(): { email: string; passwordHash: string } | null {
  const emailRow = db
    .prepare("SELECT value FROM admin_settings WHERE key = 'admin_email'")
    .get() as { value: string } | undefined;
  const hashRow = db
    .prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'")
    .get() as { value: string } | undefined;
  if (!emailRow?.value || !hashRow?.value) return null;
  return { email: emailRow.value.trim().toLowerCase(), passwordHash: hashRow.value.trim() };
}

export function getAdminAuthStatus(): {
  envConfigured: boolean;
  setupRequired: boolean;
  envPartial: boolean;
  envHashInvalid: boolean;
} {
  const env = getEnvAdminStatus();
  if (env.creds) {
    return {
      envConfigured: true,
      setupRequired: false,
      envPartial: false,
      envHashInvalid: env.envHashInvalid,
    };
  }
  if (env.envPartial) {
    return {
      envConfigured: false,
      setupRequired: false,
      envPartial: true,
      envHashInvalid: false,
    };
  }
  const claimed = getClaimedAdminCredentials();
  return {
    envConfigured: false,
    setupRequired: !claimed,
    envPartial: false,
    envHashInvalid: false,
  };
}

export function setupInitialAdmin(
  email: string,
  password: string
): { email: string; token: string } {
  const status = getAdminAuthStatus();
  if (status.envConfigured || status.envPartial || !status.setupRequired) {
    throw new Error('ADMIN_ALREADY_CONFIGURED');
  }

  const normalizedEmail = normalizeEmail(email);
  const passwordHash = hashPassword(password);
  const now = Date.now();

  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db
      .prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'")
      .get();
    if (existing) {
      throw new Error('ADMIN_ALREADY_CONFIGURED');
    }
    db.prepare(
      "INSERT INTO admin_settings (key, value, updated_at) VALUES ('admin_email', ?, ?)"
    ).run(normalizedEmail, now);
    db.prepare(
      "INSERT INTO admin_settings (key, value, updated_at) VALUES ('admin_password_hash', ?, ?)"
    ).run(passwordHash, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const token = createAdminSession(normalizedEmail);
  return { email: normalizedEmail, token };
}

export function authenticateAdmin(
  email: string,
  password: string
): { email: string; token: string } | null {
  // Configured environment credentials always override any claimed fallback hash
  const creds = getEnvAdminCredentials() ?? getClaimedAdminCredentials();
  if (!creds) return null;

  const normalizedEmail = normalizeEmail(email);
  const emailBuf = Buffer.from(normalizedEmail);
  const expectedBuf = Buffer.from(creds.email);
  const emailMatch =
    emailBuf.length === expectedBuf.length && crypto.timingSafeEqual(emailBuf, expectedBuf);

  const passwordMatch = verifyPassword(password, creds.passwordHash);
  if (!emailMatch || !passwordMatch) {
    return null;
  }

  const token = createAdminSession(creds.email);
  return { email: creds.email, token };
}

export function createAdminSession(adminEmail: string): string {
  const now = Date.now();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(now);
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare(
    'INSERT INTO admin_sessions (token_hash, admin_email, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(hashToken(token), adminEmail, now, now + ADMIN_SESSION_TTL_MS);
  return token;
}

export function verifyAdminSessionToken(token: string): { email: string } | null {
  if (!token || typeof token !== 'string') return null;
  const tokenHash = hashToken(token);
  const now = Date.now();

  const row = db
    .prepare('SELECT admin_email, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { admin_email: string; expires_at: number } | undefined;

  if (!row) return null;
  if (row.expires_at <= now) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return { email: row.admin_email };
}

export function revokeAdminSessionToken(token: string): void {
  if (!token || typeof token !== 'string') return;
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(token));
}

/* -------------------------------------------------------------------------- */
/* Customer Auth & Private Cart (Reads live products table!)                  */
/* -------------------------------------------------------------------------- */

function resolveCanonicalCartItem(
  input: CartMutationInput
): (Omit<ServerBagItem, 'quantity'> & { quantity: number }) | null {
  const qty = Math.max(1, Math.min(50, Math.floor(Number(input.quantity) || 1)));
  const activeProducts = listProducts(false);

  if (input.type === 'discovery-trio') {
    const validNames = (Array.isArray(input.discoverySelection) ? input.discoverySelection : [])
      .filter((n): n is string => typeof n === 'string')
      .map((n) => n.trim())
      .filter((n) => activeProducts.some((f) => f.name === n))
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
  const frag = activeProducts.find((f) => f.id === input.fragranceId);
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

export function createUserAccount(
  name: string,
  email: string,
  password: string
): { user: AuthUser; token: string } {
  const normalizedEmail = normalizeEmail(email);
  const cleanName = name.trim().slice(0, 80) || normalizedEmail.split('@')[0] || 'Collector';

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as
    | { id: string }
    | undefined;
  if (existing) {
    throw new Error('EMAIL_EXISTS');
  }

  const userId = `usr_${crypto.randomUUID()}`;
  const passwordHash = hashPassword(password);
  const now = Date.now();

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, is_disabled, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).run(userId, cleanName, normalizedEmail, passwordHash, now);

  const token = createSession(userId);
  return {
    user: { id: userId, name: cleanName, email: normalizedEmail },
    token,
  };
}

export function authenticateUser(
  email: string,
  password: string
): { user: AuthUser; token: string } | null {
  const normalizedEmail = normalizeEmail(email);
  const row = db
    .prepare('SELECT id, name, email, password_hash, is_disabled FROM users WHERE email = ?')
    .get(normalizedEmail) as
    | { id: string; name: string; email: string; password_hash: string; is_disabled: number }
    | undefined;

  if (!row) return null;
  if (row.is_disabled === 1) {
    throw new Error('ACCOUNT_DISABLED');
  }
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
      `SELECT u.id, u.name, u.email, u.is_disabled, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | { id: string; name: string; email: string; is_disabled: number; expires_at: number }
    | undefined;

  if (!row) return null;
  if (row.is_disabled === 1 || row.expires_at <= now) {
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

function upsertCanonicalItemForUser(
  userId: string,
  item: Omit<ServerBagItem, 'quantity'> & { quantity: number }
): void {
  const now = Date.now();
  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND item_key = ?')
    .get(userId, item.key) as { id: number; quantity: number } | undefined;

  if (existing) {
    const nextQty = Math.min(99, existing.quantity + item.quantity);
    db.prepare(
      'UPDATE cart_items SET quantity = ?, unit_price_usd = ?, updated_at = ? WHERE id = ? AND user_id = ?'
    ).run(nextQty, item.unitPriceUsd, now, existing.id, userId);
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

  const frag = getProductById(target.fragrance_id);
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

export function mergeGuestCartIntoUser(
  userId: string,
  guestItems: CartMutationInput[]
): ServerBagItem[] {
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

/* -------------------------------------------------------------------------- */
/* Orders & Customers Admin Helpers                                           */
/* -------------------------------------------------------------------------- */

export function getUserOrders(userId: string): ServerOrderRecord[] {
  const rows = db
    .prepare(
      `SELECT id, order_number, date, customer_name, city, total_usd, status, payment_status, items_summary, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(userId) as Array<{
      id: number;
      order_number: string;
      date: string;
      customer_name: string;
      city: string;
      total_usd: number;
      status: string;
      payment_status: string;
      items_summary: string;
      created_at: number;
    }>;

  return rows.map((r) => ({
    id: r.id,
    orderNumber: r.order_number,
    date: r.date,
    customerName: r.customer_name,
    city: r.city,
    totalUsd: r.total_usd,
    status: r.status,
    paymentStatus: r.payment_status,
    itemsSummary: r.items_summary,
    createdAt: r.created_at,
  }));
}

export function listAllOrdersAdmin(): ServerOrderRecord[] {
  const rows = db
    .prepare(
      `SELECT o.id, o.user_id, u.email AS user_email, o.order_number, o.date,
              o.customer_name, o.customer_email, o.customer_phone, o.address,
              o.postal_code, o.notes, o.admin_notes, o.city, o.total_usd,
              o.status, o.payment_status, o.items_summary, o.created_at
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC, o.id DESC`
    )
    .all() as Array<{
      id: number;
      user_id: string;
      user_email: string | null;
      order_number: string;
      date: string;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      address: string;
      postal_code: string;
      notes: string;
      admin_notes: string;
      city: string;
      total_usd: number;
      status: string;
      payment_status: string;
      items_summary: string;
      created_at: number;
    }>;

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userEmail: r.user_email ?? undefined,
    orderNumber: r.order_number,
    date: r.date,
    customerName: r.customer_name,
    customerEmail: r.customer_email || r.user_email || '',
    customerPhone: r.customer_phone,
    address: r.address,
    postalCode: r.postal_code,
    notes: r.notes,
    adminNotes: r.admin_notes,
    city: r.city,
    totalUsd: r.total_usd,
    status: r.status,
    paymentStatus: r.payment_status,
    itemsSummary: r.items_summary,
    createdAt: r.created_at,
  }));
}

export function updateOrderAdmin(
  id: number,
  patch: Partial<{ status: string; paymentStatus: string; adminNotes: string }>
): ServerOrderRecord | null {
  const existing = db.prepare('SELECT id, status, payment_status, admin_notes FROM orders WHERE id = ?').get(id) as
    | { id: number; status: string; payment_status: string; admin_notes: string }
    | undefined;
  if (!existing) return null;

  db.prepare(
    'UPDATE orders SET status = ?, payment_status = ?, admin_notes = ? WHERE id = ?'
  ).run(
    typeof patch.status === 'string' && patch.status.trim()
      ? patch.status.trim().slice(0, 120)
      : existing.status,
    typeof patch.paymentStatus === 'string' && patch.paymentStatus.trim()
      ? patch.paymentStatus.trim().slice(0, 60)
      : existing.payment_status,
    typeof patch.adminNotes === 'string'
      ? patch.adminNotes.trim().slice(0, 500)
      : existing.admin_notes,
    id
  );

  return listAllOrdersAdmin().find((o) => o.id === id) ?? null;
}

export function deleteOrderAdmin(id: number): boolean {
  const res = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function listCustomersAdmin(): ManagedCustomer[] {
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.is_disabled, u.created_at,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(CASE WHEN LOWER(o.status) NOT LIKE '%cancel%' THEN o.total_usd ELSE 0 END), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all() as Array<{
      id: string;
      name: string;
      email: string;
      is_disabled: number;
      created_at: number;
      order_count: number;
      total_spent: number;
    }>;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    isDisabled: r.is_disabled === 1,
    orderCount: Number(r.order_count) || 0,
    totalSpentUsd: Number(r.total_spent) || 0,
    createdAt: r.created_at,
  }));
}

export function updateCustomerAdmin(
  id: string,
  patch: Partial<{ name: string; isDisabled: boolean }>
): ManagedCustomer | null {
  const existing = db.prepare('SELECT id, name, is_disabled FROM users WHERE id = ?').get(id) as
    | { id: string; name: string; is_disabled: number }
    | undefined;
  if (!existing) return null;

  const nextName =
    typeof patch.name === 'string' && patch.name.trim()
      ? patch.name.trim().slice(0, 80)
      : existing.name;
  const nextDisabled =
    patch.isDisabled !== undefined ? (patch.isDisabled ? 1 : 0) : existing.is_disabled;

  db.prepare('UPDATE users SET name = ?, is_disabled = ? WHERE id = ?').run(
    nextName,
    nextDisabled,
    id
  );

  // Immediately revoke active customer sessions when account is disabled
  if (nextDisabled === 1) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  }

  return listCustomersAdmin().find((c) => c.id === id) ?? null;
}

export function deleteCustomerAdmin(id: string): boolean {
  const res = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return Number(res.changes) > 0;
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
        user_id, order_number, date, customer_name, city, total_usd, status,
        payment_status, customer_email, customer_phone, address, postal_code, notes,
        items_summary, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      String(order.orderNumber).slice(0, 40),
      String(order.date).slice(0, 40),
      String(order.customerName).slice(0, 100),
      String(order.city).slice(0, 80),
      Number(order.totalUsd) || 0,
      String(order.status).slice(0, 120),
      String(order.paymentStatus || 'Pending').slice(0, 60),
      String(order.customerEmail || '').slice(0, 120),
      String(order.customerPhone || '').slice(0, 40),
      String(order.address || '').slice(0, 240),
      String(order.postalCode || '').slice(0, 32),
      String(order.notes || '').slice(0, 500),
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

/* -------------------------------------------------------------------------- */
/* Uploaded Media & Admin Activity Log                                        */
/* -------------------------------------------------------------------------- */

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

function detectSafeImageMime(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function saveUploadedImage(input: {
  filename: string;
  declaredMimeType: string;
  dataBase64: string;
}): UploadedImageMeta {
  const cleanName = (input.filename || 'image')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80) || 'image';

  const allowedDeclared = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
  const declared = (input.declaredMimeType || '').toLowerCase();
  if (!allowedDeclared.has(declared)) {
    throw new Error('INVALID_IMAGE_TYPE');
  }

  const rawBase64 = input.dataBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
  if (!rawBase64 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
    throw new Error('INVALID_IMAGE_DATA');
  }

  const buf = Buffer.from(rawBase64, 'base64');
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
    throw new Error('INVALID_IMAGE_SIZE');
  }

  const detectedMime = detectSafeImageMime(buf);
  if (!detectedMime) {
    throw new Error('INVALID_IMAGE_TYPE');
  }

  const id = `img_${crypto.randomUUID().replace(/-/g, '')}`;
  const now = Date.now();
  db.prepare(
    'INSERT INTO uploaded_images (id, filename, mime_type, size_bytes, data_base64, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, cleanName, detectedMime, buf.length, buf.toString('base64'), now);

  return {
    id,
    filename: cleanName,
    mimeType: detectedMime,
    sizeBytes: buf.length,
    url: `/api/media/${id}`,
    createdAt: now,
  };
}

export function listUploadedImages(): UploadedImageMeta[] {
  const rows = db
    .prepare(
      'SELECT id, filename, mime_type, size_bytes, created_at FROM uploaded_images ORDER BY created_at DESC'
    )
    .all() as Array<{
      id: string;
      filename: string;
      mime_type: string;
      size_bytes: number;
      created_at: number;
    }>;

  return rows.map((r) => ({
    id: r.id,
    filename: r.filename,
    mimeType: r.mime_type,
    sizeBytes: r.size_bytes,
    url: `/api/media/${r.id}`,
    createdAt: r.created_at,
  }));
}

export function getUploadedImageData(
  id: string
): { mimeType: string; buffer: Buffer } | null {
  if (!/^img_[a-f0-9]{32}$/.test(id)) return null;
  const row = db
    .prepare('SELECT mime_type, data_base64 FROM uploaded_images WHERE id = ?')
    .get(id) as { mime_type: string; data_base64: string } | undefined;
  if (!row) return null;
  return {
    mimeType: row.mime_type,
    buffer: Buffer.from(row.data_base64, 'base64'),
  };
}

export function deleteUploadedImage(id: string): boolean {
  if (!/^img_[a-f0-9]{32}$/.test(id)) return false;
  const res = db.prepare('DELETE FROM uploaded_images WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function logAdminActivity(
  adminEmail: string,
  action: string,
  target: string,
  details = ''
): void {
  const now = Date.now();
  db.prepare(
    'INSERT INTO admin_activity_log (admin_email, action, target, details, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(
    adminEmail.trim().slice(0, 120),
    action.trim().slice(0, 80),
    target.trim().slice(0, 140),
    details.trim().slice(0, 240),
    now
  );
  // Keep latest 250 activity entries
  db.prepare(
    'DELETE FROM admin_activity_log WHERE id NOT IN (SELECT id FROM admin_activity_log ORDER BY created_at DESC, id DESC LIMIT 250)'
  ).run();
}

export function listAdminActivity(limit = 40): AdminActivityEntry[] {
  const safeLimit = Math.max(1, Math.min(200, Math.floor(Number(limit) || 40)));
  const rows = db
    .prepare(
      'SELECT id, admin_email, action, target, details, created_at FROM admin_activity_log ORDER BY created_at DESC, id DESC LIMIT ?'
    )
    .all(safeLimit) as Array<{
      id: number;
      admin_email: string;
      action: string;
      target: string;
      details: string;
      created_at: number;
    }>;

  return rows.map((r) => ({
    id: r.id,
    adminEmail: r.admin_email,
    action: r.action,
    target: r.target,
    details: r.details,
    createdAt: r.created_at,
  }));
}

/* -------------------------------------------------------------------------- */
/* Admin Dashboard Aggregates                                                 */
/* -------------------------------------------------------------------------- */

export function getAdminDashboardMetrics(): AdminDashboardMetrics {
  const products = listProducts(true);
  const categories = listCategories();
  const orders = listAllOrdersAdmin();
  const customers = listCustomersAdmin();
  const recentActivity = listAdminActivity(10);

  const totalRevenueUsd = orders
    .filter((o) => !o.status.toLowerCase().includes('cancel'))
    .reduce((sum, o) => sum + (Number(o.totalUsd) || 0), 0);

  const statusMap = new Map<string, number>();
  for (const o of orders) {
    const key = o.status || 'Pending';
    statusMap.set(key, (statusMap.get(key) ?? 0) + 1);
  }

  const categoryMap = new Map<string, number>();
  for (const p of products) {
    categoryMap.set(p.family, (categoryMap.get(p.family) ?? 0) + 1);
  }

  // Last 7 days real sales aggregation
  const now = new Date();
  const dayBuckets: Array<{ key: string; label: string; revenueUsd: number; orders: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dayBuckets.push({ key, label, revenueUsd: 0, orders: 0 });
  }
  const bucketMap = new Map(dayBuckets.map((b) => [b.key, b]));
  for (const o of orders) {
    if (o.status.toLowerCase().includes('cancel')) continue;
    const d = new Date(o.createdAt ?? Date.now());
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.revenueUsd += Number(o.totalUsd) || 0;
      bucket.orders += 1;
    }
  }

  return {
    totalProducts: products.length,
    activeProducts: products.filter((p) => p.isActive).length,
    lowStockProducts: products.filter((p) => p.stock <= 5).length,
    totalCategories: categories.length,
    totalOrders: orders.length,
    totalCustomers: customers.length,
    totalRevenueUsd,
    recentOrders: orders.slice(0, 6),
    recentActivity,
    ordersByStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    revenueByCategory: Array.from(categoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    salesOverview: dayBuckets.map(({ label, revenueUsd, orders: ordCount }) => ({
      label,
      revenueUsd,
      orders: ordCount,
    })),
  };
}
