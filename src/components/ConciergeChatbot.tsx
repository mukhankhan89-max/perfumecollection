import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Heart,
  MessageSquare,
  Minus,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CharacterType,
  ConcentrationType,
  Currency,
  DISCOVERY_TRIO_IMAGE,
  FRAGRANCES,
  Fragrance,
  OlfactoryFamily,
  PageRoute,
  SillageLevel,
  formatPrice,
} from '../data/fragrances';
import { FragranceVisual } from './AuraVisuals';
import type { BagItem } from './ModalsAndDrawers';
import type {
  ConciergeAction,
  ConciergeChatMessage,
  ConciergeStateSnapshot,
} from '../types/concierge';
import { processLocalConciergeMessage } from '../utils/localConciergeEngine';

const CHAT_STORAGE_KEY = 'aura_noir_concierge_history_v2';
const LEGACY_CHAT_STORAGE_KEY = 'aura_noir_concierge_history_v1';
const PREFS_STORAGE_KEY = 'aura_noir_concierge_prefs_v1';

const ROUTE_LABELS: Record<PageRoute, string> = {
  home: 'Home Flagship',
  fragrances: 'All Fragrances (Shop)',
  collections: 'The Five Houses (Collections)',
  'the-art-of-olfaction': 'About AURA NOIR',
  journal: "L'Archive Éditoriale (Blog)",
  boutiques: 'Boutiques & Salons',
  contact: 'Contact & Concierge',
};

const QUICK_PROMPTS = [
  'Show my complete bag',
  'Best Oud & Amber scents',
  'Browse Gift Sets',
  'Shipping & returns',
];

function createWelcomeMessage(): ConciergeChatMessage {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    text: 'Bonjour! I am your **AURA NOIR Shopping Assistant** — instant replies with **no API key needed**. Ask me about fragrances, prices, stock, shipping, or manage your bag, wishlist, and pages.',
    timestamp: Date.now(),
  };
}

function loadChatHistory(): ConciergeChatMessage[] {
  try {
    window.localStorage.removeItem(LEGACY_CHAT_STORAGE_KEY);
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [createWelcomeMessage()];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [createWelcomeMessage()];
    return parsed.filter((m) => !m?.error).slice(-30);
  } catch {
    return [createWelcomeMessage()];
  }
}

function loadIsOpenPref(): boolean {
  try {
    return window.localStorage.getItem(PREFS_STORAGE_KEY) === 'open';
  } catch {
    return false;
  }
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={idx} className="font-semibold text-[#f5efe6]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <em key={idx} className="italic text-[#efb75a]">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

export interface ConciergeChatbotProps {
  currentRoute: PageRoute;
  currency: Currency;
  wishlistIds: string[];
  bagItems: BagItem[];
  onNavigate: (route: PageRoute) => void;
  onApplyCatalogFilter: (filter: {
    query?: string;
    family?: OlfactoryFamily;
    concentration?: ConcentrationType;
    character?: CharacterType;
    sillage?: SillageLevel;
    maxPriceUsd?: number;
  }) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
  onAddToBag: (fragrance: Fragrance, sizeMl: 50 | 100, engraving?: string) => void;
  onUpdateBagQuantity: (key: string, delta: number) => void;
  onSetBagItemQuantity: (key: string, quantity: number) => void;
  onSwitchBagItemSize: (key: string, nextSizeMl: 50 | 100) => void;
  onRemoveBagItem: (key: string) => void;
  onClearBag: () => void;
  onToggleWishlist: (id: string) => void;
  onOpenBagDrawer: () => void;
  onOpenWishlistDrawer: () => void;
  onOpenDiscoveryBuilder: () => void;
  onOpenConsultation: () => void;
  onOpenAccount: () => void;
  onSetCurrency: (currency: Currency) => void;
}

export function ConciergeChatbot({
  currentRoute,
  currency,
  wishlistIds,
  bagItems,
  onNavigate,
  onApplyCatalogFilter,
  onSelectFragrance,
  onAddToBag,
  onUpdateBagQuantity,
  onSetBagItemQuantity,
  onSwitchBagItemSize,
  onRemoveBagItem,
  onClearBag,
  onToggleWishlist,
  onOpenBagDrawer,
  onOpenWishlistDrawer,
  onOpenDiscoveryBuilder,
  onOpenConsultation,
  onOpenAccount,
  onSetCurrency,
}: ConciergeChatbotProps) {
  const [isOpen, setIsOpen] = useState<boolean>(loadIsOpenPref);
  const [messages, setMessages] = useState<ConciergeChatMessage[]>(loadChatHistory);
  const [inputValue, setInputValue] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmissionRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });

  const bagCount = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.quantity, 0),
    [bagItems]
  );
  const bagSubtotalUsd = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0),
    [bagItems]
  );

  // Persist chat history
  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  // Persist open/closed state preference
  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, isOpen ? 'open' : 'closed');
    } catch {
      // Ignore storage quota errors
    }
    if (isOpen) {
      window.setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 80);
    }
  }, [isOpen]);

  // Auto-scroll on message updates
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const executeConciergeActions = (
    actions: ConciergeAction[]
  ): NonNullable<ConciergeChatMessage['card']> => {
    const cardUpdates: NonNullable<ConciergeChatMessage['card']> = {};

    for (const action of actions) {
      switch (action.type) {
        case 'search_fragrances': {
          if (action.presetIds && action.presetIds.length > 0) {
            cardUpdates.productIds = action.presetIds;
          } else {
            const q = action.query?.toLowerCase() ?? '';
            const matched = FRAGRANCES.filter((frag) => {
              if (action.family && frag.family !== action.family) return false;
              if (action.concentration && frag.concentration !== action.concentration) return false;
              if (action.character && !frag.characters.includes(action.character)) return false;
              if (action.sillage && frag.sillage !== action.sillage) return false;
              if (
                typeof action.maxPriceUsd === 'number' &&
                frag.price50Usd > action.maxPriceUsd
              ) {
                return false;
              }
              if (action.newOnly && !frag.isNewAcquisition) return false;
              if (q) {
                const hay = [
                  frag.name,
                  frag.subtitle,
                  frag.family,
                  frag.concentration,
                  frag.perfumerNote,
                  ...frag.accords,
                  ...frag.notes.top,
                  ...frag.notes.heart,
                  ...frag.notes.base,
                ]
                  .join(' ')
                  .toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            if (matched.length > 0) {
              cardUpdates.productIds = matched.slice(0, 6).map((f) => f.id);
            }
          }

          if (action.applyToCatalog) {
            onApplyCatalogFilter({
              query: action.query,
              family: action.family,
              concentration: action.concentration,
              character: action.character,
              sillage: action.sillage,
              maxPriceUsd: action.maxPriceUsd,
            });
            cardUpdates.navigationRoute = 'fragrances';
          }
          break;
        }

        case 'open_fragrance_details': {
          const frag = FRAGRANCES.find((f) => f.id === action.fragranceId);
          if (frag) {
            cardUpdates.productIds = [frag.id];
            if (action.openModal) {
              onSelectFragrance(frag);
            }
          }
          break;
        }

        case 'add_to_bag': {
          const frag = FRAGRANCES.find((f) => f.id === action.fragranceId);
          if (frag) {
            const sizeMl = action.sizeMl === 100 ? 100 : 50;
            const qty = Math.max(1, action.quantity ?? 1);
            for (let i = 0; i < qty; i++) {
              onAddToBag(frag, sizeMl, action.engraving);
            }
            cardUpdates.showLiveCart = true;
          }
          break;
        }

        case 'remove_from_bag': {
          const target = bagItems.find(
            (item) =>
              (action.itemKey && item.key === action.itemKey) ||
              (action.fragranceId &&
                item.fragrance?.id === action.fragranceId &&
                (!action.sizeMl || item.sizeMl === action.sizeMl))
          );
          if (target) {
            onRemoveBagItem(target.key);
          }
          cardUpdates.showLiveCart = true;
          break;
        }

        case 'update_bag_quantity': {
          const target = bagItems.find(
            (item) =>
              (action.itemKey && item.key === action.itemKey) ||
              (action.fragranceId &&
                item.fragrance?.id === action.fragranceId &&
                (!action.sizeMl || item.sizeMl === action.sizeMl))
          );
          if (target) {
            if (typeof action.quantity === 'number') {
              onSetBagItemQuantity(target.key, action.quantity);
            } else if (typeof action.delta === 'number') {
              onUpdateBagQuantity(target.key, action.delta);
            }
          }
          cardUpdates.showLiveCart = true;
          break;
        }

        case 'request_clear_bag': {
          if (bagItems.length === 0) {
            cardUpdates.showLiveCart = true;
          } else {
            cardUpdates.confirmClearBag = true;
          }
          break;
        }

        case 'toggle_wishlist': {
          const frag = FRAGRANCES.find((f) => f.id === action.fragranceId);
          if (frag) {
            const exists = wishlistIds.includes(frag.id);
            const shouldToggle =
              action.action === 'toggle' ||
              (action.action === 'add' && !exists) ||
              (action.action === 'remove' && exists);
            if (shouldToggle) {
              onToggleWishlist(frag.id);
            }
            cardUpdates.showLiveWishlist = true;
          }
          break;
        }

        case 'show_cart': {
          cardUpdates.showLiveCart = true;
          if (action.openDrawer) {
            onOpenBagDrawer();
          }
          break;
        }

        case 'show_wishlist': {
          cardUpdates.showLiveWishlist = true;
          if (action.openDrawer) {
            onOpenWishlistDrawer();
          }
          break;
        }

        case 'navigate_page': {
          onNavigate(action.route);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          cardUpdates.navigationRoute = action.route;
          break;
        }

        case 'open_discovery_builder': {
          onOpenDiscoveryBuilder();
          break;
        }

        case 'open_consultation': {
          onOpenConsultation();
          break;
        }

        case 'open_account': {
          onOpenAccount();
          break;
        }

        case 'set_currency': {
          onSetCurrency(action.currency);
          break;
        }
      }
    }

    return cardUpdates;
  };

  const handleSendMessage = (overrideText?: string) => {
    const trimmed = (overrideText ?? inputValue).trim();
    if (!trimmed) return;

    // Prevent accidental rapid duplicate submissions within 400ms
    const now = Date.now();
    if (
      lastSubmissionRef.current.text === trimmed &&
      now - lastSubmissionRef.current.time < 400
    ) {
      return;
    }
    lastSubmissionRef.current = { text: trimmed, time: now };

    if (!overrideText) setInputValue('');

    const stateSnapshot: ConciergeStateSnapshot = {
      currency,
      currentRoute,
      wishlistIds,
      bagSubtotalUsd,
      bagItems: bagItems.map((item) => ({
        key: item.key,
        type: item.type,
        fragranceId: item.fragrance?.id,
        name:
          item.type === 'discovery-trio'
            ? 'Bespoke Discovery Trio'
            : item.fragrance?.name ?? 'AURA NOIR Flacon',
        sizeMl: item.sizeMl,
        unitPriceUsd: item.unitPriceUsd,
        quantity: item.quantity,
        engraving: item.engraving,
        discoverySelection: item.discoverySelection,
      })),
    };

    const result = processLocalConciergeMessage(trimmed, stateSnapshot);
    const cardData = executeConciergeActions(result.actions);

    const userMsg: ConciergeChatMessage = {
      id: `user-${now}`,
      role: 'user',
      text: trimmed,
      timestamp: now,
    };

    const assistantMsg: ConciergeChatMessage = {
      id: `asst-${now + 1}`,
      role: 'assistant',
      text: result.text,
      timestamp: now + 1,
      card: Object.keys(cardData).length > 0 ? cardData : undefined,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
  };

  const handleConfirmClearBag = (msgId: string) => {
    onClearBag();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              text: 'Your shopping bag has been cleared.',
              card: { ...(m.card ?? {}), clearBagHandled: 'confirmed', showLiveCart: true },
            }
          : m
      )
    );
  };

  const handleCancelClearBag = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              text: 'Kept all items safely in your shopping bag.',
              card: { ...(m.card ?? {}), clearBagHandled: 'cancelled' },
            }
          : m
      )
    );
  };

  const handleResetChat = () => {
    setMessages([createWelcomeMessage()]);
  };

  return (
    <>
      {/* Responsive Floating Popup Chat Window */}
      <div
        role="dialog"
        aria-label="AURA NOIR Shopping Assistant"
        aria-hidden={!isOpen}
        className={`fixed bottom-[76px] right-3 sm:bottom-[88px] sm:right-6 w-[min(420px,calc(100vw-24px))] sm:w-[min(420px,calc(100vw-48px))] h-[min(540px,calc(100dvh-172px))] sm:h-[min(560px,calc(100dvh-196px))] min-h-[220px] max-h-[calc(100dvh-96px)] z-40 flex flex-col min-w-0 bg-[#080704] border border-[#2d251b] rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.88)] overflow-hidden transition-all duration-200 origin-bottom-right ${
          isOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto visible'
            : 'opacity-0 scale-95 translate-y-4 pointer-events-none invisible'
        }`}
      >
        {/* Chat Header (Fixed at Top) */}
        <div className="px-3 sm:px-4 py-2.5 sm:py-3 bg-[#060504] border-b border-[#26221d] flex items-center justify-between gap-2 shrink-0 min-w-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-full bg-[#150f0c] border border-[#efb75a]/55 flex items-center justify-center text-[#efb75a] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm sm:text-base text-[#f5efe6] leading-tight truncate">
                AURA NOIR Concierge
              </h2>
              <p className="text-[10px] text-[#9f9282] tracking-wider uppercase truncate">
                Instant Store Assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSendMessage('Show my complete bag')}
              aria-label={`View bag summary (${bagCount} items)`}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a]/70 text-[10px] font-semibold text-[#efb75a] tabular-nums transition-colors shrink-0"
            >
              <ShoppingBag className="w-3 h-3 shrink-0" />
              <span>{bagCount}</span>
              <span className="text-[#9f9282]">·</span>
              <span>{formatPrice(bagSubtotalUsd, currency)}</span>
            </button>

            <button
              type="button"
              onClick={handleResetChat}
              aria-label="Reset conversation"
              title="Reset conversation"
              className="p-1.5 text-[#9f9282] hover:text-[#efb75a] transition-colors rounded shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close concierge chat"
              className="p-1.5 text-[#9f9282] hover:text-[#efb75a] transition-colors rounded shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages Feed (Vertically Scrollable Only) */}
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-3.5 space-y-2.5 bg-[#0c0906]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const cardProducts = msg.card?.productIds
              ? msg.card.productIds
                  .map((id) => FRAGRANCES.find((f) => f.id === id))
                  .filter((f): f is Fragrance => Boolean(f))
              : [];

            return (
              <div
                key={msg.id}
                className={`flex flex-col min-w-0 w-full ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
              >
                {/* Text Bubble */}
                <div
                  className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed break-words [overflow-wrap:anywhere] ${
                    isUser
                      ? 'bg-[#efb75a] text-[#150f08] font-medium rounded-br-sm'
                      : 'bg-[#150f0c] border border-[#26221d] text-[#c9bea9] rounded-bl-sm'
                  }`}
                >
                  {renderFormattedText(msg.text)}
                </div>

                {/* Product Cards with Real Website Images, Prices, Availability & Variations */}
                {!isUser && cardProducts.length > 0 && (
                  <div className="w-full min-w-0 space-y-2">
                    {cardProducts.map((frag) => {
                      const wishlisted = wishlistIds.includes(frag.id);
                      return (
                        <div
                          key={frag.id}
                          className="bg-[#150f0c] border border-[#2d251b] rounded-xl p-2.5 flex gap-2.5 items-start min-w-0 w-full overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectFragrance(frag)}
                            className="w-14 h-[72px] sm:w-16 sm:h-20 bg-[#080704] rounded-lg overflow-hidden shrink-0 border border-[#26221d] hover:border-[#efb75a]/60 transition-colors"
                          >
                            <FragranceVisual fragrance={frag} compact />
                          </button>

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-1.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => onSelectFragrance(frag)}
                                className="text-left min-w-0 flex-1"
                              >
                                <h4 className="font-display text-sm text-[#f5efe6] hover:text-[#efb75a] transition-colors truncate">
                                  {frag.name}
                                </h4>
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[9px] uppercase tracking-wider text-[#efb75a] bg-[#080704] border border-[#2d251b] px-1.5 py-0.5 rounded whitespace-nowrap">
                                  In Stock
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onToggleWishlist(frag.id)}
                                  aria-label={
                                    wishlisted
                                      ? `Remove ${frag.name} from wishlist`
                                      : `Save ${frag.name} to wishlist`
                                  }
                                  className={`p-1 rounded transition-colors ${
                                    wishlisted
                                      ? 'text-[#efb75a]'
                                      : 'text-[#9f9282] hover:text-[#efb75a]'
                                  }`}
                                >
                                  <Heart
                                    className="w-3.5 h-3.5"
                                    fill={wishlisted ? 'currentColor' : 'none'}
                                  />
                                </button>
                              </div>
                            </div>

                            <p className="text-[10px] text-[#9f9282] truncate">
                              {frag.concentration} · {frag.concentrationPct}% · {frag.family}
                            </p>
                            <p className="text-[10px] text-[#c9bea9]/85 truncate">
                              {frag.subtitle}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => onAddToBag(frag, 50)}
                                className="px-2 py-1 rounded bg-[#efb75a] hover:bg-[#f2bc61] text-[#150f08] text-[10px] font-semibold tabular-nums transition-colors"
                              >
                                + 50 ML ({formatPrice(frag.price50Usd, currency)})
                              </button>
                              <button
                                type="button"
                                onClick={() => onAddToBag(frag, 100)}
                                className="px-2 py-1 rounded bg-[#1e1813] border border-[#2d251b] hover:border-[#efb75a] text-[#f5efe6] text-[10px] font-medium tabular-nums transition-colors"
                              >
                                + 100 ML ({formatPrice(frag.price100Usd, currency)})
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelectFragrance(frag)}
                                className="px-1.5 py-1 rounded text-[10px] text-[#efb75a] hover:underline ml-auto"
                              >
                                Details
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Complete Live Cart Card (with Images, Variations, Shipping, Gift Perks & Controls) */}
                {!isUser && msg.card?.showLiveCart && (
                  <div className="w-full min-w-0 bg-[#150f0c] border border-[#2d251b] rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#080704] border-b border-[#26221d] flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#efb75a] truncate">
                        Live Shopping Bag ({bagCount} {bagCount === 1 ? 'Item' : 'Items'})
                      </span>
                      <span className="text-xs font-semibold text-[#f5efe6] tabular-nums shrink-0">
                        {formatPrice(bagSubtotalUsd, currency)}
                      </span>
                    </div>

                    {bagItems.length === 0 ? (
                      <div className="p-3.5 text-center space-y-2.5">
                        <p className="text-xs text-[#9f9282]">
                          Your shopping bag is currently empty.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSendMessage('Show best sellers')}
                            className="px-3 py-1.5 rounded-full bg-[#efb75a] text-[#150f08] text-[10px] font-semibold uppercase tracking-wider"
                          >
                            Browse Scents
                          </button>
                          <button
                            type="button"
                            onClick={onOpenDiscoveryBuilder}
                            className="px-3 py-1.5 rounded-full bg-[#1e1813] border border-[#2d251b] text-[#efb75a] text-[10px] font-semibold uppercase tracking-wider"
                          >
                            Discovery Trio
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="divide-y divide-[#26221d] max-h-60 overflow-y-auto overflow-x-hidden">
                          {bagItems.map((item) => {
                            const frag = item.fragrance;
                            const itemName =
                              item.type === 'discovery-trio'
                                ? 'Bespoke Discovery Trio'
                                : frag?.name ?? 'AURA NOIR Flacon';
                            const lineTotalUsd = item.unitPriceUsd * item.quantity;

                            return (
                              <div key={item.key} className="p-2.5 sm:p-3 flex gap-2.5 sm:gap-3 items-start min-w-0">
                                <div className="w-12 h-14 sm:w-14 sm:h-16 bg-[#080704] rounded-md overflow-hidden shrink-0 border border-[#26221d]">
                                  {frag ? (
                                    <FragranceVisual fragrance={frag} compact />
                                  ) : (
                                    <img
                                      src={DISCOVERY_TRIO_IMAGE}
                                      alt="Bespoke Discovery Trio"
                                      width={56}
                                      height={64}
                                      loading="lazy"
                                      decoding="async"
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="font-display text-sm text-[#f5efe6] truncate">
                                      {itemName}
                                    </h4>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveBagItem(item.key)}
                                      aria-label={`Remove ${itemName}`}
                                      className="text-[#9f9282] hover:text-[#ffb4ab] p-0.5 shrink-0"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <p className="text-[10px] text-[#9f9282] truncate">
                                    {item.type === 'discovery-trio'
                                      ? `3 × 5ML · ${item.discoverySelection?.join(', ')}`
                                      : `${frag?.concentration} · Unit ${formatPrice(item.unitPriceUsd, currency)}`}
                                  </p>

                                  {item.engraving && (
                                    <p className="text-[10px] text-[#efb75a] uppercase tracking-wider">
                                      Engraved: {item.engraving}
                                    </p>
                                  )}

                                  {frag && item.type === 'fragrance' && (
                                    <div className="flex items-center gap-1 pt-0.5">
                                      {([50, 100] as const).map((ml) => (
                                        <button
                                          key={ml}
                                          type="button"
                                          onClick={() => onSwitchBagItemSize(item.key, ml)}
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-semibold tabular-nums transition-colors ${
                                            item.sizeMl === ml
                                              ? 'bg-[#efb75a]/20 border border-[#efb75a] text-[#efb75a]'
                                              : 'bg-[#080704] border border-[#26221d] text-[#9f9282] hover:text-[#f5efe6]'
                                          }`}
                                        >
                                          {ml} ML
                                        </button>
                                      ))}
                                    </div>
                                  )}

                                  <div className="flex items-center justify-between pt-1">
                                    <div className="inline-flex items-center gap-1 bg-[#080704] border border-[#26221d] rounded px-1 py-0.5">
                                      <button
                                        type="button"
                                        onClick={() => onUpdateBagQuantity(item.key, -1)}
                                        aria-label="Decrease quantity"
                                        className="p-0.5 text-[#c9bea9] hover:text-[#efb75a]"
                                      >
                                        <Minus className="w-3 h-3" />
                                      </button>
                                      <span className="text-[11px] font-semibold text-[#f5efe6] px-1.5 tabular-nums">
                                        {item.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onUpdateBagQuantity(item.key, 1)}
                                        aria-label="Increase quantity"
                                        className="p-0.5 text-[#c9bea9] hover:text-[#efb75a]"
                                      >
                                        <Plus className="w-3 h-3" />
                                      </button>
                                    </div>

                                    <span className="text-xs font-semibold text-[#efb75a] tabular-nums">
                                      {formatPrice(lineTotalUsd, currency)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="p-3 bg-[#080704] border-t border-[#26221d] space-y-1.5 text-[11px]">
                          <div className="flex justify-between text-[#9f9282]">
                            <span>Subtotal</span>
                            <span className="text-[#f5efe6] tabular-nums">
                              {formatPrice(bagSubtotalUsd, currency)}
                            </span>
                          </div>
                          <div className="flex justify-between text-[#9f9282]">
                            <span>Worldwide Express Shipping</span>
                            <span className="text-[#f5efe6]">Complimentary</span>
                          </div>
                          <div className="flex justify-between text-[#9f9282]">
                            <span>Complimentary Discovery Trio</span>
                            <span className="text-[#efb75a]">
                              {bagSubtotalUsd >= 200
                                ? 'Unlocked ($65 Value)'
                                : `${formatPrice(200 - bagSubtotalUsd, currency)} away`}
                            </span>
                          </div>
                          <div className="flex justify-between pt-1.5 border-t border-[#26221d] text-xs font-semibold text-[#f5efe6]">
                            <span>Final Total</span>
                            <span className="text-[#efb75a] tabular-nums">
                              {formatPrice(bagSubtotalUsd, currency)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-2">
                            <button
                              type="button"
                              onClick={onOpenBagDrawer}
                              className="flex-1 min-w-[140px] py-2 px-3 rounded-md bg-[#efb75a] hover:bg-[#f2bc61] text-[#150f08] text-[10px] font-semibold uppercase tracking-wider transition-colors"
                            >
                              Open Bag &amp; Checkout
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendMessage('Clear my bag')}
                              className="px-2.5 py-2 rounded-md bg-[#150f0c] border border-[#2d251b] hover:border-[#ffb4ab]/60 text-[10px] text-[#9f9282] hover:text-[#ffb4ab] transition-colors shrink-0"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Live Wishlist Card */}
                {!isUser && msg.card?.showLiveWishlist && (
                  <div className="w-full min-w-0 bg-[#150f0c] border border-[#2d251b] rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#080704] border-b border-[#26221d] flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#efb75a] truncate">
                        Your Wishlist ({wishlistIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={onOpenWishlistDrawer}
                        className="text-[10px] text-[#c9bea9] hover:text-[#efb75a] shrink-0"
                      >
                        Open Drawer
                      </button>
                    </div>
                    {wishlistIds.length === 0 ? (
                      <p className="p-3.5 text-xs text-[#9f9282] text-center">
                        Your wishlist is currently empty.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#26221d] max-h-56 overflow-y-auto overflow-x-hidden">
                        {wishlistIds
                          .map((id) => FRAGRANCES.find((f) => f.id === id))
                          .filter((f): f is Fragrance => Boolean(f))
                          .map((frag) => (
                            <div key={frag.id} className="p-2.5 flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => onSelectFragrance(frag)}
                                className="w-11 h-14 sm:w-12 sm:h-14 bg-[#080704] rounded overflow-hidden shrink-0 border border-[#26221d]"
                              >
                                <FragranceVisual fragrance={frag} compact />
                              </button>
                              <div className="flex-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onSelectFragrance(frag)}
                                  className="font-display text-sm text-[#f5efe6] hover:text-[#efb75a] truncate block text-left w-full"
                                >
                                  {frag.name}
                                </button>
                                <p className="text-[10px] text-[#efb75a] tabular-nums">
                                  50 ML · {formatPrice(frag.price50Usd, currency)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onAddToBag(frag, 50)}
                                  className="px-2 py-1 rounded bg-[#efb75a] text-[#150f08] text-[10px] font-semibold"
                                >
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleWishlist(frag.id)}
                                  aria-label={`Remove ${frag.name} from wishlist`}
                                  className="p-1 text-[#efb75a] hover:text-[#ffb4ab]"
                                >
                                  <Heart className="w-3.5 h-3.5" fill="currentColor" />
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Irreversible Clear Bag Confirmation Card */}
                {!isUser && msg.card?.confirmClearBag && !msg.card.clearBagHandled && (
                  <div className="w-full bg-[#150f0c] border border-[#efb75a]/45 rounded-xl p-3 space-y-2.5">
                    <p className="text-xs text-[#f5efe6] font-medium">
                      Confirm removing all {bagCount} items from your shopping bag?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmClearBag(msg.id)}
                        className="flex-1 py-1.5 rounded-md bg-[#f02c24] hover:bg-[#d9251e] text-white text-[10px] font-semibold uppercase tracking-wider transition-colors"
                      >
                        Yes, Clear Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelClearBag(msg.id)}
                        className="flex-1 py-1.5 rounded-md bg-[#1e1813] border border-[#2d251b] text-[#f5efe6] text-[10px] font-semibold uppercase tracking-wider transition-colors"
                      >
                        Keep Items
                      </button>
                    </div>
                  </div>
                )}

                {/* Navigation Indicator Chip */}
                {!isUser && msg.card?.navigationRoute && (
                  <button
                    type="button"
                    onClick={() => onNavigate(msg.card!.navigationRoute!)}
                    className="inline-flex items-center gap-1.5 max-w-full min-w-0 px-3 py-1 rounded-full bg-[#1e1813] border border-[#2d251b] hover:border-[#efb75a] text-[10px] font-semibold uppercase tracking-wider text-[#efb75a]"
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span className="truncate">Viewing {ROUTE_LABELS[msg.card.navigationRoute]}</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts Strip (Wraps Cleanly Across Multiple Lines Without Horizontal Overflow) */}
        <div className="px-3 py-2 bg-[#080704] border-t border-[#26221d] flex flex-wrap items-center gap-1.5 shrink-0 min-w-0 w-full">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              className="px-2.5 py-1 rounded-full bg-[#150f0c] border border-[#26221d] hover:border-[#efb75a]/70 text-[10px] leading-snug text-[#c9bea9] hover:text-[#efb75a] max-w-full text-left transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Composer (Fixed at Bottom) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-2.5 sm:p-3 bg-[#060504] border-t border-[#26221d] flex items-center gap-2 shrink-0 min-w-0 w-full"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about scents, cart, shipping..."
            aria-label="Message AURA NOIR Concierge"
            className="flex-1 min-w-0 bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2 text-xs text-[#f5efe6] placeholder:text-[#9f9282]/75 rounded-full"
          />
          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label="Send message"
            className="w-9 h-9 rounded-full bg-[#efb75a] hover:bg-[#f2bc61] disabled:bg-[#26221d] disabled:text-[#9f9282] text-[#150f08] flex items-center justify-center transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Floating Bottom-Right Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close AURA NOIR Concierge' : 'Open AURA NOIR Concierge'}
        aria-expanded={isOpen}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-14 h-14 rounded-full bg-[#150f0c] border border-[#efb75a]/80 hover:border-[#f2bc61] text-[#efb75a] shadow-[0_12px_32px_rgba(0,0,0,0.85)] hover:shadow-[0_12px_36px_rgba(239,183,90,0.28)] flex items-center justify-center transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#efb75a]"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <>
            <MessageSquare className="w-6 h-6" />
            {bagCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#efb75a] text-[#150f08] text-[10px] min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center font-bold tabular-nums shadow">
                {bagCount}
              </span>
            )}
          </>
        )}
      </button>
    </>
  );
}
