import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Heart,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Check,
  Sparkles,
  PackageCheck,
  MessageCircle,
  Copy,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import {
  Fragrance,
  Currency,
  FRAGRANCES,
  formatPrice,
} from '../data/fragrances';
import { FragranceVisual } from './AuraVisuals';
import {
  CheckoutCustomerInfo,
  buildWhatsAppOrderUrl,
  calculateOrderPricing,
  formatWhatsAppOrderMessage,
  isWhatsAppBusinessNumberConfigured,
} from '../config/whatsapp';
import {
  OrderedItemSnapshot,
  PendingWhatsAppOrder,
  clearPendingCheckout,
  createOrderSnapshot,
  loadPendingCheckout,
  savePendingCheckout,
} from '../utils/cartOrderLogic';
import {
  type AuthUser,
  ApiError,
  apiLogin,
  apiRegister,
} from '../utils/apiClient';

export interface BagItem {
  key: string;
  type: 'fragrance' | 'discovery-trio';
  fragrance?: Fragrance;
  sizeMl?: 50 | 100;
  engraving?: string;
  discoverySelection?: string[];
  unitPriceUsd: number;
  quantity: number;
}

export interface OrderRecord {
  orderNumber: string;
  date: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  address?: string;
  postalCode?: string;
  notes?: string;
  city: string;
  totalUsd: number;
  status: string;
  itemsSummary: string;
}

/* -------------------------------------------------------------------------- */
/* 1. Fragrance Detail Modal (Contiguous PDP)                                 */
/* -------------------------------------------------------------------------- */

export function FragranceDetailModal({
  fragrance,
  currency,
  isWishlisted,
  onToggleWishlist,
  onAddToBag,
  onClose,
}: {
  fragrance: Fragrance;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onAddToBag: (fragrance: Fragrance, sizeMl: 50 | 100, engraving?: string) => void;
  onClose: () => void;
}) {
  const [sizeMl, setSizeMl] = useState<50 | 100>(50);
  const [engraving, setEngraving] = useState('');
  const [added, setAdded] = useState(false);

  const activePriceUsd = sizeMl === 50 ? fragrance.price50Usd : fragrance.price100Usd;

  const handleAcquire = () => {
    onAddToBag(fragrance, sizeMl, engraving.trim() || undefined);
    setAdded(true);
    window.setTimeout(() => {
      setAdded(false);
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${fragrance.name} details`}
    >
      <div className="bg-[#080704] border border-[#2d251b] rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh]">
        {/* Left Studio Flacon Panel */}
        <div className="md:col-span-5 bg-[#080705] relative min-h-[280px] md:min-h-[480px]">
          <FragranceVisual fragrance={fragrance} />
          <span className="absolute top-4 left-4 bg-[#080705]/90 border border-[#2d251b] px-3 py-1 rounded text-[10px] font-semibold uppercase tracking-widest text-[#efb75a]">
            {fragrance.concentration} · {fragrance.concentrationPct}%
          </span>
        </div>

        {/* Right Contiguous Purchase & Olfactory Module */}
        <div className="md:col-span-7 p-6 sm:p-8 overflow-y-auto space-y-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fragrance details"
            className="absolute top-5 right-5 p-2 text-[#9e8f76] hover:text-[#efb75a] transition-colors rounded"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-1.5 pr-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#efb75a]">
              {fragrance.family} · Batch {fragrance.batchCode}
            </p>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-3xl text-[#f5efe6]">{fragrance.name}</h2>
              <span className="text-2xl font-semibold text-[#efb75a] tabular-nums">
                {formatPrice(activePriceUsd, currency)}
              </span>
            </div>
            <p className="text-xs uppercase tracking-wider text-[#9e8f76]">{fragrance.subtitle}</p>
          </div>

          <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
            {fragrance.perfumerNote}
          </p>

          {/* Olfactory Pyramid */}
          <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-4 space-y-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#efb75a]">
              Olfactory Pyramid
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <span className="text-[#9e8f76] uppercase tracking-wider w-24 shrink-0">
                  Top Notes
                </span>
                <span className="text-[#f5efe6]">{fragrance.notes.top.join(' · ')}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <span className="text-[#9e8f76] uppercase tracking-wider w-24 shrink-0">
                  Heart Notes
                </span>
                <span className="text-[#f5efe6]">{fragrance.notes.heart.join(' · ')}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <span className="text-[#9e8f76] uppercase tracking-wider w-24 shrink-0">
                  Base Notes
                </span>
                <span className="text-[#f5efe6]">{fragrance.notes.base.join(' · ')}</span>
              </div>
            </div>
          </div>

          {/* Maceration & Sillage Metadata */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#c9bea9]">
            <span>Macerated {fragrance.macerationDays} Days</span>
            <span aria-hidden="true" className="text-[#2d251b]">
              ·
            </span>
            <span>Sillage: {fragrance.sillage}</span>
            <span aria-hidden="true" className="text-[#2d251b]">
              ·
            </span>
            <span>{fragrance.characters.join(', ')}</span>
          </div>

          {/* Flacon Volume & Complimentary Engraving */}
          <div className="space-y-4 pt-2 border-t border-[#26221d]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76]">
                Flacon Volume
              </span>
              <div className="flex items-center gap-2">
                {([50, 100] as const).map((ml) => (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => setSizeMl(ml)}
                    className={`px-4 py-2 rounded-md text-xs font-semibold tabular-nums transition-colors ${
                      sizeMl === ml
                        ? 'bg-[#efb75a] text-[#150f08]'
                        : 'bg-[#150f0c] border border-[#26221d] text-[#c9bea9] hover:text-[#efb75a]'
                    }`}
                  >
                    {ml} ML —{' '}
                    {formatPrice(
                      ml === 50 ? fragrance.price50Usd : fragrance.price100Usd,
                      currency
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bottle-engraving"
                className="text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76] block"
              >
                Complimentary Brass Plaque Engraving (Optional, Max 12 Chars)
              </label>
              <input
                id="bottle-engraving"
                type="text"
                maxLength={12}
                value={engraving}
                onChange={(e) => setEngraving(e.target.value.toUpperCase())}
                placeholder="E.G. M. LAURENT"
                className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2 text-xs text-[#f5efe6] tracking-widest uppercase rounded-md"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleAcquire}
                className="flex-1 bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] py-3 text-xs font-semibold uppercase tracking-widest rounded-md flex items-center justify-center gap-2 transition-colors min-h-[44px]"
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Shopping Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag · {formatPrice(activePriceUsd, currency)}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onToggleWishlist(fragrance.id)}
                aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
                className={`p-3 rounded-md border transition-colors ${
                  isWishlisted
                    ? 'border-[#efb75a] text-[#efb75a] bg-[#1e1813]'
                    : 'border-[#2d251b] text-[#9e8f76] hover:text-[#efb75a]'
                }`}
              >
                <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Shopping Bag Slide-Over Drawer + Checkout                               */
/* -------------------------------------------------------------------------- */

export function ShoppingBagDrawer({
  isOpen,
  items,
  currency,
  authUser = null,
  onOpenAccount,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
}: {
  isOpen: boolean;
  items: BagItem[];
  currency: Currency;
  authUser?: AuthUser | null;
  onOpenAccount?: () => void;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onPlaceOrder: (
    order: OrderRecord,
    orderedItems?: OrderedItemSnapshot[]
  ) => void;
}) {
  const pendingScope = authUser?.id ?? 'guest';
  const initialPending = loadPendingCheckout(pendingScope);
  const [step, setStep] = useState<'bag' | 'checkout' | 'whatsapp-ready'>(
    initialPending ? 'whatsapp-ready' : 'bag'
  );
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'fullName' | 'phoneNumber' | 'whatsappNumber' | 'email' | 'address' | 'city', string>>
  >({});
  const [preparedWhatsApp, setPreparedWhatsApp] = useState<PendingWhatsAppOrder | null>(
    initialPending
  );
  const [hasLaunchedWhatsApp, setHasLaunchedWhatsApp] = useState<boolean>(
    Boolean(initialPending)
  );
  const [returnedFromWhatsApp, setReturnedFromWhatsApp] = useState<boolean>(
    Boolean(initialPending)
  );
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [recentConfirmedOrder, setRecentConfirmedOrder] = useState<OrderRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingSent, setConfirmingSent] = useState(false);
  const confirmedOrderNumbersRef = useRef<Set<string>>(new Set());
  const whatsappLaunchLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const scopedPending = loadPendingCheckout(pendingScope);
    setPreparedWhatsApp(scopedPending);
    setHasLaunchedWhatsApp(Boolean(scopedPending));
    setReturnedFromWhatsApp(Boolean(scopedPending));
    setRecentConfirmedOrder(null);
    setStep(scopedPending ? 'whatsapp-ready' : 'bag');
  }, [pendingScope]);

  // When the user switches to WhatsApp and returns to the site tab, highlight the confirmation prompt
  useEffect(() => {
    if (step !== 'whatsapp-ready' || !hasLaunchedWhatsApp) return;

    const markReturned = () => {
      if (document.visibilityState === 'visible') {
        setReturnedFromWhatsApp(true);
      }
    };

    const handleFocus = () => setReturnedFromWhatsApp(true);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', markReturned);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', markReturned);
    };
  }, [step, hasLaunchedWhatsApp]);

  // Ensure reopening the drawer after closing resets transient UI steps cleanly
  useEffect(() => {
    if (!isOpen) {
      setRecentConfirmedOrder(null);
      if (!preparedWhatsApp) {
        setStep('bag');
      }
    }
  }, [isOpen, preparedWhatsApp]);

  if (!isOpen) return null;

  const pricing = calculateOrderPricing(items);
  const subtotalUsd = pricing.subtotalUsd;
  const qualifiesForTrio = pricing.qualifiesForDiscoveryGift;
  const remainingForTrio = Math.max(0, 200 - subtotalUsd);

  const validateCheckoutForm = (): boolean => {
    const errors: Partial<
      Record<'fullName' | 'phoneNumber' | 'whatsappNumber' | 'email' | 'address' | 'city', string>
    > = {};

    const cleanName = fullName.trim();
    const phoneDigits = phoneNumber.replace(/\D/g, '');
    const waDigits = whatsappNumber.replace(/\D/g, '');
    const cleanEmail = email.trim();
    const cleanAddress = address.trim();
    const cleanCity = city.trim();

    if (cleanName.length < 2) {
      errors.fullName = 'Please enter your full name.';
    }
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      errors.phoneNumber = 'Please enter a valid phone number (7–15 digits).';
    }
    if (whatsappNumber.trim() && (waDigits.length < 7 || waDigits.length > 15)) {
      errors.whatsappNumber = 'Please enter a valid WhatsApp number or leave blank to use your phone number.';
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (cleanAddress.length < 5) {
      errors.address = 'Please enter your complete delivery address.';
    }
    if (cleanCity.length < 2) {
      errors.city = 'Please enter your delivery city.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePrepareWhatsAppCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    if (!validateCheckoutForm()) {
      return;
    }

    setSubmitting(true);

    const customer: CheckoutCustomerInfo = {
      fullName,
      phoneNumber,
      whatsappNumber,
      email,
      address,
      city,
      postalCode,
      notes,
    };

    const orderNum = `AN-${Math.floor(1000 + Math.random() * 9000)}`;
    const summary = items
      .map((item) =>
        item.type === 'discovery-trio'
          ? `Bespoke Discovery Trio (×${item.quantity})`
          : `${item.fragrance?.name} ${item.sizeMl}ML (×${item.quantity})`
      )
      .join(', ');

    const message = formatWhatsAppOrderMessage(customer, items, currency, pricing);
    const url = buildWhatsAppOrderUrl(message);
    const configured = isWhatsAppBusinessNumberConfigured();

    const pendingOrder: PendingWhatsAppOrder = {
      url,
      message,
      orderNumber: orderNum,
      customerName: fullName.trim(),
      customerEmail: email.trim() || undefined,
      customerPhone: (whatsappNumber.trim() || phoneNumber.trim()) || undefined,
      address: address.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
      notes: notes.trim() || undefined,
      city: city.trim(),
      itemsSummary: summary,
      grandTotalUsd: pricing.grandTotalUsd,
      orderedItems: createOrderSnapshot(items),
      isNumberConfigured: configured,
      createdAt: Date.now(),
    };

    savePendingCheckout(pendingOrder, pendingScope);
    setPreparedWhatsApp(pendingOrder);
    setRecentConfirmedOrder(null);
    setHasLaunchedWhatsApp(true);
    setReturnedFromWhatsApp(false);
    setConfirmingSent(false);
    setCopiedMessage(false);
    setStep('whatsapp-ready');

    // Open WhatsApp directly using genuine anchor click within user gesture (avoids window.open blockers)
    if (whatsappLaunchLinkRef.current) {
      whatsappLaunchLinkRef.current.href = url;
      whatsappLaunchLinkRef.current.click();
    }

    window.setTimeout(() => {
      setSubmitting(false);
    }, 350);
  };

  const handleConfirmOrderSent = () => {
    if (
      !preparedWhatsApp ||
      confirmingSent ||
      confirmedOrderNumbersRef.current.has(preparedWhatsApp.orderNumber)
    ) {
      return;
    }

    setConfirmingSent(true);
    confirmedOrderNumbersRef.current.add(preparedWhatsApp.orderNumber);

    const record: OrderRecord = {
      orderNumber: preparedWhatsApp.orderNumber,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
      customerName: preparedWhatsApp.customerName,
      customerEmail: preparedWhatsApp.customerEmail,
      customerPhone: preparedWhatsApp.customerPhone,
      address: preparedWhatsApp.address,
      postalCode: preparedWhatsApp.postalCode,
      notes: preparedWhatsApp.notes,
      city: preparedWhatsApp.city,
      totalUsd: preparedWhatsApp.grandTotalUsd,
      status: 'Sent via WhatsApp — Confirmed by Client',
      itemsSummary: preparedWhatsApp.itemsSummary,
    };

    const orderedSnapshot = preparedWhatsApp.orderedItems;
    clearPendingCheckout(pendingScope);
    setPreparedWhatsApp(null);
    setHasLaunchedWhatsApp(false);
    setReturnedFromWhatsApp(false);
    setRecentConfirmedOrder(record);
    setStep('bag');
    onPlaceOrder(record, orderedSnapshot);
    setConfirmingSent(false);
  };

  const handleKeepBagNotSent = () => {
    clearPendingCheckout(pendingScope);
    setPreparedWhatsApp(null);
    setHasLaunchedWhatsApp(false);
    setReturnedFromWhatsApp(false);
    setStep('bag');
  };

  const handleCopyMessage = async () => {
    if (!preparedWhatsApp) return;
    try {
      await navigator.clipboard.writeText(preparedWhatsApp.message);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const resetAndClose = () => {
    setRecentConfirmedOrder(null);
    if (step === 'checkout') {
      setStep('bag');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          resetAndClose();
        }
      }}
    >
      {/* Hidden anchor used to launch official WhatsApp link synchronously on submit without window.open */}
      <a
        ref={whatsappLaunchLinkRef}
        href="#whatsapp-checkout"
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      >
        Open WhatsApp
      </a>

      <div className="bg-[#080704] border-l border-[#2d251b] w-full max-w-md h-full flex flex-col justify-between shadow-2xl">
        {/* Drawer Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#26221d] flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl text-[#f5efe6] truncate">
              {step === 'checkout'
                ? 'Checkout Information'
                : step === 'whatsapp-ready'
                ? 'Confirm WhatsApp Order'
                : 'Your Acquisition Bag'}
            </h2>
            <p className="text-[10px] uppercase tracking-widest text-[#9e8f76] mt-0.5 truncate">
              18 Place Vendôme · Worldwide Courier
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close shopping bag"
            className="p-2 text-[#9e8f76] hover:text-[#efb75a] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Private Bag Account Status Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#150f0c] border-b border-[#26221d] flex items-center justify-between gap-2 text-[11px] shrink-0">
          {authUser ? (
            <>
              <span className="text-[#c9bea9] truncate">
                Private Bag ·{' '}
                <span className="text-[#efb75a] font-medium">{authUser.name}</span>
              </span>
              {onOpenAccount && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAccount();
                  }}
                  className="text-[10px] uppercase tracking-wider text-[#efb75a] hover:text-[#f2bc61] font-semibold whitespace-nowrap shrink-0"
                >
                  Account
                </button>
              )}
            </>
          ) : (
            <>
              <span className="text-[#9e8f76] truncate">
                Guest Bag · Sign in for private sync
              </span>
              {onOpenAccount && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAccount();
                  }}
                  className="text-[10px] uppercase tracking-wider text-[#efb75a] hover:text-[#f2bc61] font-semibold whitespace-nowrap shrink-0"
                >
                  Sign In / Register
                </button>
              )}
            </>
          )}
        </div>

        {/* Drawer Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
          {recentConfirmedOrder && step === 'bag' && (
            <div
              role="status"
              className="bg-[#150f0c] border border-[#efb75a]/60 rounded-lg p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[#efb75a]">
                  <PackageCheck className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-semibold">
                      Order #{recentConfirmedOrder.orderNumber} Confirmed
                    </p>
                    <h3 className="font-display text-base text-[#f5efe6]">
                      Thank You, {recentConfirmedOrder.customerName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRecentConfirmedOrder(null)}
                  aria-label="Dismiss order confirmation"
                  className="text-[#9e8f76] hover:text-[#efb75a] p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#c9bea9] leading-relaxed">
                Your purchased items ({recentConfirmedOrder.itemsSummary}) have been removed from
                your bag and saved in your Client Vault for dispatch to {recentConfirmedOrder.city}.
              </p>
            </div>
          )}

          {step === 'whatsapp-ready' && preparedWhatsApp ? (
            <div className="space-y-4">
              {/* Required Return-from-WhatsApp Confirmation Prompt */}
              <div
                className={`rounded-lg p-4 space-y-3 border transition-colors ${
                  returnedFromWhatsApp
                    ? 'bg-[#1a130d] border-[#efb75a]'
                    : 'bg-[#150f0c] border-[#efb75a]/55'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <MessageCircle className="w-5 h-5 text-[#efb75a] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase tracking-widest text-[#efb75a] font-semibold">
                      Order #{preparedWhatsApp.orderNumber} · WhatsApp Verification
                    </p>
                    <h3 className="font-display text-lg text-[#f5efe6] leading-snug">
                      Have you successfully sent your order on WhatsApp?
                    </h3>
                    <p className="text-xs text-[#c9bea9] leading-relaxed">
                      Because WhatsApp does not report automatically when Send is pressed, please
                      confirm below after sending your message in WhatsApp.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={confirmingSent}
                    onClick={handleConfirmOrderSent}
                    className="w-full py-3 px-4 rounded-md bg-[#efb75a] hover:bg-[#f2bc61] text-[#150f08] disabled:opacity-50 text-xs font-semibold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {confirmingSent ? 'Updating Bag...' : 'YES, ORDER SENT'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={confirmingSent}
                    onClick={handleKeepBagNotSent}
                    className="w-full py-3 px-4 rounded-md bg-[#080704] border border-[#2d251b] hover:border-[#efb75a] text-[#f5efe6] hover:text-[#efb75a] text-xs font-semibold uppercase tracking-widest transition-colors min-h-[44px]"
                  >
                    NO, KEEP MY BAG
                  </button>
                </div>
              </div>

              {!preparedWhatsApp.isNumberConfigured && (
                <div className="bg-[#1e1410] border border-[#efb75a]/50 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-[#f5efe6]">
                  <AlertCircle className="w-4 h-4 text-[#efb75a] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#efb75a]">
                      Store WhatsApp Number Not Configured
                    </p>
                    <p className="text-[11px] text-[#c9bea9] leading-relaxed">
                      Set your international business number in{' '}
                      <code className="text-[#efb75a]">WHATSAPP_BUSINESS_NUMBER</code> or{' '}
                      <code className="text-[#efb75a]">VITE_WHATSAPP_BUSINESS_NUMBER</code> to route
                      customers directly to your store chat.
                    </p>
                  </div>
                </div>
              )}

              {/* Primary WhatsApp Link Action (in case user needs to open/reopen WhatsApp) */}
              <a
                href={preparedWhatsApp.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setHasLaunchedWhatsApp(true)}
                className="w-full bg-[#1e1813] border border-[#efb75a]/50 hover:border-[#efb75a] text-[#efb75a] py-3 px-4 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors flex items-center justify-center gap-2 min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Open WhatsApp &amp; Send Order</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>

              {/* Customer & Total Summary */}
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#9e8f76]">Customer</span>
                  <span className="text-[#f5efe6] text-right font-medium">
                    {preparedWhatsApp.customerName} · {preparedWhatsApp.city}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9e8f76]">
                    Ordered Items ({preparedWhatsApp.orderedItems.reduce((s, i) => s + i.quantity, 0)})
                  </span>
                  <span className="text-[#f5efe6] text-right truncate max-w-[220px]">
                    {preparedWhatsApp.itemsSummary}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-1 border-t border-[#26221d]">
                  <span className="text-[#f5efe6] font-semibold">Grand Total</span>
                  <span className="text-[#efb75a] font-semibold tabular-nums">
                    {formatPrice(preparedWhatsApp.grandTotalUsd, currency)}
                  </span>
                </div>
              </div>

              {/* Message Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest text-[#9e8f76]">
                    Pre-Filled WhatsApp Message
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#efb75a] hover:text-[#f2bc61]"
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3 text-[11px] text-[#c9bea9] font-sans whitespace-pre-wrap break-words max-h-48 overflow-y-auto leading-relaxed">
                  {preparedWhatsApp.message}
                </pre>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearPendingCheckout(pendingScope);
                  setPreparedWhatsApp(null);
                  setHasLaunchedWhatsApp(false);
                  setReturnedFromWhatsApp(false);
                  setStep('checkout');
                }}
                className="w-full py-2.5 px-3 bg-[#150f0c] border border-[#2d251b] text-[#c9bea9] hover:text-[#efb75a] text-[11px] font-semibold uppercase tracking-wider rounded-md transition-colors"
              >
                Edit Checkout Details
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-10 space-y-6">
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#9e8f76]">
                  <span>
                    Add{' '}
                    <span className="text-[#efb75a] font-semibold tabular-nums">
                      {formatPrice(200, currency)}
                    </span>{' '}
                    for a Complimentary Discovery Trio
                  </span>
                  <span className="tabular-nums text-[#f5efe6]">
                    {formatPrice(0, currency)}
                  </span>
                </div>
                <div className="w-full h-1 bg-[#26221d] rounded overflow-hidden">
                  <div className="h-full bg-[#efb75a] transition-all duration-300" style={{ width: '0%' }} />
                </div>
              </div>

              <div className="py-8 text-center space-y-3">
                <ShoppingBag className="w-8 h-8 text-[#9e8f76] mx-auto" />
                <p className="font-display text-xl text-[#f5efe6]">Your Bag Is Empty</p>
                <p className="text-xs text-[#9e8f76] max-w-xs mx-auto">
                  Explore the Paris Collection or curate a 3 × 5ml Bespoke Discovery Trio to begin.
                </p>
                <p className="text-xs font-semibold text-[#efb75a] tabular-nums pt-1">
                  Subtotal: {formatPrice(0, currency)}
                </p>
              </div>
            </div>
          ) : step === 'checkout' ? (
            <form
              id="checkout-form"
              noValidate
              onSubmit={handlePrepareWhatsAppCheckout}
              className="space-y-3.5"
            >
              {Object.keys(fieldErrors).length > 0 && (
                <div
                  role="alert"
                  className="bg-[#2a1210] border border-[#f02c24]/50 rounded-lg p-3 flex items-start gap-2 text-xs text-[#ffb4ab]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Please complete all highlighted required checkout fields before continuing.</span>
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="checkout-full-name"
                  className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                >
                  Full Name <span className="text-[#efb75a]">*</span>
                </label>
                <input
                  id="checkout-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) {
                      setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                    }
                  }}
                  placeholder="Julien Moreau"
                  className={`w-full bg-[#150f0c] border focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md ${
                    fieldErrors.fullName
                      ? 'border-[#f02c24]'
                      : 'border-[#2d251b] focus:border-[#efb75a]'
                  }`}
                />
                {fieldErrors.fullName && (
                  <p className="text-[11px] text-[#ffb4ab]">{fieldErrors.fullName}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="checkout-phone"
                  className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                >
                  Phone Number <span className="text-[#efb75a]">*</span>
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (fieldErrors.phoneNumber) {
                      setFieldErrors((prev) => ({ ...prev, phoneNumber: undefined }));
                    }
                  }}
                  placeholder="+33 6 12 34 56 78"
                  className={`w-full bg-[#150f0c] border focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md ${
                    fieldErrors.phoneNumber
                      ? 'border-[#f02c24]'
                      : 'border-[#2d251b] focus:border-[#efb75a]'
                  }`}
                />
                {fieldErrors.phoneNumber && (
                  <p className="text-[11px] text-[#ffb4ab]">{fieldErrors.phoneNumber}</p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="checkout-whatsapp"
                    className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                  >
                    WhatsApp Number
                  </label>
                  {phoneNumber.trim() && whatsappNumber !== phoneNumber && (
                    <button
                      type="button"
                      onClick={() => {
                        setWhatsappNumber(phoneNumber);
                        setFieldErrors((prev) => ({ ...prev, whatsappNumber: undefined }));
                      }}
                      className="text-[10px] text-[#efb75a] hover:underline"
                    >
                      Same as phone
                    </button>
                  )}
                </div>
                <input
                  id="checkout-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={whatsappNumber}
                  onChange={(e) => {
                    setWhatsappNumber(e.target.value);
                    if (fieldErrors.whatsappNumber) {
                      setFieldErrors((prev) => ({ ...prev, whatsappNumber: undefined }));
                    }
                  }}
                  placeholder="Optional if same as phone number"
                  className={`w-full bg-[#150f0c] border focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md ${
                    fieldErrors.whatsappNumber
                      ? 'border-[#f02c24]'
                      : 'border-[#2d251b] focus:border-[#efb75a]'
                  }`}
                />
                {fieldErrors.whatsappNumber && (
                  <p className="text-[11px] text-[#ffb4ab]">{fieldErrors.whatsappNumber}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="checkout-email"
                  className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                >
                  Email Address (Optional)
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="julien@example.com"
                  className={`w-full bg-[#150f0c] border focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md ${
                    fieldErrors.email
                      ? 'border-[#f02c24]'
                      : 'border-[#2d251b] focus:border-[#efb75a]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="text-[11px] text-[#ffb4ab]">{fieldErrors.email}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="checkout-address"
                  className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                >
                  Complete Delivery Address <span className="text-[#efb75a]">*</span>
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (fieldErrors.address) {
                      setFieldErrors((prev) => ({ ...prev, address: undefined }));
                    }
                  }}
                  placeholder="House / Street / Apartment, Area"
                  className={`w-full bg-[#150f0c] border focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md ${
                    fieldErrors.address
                      ? 'border-[#f02c24]'
                      : 'border-[#2d251b] focus:border-[#efb75a]'
                  }`}
                />
                {fieldErrors.address && (
                  <p className="text-[11px] text-[#ffb4ab]">{fieldErrors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="checkout-city"
                    className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                  >
                    City <span className="text-[#efb75a]">*</span>
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (fieldErrors.city) {
                        setFieldErrors((prev) => ({ ...prev, city: undefined }));
                      }
                    }}
                    placeholder="Paris"
                    className={`w-full bg-[#150f0c] border focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md ${
                      fieldErrors.city
                        ? 'border-[#f02c24]'
                        : 'border-[#2d251b] focus:border-[#efb75a]'
                    }`}
                  />
                  {fieldErrors.city && (
                    <p className="text-[11px] text-[#ffb4ab]">{fieldErrors.city}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="checkout-postal"
                    className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                  >
                    Postal Code (Optional)
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="75008"
                    className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="checkout-notes"
                  className="text-[10px] uppercase tracking-widest text-[#9e8f76] block"
                >
                  Additional Order Notes (Optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Delivery timing, gift note, or engraving instructions..."
                  className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2 text-sm text-[#f5efe6] rounded-md resize-none"
                />
              </div>

              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5 text-xs text-[#c9bea9] space-y-1.5">
                <p className="text-[10px] uppercase tracking-widest text-[#efb75a] font-semibold">
                  WhatsApp Checkout Summary ({items.reduce((s, i) => s + i.quantity, 0)} Items)
                </p>
                <div className="flex justify-between text-[#9e8f76]">
                  <span>Subtotal</span>
                  <span className="text-[#f5efe6] tabular-nums">
                    {formatPrice(pricing.subtotalUsd, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#9e8f76]">
                  <span>Shipping</span>
                  <span className="text-[#f5efe6]">Complimentary</span>
                </div>
                {qualifiesForTrio && (
                  <div className="flex justify-between text-[#9e8f76]">
                    <span>Complimentary Gift</span>
                    <span className="text-[#efb75a]">Discovery Trio Included</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 border-t border-[#26221d] font-semibold text-[#f5efe6]">
                  <span>Grand Total</span>
                  <span className="text-[#efb75a] tabular-nums">
                    {formatPrice(pricing.grandTotalUsd, currency)}
                  </span>
                </div>
              </div>
            </form>
          ) : (
            <>
              {/* Discovery Trio Threshold Banner */}
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5 space-y-2">
                <p className="text-[11px] text-[#c9bea9]">
                  {qualifiesForTrio ? (
                    <span className="text-[#efb75a]">
                      Complimentary Discovery Trio &amp; Express Delivery unlocked.
                    </span>
                  ) : (
                    <>
                      Add{' '}
                      <span className="text-[#efb75a] font-semibold tabular-nums">
                        {formatPrice(remainingForTrio, currency)}
                      </span>{' '}
                      for a Complimentary Discovery Trio.
                    </>
                  )}
                </p>
                <div className="w-full h-1 bg-[#26221d] rounded overflow-hidden">
                  <div
                    className="h-full bg-[#efb75a] transition-all duration-300"
                    style={{ width: `${Math.min(100, (subtotalUsd / 200) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Itemized List */}
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5"
                  >
                    <div className="w-16 h-20 bg-[#080705] rounded overflow-hidden shrink-0 flex items-center justify-center">
                      {item.type === 'fragrance' && item.fragrance ? (
                        <FragranceVisual fragrance={item.fragrance} compact />
                      ) : (
                        <Sparkles className="w-6 h-6 text-[#efb75a]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base text-[#f5efe6] truncate">
                          {item.type === 'discovery-trio'
                            ? 'Bespoke Discovery Trio'
                            : item.fragrance?.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label="Remove item"
                          className="text-[#9e8f76] hover:text-[#ffb4ab] p-0.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-[10px] uppercase tracking-wider text-[#9e8f76]">
                        {item.type === 'discovery-trio'
                          ? `3 × 5ML · ${item.discoverySelection?.join(', ')}`
                          : `${item.fragrance?.concentration} · ${item.sizeMl} ML`}
                      </p>

                      {item.engraving && (
                        <p className="text-[10px] text-[#efb75a] uppercase tracking-widest">
                          Engraved: {item.engraving}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-1 bg-[#1e1813] border border-[#26221d] rounded px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="p-1 text-[#c9bea9] hover:text-[#efb75a]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-semibold text-[#f5efe6] px-2 tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            aria-label="Increase quantity"
                            className="p-1 text-[#c9bea9] hover:text-[#efb75a]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#efb75a] tabular-nums">
                          {formatPrice(item.unitPriceUsd * item.quantity, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer */}
        {(step === 'bag' || step === 'checkout') && items.length > 0 && (
          <div className="p-4 sm:p-6 border-t border-[#26221d] bg-[#080705] space-y-3.5 shrink-0">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#9e8f76]">
                <span>Worldwide Express Courier</span>
                <span className="text-[#f5efe6]">Complimentary</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#f5efe6]">
                <span>{step === 'checkout' ? 'Grand Total' : 'Subtotal'}</span>
                <span className="text-[#efb75a] tabular-nums">
                  {formatPrice(pricing.grandTotalUsd, currency)}
                </span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] py-3.5 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors min-h-[44px]"
              >
                Checkout · {formatPrice(pricing.grandTotalUsd, currency)}
              </button>
            ) : (
              <div className="flex flex-wrap gap-2.5 sm:gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    clearPendingCheckout(pendingScope);
                    setPreparedWhatsApp(null);
                    setStep('bag');
                  }}
                  className="px-4 py-3 bg-[#150f0c] border border-[#2d251b] text-[#c9bea9] hover:text-[#efb75a] text-xs font-semibold uppercase tracking-widest rounded-md transition-colors min-h-[44px]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 min-w-[180px] bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-60 py-3 px-3 text-xs font-semibold uppercase tracking-wider rounded-md transition-colors min-h-[44px] inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {submitting
                      ? 'Preparing Order...'
                      : `Send Order to WhatsApp · ${formatPrice(pricing.grandTotalUsd, currency)}`}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Wishlist Drawer                                                         */
/* -------------------------------------------------------------------------- */

export function WishlistDrawer({
  isOpen,
  wishlistIds,
  currency,
  products,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onSelectFragrance,
}: {
  isOpen: boolean;
  wishlistIds: string[];
  currency: Currency;
  products?: Fragrance[];
  onClose: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToBag: (fragrance: Fragrance, sizeMl: 50 | 100) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
}) {
  if (!isOpen) return null;

  const catalog = products && products.length > 0 ? products : FRAGRANCES;
  const savedFragrances = catalog.filter((f) => wishlistIds.includes(f.id));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved Wishlist"
    >
      <div className="bg-[#080704] border-l border-[#2d251b] w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#26221d] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-[#f5efe6]">Saved Archive</h2>
            <p className="text-[10px] uppercase tracking-widest text-[#9e8f76] mt-0.5 tabular-nums">
              {savedFragrances.length} Curated Selections
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="p-2 text-[#9e8f76] hover:text-[#efb75a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {savedFragrances.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <Heart className="w-8 h-8 text-[#9e8f76] mx-auto" />
              <p className="font-display text-xl text-[#f5efe6]">No Saved Creations</p>
              <p className="text-xs text-[#9e8f76]">
                Select the heart emblem on any flacon to curate your private olfactory shortlist.
              </p>
            </div>
          ) : (
            savedFragrances.map((frag) => (
              <div
                key={frag.id}
                className="flex gap-3.5 bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5"
              >
                <div
                  onClick={() => {
                    onClose();
                    onSelectFragrance(frag);
                  }}
                  className="w-16 h-20 bg-[#080705] rounded overflow-hidden shrink-0 cursor-pointer"
                >
                  <FragranceVisual fragrance={frag} compact />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectFragrance(frag);
                        }}
                        className="font-display text-base text-[#f5efe6] hover:text-[#efb75a] text-left truncate"
                      >
                        {frag.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(frag.id)}
                        aria-label={`Remove ${frag.name} from wishlist`}
                        className="text-[#9e8f76] hover:text-[#ffb4ab]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[10px] text-[#9e8f76] uppercase tracking-wider">
                      {frag.concentration} · {formatPrice(frag.price50Usd, currency)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddToBag(frag, 50)}
                    className="mt-2 w-full bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] py-1.5 text-[10px] font-semibold uppercase tracking-widest rounded transition-colors"
                  >
                    Move 50 ML to Bag
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Bespoke Discovery Trio Builder Modal                                    */
/* -------------------------------------------------------------------------- */

export function DiscoveryBuilderModal({
  isOpen,
  currency,
  products,
  onClose,
  onAddDiscoverySet,
}: {
  isOpen: boolean;
  currency: Currency;
  products?: Fragrance[];
  onClose: () => void;
  onAddDiscoverySet: (selectedNames: string[]) => void;
}) {
  const catalog = products && products.length > 0 ? products : FRAGRANCES;
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'oud-celeste',
    'aurum-oudh',
    'ambre-nocturne',
  ]);

  if (!isOpen) return null;

  const togglePick = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const selectedNames = selectedIds
    .map((id) => catalog.find((f) => f.id === id)?.name)
    .filter((n): n is string => Boolean(n));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Curate Your Bespoke Discovery Trio"
    >
      <div className="bg-[#080704] border border-[#2d251b] rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#26221d] flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.25em] text-[#efb75a] font-semibold">
              3 × 5ML Velvet Presentation Coffret
            </span>
            <h2 className="font-display text-2xl text-[#f5efe6]">
              Curate Your Discovery Trio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Discovery Builder"
            className="p-2 text-[#9e8f76] hover:text-[#efb75a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#150f0c] border border-[#26221d] rounded-lg p-3.5 text-xs">
            <span className="text-[#c9bea9]">
              Selected ({selectedIds.length}/3):{' '}
              <span className="text-[#efb75a] font-semibold">
                {selectedNames.length > 0 ? selectedNames.join(' · ') : 'None'}
              </span>
            </span>
            <span className="text-[10px] uppercase tracking-widest text-[#9e8f76]">
              100% Redeemable Voucher Included
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {catalog.map((frag) => {
              const isSelected = selectedIds.includes(frag.id);
              return (
                <button
                  key={frag.id}
                  type="button"
                  onClick={() => togglePick(frag.id)}
                  className={`p-3 rounded-lg text-left border transition-colors ${
                    isSelected
                      ? 'bg-[#1e1813] border-[#efb75a] text-[#f5efe6]'
                      : 'bg-[#150f0c] border-[#26221d] text-[#c9bea9] hover:border-[#2d251b]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm text-[#f5efe6]">{frag.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#efb75a] shrink-0" />}
                  </div>
                  <p className="text-[10px] text-[#9e8f76] uppercase tracking-wider mt-1 truncate">
                    {frag.family} · {frag.concentrationPct}%
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#26221d] bg-[#080705] flex items-center justify-between gap-4">
          <span className="text-xs text-[#9e8f76]">
            Total: <strong className="text-[#efb75a] tabular-nums">{formatPrice(65, currency)}</strong>
          </span>
          <button
            type="button"
            disabled={selectedIds.length !== 3}
            onClick={() => {
              onAddDiscoverySet(selectedNames);
              onClose();
            }}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-40 disabled:cursor-not-allowed px-6 py-2.5 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors"
          >
            Add Discovery Trio to Bag ({selectedIds.length}/3)
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Master Parfumeur Consultation Modal                                     */
/* -------------------------------------------------------------------------- */

export function ConsultationModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [format, setFormat] = useState('Paris Flagship — 18 Place Vendôme');
  const [date, setDate] = useState('2026-12-10');
  const [booked, setBooked] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Master Parfumeur Consultation"
    >
      <div className="bg-[#080704] border border-[#2d251b] rounded-xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close consultation booking"
          className="absolute top-5 right-5 p-2 text-[#9e8f76] hover:text-[#efb75a]"
        >
          <X className="w-5 h-5" />
        </button>

        {booked ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#efb75a]/15 text-[#efb75a] flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl text-[#f5efe6]">Salon Appointment Reserved</h2>
            <p className="text-sm text-[#c9bea9] font-light">
              Our Master Parfumeur awaits you on <span className="text-[#efb75a]">{date}</span> (
              {format}). A confirmation dossier has been dispatched to {email}.
            </p>
            <button
              type="button"
              onClick={() => {
                setBooked(false);
                onClose();
              }}
              className="bg-[#efb75a] text-[#150f08] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest rounded-md"
            >
              Done
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setBooked(true);
            }}
            className="space-y-4"
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#efb75a] font-semibold">
                Private Olfactory Profiling
              </span>
              <h2 className="font-display text-2xl text-[#f5efe6] mt-1">
                Consult a Master Parfumeur
              </h2>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Éléonore Vance"
                className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="eleonore@example.com"
                className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                  Salon Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3 py-2.5 text-xs text-[#f5efe6] rounded-md"
                >
                  <option>Paris Flagship — 18 Place Vendôme</option>
                  <option>London Mayfair Salon</option>
                  <option>Private Video Consultation</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3 py-2.5 text-xs text-[#f5efe6] rounded-md"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] py-3 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors"
            >
              Reserve Consultation
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Client Vault / Order Tracking Modal                                     */
/* -------------------------------------------------------------------------- */

export function ClientVaultModal({
  isOpen,
  orders,
  currency,
  authUser = null,
  onAuthSuccess,
  onLogout,
  onClose,
}: {
  isOpen: boolean;
  orders: OrderRecord[];
  currency: Currency;
  authUser?: AuthUser | null;
  onAuthSuccess: (user: AuthUser, token: string) => Promise<void> | void;
  onLogout: () => Promise<void> | void;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'auth' | 'vault'>('auth');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthError('');
      setActiveTab('auth');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isSignedIn = Boolean(authUser);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingAuth) return;
    setAuthError('');

    const trimmedEmail = formEmail.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (formPassword.length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }

    setSubmittingAuth(true);
    try {
      const result =
        authMode === 'register'
          ? await apiRegister(formName.trim(), trimmedEmail, formPassword)
          : await apiLogin(trimmedEmail, formPassword);

      await onAuthSuccess(result.user, result.token);
      setFormName('');
      setFormEmail('');
      setFormPassword('');
      setActiveTab('auth');
    } catch (err) {
      if (err instanceof ApiError) {
        setAuthError(err.message);
      } else {
        setAuthError('Unable to reach authentication server. Please try again.');
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = async () => {
    if (submittingAuth) return;
    setSubmittingAuth(true);
    setAuthError('');
    try {
      await onLogout();
      setActiveTab('auth');
    } finally {
      setSubmittingAuth(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Client Vault & Order Tracking"
    >
      <div className="bg-[#080704] border border-[#2d251b] rounded-xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative space-y-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Client Vault"
          className="absolute top-5 right-5 p-2 text-[#9e8f76] hover:text-[#efb75a]"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <span className="text-[10px] uppercase tracking-[0.25em] text-[#efb75a] font-semibold">
            Connoisseur Dossier
          </span>
          <h2 className="font-display text-2xl text-[#f5efe6] mt-1">
            Bespoke Vault &amp; Account
          </h2>
        </div>

        <div className="flex items-center gap-2 border-b border-[#26221d] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('auth')}
            className={`px-4 py-1.5 rounded-md text-[10px] font-semibold uppercase tracking-widest transition-colors ${
              activeTab === 'auth'
                ? 'bg-[#efb75a] text-[#150f08]'
                : 'bg-[#150f0c] border border-[#26221d] text-[#c9bea9] hover:text-[#efb75a]'
            }`}
          >
            {isSignedIn ? 'Client Profile' : 'Login / Register'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className={`px-4 py-1.5 rounded-md text-[10px] font-semibold uppercase tracking-widest transition-colors ${
              activeTab === 'vault'
                ? 'bg-[#efb75a] text-[#150f08]'
                : 'bg-[#150f0c] border border-[#26221d] text-[#c9bea9] hover:text-[#efb75a]'
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>

        {activeTab === 'vault' ? (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {!isSignedIn ? (
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-6 text-center space-y-3">
                <p className="text-xs text-[#c9bea9] leading-relaxed">
                  Sign in to view your private order archive and protect your personal shopping bag.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('auth')}
                  className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-4 py-2 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors"
                >
                  Sign In / Register
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-6 text-center">
                <p className="text-xs text-[#9e8f76]">
                  No orders recorded in {authUser?.name}&apos;s private dossier yet.
                </p>
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.orderNumber}
                  className="bg-[#150f0c] border border-[#26221d] rounded-lg p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#efb75a] tabular-nums">
                      Order #{ord.orderNumber}
                    </span>
                    <span className="text-[#9e8f76]">{ord.date}</span>
                  </div>
                  <p className="text-[#f5efe6]">{ord.itemsSummary}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-[#26221d]">
                    <span className="text-[#c9bea9]">{ord.status}</span>
                    <span className="font-semibold text-[#efb75a] tabular-nums">
                      {formatPrice(ord.totalUsd, currency)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : isSignedIn && authUser ? (
          <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest text-[#efb75a]">
                Authenticated Private Collector
              </p>
              <p className="font-display text-xl text-[#f5efe6] mt-1">{authUser.name}</p>
              <p className="text-xs text-[#9e8f76]">{authUser.email}</p>
              <p className="text-[11px] text-[#c9bea9] pt-1">
                Your shopping bag and order archive are privately secured to this account.
              </p>
            </div>
            <button
              type="button"
              disabled={submittingAuth}
              onClick={handleSignOut}
              className="border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] disabled:opacity-50 px-4 py-2 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors"
            >
              {submittingAuth ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 bg-[#150f0c] p-1 rounded-lg border border-[#26221d]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`py-2 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors ${
                  authMode === 'login'
                    ? 'bg-[#efb75a] text-[#150f08]'
                    : 'text-[#c9bea9] hover:text-[#efb75a]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`py-2 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors ${
                  authMode === 'register'
                    ? 'bg-[#efb75a] text-[#150f08]'
                    : 'text-[#c9bea9] hover:text-[#efb75a]'
                }`}
              >
                Create Account
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="bg-[#2a1210] border border-[#f02c24]/50 rounded-md px-3.5 py-2.5 text-xs text-[#ffb4ab] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authMode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Camille Laurent"
                  className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                Email Address
              </label>
              <input
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-widest text-[#9e8f76] block">
                Passcode (Min 6 Characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                placeholder="Enter vault passcode"
                className="w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
              />
            </div>

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-60 py-3 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors"
            >
              {submittingAuth
                ? authMode === 'register'
                  ? 'Creating Private Account...'
                  : 'Signing In...'
                : authMode === 'register'
                ? 'Create Private Account'
                : 'Sign In to My Bag'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
