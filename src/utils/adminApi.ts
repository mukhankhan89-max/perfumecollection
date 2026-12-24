import type { ClientReview, Fragrance } from '../data/fragrances';
import type { SiteContentBundle, StorefrontCategory } from '../data/siteContent';

export interface AdminUser {
  email: string;
}

export interface AdminAuthState {
  authenticated: boolean;
  admin: AdminUser | null;
  token?: string;
  envConfigured: boolean;
  setupRequired: boolean;
  envPartial?: boolean;
  envHashInvalid?: boolean;
}

export interface ManagedProduct extends Fragrance {
  stock: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface ManagedOrder {
  id: number;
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

export interface ManagedCustomer {
  id: string;
  name: string;
  email: string;
  isDisabled: boolean;
  orderCount: number;
  totalSpentUsd: number;
  createdAt: number;
}

export interface ManagedReview extends ClientReview {
  isApproved: boolean;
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

export interface UploadedMediaItem {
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
  recentOrders: ManagedOrder[];
  recentActivity: AdminActivityEntry[];
  ordersByStatus: Array<{ status: string; count: number }>;
  revenueByCategory: Array<{ category: string; count: number }>;
  salesOverview: Array<{ label: string; revenueUsd: number; orders: number }>;
}

export interface StorefrontPayload {
  products: Fragrance[];
  categories: StorefrontCategory[];
  reviews: ClientReview[];
  content: SiteContentBundle;
}

// Held strictly in JS memory — never written to localStorage or sessionStorage
let inMemoryAdminToken: string | null = null;

export function setInMemoryAdminToken(token: string | null): void {
  inMemoryAdminToken = token;
}

export class AdminApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'AuraNoirAdmin');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAdminToken) {
    headers.set('X-Admin-Token', inMemoryAdminToken);
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new AdminApiError(res.status, msg);
  }
  return data as T;
}

export async function fetchStorefront(): Promise<StorefrontPayload> {
  const res = await fetch('/api/storefront', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to fetch storefront: ${res.status}`);
  }
  return (await res.json()) as StorefrontPayload;
}

export async function apiSubmitPublicReview(payload: {
  authorName: string;
  fragranceId: string;
  rating: number;
  comment: string;
}): Promise<ClientReview> {
  const res = await fetch('/api/reviews', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'AuraNoirWeb',
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { review?: ClientReview; error?: string };
  if (!res.ok || !data.review) {
    throw new Error(data.error || 'Could not submit review.');
  }
  return data.review;
}

export async function adminGetSession(): Promise<AdminAuthState> {
  const state = await adminRequest<AdminAuthState>('/api/admin/auth/me', { method: 'GET' });
  if (state.authenticated && state.token) {
    inMemoryAdminToken = state.token;
  } else if (!state.authenticated) {
    inMemoryAdminToken = null;
  }
  return state;
}

export async function adminSetup(email: string, password: string): Promise<{ admin: AdminUser; token: string }> {
  const res = await adminRequest<{ admin: AdminUser; token: string }>('/api/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  inMemoryAdminToken = res.token;
  return res;
}

export async function adminLogin(email: string, password: string): Promise<{ admin: AdminUser; token: string }> {
  const res = await adminRequest<{ admin: AdminUser; token: string }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  inMemoryAdminToken = res.token;
  return res;
}

export async function adminLogout(): Promise<void> {
  try {
    await adminRequest<{ ok: boolean }>('/api/admin/auth/logout', { method: 'POST' });
  } finally {
    inMemoryAdminToken = null;
  }
}

export async function adminGetDashboard(): Promise<AdminDashboardMetrics> {
  const res = await adminRequest<{ metrics: AdminDashboardMetrics }>('/api/admin/dashboard');
  return res.metrics;
}

export async function adminListProducts(): Promise<ManagedProduct[]> {
  const res = await adminRequest<{ products: ManagedProduct[] }>('/api/admin/products');
  return res.products;
}

export async function adminCreateProduct(payload: Record<string, unknown>): Promise<ManagedProduct> {
  const res = await adminRequest<{ product: ManagedProduct }>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.product;
}

export async function adminUpdateProduct(
  id: string,
  payload: Record<string, unknown>
): Promise<ManagedProduct> {
  const res = await adminRequest<{ product: ManagedProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.product;
}

export async function adminDeleteProduct(id: string): Promise<void> {
  await adminRequest<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminListCategories(): Promise<StorefrontCategory[]> {
  const res = await adminRequest<{ categories: StorefrontCategory[] }>('/api/admin/categories');
  return res.categories;
}

export async function adminCreateCategory(
  payload: Partial<StorefrontCategory> & { name: string }
): Promise<StorefrontCategory> {
  const res = await adminRequest<{ category: StorefrontCategory }>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.category;
}

export async function adminUpdateCategory(
  id: string,
  payload: Partial<StorefrontCategory>
): Promise<StorefrontCategory> {
  const res = await adminRequest<{ category: StorefrontCategory }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.category;
}

export async function adminDeleteCategory(id: string): Promise<void> {
  await adminRequest<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminListOrders(): Promise<ManagedOrder[]> {
  const res = await adminRequest<{ orders: ManagedOrder[] }>('/api/admin/orders');
  return res.orders;
}

export async function adminUpdateOrder(
  id: number,
  payload: { status?: string; paymentStatus?: string; adminNotes?: string }
): Promise<ManagedOrder> {
  const res = await adminRequest<{ order: ManagedOrder }>(`/api/admin/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.order;
}

export async function adminDeleteOrder(id: number): Promise<void> {
  await adminRequest<{ ok: boolean }>(`/api/admin/orders/${id}`, { method: 'DELETE' });
}

export async function adminListCustomers(): Promise<ManagedCustomer[]> {
  const res = await adminRequest<{ customers: ManagedCustomer[] }>('/api/admin/customers');
  return res.customers;
}

export async function adminUpdateCustomer(
  id: string,
  payload: { name?: string; isDisabled?: boolean }
): Promise<ManagedCustomer> {
  const res = await adminRequest<{ customer: ManagedCustomer }>(
    `/api/admin/customers/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.customer;
}

export async function adminDeleteCustomer(id: string): Promise<void> {
  await adminRequest<{ ok: boolean }>(`/api/admin/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminListReviews(): Promise<ManagedReview[]> {
  const res = await adminRequest<{ reviews: ManagedReview[] }>('/api/admin/reviews');
  return res.reviews;
}

export async function adminCreateReview(payload: {
  authorName: string;
  fragranceId: string;
  rating: number;
  comment: string;
  isApproved: boolean;
}): Promise<ManagedReview> {
  const res = await adminRequest<{ review: ManagedReview }>('/api/admin/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.review;
}

export async function adminUpdateReview(
  id: string,
  payload: Partial<{
    authorName: string;
    fragranceId: string;
    rating: number;
    comment: string;
    isApproved: boolean;
  }>
): Promise<ManagedReview> {
  const res = await adminRequest<{ review: ManagedReview }>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.review;
}

export async function adminDeleteReview(id: string): Promise<void> {
  await adminRequest<{ ok: boolean }>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminGetContent(): Promise<SiteContentBundle> {
  const res = await adminRequest<{ content: SiteContentBundle }>('/api/admin/content');
  return res.content;
}

export async function adminSaveContentSection(
  section: keyof SiteContentBundle,
  value: unknown
): Promise<SiteContentBundle> {
  const res = await adminRequest<{ content: SiteContentBundle }>(
    `/api/admin/content/${encodeURIComponent(section)}`,
    {
      method: 'PUT',
      body: JSON.stringify(value),
    }
  );
  return res.content;
}

export async function adminListMedia(): Promise<UploadedMediaItem[]> {
  const res = await adminRequest<{ items: UploadedMediaItem[] }>('/api/admin/media');
  return res.items;
}

export async function adminUploadImage(file: File): Promise<UploadedMediaItem> {
  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  if (!allowed.includes(file.type.toLowerCase())) {
    throw new Error('Only PNG, JPEG, and WebP images are supported.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Image file must be 2 MB or smaller.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const res = await adminRequest<{ item: UploadedMediaItem }>('/api/admin/media', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      dataBase64: dataUrl,
    }),
  });
  return res.item;
}

export async function adminDeleteMedia(id: string): Promise<void> {
  await adminRequest<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminListActivity(): Promise<AdminActivityEntry[]> {
  const res = await adminRequest<{ activity: AdminActivityEntry[] }>('/api/admin/activity');
  return res.activity;
}
