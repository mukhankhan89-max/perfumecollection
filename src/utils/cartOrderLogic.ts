import { FRAGRANCES, Fragrance } from '../data/fragrances';
import type { BagItem } from '../components/ModalsAndDrawers';

export const CART_STORAGE_KEYS = {
  GUEST_BAG: 'aura_noir_guest_bag_v1',
  PENDING_CHECKOUT_PREFIX: 'aura_noir_pending_checkout_v2_',
  LEGACY_BAG: 'aura_noir_bag_v1',
  LEGACY_ORDERS: 'aura_noir_orders_v1',
  LEGACY_PENDING_CHECKOUT: 'aura_noir_pending_checkout_v1',
  LEGACY_CLIENT_NAME: 'aura_noir_client_name',
  LEGACY_CLIENT_EMAIL: 'aura_noir_client_email',
} as const;

export interface OrderedItemSnapshot {
  key: string;
  quantity: number;
}

export interface PendingWhatsAppOrder {
  url: string;
  message: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  address?: string;
  postalCode?: string;
  notes?: string;
  city: string;
  itemsSummary: string;
  grandTotalUsd: number;
  orderedItems: OrderedItemSnapshot[];
  isNumberConfigured: boolean;
  createdAt: number;
}

export interface SerializedBagItem {
  key: string;
  type: 'fragrance' | 'discovery-trio';
  fragranceId?: string;
  sizeMl?: 50 | 100;
  engraving?: string;
  discoverySelection?: string[];
  unitPriceUsd: number;
  quantity: number;
}

export function clearLegacySharedStorage(storage?: Storage): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.removeItem(CART_STORAGE_KEYS.LEGACY_BAG);
    target.removeItem(CART_STORAGE_KEYS.LEGACY_ORDERS);
    target.removeItem(CART_STORAGE_KEYS.LEGACY_PENDING_CHECKOUT);
    target.removeItem(CART_STORAGE_KEYS.LEGACY_CLIENT_NAME);
    target.removeItem(CART_STORAGE_KEYS.LEGACY_CLIENT_EMAIL);
  } catch {
    // Ignore storage quota errors
  }
}

export function serializeBagItems(items: BagItem[]): SerializedBagItem[] {
  return items.map((item) => ({
    key: item.key,
    type: item.type,
    fragranceId: item.fragrance?.id,
    sizeMl: item.sizeMl,
    engraving: item.engraving,
    discoverySelection: item.discoverySelection,
    unitPriceUsd: item.unitPriceUsd,
    quantity: item.quantity,
  }));
}

export function deserializeBagItems(
  raw: string | null,
  fallback: BagItem[],
  catalog: Fragrance[] = FRAGRANCES
): BagItem[] {
  if (raw === null) return fallback;
  try {
    const parsed = JSON.parse(raw) as SerializedBagItem[];
    if (!Array.isArray(parsed)) return fallback;
    return parsed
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
  } catch {
    return fallback;
  }
}

export function createOrderSnapshot(items: BagItem[]): OrderedItemSnapshot[] {
  return items.map((item) => ({
    key: item.key,
    quantity: Math.max(1, item.quantity),
  }));
}

/**
 * Deducts ONLY the items & quantities from a confirmed checkout snapshot.
 */
export function deductOrderedSnapshot(
  currentBag: BagItem[],
  orderedItems?: OrderedItemSnapshot[]
): BagItem[] {
  if (!orderedItems || orderedItems.length === 0) {
    return [];
  }

  const orderedQtyByKey = new Map<string, number>();
  for (const entry of orderedItems) {
    orderedQtyByKey.set(
      entry.key,
      (orderedQtyByKey.get(entry.key) ?? 0) + Math.max(1, entry.quantity)
    );
  }

  return currentBag
    .map((item) => {
      const orderedQty = orderedQtyByKey.get(item.key);
      if (!orderedQty) return item;
      const remainingQty = item.quantity - orderedQty;
      return remainingQty > 0 ? { ...item, quantity: remainingQty } : null;
    })
    .filter((item): item is BagItem => item !== null);
}

export function loadGuestBagFromStorage(storage?: Storage): BagItem[] {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return [];
  try {
    return deserializeBagItems(target.getItem(CART_STORAGE_KEYS.GUEST_BAG), []);
  } catch {
    return [];
  }
}

export function saveBagToStorage(items: BagItem[], storage?: Storage): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(CART_STORAGE_KEYS.GUEST_BAG, JSON.stringify(serializeBagItems(items)));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGuestBagFromStorage(storage?: Storage): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.removeItem(CART_STORAGE_KEYS.GUEST_BAG);
  } catch {
    // Ignore storage quota errors
  }
}

function getPendingCheckoutKey(scope = 'guest'): string {
  return `${CART_STORAGE_KEYS.PENDING_CHECKOUT_PREFIX}${scope}`;
}

export function loadPendingCheckout(
  scope = 'guest',
  storage?: Storage
): PendingWhatsAppOrder | null {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return null;
  try {
    const raw = target.getItem(getPendingCheckoutKey(scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingWhatsAppOrder;
    if (
      !parsed ||
      typeof parsed.orderNumber !== 'string' ||
      !Array.isArray(parsed.orderedItems) ||
      parsed.orderedItems.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePendingCheckout(
  pending: PendingWhatsAppOrder,
  scope = 'guest',
  storage?: Storage
): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(getPendingCheckoutKey(scope), JSON.stringify(pending));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPendingCheckout(scope = 'guest', storage?: Storage): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.removeItem(getPendingCheckoutKey(scope));
  } catch {
    // Ignore storage quota errors
  }
}
