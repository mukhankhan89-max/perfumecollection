import { FRAGRANCES, Fragrance } from '../data/fragrances';
import type { BagItem, OrderRecord } from '../components/ModalsAndDrawers';
import type { OrderedItemSnapshot } from './cartOrderLogic';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface ServerBagItemPayload {
  key: string;
  type: 'fragrance' | 'discovery-trio';
  fragranceId?: string;
  sizeMl?: 50 | 100;
  engraving?: string;
  discoverySelection?: string[];
  unitPriceUsd: number;
  quantity: number;
}

export interface CartAddPayload {
  type: 'fragrance' | 'discovery-trio';
  fragranceId?: string;
  sizeMl?: 50 | 100;
  engraving?: string;
  discoverySelection?: string[];
  quantity?: number;
}

// Held strictly in JS memory (never localStorage or sessionStorage)
let inMemoryAuthToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'AuraNoirWeb');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(response.status, msg);
  }
  return data as T;
}

export function hydrateBagItems(
  serverItems: ServerBagItemPayload[],
  catalog: Fragrance[] = FRAGRANCES
): BagItem[] {
  if (!Array.isArray(serverItems)) return [];
  return serverItems
    .map((entry): BagItem | null => {
      if (!entry || typeof entry.key !== 'string') return null;
      if (entry.type === 'discovery-trio') {
        return {
          key: entry.key,
          type: 'discovery-trio',
          discoverySelection: Array.isArray(entry.discoverySelection)
            ? entry.discoverySelection
            : [],
          unitPriceUsd: Number(entry.unitPriceUsd) || 65,
          quantity: Math.max(1, Number(entry.quantity) || 1),
        };
      }
      const frag = catalog.find((f) => f.id === entry.fragranceId);
      if (!frag) return null;
      const sizeMl: 50 | 100 = entry.sizeMl === 100 ? 100 : 50;
      return {
        key: entry.key,
        type: 'fragrance',
        fragrance: frag,
        sizeMl,
        engraving: entry.engraving,
        unitPriceUsd: sizeMl === 100 ? frag.price100Usd : frag.price50Usd,
        quantity: Math.max(1, Number(entry.quantity) || 1),
      };
    })
    .filter((item): item is BagItem => item !== null);
}

export async function apiGetSession(): Promise<{ user: AuthUser | null; token?: string }> {
  return apiRequest<{ user: AuthUser | null; token?: string }>('/api/auth/me', {
    method: 'GET',
  });
}

export async function apiRegister(
  name: string,
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  return apiRequest<{ user: AuthUser; token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function apiLogin(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  return apiRequest<{ user: AuthUser; token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function apiLogout(): Promise<void> {
  try {
    await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    inMemoryAuthToken = null;
  }
}

export async function apiGetCart(catalog: Fragrance[] = FRAGRANCES): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>('/api/cart', {
    method: 'GET',
  });
  return hydrateBagItems(res.items, catalog);
}

export async function apiAddCartItem(
  payload: CartAddPayload,
  catalog: Fragrance[] = FRAGRANCES
): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return hydrateBagItems(res.items, catalog);
}

export async function apiUpdateCartItemQuantity(
  key: string,
  quantity: number,
  catalog: Fragrance[] = FRAGRANCES
): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>(
    `/api/cart/items/${encodeURIComponent(key)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }
  );
  return hydrateBagItems(res.items, catalog);
}

export async function apiSwitchCartItemSize(
  key: string,
  sizeMl: 50 | 100,
  catalog: Fragrance[] = FRAGRANCES
): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>(
    `/api/cart/items/${encodeURIComponent(key)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ sizeMl }),
    }
  );
  return hydrateBagItems(res.items, catalog);
}

export async function apiRemoveCartItem(
  key: string,
  catalog: Fragrance[] = FRAGRANCES
): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>(
    `/api/cart/items/${encodeURIComponent(key)}`,
    {
      method: 'DELETE',
    }
  );
  return hydrateBagItems(res.items, catalog);
}

export async function apiClearCart(catalog: Fragrance[] = FRAGRANCES): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>('/api/cart', {
    method: 'DELETE',
  });
  return hydrateBagItems(res.items, catalog);
}

export async function apiMergeGuestCart(
  items: CartAddPayload[],
  catalog: Fragrance[] = FRAGRANCES
): Promise<BagItem[]> {
  const res = await apiRequest<{ items: ServerBagItemPayload[] }>('/api/cart/merge', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
  return hydrateBagItems(res.items, catalog);
}

export async function apiGetOrders(): Promise<OrderRecord[]> {
  const res = await apiRequest<{ orders: OrderRecord[] }>('/api/orders', {
    method: 'GET',
  });
  return Array.isArray(res.orders) ? res.orders : [];
}

export async function apiPlaceOrder(
  order: OrderRecord,
  orderedItems?: OrderedItemSnapshot[],
  catalog: Fragrance[] = FRAGRANCES
): Promise<{ order: OrderRecord; items: BagItem[]; orders: OrderRecord[] }> {
  const res = await apiRequest<{
    order: OrderRecord;
    items: ServerBagItemPayload[];
    orders: OrderRecord[];
  }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ order, orderedItems }),
  });
  return {
    order: res.order,
    items: hydrateBagItems(res.items, catalog),
    orders: Array.isArray(res.orders) ? res.orders : [],
  };
}
