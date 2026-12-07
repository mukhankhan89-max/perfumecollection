import { Currency, DISCOVERY_TRIO_IMAGE, formatPrice } from '../data/fragrances';
import type { BagItem } from '../components/ModalsAndDrawers';

/**
 * ============================================================================
 * WHATSAPP BUSINESS CHECKOUT CONFIGURATION
 * ============================================================================
 * Enter your WhatsApp Business phone number below in international format,
 * including the country code WITHOUT '+', spaces, or special characters.
 *
 * Examples:
 *   France:        '33142685500'
 *   USA / Canada:  '12125550199'
 *   UK:            '447700900123'
 *   Pakistan:      '923001234567'
 *   UAE:           '971501234567'
 *
 * You may alternatively set VITE_WHATSAPP_BUSINESS_NUMBER in your environment.
 */
export const WHATSAPP_BUSINESS_NUMBER = '';

export function getWhatsAppBusinessNumber(): string {
  const envNumber =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_WHATSAPP_BUSINESS_NUMBER as string | undefined)
      : undefined;
  const raw = (envNumber ?? WHATSAPP_BUSINESS_NUMBER ?? '').trim();
  return raw.replace(/\D/g, '');
}

export function isWhatsAppBusinessNumberConfigured(): boolean {
  const digits = getWhatsAppBusinessNumber();
  return digits.length >= 8 && digits.length <= 15;
}

export interface CheckoutCustomerInfo {
  fullName: string;
  phoneNumber: string;
  whatsappNumber: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
}

export interface OrderPricingSummary {
  subtotalUsd: number;
  shippingUsd: number;
  discountUsd: number;
  grandTotalUsd: number;
  qualifiesForDiscoveryGift: boolean;
}

export function calculateOrderPricing(items: BagItem[]): OrderPricingSummary {
  const subtotalUsd = items.reduce(
    (sum, item) => sum + item.unitPriceUsd * item.quantity,
    0
  );
  const shippingUsd = 0; // Complimentary Worldwide Express Courier
  const discountUsd = 0;
  const grandTotalUsd = Math.max(0, subtotalUsd + shippingUsd - discountUsd);

  return {
    subtotalUsd,
    shippingUsd,
    discountUsd,
    grandTotalUsd,
    qualifiesForDiscoveryGift: subtotalUsd >= 200,
  };
}

function resolveProductAssetUrl(pathOrUrl: string | undefined): string | null {
  if (!pathOrUrl) return null;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
  }
  return null;
}

export function formatWhatsAppOrderMessage(
  customer: CheckoutCustomerInfo,
  items: BagItem[],
  currency: Currency,
  pricing: OrderPricingSummary
): string {
  const resolvedWhatsApp = customer.whatsappNumber.trim() || customer.phoneNumber.trim();
  const resolvedEmail = customer.email.trim() || 'Not provided';
  const resolvedPostal = customer.postalCode.trim();
  const resolvedNotes = customer.notes.trim() || 'None';

  const productBlocks = items
    .map((item, idx) => {
      const productName =
        item.type === 'discovery-trio'
          ? `Bespoke Discovery Trio (${item.discoverySelection?.join(', ') || '3 × 5 ML'})`
          : `${item.fragrance?.name ?? 'AURA NOIR Fragrance'} (${item.sizeMl ?? 50} ML${
              item.engraving ? ` · Engraved: ${item.engraving}` : ''
            })`;

      const lineTotalUsd = item.unitPriceUsd * item.quantity;
      const imageUrl =
        item.type === 'discovery-trio'
          ? resolveProductAssetUrl(DISCOVERY_TRIO_IMAGE)
          : resolveProductAssetUrl(item.fragrance?.image);

      const lines = [
        `${idx + 1}. Product Name: ${productName}`,
        `   Quantity: ${item.quantity}`,
        `   Unit Price: ${formatPrice(item.unitPriceUsd, currency)}`,
        `   Product Total: ${formatPrice(lineTotalUsd, currency)}`,
      ];

      if (imageUrl) {
        lines.push(`   Product Image: ${imageUrl}`);
      }

      return lines.join('\n');
    })
    .join('\n\n');

  const shippingLabel =
    pricing.shippingUsd === 0
      ? `Complimentary (${formatPrice(0, currency)})`
      : formatPrice(pricing.shippingUsd, currency);

  const discountLabel =
    pricing.discountUsd > 0
      ? `-${formatPrice(pricing.discountUsd, currency)}`
      : pricing.qualifiesForDiscoveryGift
      ? `${formatPrice(0, currency)} (Complimentary Discovery Trio Included)`
      : formatPrice(0, currency);

  const customerLines = [
    'Customer Information:',
    `Name: ${customer.fullName.trim()}`,
    `Phone: ${customer.phoneNumber.trim()}`,
    `WhatsApp: ${resolvedWhatsApp}`,
    `Email: ${resolvedEmail}`,
    `Delivery Address: ${customer.address.trim()}`,
    `City: ${customer.city.trim()}`,
  ];

  if (resolvedPostal) {
    customerLines.push(`Postal Code: ${resolvedPostal}`);
  }

  return [
    'NEW ORDER',
    '',
    customerLines.join('\n'),
    '',
    'Order Details:',
    productBlocks,
    '',
    'Order Summary:',
    `Subtotal: ${formatPrice(pricing.subtotalUsd, currency)}`,
    `Shipping: ${shippingLabel}`,
    `Discount: ${discountLabel}`,
    `Grand Total: ${formatPrice(pricing.grandTotalUsd, currency)}`,
    '',
    `Additional Notes: ${resolvedNotes}`,
    '',
    'Thank you for your order!',
  ].join('\n');
}

export function buildWhatsAppOrderUrl(message: string): string {
  const businessNumber = getWhatsAppBusinessNumber();
  const encodedMessage = encodeURIComponent(message);
  if (businessNumber.length >= 8) {
    return `https://wa.me/${businessNumber}?text=${encodedMessage}`;
  }
  return `https://wa.me/?text=${encodedMessage}`;
}
