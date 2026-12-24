import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  X,
  Menu,
  ArrowRight,
  ChevronDown,
  Truck,
  Headphones,
} from 'lucide-react';
import {
  Currency,
  Fragrance,
  OlfactoryFamily,
  ConcentrationType,
  CharacterType,
  FRAGRANCES,
  OLFACTORY_FAMILIES,
  PageRoute,
  formatPrice,
} from '../data/fragrances';
import { AuraNoirEmblem, FragranceVisual } from './AuraVisuals';
import { searchFragrancesByName } from '../utils/fragranceSearch';

import type { AuthUser } from '../utils/apiClient';
import {
  DEFAULT_SITE_CONTENT,
  type AnnouncementContent,
  type StorefrontCategory,
} from '../data/siteContent';

export interface NavFilterSelection {
  family?: OlfactoryFamily;
  concentration?: ConcentrationType;
  character?: CharacterType;
  reset?: boolean;
}

interface HeaderProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onScrollToCollection: () => void;
  onViewSearchResults?: () => void;
  onFilterNavSelection: (filter: NavFilterSelection) => void;
  onOpenDiscoveryBuilder: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  wishlistCount: number;
  onOpenWishlist: () => void;
  bagCount: number;
  bagTotalUsd: number;
  onOpenBag: () => void;
  onOpenAccount: () => void;
  authUser?: AuthUser | null;
  onSelectFragrance: (fragrance: Fragrance) => void;
  products?: Fragrance[];
  categories?: StorefrontCategory[];
  announcement?: AnnouncementContent;
}

const SHOP_DROPDOWN_ITEMS: {
  label: string;
  subtitle: string;
  filter?: NavFilterSelection;
  isDiscovery?: boolean;
}[] = [
  {
    label: 'All Fragrances',
    subtitle: 'Explore the complete Paris archive',
    filter: { reset: true },
  },
  {
    label: 'Extrait de Parfum',
    subtitle: '30–35% dense nocturnal concentration',
    filter: { concentration: 'Extrait de Parfum' },
  },
  {
    label: 'Eau de Parfum',
    subtitle: '18–22% luminous clarity',
    filter: { concentration: 'Eau de Parfum' },
  },
  {
    label: 'Pure Absolute Flacons',
    subtitle: '45% numbered collector editions',
    filter: { concentration: 'Pure Absolute Flacon' },
  },
  {
    label: 'Gift Sets & Discovery',
    subtitle: 'Bespoke 3 × 5 ML Discovery Trio',
    isDiscovery: true,
  },
];

const CATEGORY_CHARACTER_ITEMS: {
  label: string;
  character: CharacterType;
}[] = [
  { label: "Men's Perfumes", character: 'Pour Homme' },
  { label: "Women's Perfumes", character: 'Pour Femme' },
  { label: 'Unisex Perfumes', character: 'Unisex' },
];

export function Header({
  currentRoute,
  onNavigate,
  onScrollToCollection,
  onViewSearchResults,
  onFilterNavSelection,
  onOpenDiscoveryBuilder,
  searchQuery,
  onSearchChange,
  currency,
  onCurrencyChange,
  wishlistCount,
  onOpenWishlist,
  bagCount,
  onOpenBag,
  onOpenAccount,
  authUser = null,
  onSelectFragrance,
  products,
  categories,
  announcement,
}: HeaderProps) {
  const catalog = products ?? FRAGRANCES;
  const announcementText = announcement ?? DEFAULT_SITE_CONTENT.announcement;
  const familyList: OlfactoryFamily[] =
    categories && categories.length > 0
      ? (categories.map((c) => c.name) as OlfactoryFamily[])
      : OLFACTORY_FAMILIES;
  const [bannerVisible, setBannerVisible] = useState(true);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'shop' | 'categories' | null>(null);
  const [mobileAccordion, setMobileAccordion] = useState<'shop' | 'categories' | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);

  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const currencyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (headerRef.current && !headerRef.current.contains(target)) {
        setMenuDrawerOpen(false);
        setMobileSearchOpen(false);
      }
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenDropdown(null);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (currencyRef.current && !currencyRef.current.contains(target)) {
        setCurrencyDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setSearchFocused(false);
        setCurrencyDropdownOpen(false);
        setMenuDrawerOpen(false);
        setMobileSearchOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMenuDrawerOpen(false);
      }
      if (window.innerWidth >= 768) {
        setMobileSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const searchResults = useMemo(() => {
    if (!debouncedQuery.trim()) return [];
    return searchFragrancesByName(debouncedQuery, catalog);
  }, [debouncedQuery, catalog]);

  const handleNavClick = (route: PageRoute) => {
    setMenuDrawerOpen(false);
    setMobileSearchOpen(false);
    setOpenDropdown(null);
    if (route === 'fragrances') {
      onFilterNavSelection({ reset: true });
    }
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDropdownFilter = (filter: NavFilterSelection) => {
    setOpenDropdown(null);
    setMenuDrawerOpen(false);
    setMobileSearchOpen(false);
    onFilterNavSelection(filter);
  };

  const handleSelectSearchProduct = (frag: Fragrance) => {
    setSearchFocused(false);
    setMenuDrawerOpen(false);
    setMobileSearchOpen(false);
    onSelectFragrance(frag);
  };

  const handleViewAllSearchResults = () => {
    setSearchFocused(false);
    setMenuDrawerOpen(false);
    setMobileSearchOpen(false);
    if (onViewSearchResults) {
      onViewSearchResults();
    } else if (currentRoute === 'home') {
      onScrollToCollection();
    } else {
      onNavigate('fragrances');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navButtonClass = (active: boolean) =>
    `text-[12px] tracking-[0.03em] whitespace-nowrap shrink-0 transition-all inline-flex items-center gap-1 ${
      active
        ? 'bg-[#efb75a] text-[#150f08] font-semibold px-4 py-1.5 rounded-full shadow-[0_4px_14px_rgba(239,183,90,0.22)]'
        : 'text-[#c9bea9] hover:text-[#efb75a] font-medium px-2 py-1.5 rounded-full'
    }`;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 left-0 right-0 w-full max-w-full z-50 bg-[#060504]/95 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.8)] border-b border-[#26221d]"
    >
      {/* Top Announcement Bar */}
      {bannerVisible && (
        <div className="bg-[#080704] text-[#efb75a] py-1.5 px-2.5 min-[375px]:px-3.5 sm:px-6 lg:px-8 xl:px-10 border-b border-[#26221d] relative">
          {currentRoute === 'home' ? (
            <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 pr-7 sm:pr-8 text-[9px] sm:text-[10px] tracking-[0.03em] sm:tracking-[0.16em] uppercase font-medium">
              <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[#c89849] min-w-0 flex-1">
                <Truck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#efb75a] shrink-0" />
                <span className="sm:hidden truncate">
                  {announcementText.homeMobilePrefix} {formatPrice(200, currency)}
                </span>
                <span className="hidden sm:inline truncate">
                  {announcementText.homeDesktopPrefix} {formatPrice(200, currency)}
                </span>
              </span>

              <button
                type="button"
                onClick={() => handleNavClick('contact')}
                className="hidden md:inline-flex items-center gap-1.5 text-[#c9bea9] hover:text-[#efb75a] transition-colors shrink-0"
              >
                <Headphones className="w-3.5 h-3.5 text-[#efb75a] shrink-0" />
                <span>24/7 Customer Support</span>
              </button>

              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex items-center gap-1 sm:gap-1.5 text-[#c9bea9] hover:text-[#efb75a] transition-colors shrink-0 whitespace-nowrap"
              >
                <User className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#efb75a] shrink-0" />
                <span>{authUser ? authUser.name : 'Login / Register'}</span>
              </button>
            </div>
          ) : (
            <p className="text-[9px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.18em] uppercase text-[#c89849] truncate pr-7 sm:pr-8 font-medium text-center">
              {announcementText.innerPrefix} {formatPrice(200, currency)}
              <span className="text-[#9f9282] mx-2 sm:mx-2.5">|</span>
              {announcementText.innerSuffix}
            </p>
          )}
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Dismiss announcement"
            className="absolute right-1.5 sm:right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-[#9f9282] hover:text-[#efb75a] transition-colors rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Navigation Row */}
      <div className="h-[60px] sm:h-[68px] w-full max-w-[1440px] px-2.5 min-[375px]:px-3.5 sm:px-6 lg:px-8 xl:px-10 mx-auto flex items-center justify-between gap-1.5 sm:gap-3 xl:gap-6 min-w-0">
        {/* Left: Brand Logo & Wordmark (Preserved) */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-1.5 min-[375px]:gap-2 sm:gap-2.5 xl:gap-3 text-left group min-w-0 shrink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#efb75a] rounded"
        >
          <AuraNoirEmblem className="w-[26px] h-[26px] min-[375px]:w-7 min-[375px]:h-7 sm:w-8 sm:h-8 shrink-0" />
          <span className="hidden sm:block h-7 w-px bg-[#2d251b] shrink-0" aria-hidden="true" />
          <div className="flex flex-col min-w-0">
            <span className="font-display text-[13.5px] min-[360px]:text-[15px] sm:text-[19px] xl:text-[21px] text-[#efb75a] tracking-[0.04em] sm:tracking-[0.06em] leading-none group-hover:text-[#f2bc61] transition-colors whitespace-nowrap">
              AURA NOIR
            </span>
            <span className="text-[6px] min-[360px]:text-[6.5px] sm:text-[8px] text-[#9f9282] tracking-[0.04em] min-[375px]:tracking-[0.08em] sm:tracking-[0.18em] xl:tracking-[0.22em] uppercase mt-1 whitespace-nowrap truncate">
              Haute Parfumerie · Paris
            </span>
          </div>
        </button>

        {/* Center: Reference Navbar Menu (Home, Shop v, Categories v, About, Blog, Contact) */}
        <nav
          ref={navRef}
          className="hidden lg:flex items-center gap-2 xl:gap-5"
          aria-label="Primary Navigation"
        >
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            aria-current={currentRoute === 'home' ? 'page' : undefined}
            className={navButtonClass(currentRoute === 'home')}
          >
            <span>Home</span>
          </button>

          {/* 2. Shop (Direct navigation to complete collection without dropdown) */}
          <button
            type="button"
            onClick={() => handleNavClick('fragrances')}
            aria-current={currentRoute === 'fragrances' ? 'page' : undefined}
            className={navButtonClass(currentRoute === 'fragrances')}
          >
            <span>Shop</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {/* 3. Categories Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('categories')}
            onMouseLeave={() =>
              setOpenDropdown((curr) => (curr === 'categories' ? null : curr))
            }
          >
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'categories' ? null : 'categories'))
              }
              aria-haspopup="menu"
              aria-expanded={openDropdown === 'categories'}
              className={navButtonClass(currentRoute === 'collections')}
            >
              <span>Categories</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  openDropdown === 'categories' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'categories' && (
              <div
                role="menu"
                aria-label="Fragrance categories menu"
                className="absolute left-0 top-full pt-2 w-72 z-50"
              >
                <div className="bg-[#150f0c] border border-[#2d251b] rounded-xl shadow-2xl overflow-hidden py-2 divide-y divide-[#26221d]">
                  <div className="px-3 pb-2">
                    <p className="px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#efb75a]">
                      By Aura &amp; Wearer
                    </p>
                    {CATEGORY_CHARACTER_ITEMS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        onClick={() =>
                          handleDropdownFilter({ character: item.character })
                        }
                        className="w-full text-left px-2 py-1.5 rounded-md text-xs text-[#f5efe6] hover:bg-[#1e1813] hover:text-[#efb75a] transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="px-3 pt-2">
                    <p className="px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#efb75a]">
                      By Olfactory Family
                    </p>
                    {familyList.map((family) => (
                      <button
                        key={family}
                        type="button"
                        role="menuitem"
                        onClick={() => handleDropdownFilter({ family })}
                        className="w-full text-left px-2 py-1.5 rounded-md text-xs text-[#c9bea9] hover:bg-[#1e1813] hover:text-[#efb75a] transition-colors flex items-center justify-between"
                      >
                        <span>
                          {family === 'Oriental & Amber'
                            ? 'Arabic Scents & Amber'
                            : family}
                        </span>
                        <ArrowRight className="w-3 h-3 opacity-60" />
                      </button>
                    ))}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavClick('collections')}
                      className="w-full text-left px-2 py-2 mt-1 border-t border-[#26221d] text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61] flex items-center justify-between"
                    >
                      <span>View All Five Houses</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. About */}
          <button
            type="button"
            onClick={() => handleNavClick('the-art-of-olfaction')}
            aria-current={currentRoute === 'the-art-of-olfaction' ? 'page' : undefined}
            className={navButtonClass(currentRoute === 'the-art-of-olfaction')}
          >
            <span>About</span>
          </button>

          {/* 5. Blog */}
          <button
            type="button"
            onClick={() => handleNavClick('journal')}
            aria-current={currentRoute === 'journal' ? 'page' : undefined}
            className={navButtonClass(currentRoute === 'journal')}
          >
            <span>Blog</span>
          </button>

          {/* 6. Contact */}
          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            aria-current={currentRoute === 'contact' ? 'page' : undefined}
            className={navButtonClass(currentRoute === 'contact')}
          >
            <span>Contact</span>
          </button>
        </nav>

        {/* Right: Search Bar (with icon on right), Currency, Wishlist, Bag, Account & Mobile Menu */}
        <div className="flex items-center gap-0.5 min-[375px]:gap-1 sm:gap-2 xl:gap-2.5 shrink-0">
          {/* Mobile Search Icon Trigger */}
          <button
            type="button"
            onClick={() => {
              setMenuDrawerOpen(false);
              setMobileSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
                }
                return next;
              });
            }}
            aria-label="Toggle perfume search"
            aria-expanded={mobileSearchOpen}
            className={`md:hidden w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center transition-colors rounded-lg shrink-0 ${
              mobileSearchOpen
                ? 'text-[#efb75a] bg-[#1e1813]'
                : 'text-[#f5efe6] hover:text-[#efb75a]'
            }`}
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          {/* Right-Icon Search Pill matching reference */}
          <div ref={searchContainerRef} className="relative hidden md:block">
            <div className="flex items-center bg-[#1e1813] border border-[#2d251b] focus-within:border-[#efb75a]/80 pl-3.5 pr-1 py-1 rounded-full transition-colors">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    handleViewAllSearchResults();
                  }
                }}
                placeholder="Search for perfumes..."
                aria-label="Search for perfumes"
                className="bg-transparent border-none text-[#f5efe6] placeholder:text-[#9f9282]/80 text-xs tracking-wide focus:outline-none w-36 lg:w-28 xl:w-40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="text-[#9f9282] hover:text-[#efb75a] mr-1"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (searchQuery.trim()) {
                    handleViewAllSearchResults();
                  } else {
                    searchInputRef.current?.focus();
                    setSearchFocused(true);
                  }
                }}
                aria-label="Search perfumes"
                className="w-7 h-7 rounded-full bg-[#2d251b] hover:bg-[#efb75a] text-[#efb75a] hover:text-[#150f08] flex items-center justify-center transition-colors shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>

            {searchFocused && debouncedQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-24px)] bg-[#150f0c] border border-[#2d251b] rounded-lg shadow-2xl overflow-hidden z-50">
                <div className="px-4 py-2.5 bg-[#080704] border-b border-[#26221d] flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest text-[#9f9282] tabular-nums">
                    {searchResults.length} Matching{' '}
                    {searchResults.length === 1 ? 'Product' : 'Products'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchFocused(false)}
                    className="text-[10px] uppercase tracking-widest text-[#9f9282] hover:text-[#efb75a]"
                  >
                    Close
                  </button>
                </div>

                {searchResults.length === 0 ? (
                  <div className="p-5 text-center space-y-1.5">
                    <p className="text-xs font-medium text-[#f5efe6]">No products found</p>
                    <p className="text-[11px] text-[#9f9282]">
                      Try searching by product name (e.g., Rose, Oud, Amber).
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#26221d]">
                      {searchResults.slice(0, 6).map((frag) => (
                        <button
                          key={frag.id}
                          type="button"
                          onClick={() => handleSelectSearchProduct(frag)}
                          className="w-full flex items-center gap-3 p-3 hover:bg-[#1e1813] transition-colors text-left"
                        >
                          <div className="w-11 h-14 bg-[#080704] rounded overflow-hidden shrink-0 border border-[#26221d]">
                            <FragranceVisual fragrance={frag} compact />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-display text-sm text-[#f5efe6] truncate">
                              {frag.name}
                            </p>
                            <p className="text-[10px] text-[#9f9282] uppercase tracking-wider truncate">
                              {frag.concentration} · {frag.family}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#f2bc61] tabular-nums shrink-0">
                            {formatPrice(frag.price50Usd, currency)}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleViewAllSearchResults}
                      className="w-full px-4 py-2.5 bg-[#1e1813] hover:bg-[#26221d] border-t border-[#26221d] text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>View All ({searchResults.length}) in Collection</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Account / Client Vault Trigger */}
          <button
            type="button"
            onClick={() => {
              setMenuDrawerOpen(false);
              setMobileSearchOpen(false);
              onOpenAccount();
            }}
            aria-label={authUser ? `Client Vault (${authUser.name})` : 'Login or Register'}
            className={`hidden sm:flex relative w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 items-center justify-center transition-colors rounded-lg shrink-0 ${
              authUser
                ? 'text-[#efb75a]'
                : 'text-[#f5efe6] hover:text-[#efb75a]'
            }`}
          >
            <User className="w-[18px] h-[18px]" />
            {authUser && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#efb75a] shadow"
                aria-hidden="true"
              />
            )}
          </button>

          {/* Wishlist Trigger */}
          <button
            type="button"
            onClick={() => {
              setMenuDrawerOpen(false);
              setMobileSearchOpen(false);
              onOpenWishlist();
            }}
            aria-label={`Open wishlist (${wishlistCount} saved)`}
            className="relative w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center text-[#f5efe6] hover:text-[#efb75a] transition-colors rounded-lg shrink-0"
          >
            <Heart className="w-[18px] h-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute top-0.5 right-0.5 bg-[#f02c24] text-white text-[9px] min-w-[15px] h-[15px] px-1 rounded-full flex items-center justify-center font-bold tabular-nums shadow leading-none">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Shopping Bag Trigger */}
          <button
            type="button"
            onClick={() => {
              setMenuDrawerOpen(false);
              setMobileSearchOpen(false);
              onOpenBag();
            }}
            aria-label={`Open shopping bag (${bagCount} items)`}
            className="relative w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center text-[#f5efe6] hover:text-[#efb75a] transition-colors rounded-lg shrink-0"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
            {bagCount > 0 && (
              <span className="absolute top-0.5 right-0.5 bg-[#f02c24] text-white text-[9px] min-w-[15px] h-[15px] px-1 rounded-full flex items-center justify-center font-bold tabular-nums shadow leading-none">
                {bagCount}
              </span>
            )}
          </button>

          {/* Mobile / Tablet Hamburger Menu Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen(false);
              setMenuDrawerOpen((prev) => !prev);
            }}
            aria-label="Toggle navigation menu"
            aria-expanded={menuDrawerOpen}
            aria-controls="mobile-nav-drawer"
            className={`lg:hidden w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center transition-colors rounded-lg shrink-0 ${
              menuDrawerOpen
                ? 'text-[#efb75a] bg-[#1e1813]'
                : 'text-[#f5efe6] hover:text-[#efb75a]'
            }`}
          >
            {menuDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Expandable Search Panel (accessible directly from top bar) */}
      {mobileSearchOpen && !menuDrawerOpen && (
        <div className="md:hidden absolute left-0 right-0 top-full z-50 animate-[navSlideDown_160ms_ease-out] bg-[#060504] border-t border-b border-[#26221d] px-3 sm:px-6 py-3 space-y-2.5 shadow-[0_20px_48px_rgba(0,0,0,0.9)]">
          <div className="flex items-center bg-[#1e1813] border border-[#2d251b] focus-within:border-[#efb75a]/80 pl-4 pr-1.5 py-1.5 rounded-full">
            <input
              ref={mobileSearchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  handleViewAllSearchResults();
                }
              }}
              placeholder="Search for perfumes..."
              aria-label="Search for perfumes"
              className="bg-transparent border-none text-sm text-[#f5efe6] placeholder:text-[#9f9282]/70 focus:outline-none w-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="text-[#9f9282] hover:text-[#efb75a] mr-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (searchQuery.trim()) {
                  handleViewAllSearchResults();
                } else {
                  mobileSearchInputRef.current?.focus();
                }
              }}
              aria-label="Search perfumes"
              className="w-8 h-8 rounded-full bg-[#2d251b] text-[#efb75a] flex items-center justify-center shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {debouncedQuery.trim().length > 0 && (
            <div className="bg-[#150f0c] border border-[#26221d] rounded-md overflow-hidden max-h-[55dvh] overflow-y-auto">
              {searchResults.length === 0 ? (
                <p className="p-3.5 text-xs text-[#9f9282] text-center">
                  No products found
                </p>
              ) : (
                <div className="divide-y divide-[#26221d]">
                  <div className="px-3 py-2 bg-[#080704] text-[10px] uppercase tracking-widest text-[#9f9282] tabular-nums">
                    {searchResults.length} Matching{' '}
                    {searchResults.length === 1 ? 'Product' : 'Products'}
                  </div>
                  {searchResults.slice(0, 6).map((frag) => (
                    <button
                      key={frag.id}
                      type="button"
                      onClick={() => handleSelectSearchProduct(frag)}
                      className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-[#1e1813]"
                    >
                      <div className="w-10 h-12 bg-[#080704] rounded overflow-hidden shrink-0">
                        <FragranceVisual fragrance={frag} compact />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm text-[#f5efe6] truncate">
                          {frag.name}
                        </p>
                        <p className="text-[10px] text-[#9f9282] uppercase tracking-wider truncate">
                          {frag.concentration} · {frag.family}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#f2bc61] tabular-nums">
                        {formatPrice(frag.price50Usd, currency)}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleViewAllSearchResults}
                    className="w-full py-2.5 text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] text-center bg-[#080704]"
                  >
                    View All ({searchResults.length}) in Collection
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Responsive Mobile / Tablet Navigation Drawer */}
      {menuDrawerOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden absolute left-0 right-0 top-full z-50 animate-[navSlideDown_180ms_ease-out] bg-[#060504] border-t border-b border-[#26221d] px-3 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5 max-h-[calc(100dvh-5.75rem)] overflow-y-auto overscroll-contain overflow-x-hidden shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
        >
          {/* Mobile Search (with icon on right) */}
          <div className="md:hidden space-y-2">
            <div className="flex items-center bg-[#1e1813] border border-[#2d251b] focus-within:border-[#efb75a]/80 pl-4 pr-1.5 py-1.5 rounded-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    handleViewAllSearchResults();
                  }
                }}
                placeholder="Search for perfumes..."
                aria-label="Search for perfumes"
                className="bg-transparent border-none text-sm text-[#f5efe6] placeholder:text-[#9f9282]/70 focus:outline-none w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="text-[#9f9282] hover:text-[#efb75a] mr-1.5"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (searchQuery.trim()) handleViewAllSearchResults();
                }}
                aria-label="Search perfumes"
                className="w-8 h-8 rounded-full bg-[#2d251b] text-[#efb75a] flex items-center justify-center shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            {debouncedQuery.trim().length > 0 && (
              <div className="bg-[#150f0c] border border-[#26221d] rounded-md overflow-hidden">
                {searchResults.length === 0 ? (
                  <p className="p-3.5 text-xs text-[#9f9282] text-center">
                    No products found
                  </p>
                ) : (
                  <div className="divide-y divide-[#26221d]">
                    <div className="px-3 py-2 bg-[#080704] text-[10px] uppercase tracking-widest text-[#9f9282] tabular-nums">
                      {searchResults.length} Matching{' '}
                      {searchResults.length === 1 ? 'Product' : 'Products'}
                    </div>
                    {searchResults.slice(0, 6).map((frag) => (
                      <button
                        key={frag.id}
                        type="button"
                        onClick={() => handleSelectSearchProduct(frag)}
                        className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-[#1e1813]"
                      >
                        <div className="w-10 h-12 bg-[#080704] rounded overflow-hidden shrink-0">
                          <FragranceVisual fragrance={frag} compact />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display text-sm text-[#f5efe6] truncate">
                            {frag.name}
                          </p>
                          <p className="text-[10px] text-[#9f9282] uppercase tracking-wider truncate">
                            {frag.concentration} · {frag.family}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#f2bc61] tabular-nums">
                          {formatPrice(frag.price50Usd, currency)}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleViewAllSearchResults}
                      className="w-full py-2 text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] text-center bg-[#080704]"
                    >
                      View All ({searchResults.length}) in Collection
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <nav className="space-y-2" aria-label="Mobile Navigation">
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className={`w-full text-left px-4 py-3 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-colors ${
                currentRoute === 'home'
                  ? 'bg-[#efb75a] border-[#efb75a] text-[#150f08]'
                  : 'bg-[#150f0c] border-[#26221d] text-[#f5efe6]'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('fragrances')}
              className={`w-full text-left px-4 py-3 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-colors ${
                currentRoute === 'fragrances'
                  ? 'bg-[#efb75a] border-[#efb75a] text-[#150f08]'
                  : 'bg-[#150f0c] border-[#26221d] text-[#f5efe6]'
              }`}
            >
              Shop
            </button>

            {/* Mobile Categories Accordion */}
            <div className="bg-[#150f0c] border border-[#26221d] rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setMobileAccordion((prev) =>
                    prev === 'categories' ? null : 'categories'
                  )
                }
                aria-expanded={mobileAccordion === 'categories'}
                className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#f5efe6]"
              >
                <span>Categories</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#efb75a] transition-transform ${
                    mobileAccordion === 'categories' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileAccordion === 'categories' && (
                <div className="border-t border-[#26221d] bg-[#080704] divide-y divide-[#26221d]">
                  {CATEGORY_CHARACTER_ITEMS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() =>
                        handleDropdownFilter({ character: item.character })
                      }
                      className="w-full text-left px-4 py-2.5 text-xs text-[#c9bea9] hover:text-[#efb75a]"
                    >
                      {item.label}
                    </button>
                  ))}
                  {familyList.map((family) => (
                    <button
                      key={family}
                      type="button"
                      onClick={() => handleDropdownFilter({ family })}
                      className="w-full text-left px-4 py-2.5 text-xs text-[#c9bea9] hover:text-[#efb75a]"
                    >
                      {family === 'Oriental & Amber'
                        ? 'Arabic Scents & Amber'
                        : family}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleNavClick('collections')}
                    className="w-full text-left px-4 py-2.5 text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61] flex items-center justify-between"
                  >
                    <span>View All Five Houses</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNavClick('the-art-of-olfaction')}
              className={`w-full text-left px-4 py-3 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-colors ${
                currentRoute === 'the-art-of-olfaction'
                  ? 'bg-[#efb75a] border-[#efb75a] text-[#150f08]'
                  : 'bg-[#150f0c] border-[#26221d] text-[#f5efe6]'
              }`}
            >
              About
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('journal')}
              className={`w-full text-left px-4 py-3 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-colors ${
                currentRoute === 'journal'
                  ? 'bg-[#efb75a] border-[#efb75a] text-[#150f08]'
                  : 'bg-[#150f0c] border-[#26221d] text-[#f5efe6]'
              }`}
            >
              Blog
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className={`w-full text-left px-4 py-3 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-colors ${
                currentRoute === 'contact'
                  ? 'bg-[#efb75a] border-[#efb75a] text-[#150f08]'
                  : 'bg-[#150f0c] border-[#26221d] text-[#f5efe6]'
              }`}
            >
              Contact
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuDrawerOpen(false);
                onOpenAccount();
              }}
              className="w-full text-left px-4 py-3 rounded-lg border bg-[#150f0c] border-[#2d251b] text-[#efb75a] text-xs font-semibold uppercase tracking-wider flex items-center justify-between transition-colors"
            >
              <span>{authUser ? `Account · ${authUser.name}` : 'Login / Register'}</span>
              <User className="w-4 h-4" />
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
