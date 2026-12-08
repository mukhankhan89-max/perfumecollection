import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  Fragrance,
  OlfactoryFamily,
  ConcentrationType,
  CharacterType,
  SillageLevel,
  Currency,
  PageRoute,
  ClientReview,
  FRAGRANCES,
} from './data/fragrances';
import { Header, NavFilterSelection } from './components/Header';
import { Footer } from './components/Footer';
import type { SortOption } from './components/CatalogView';
import {
  HomeBenefitsAndCategories,
  HomeEditorialAndCommunity,
} from './components/HomeSections';
import { HomeView } from './components/HomeHero';
import type { BagItem, OrderRecord } from './components/ModalsAndDrawers';

const CatalogView = lazy(() =>
  import('./components/CatalogView').then((m) => ({ default: m.CatalogView }))
);
const CollectionsView = lazy(() =>
  import('./components/SecondaryViews').then((m) => ({ default: m.CollectionsView }))
);
const ArtOfOlfactionView = lazy(() =>
  import('./components/SecondaryViews').then((m) => ({ default: m.ArtOfOlfactionView }))
);
const JournalView = lazy(() =>
  import('./components/SecondaryViews').then((m) => ({ default: m.JournalView }))
);
const BoutiquesView = lazy(() =>
  import('./components/SecondaryViews').then((m) => ({ default: m.BoutiquesView }))
);
const ContactView = lazy(() =>
  import('./components/SecondaryViews').then((m) => ({ default: m.ContactView }))
);
const FragranceDetailModal = lazy(() =>
  import('./components/ModalsAndDrawers').then((m) => ({ default: m.FragranceDetailModal }))
);
const ShoppingBagDrawer = lazy(() =>
  import('./components/ModalsAndDrawers').then((m) => ({ default: m.ShoppingBagDrawer }))
);
const WishlistDrawer = lazy(() =>
  import('./components/ModalsAndDrawers').then((m) => ({ default: m.WishlistDrawer }))
);
const DiscoveryBuilderModal = lazy(() =>
  import('./components/ModalsAndDrawers').then((m) => ({ default: m.DiscoveryBuilderModal }))
);
const ConsultationModal = lazy(() =>
  import('./components/ModalsAndDrawers').then((m) => ({ default: m.ConsultationModal }))
);
const ClientVaultModal = lazy(() =>
  import('./components/ModalsAndDrawers').then((m) => ({ default: m.ClientVaultModal }))
);
const ConciergeChatbot = lazy(() =>
  import('./components/ConciergeChatbot').then((m) => ({ default: m.ConciergeChatbot }))
);
import {
  CART_STORAGE_KEYS,
  OrderedItemSnapshot,
  deductOrderedSnapshot,
  deserializeBagItems,
  loadPendingCheckout,
  saveBagToStorage,
} from './utils/cartOrderLogic';
import { scoreFragranceNameMatch } from './utils/fragranceSearch';

const STORAGE_KEYS = {
  BAG: CART_STORAGE_KEYS.BAG,
  WISHLIST: 'aura_noir_wishlist_v1',
  CURRENCY: 'aura_noir_currency_v1',
  ORDERS: CART_STORAGE_KEYS.ORDERS,
  REVIEWS: 'aura_noir_reviews_v1',
  NEWSLETTER: 'aura_noir_newsletter_v1',
};

const INITIAL_BAG: BagItem[] = [
  {
    key: 'cuir-mineral-50-plain',
    type: 'fragrance',
    fragrance: FRAGRANCES.find((f) => f.id === 'cuir-mineral'),
    sizeMl: 50,
    unitPriceUsd: 260,
    quantity: 1,
  },
];

const DEFAULT_WISHLIST = ['oud-celeste', 'aurum-oudh'];

const INITIAL_ORDERS: OrderRecord[] = [
  {
    orderNumber: 'AN-7412',
    date: 'Nov 14, 2026',
    customerName: 'Camille Laurent',
    city: 'Paris',
    totalUsd: 340,
    status: 'Delivered — Signed at Concierge',
    itemsSummary: 'Oud Céleste 50 ML (×1)',
  },
];

function loadSavedBag(): BagItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.BAG);
    return deserializeBagItems(raw, INITIAL_BAG, FRAGRANCES);
  } catch {
    return INITIAL_BAG;
  }
}

function loadSavedWishlist(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.WISHLIST);
    if (!raw) return DEFAULT_WISHLIST;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_WISHLIST;
    const valid = parsed.filter(
      (id): id is string =>
        typeof id === 'string' && FRAGRANCES.some((f) => f.id === id)
    );
    return valid;
  } catch {
    return DEFAULT_WISHLIST;
  }
}

function loadSavedCurrency(): Currency {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.CURRENCY);
    return raw === 'EUR' ? 'EUR' : 'USD';
  } catch {
    return 'USD';
  }
}

function loadSavedOrders(): OrderRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!raw) return INITIAL_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_ORDERS;
  } catch {
    return INITIAL_ORDERS;
  }
}

function loadSavedReviews(): ClientReview[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.REVIEWS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedNewsletter(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.NEWSLETTER);
  } catch {
    return null;
  }
}

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<PageRoute>('home');
  const [currency, setCurrency] = useState<Currency>(loadSavedCurrency);
  const [searchQuery, setSearchQuery] = useState('');

  // Catalog Filters (from Collections / Footer / Search)
  const [selectedFamilies, setSelectedFamilies] = useState<OlfactoryFamily[]>([]);
  const [selectedConcentrations, setSelectedConcentrations] = useState<ConcentrationType[]>([]);
  const [selectedCharacters, setSelectedCharacters] = useState<CharacterType[]>([]);
  const [selectedSillage, setSelectedSillage] = useState<SillageLevel | null>(null);
  const [maxPriceUsd, setMaxPriceUsd] = useState<number>(650);
  const [sortBy, setSortBy] = useState<SortOption>('curated');

  // Persistent Commerce State
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadSavedWishlist);
  const [bagItems, setBagItems] = useState<BagItem[]>(loadSavedBag);
  const bagItemsRef = useRef<BagItem[]>(bagItems);
  bagItemsRef.current = bagItems;
  const [orders, setOrders] = useState<OrderRecord[]>(loadSavedOrders);
  const [reviews, setReviews] = useState<ClientReview[]>(loadSavedReviews);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(loadSavedNewsletter);

  // Overlays & Notifications
  const [activeFragrance, setActiveFragrance] = useState<Fragrance | null>(null);
  const [bagOpen, setBagOpen] = useState<boolean>(() => Boolean(loadPendingCheckout()));
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [discoveryBuilderOpen, setDiscoveryBuilderOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [chatbotMounted, setChatbotMounted] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setChatbotMounted(true), { timeout: 1200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setChatbotMounted(true), 400);
    return () => window.clearTimeout(timer);
  }, []);

  const commitBagUpdate = useCallback((updater: (prev: BagItem[]) => BagItem[]) => {
    const next = updater(bagItemsRef.current);
    bagItemsRef.current = next;
    saveBagToStorage(next);
    setBagItems(next);
  }, []);

  const showToast = useCallback((nextToast: ToastState) => {
    setToast(nextToast);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  // Sync Shopping Bag to localStorage and keep cross-tab updates consistent
  useEffect(() => {
    saveBagToStorage(bagItems);
  }, [bagItems]);

  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.BAG) {
        const synced = deserializeBagItems(e.newValue, []);
        bagItemsRef.current = synced;
        setBagItems(synced);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Sync Wishlist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  // Sync Currency to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.CURRENCY, currency);
    } catch {
      // Ignore storage quota errors
    }
  }, [currency]);

  // Sync Orders to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  // Sync Client Reviews to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [reviews]);

  // Sync Newsletter Subscription to localStorage
  useEffect(() => {
    try {
      if (subscribedEmail) {
        window.localStorage.setItem(STORAGE_KEYS.NEWSLETTER, subscribedEmail);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [subscribedEmail]);

  // Dynamic page title sync for technical SEO and browser history
  useEffect(() => {
    const titles: Record<PageRoute, string> = {
      home: 'AURA NOIR — Haute Parfumerie · Paris',
      fragrances: 'Fragrances Collection — AURA NOIR Paris',
      collections: 'The Five Houses — AURA NOIR Paris',
      'the-art-of-olfaction': 'The Art of Olfaction — AURA NOIR Paris',
      journal: "L'Archive Éditoriale — AURA NOIR Paris",
      boutiques: 'Boutiques & Private Salons — AURA NOIR Paris',
      contact: 'Client Concierge & Care — AURA NOIR Paris',
    };
    document.title = titles[currentRoute] || 'AURA NOIR — Haute Parfumerie · Paris';
  }, [currentRoute]);

  // Escape key dismissal for accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveFragrance(null);
        setBagOpen(false);
        setWishlistOpen(false);
        setDiscoveryBuilderOpen(false);
        setConsultationOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredFragrances = useMemo(() => {
    const query = searchQuery.trim();
    const baseFiltered = FRAGRANCES.filter((frag) => {
      if (selectedFamilies.length > 0 && !selectedFamilies.includes(frag.family)) {
        return false;
      }
      if (
        selectedConcentrations.length > 0 &&
        !selectedConcentrations.includes(frag.concentration)
      ) {
        return false;
      }
      if (
        selectedCharacters.length > 0 &&
        !selectedCharacters.some((c) => frag.characters.includes(c))
      ) {
        return false;
      }
      if (selectedSillage && frag.sillage !== selectedSillage) {
        return false;
      }
      if (frag.price50Usd > maxPriceUsd) {
        return false;
      }
      if (query && scoreFragranceNameMatch(frag.name, query) === 0) {
        return false;
      }
      return true;
    });

    if (!query) return baseFiltered;

    return [...baseFiltered].sort(
      (a, b) => scoreFragranceNameMatch(b.name, query) - scoreFragranceNameMatch(a.name, query)
    );
  }, [
    searchQuery,
    selectedFamilies,
    selectedConcentrations,
    selectedCharacters,
    selectedSillage,
    maxPriceUsd,
  ]);

  const toggleFamily = (family: OlfactoryFamily) => {
    setSelectedFamilies((prev) =>
      prev.includes(family) ? prev.filter((f) => f !== family) : [...prev, family]
    );
  };

  const toggleConcentration = (conc: ConcentrationType) => {
    setSelectedConcentrations((prev) =>
      prev.includes(conc) ? prev.filter((c) => c !== conc) : [...prev, conc]
    );
  };

  const toggleCharacter = (char: CharacterType) => {
    setSelectedCharacters((prev) =>
      prev.includes(char) ? prev.filter((c) => c !== char) : [...prev, char]
    );
  };

  const clearAllFilters = useCallback(() => {
    setSelectedFamilies([]);
    setSelectedConcentrations([]);
    setSelectedCharacters([]);
    setSelectedSillage(null);
    setMaxPriceUsd(650);
    setSearchQuery('');
  }, []);

  const toggleWishlist = useCallback((id: string) => {
    const frag = FRAGRANCES.find((f) => f.id === id);
    setWishlistIds((prev) => {
      const exists = prev.includes(id);
      if (frag) {
        showToast({
          message: exists
            ? `${frag.name} removed from your wishlist`
            : `${frag.name} saved to your wishlist`,
          actionLabel: exists ? undefined : 'View Wishlist',
          onAction: exists ? undefined : () => setWishlistOpen(true),
        });
      }
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  }, [showToast]);

  const handleAddToBag = useCallback((fragrance: Fragrance, sizeMl: 50 | 100, engraving?: string) => {
    const unitPriceUsd = sizeMl === 50 ? fragrance.price50Usd : fragrance.price100Usd;
    const key = `${fragrance.id}-${sizeMl}-${engraving ?? 'plain'}`;

    commitBagUpdate((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          type: 'fragrance',
          fragrance,
          sizeMl,
          engraving,
          unitPriceUsd,
          quantity: 1,
        },
      ];
    });

    showToast({
      message: `${fragrance.name} (${sizeMl} ML) added to your bag`,
      actionLabel: 'View Bag',
      onAction: () => setBagOpen(true),
    });
  }, [commitBagUpdate, showToast]);

  const handleAddDiscoverySet = useCallback((selectedNames: string[]) => {
    const key = `discovery-${selectedNames.join('-')}`;
    commitBagUpdate((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          type: 'discovery-trio',
          discoverySelection: selectedNames,
          unitPriceUsd: 65,
          quantity: 1,
        },
      ];
    });
    showToast({
      message: 'Bespoke Discovery Trio added to your bag',
    });
    setBagOpen(true);
  }, [commitBagUpdate, showToast]);

  const handleUpdateQuantity = useCallback((key: string, delta: number) => {
    commitBagUpdate((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, [commitBagUpdate]);

  const handleRemoveItem = useCallback((key: string) => {
    commitBagUpdate((prev) => prev.filter((item) => item.key !== key));
    showToast({ message: 'Item removed from your shopping bag' });
  }, [commitBagUpdate, showToast]);

  const handleSetItemQuantity = useCallback((key: string, quantity: number) => {
    commitBagUpdate((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      return prev.map((item) => (item.key === key ? { ...item, quantity } : item));
    });
  }, [commitBagUpdate]);

  const handleSwitchBagItemSize = useCallback((key: string, nextSizeMl: 50 | 100) => {
    commitBagUpdate((prev) => {
      const target = prev.find((item) => item.key === key);
      if (!target || target.type !== 'fragrance' || !target.fragrance || target.sizeMl === nextSizeMl) {
        return prev;
      }
      const nextPrice =
        nextSizeMl === 50 ? target.fragrance.price50Usd : target.fragrance.price100Usd;
      const nextKey = `${target.fragrance.id}-${nextSizeMl}-${target.engraving ?? 'plain'}`;
      const existingNext = prev.find((item) => item.key === nextKey);

      if (existingNext) {
        return prev
          .filter((item) => item.key !== key)
          .map((item) =>
            item.key === nextKey
              ? { ...item, quantity: item.quantity + target.quantity }
              : item
          );
      }

      return prev.map((item) =>
        item.key === key
          ? { ...item, key: nextKey, sizeMl: nextSizeMl, unitPriceUsd: nextPrice }
          : item
      );
    });
  }, [commitBagUpdate]);

  const handleClearBag = useCallback(() => {
    commitBagUpdate(() => []);
    showToast({ message: 'Shopping bag cleared' });
  }, [commitBagUpdate, showToast]);

  const handleApplyConciergeCatalogFilter = useCallback((filter: {
    query?: string;
    family?: OlfactoryFamily;
    concentration?: ConcentrationType;
    character?: CharacterType;
    sillage?: SillageLevel;
    maxPriceUsd?: number;
  }) => {
    clearAllFilters();
    if (filter.query) setSearchQuery(filter.query);
    if (filter.family) setSelectedFamilies([filter.family]);
    if (filter.concentration) setSelectedConcentrations([filter.concentration]);
    if (filter.character) setSelectedCharacters([filter.character]);
    if (filter.sillage) setSelectedSillage(filter.sillage);
    if (typeof filter.maxPriceUsd === 'number') setMaxPriceUsd(filter.maxPriceUsd);
    setCurrentRoute('fragrances');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearAllFilters]);

  const handlePlaceOrder = useCallback((
    order: OrderRecord,
    orderedItems?: OrderedItemSnapshot[]
  ) => {
    setOrders((prev) => {
      const nextOrders = prev.some((o) => o.orderNumber === order.orderNumber)
        ? prev
        : [order, ...prev];
      try {
        window.localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(nextOrders));
      } catch {
        // Ignore storage quota errors
      }
      return nextOrders;
    });

    commitBagUpdate((prev) => deductOrderedSnapshot(prev, orderedItems));

    showToast({
      message: `Order #${order.orderNumber} sent — purchased items removed from bag`,
      actionLabel: 'Track Order',
      onAction: () => setAccountOpen(true),
    });
  }, [commitBagUpdate, showToast]);

  const handleSelectCategoryFilter = useCallback((category: {
    family?: 'Oriental & Amber';
    concentration?: 'Pure Absolute Flacon';
    character?: 'Pour Homme' | 'Pour Femme' | 'Unisex';
  }) => {
    clearAllFilters();
    if (category.family) setSelectedFamilies([category.family]);
    if (category.concentration) setSelectedConcentrations([category.concentration]);
    if (category.character) setSelectedCharacters([category.character]);
    setCurrentRoute('fragrances');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearAllFilters]);

  const handleAddReview = useCallback((review: Omit<ClientReview, 'id' | 'date'>) => {
    const newReview: ClientReview = {
      ...review,
      id: `rev-${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    setReviews((prev) => [newReview, ...prev]);
    showToast({ message: 'Thank you — your review has been published.' });
  }, [showToast]);

  const handleSubscribeNewsletter = useCallback((emailAddress: string) => {
    setSubscribedEmail(emailAddress);
    showToast({ message: `Subscribed ${emailAddress} to Connoisseurs Circle` });
  }, [showToast]);

  const handleFilterNavSelection = useCallback((filter: NavFilterSelection) => {
    if (filter.reset) {
      clearAllFilters();
    } else {
      clearAllFilters();
      if (filter.family) setSelectedFamilies([filter.family]);
      if (filter.concentration) setSelectedConcentrations([filter.concentration]);
      if (filter.character) setSelectedCharacters([filter.character]);
    }
    setCurrentRoute('fragrances');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearAllFilters]);

  const scrollToCollection = useCallback(() => {
    clearAllFilters();
    setCurrentRoute('fragrances');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearAllFilters]);

  const handleViewSearchResults = useCallback(() => {
    setSelectedFamilies([]);
    setSelectedConcentrations([]);
    setSelectedCharacters([]);
    setSelectedSillage(null);
    setMaxPriceUsd(650);
    setCurrentRoute('fragrances');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openDiscoveryBuilder = useCallback(() => setDiscoveryBuilderOpen(true), []);
  const openAccountModal = useCallback(() => setAccountOpen(true), []);
  const handleFooterFilterConcentration = useCallback((conc: string) => {
    clearAllFilters();
    setSelectedConcentrations([conc as ConcentrationType]);
  }, [clearAllFilters]);
  const handleSocialNotify = useCallback(
    (channel: string) => showToast({ message: `Follow AURA NOIR on ${channel}` }),
    [showToast]
  );

  const bagCount = useMemo(() => bagItems.reduce((sum, item) => sum + item.quantity, 0), [bagItems]);
  const bagTotalUsd = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0),
    [bagItems]
  );

  return (
    <div className="min-h-screen bg-[#100d09] text-[#f5efe6] flex flex-col overflow-x-clip">
      <Header
        currentRoute={currentRoute}
        onNavigate={setCurrentRoute}
        onScrollToCollection={scrollToCollection}
        onViewSearchResults={handleViewSearchResults}
        onFilterNavSelection={handleFilterNavSelection}
        onOpenDiscoveryBuilder={() => setDiscoveryBuilderOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currency={currency}
        onCurrencyChange={setCurrency}
        wishlistCount={wishlistIds.length}
        onOpenWishlist={() => setWishlistOpen(true)}
        bagCount={bagCount}
        bagTotalUsd={bagTotalUsd}
        onOpenBag={() => setBagOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
        onSelectFragrance={setActiveFragrance}
      />

      <main className="flex-1 w-full">
        {currentRoute === 'home' && (
          <>
            <HomeView
              onNavigate={setCurrentRoute}
              onExploreCollection={scrollToCollection}
            />
            <HomeBenefitsAndCategories
              currency={currency}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onAddToBag={handleAddToBag}
              onSelectFragrance={setActiveFragrance}
              onSelectCategoryFilter={handleSelectCategoryFilter}
              onOpenDiscoveryBuilder={openDiscoveryBuilder}
              onNavigate={setCurrentRoute}
              onExploreCollection={scrollToCollection}
            />
            <HomeEditorialAndCommunity
              reviews={reviews}
              onAddReview={handleAddReview}
              onNavigate={setCurrentRoute}
              onSelectFragrance={setActiveFragrance}
            />
          </>
        )}

        <Suspense
          fallback={
            currentRoute !== 'home' ? (
              <div className="min-h-[60vh] flex items-center justify-center bg-[#100d09]">
                <div className="w-8 h-8 rounded-full border-2 border-[#efb75a]/30 border-t-[#efb75a] animate-spin" />
              </div>
            ) : null
          }
        >
          {currentRoute === 'fragrances' && (
            <CatalogView
              fragrances={filteredFragrances}
              allFragrancesCount={FRAGRANCES.length}
              selectedFamilies={selectedFamilies}
              onToggleFamily={toggleFamily}
              selectedConcentrations={selectedConcentrations}
              onToggleConcentration={toggleConcentration}
              selectedCharacters={selectedCharacters}
              onToggleCharacter={toggleCharacter}
              selectedSillage={selectedSillage}
              onSelectSillage={setSelectedSillage}
              maxPriceUsd={maxPriceUsd}
              onMaxPriceChange={setMaxPriceUsd}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onClearAllFilters={clearAllFilters}
              sortBy={sortBy}
              onSortChange={setSortBy}
              currency={currency}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onAddToBag={handleAddToBag}
              onSelectFragrance={setActiveFragrance}
              onNavigate={setCurrentRoute}
              onOpenDiscoveryBuilder={openDiscoveryBuilder}
              onOpenConsultation={() => setConsultationOpen(true)}
            />
          )}

          {currentRoute === 'collections' && (
            <CollectionsView
              currency={currency}
              onFilterByFamily={(family) => {
                clearAllFilters();
                setSelectedFamilies([family]);
                setCurrentRoute('fragrances');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectFragrance={setActiveFragrance}
            />
          )}

          {currentRoute === 'the-art-of-olfaction' && (
            <ArtOfOlfactionView
              onNavigate={setCurrentRoute}
              onOpenConsultation={() => setConsultationOpen(true)}
            />
          )}

          {currentRoute === 'journal' && (
            <JournalView
              onSelectFragrance={setActiveFragrance}
              onNavigate={setCurrentRoute}
            />
          )}

          {currentRoute === 'boutiques' && (
            <BoutiquesView onOpenConsultation={() => setConsultationOpen(true)} />
          )}

          {currentRoute === 'contact' && <ContactView />}
        </Suspense>
      </main>

      <Footer
        isHome={currentRoute === 'home'}
        onNavigate={setCurrentRoute}
        onFilterConcentration={handleFooterFilterConcentration}
        onOpenDiscoveryBuilder={openDiscoveryBuilder}
        onOpenAccount={openAccountModal}
        subscribedEmail={subscribedEmail}
        onSubscribeNewsletter={handleSubscribeNewsletter}
        onSocialNotify={handleSocialNotify}
      />

      {/* Non-blocking Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-4 sm:right-6 z-50 max-w-sm bg-[#150f0c] border border-[#efb75a]/55 shadow-2xl rounded-lg px-4 py-3 flex items-center gap-3 text-xs text-[#f5efe6]"
        >
          <span className="w-6 h-6 rounded-full bg-[#efb75a]/15 text-[#efb75a] flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </span>
          <span className="flex-1 leading-snug">{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
              className="text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#9f9282] hover:text-[#efb75a] p-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lazy-Loaded Interactive Modals & Drawers */}
      <Suspense fallback={null}>
        {activeFragrance && (
          <FragranceDetailModal
            fragrance={activeFragrance}
            currency={currency}
            isWishlisted={wishlistIds.includes(activeFragrance.id)}
            onToggleWishlist={toggleWishlist}
            onAddToBag={handleAddToBag}
            onClose={() => setActiveFragrance(null)}
          />
        )}

        {bagOpen && (
          <ShoppingBagDrawer
            isOpen={bagOpen}
            items={bagItems}
            currency={currency}
            onClose={() => setBagOpen(false)}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onPlaceOrder={handlePlaceOrder}
          />
        )}

        {wishlistOpen && (
          <WishlistDrawer
            isOpen={wishlistOpen}
            wishlistIds={wishlistIds}
            currency={currency}
            onClose={() => setWishlistOpen(false)}
            onToggleWishlist={toggleWishlist}
            onAddToBag={handleAddToBag}
            onSelectFragrance={setActiveFragrance}
          />
        )}

        {discoveryBuilderOpen && (
          <DiscoveryBuilderModal
            isOpen={discoveryBuilderOpen}
            currency={currency}
            onClose={() => setDiscoveryBuilderOpen(false)}
            onAddDiscoverySet={handleAddDiscoverySet}
          />
        )}

        {consultationOpen && (
          <ConsultationModal
            isOpen={consultationOpen}
            onClose={() => setConsultationOpen(false)}
          />
        )}

        {accountOpen && (
          <ClientVaultModal
            isOpen={accountOpen}
            orders={orders}
            currency={currency}
            onClose={() => setAccountOpen(false)}
          />
        )}

        {chatbotMounted && (
          <ConciergeChatbot
            currentRoute={currentRoute}
            currency={currency}
            wishlistIds={wishlistIds}
            bagItems={bagItems}
            onNavigate={setCurrentRoute}
            onApplyCatalogFilter={handleApplyConciergeCatalogFilter}
            onSelectFragrance={setActiveFragrance}
            onAddToBag={handleAddToBag}
            onUpdateBagQuantity={handleUpdateQuantity}
            onSetBagItemQuantity={handleSetItemQuantity}
            onSwitchBagItemSize={handleSwitchBagItemSize}
            onRemoveBagItem={handleRemoveItem}
            onClearBag={handleClearBag}
            onToggleWishlist={toggleWishlist}
            onOpenBagDrawer={() => setBagOpen(true)}
            onOpenWishlistDrawer={() => setWishlistOpen(true)}
            onOpenDiscoveryBuilder={openDiscoveryBuilder}
            onOpenConsultation={() => setConsultationOpen(true)}
            onOpenAccount={openAccountModal}
            onSetCurrency={setCurrency}
          />
        )}
      </Suspense>
    </div>
  );
}
