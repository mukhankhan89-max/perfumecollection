import React, { useMemo, useState } from 'react';
import {
  Heart,
  ShoppingBag,
  LayoutGrid,
  Rows2,
  ArrowLeft,
  ArrowRight,
  X,
  Check,
  ChevronDown,
} from 'lucide-react';
import {
  Fragrance,
  OlfactoryFamily,
  ConcentrationType,
  CharacterType,
  SillageLevel,
  Currency,
  PageRoute,
  formatPrice,
} from '../data/fragrances';
import { FragranceVisual, DiscoveryTrioVisual } from './AuraVisuals';

export type SortOption =
  | 'curated'
  | 'price-desc'
  | 'price-asc'
  | 'newest'
  | 'concentration';

interface CatalogViewProps {
  fragrances: Fragrance[];
  allFragrancesCount: number;
  selectedFamilies: OlfactoryFamily[];
  onToggleFamily: (family: OlfactoryFamily) => void;
  selectedConcentrations: ConcentrationType[];
  onToggleConcentration: (conc: ConcentrationType) => void;
  selectedCharacters: CharacterType[];
  onToggleCharacter: (char: CharacterType) => void;
  selectedSillage: SillageLevel | null;
  onSelectSillage: (sillage: SillageLevel | null) => void;
  maxPriceUsd: number;
  onMaxPriceChange: (price: number) => void;
  searchQuery: string;
  onClearSearch: () => void;
  onClearAllFilters: () => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  currency: Currency;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onAddToBag: (fragrance: Fragrance, sizeMl: 50 | 100) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
  onNavigate: (route: PageRoute) => void;
  onOpenDiscoveryBuilder: () => void;
  onOpenConsultation: () => void;
  embeddedOnHome?: boolean;
}

const ITEMS_PER_PAGE = 12;

export const CatalogView = React.memo(function CatalogView({
  fragrances,
  allFragrancesCount,
  selectedFamilies,
  onToggleFamily,
  selectedConcentrations,
  onToggleConcentration,
  selectedCharacters,
  onToggleCharacter,
  selectedSillage,
  onSelectSillage,
  maxPriceUsd,
  searchQuery,
  onClearSearch,
  onClearAllFilters,
  sortBy,
  onSortChange,
  currency,
  wishlistIds,
  onToggleWishlist,
  onAddToBag,
  onSelectFragrance,
  onOpenDiscoveryBuilder,
  onOpenConsultation,
  embeddedOnHome = false,
}: CatalogViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'editorial'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [cardSizes, setCardSizes] = useState<Record<string, 50 | 100>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const sortedFragrances = useMemo(() => {
    const list = [...fragrances];
    switch (sortBy) {
      case 'price-desc':
        return list.sort((a, b) => b.price50Usd - a.price50Usd);
      case 'price-asc':
        return list.sort((a, b) => a.price50Usd - b.price50Usd);
      case 'newest':
        return list.sort(
          (a, b) =>
            b.year - a.year ||
            (b.isNewAcquisition ? 1 : 0) - (a.isNewAcquisition ? 1 : 0)
        );
      case 'concentration':
        return list.sort((a, b) => b.concentrationPct - a.concentrationPct);
      case 'curated':
      default:
        return list;
    }
  }, [fragrances, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sortedFragrances.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedFragrances = sortedFragrances.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const hasActiveFilters =
    selectedFamilies.length > 0 ||
    selectedConcentrations.length > 0 ||
    selectedCharacters.length > 0 ||
    selectedSillage !== null ||
    maxPriceUsd < 650 ||
    searchQuery.trim().length > 0;

  const getSize = (id: string): 50 | 100 => cardSizes[id] ?? 50;

  const handleSizeChange = (id: string, size: 50 | 100) => {
    setCardSizes((prev) => ({ ...prev, [id]: size }));
  };

  const handleAcquire = (fragrance: Fragrance) => {
    const size = getSize(fragrance.id);
    onAddToBag(fragrance, size);
    setJustAddedId(fragrance.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === fragrance.id ? null : curr));
    }, 1200);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const sectionEl = document.getElementById('collection-section');
    if (sectionEl) {
      sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 140, behavior: 'smooth' });
    }
  };

  return (
    <div id="collection-section" className="flex flex-col w-full scroll-mt-24 bg-[#100d09]">
      {/* Centered Section Header + Right Controls matching image_72d09b1c.png */}
      <div className="w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 mx-auto pt-8 pb-6">
        <div className="relative flex flex-col md:flex-row md:items-center justify-center gap-4">
          <div className="flex flex-col items-center text-center space-y-1.5">
            <div className="flex items-center justify-center gap-4 w-full max-w-md">
              <span className="w-16 sm:w-24 h-px bg-gradient-to-r from-transparent to-[#c89849]/70" />
              {embeddedOnHome ? (
                <h2 className="font-display text-lg sm:text-xl uppercase tracking-[0.26em] text-[#f2bc61] whitespace-nowrap">
                  Our Collection
                </h2>
              ) : (
                <h1 className="font-display text-lg sm:text-xl uppercase tracking-[0.26em] text-[#f2bc61] whitespace-nowrap">
                  Our Collection
                </h1>
              )}
              <span className="w-16 sm:w-24 h-px bg-gradient-to-l from-transparent to-[#c89849]/70" />
            </div>
            <p className="text-xs text-[#9f9282] tracking-wide">
              Explore our signature fragrances ·{' '}
              <span className="text-[#c9bea9] tabular-nums">
                {sortedFragrances.length === allFragrancesCount
                  ? `${allFragrancesCount} Creations`
                  : `${sortedFragrances.length} of ${allFragrancesCount} Creations`}
              </span>
            </p>
          </div>

          {/* Right Controls (Sort Dropdown + Grid/List Toggles) */}
          <div className="md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2 flex items-center justify-between md:justify-end gap-2.5">
            <div className="relative">
              <label htmlFor="catalog-sort" className="sr-only">
                Sort fragrances
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => {
                  onSortChange(e.target.value as SortOption);
                  setCurrentPage(1);
                }}
                className="appearance-none bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a]/60 text-[#c9bea9] text-xs font-medium pl-3.5 pr-8 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-[#efb75a] cursor-pointer transition-colors"
              >
                <option value="curated">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">New Arrivals</option>
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#9f9282] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>

            <div
              className="flex items-center bg-[#150f0c] border border-[#2d251b] rounded-md p-0.5"
              role="group"
              aria-label="Layout view switcher"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid View"
                title="Grid View"
                aria-pressed={viewMode === 'grid'}
                className={`p-1.5 rounded transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#efb75a] text-[#150f08]'
                    : 'text-[#c9bea9] hover:text-[#efb75a]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('editorial')}
                aria-label="List View"
                title="List View"
                aria-pressed={viewMode === 'editorial'}
                className={`p-1.5 rounded transition-colors ${
                  viewMode === 'editorial'
                    ? 'bg-[#efb75a] text-[#150f08]'
                    : 'text-[#c9bea9] hover:text-[#efb75a]'
                }`}
              >
                <Rows2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Search / Collection Filter Chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-5">
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={onClearSearch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1e1813] border border-[#2d251b] text-[#efb75a] text-[10px] font-medium tracking-wider uppercase hover:border-[#efb75a] transition-colors whitespace-nowrap"
              >
                <span>Search: "{searchQuery.trim()}"</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedConcentrations.map((conc) => (
              <button
                key={conc}
                type="button"
                onClick={() => onToggleConcentration(conc)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1e1813] border border-[#2d251b] text-[#efb75a] text-[10px] font-medium tracking-wider uppercase hover:border-[#efb75a] transition-colors whitespace-nowrap"
              >
                <span>{conc}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            {selectedFamilies.map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => onToggleFamily(fam)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1e1813] border border-[#2d251b] text-[#efb75a] text-[10px] font-medium tracking-wider uppercase hover:border-[#efb75a] transition-colors whitespace-nowrap"
              >
                <span>{fam}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            {selectedCharacters.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onToggleCharacter(ch)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1e1813] border border-[#2d251b] text-[#efb75a] text-[10px] font-medium tracking-wider uppercase hover:border-[#efb75a] transition-colors whitespace-nowrap"
              >
                <span>{ch}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            {selectedSillage && (
              <button
                type="button"
                onClick={() => onSelectSillage(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1e1813] border border-[#2d251b] text-[#efb75a] text-[10px] font-medium tracking-wider uppercase hover:border-[#efb75a] transition-colors whitespace-nowrap"
              >
                <span>{selectedSillage}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClearAllFilters();
                setCurrentPage(1);
              }}
              className="text-[10px] font-semibold tracking-widest text-[#9f9282] uppercase hover:text-[#efb75a] transition-colors ml-2 underline underline-offset-4 decoration-[#efb75a]/40 whitespace-nowrap"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Main Full-Width Catalog Area (NO Refine Selection Sidebar) */}
      <div className="w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 mx-auto pb-14">
        <section className="w-full space-y-6">
          {/* Empty State */}
          {paginatedFragrances.length === 0 ? (
            <div className="bg-[#150f0c] border border-[#26221d] rounded-xl p-12 text-center space-y-4">
              <h3 className="font-display text-2xl text-[#f5efe6]">
                No Perfumes Match Your Search
              </h3>
              <p className="text-sm text-[#c9bea9] max-w-md mx-auto font-light">
                Clear your active query or browse the complete Paris olfactory archive.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClearAllFilters();
                  setCurrentPage(1);
                }}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors"
              >
                Show Full Collection
              </button>
            </div>
          ) : (
            /* 4-Column Desktop Product Grid or Horizontal List View */
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
                  : 'grid grid-cols-1 gap-5'
              }
            >
              {paginatedFragrances.map((fragrance, idx) => {
                const selectedSize = getSize(fragrance.id);
                const activePriceUsd =
                  selectedSize === 50 ? fragrance.price50Usd : fragrance.price100Usd;
                const isWishlisted = wishlistIds.includes(fragrance.id);
                const isAdded = justAddedId === fragrance.id;

                return (
                  <article
                    key={fragrance.id}
                    className={`group bg-[#150f0c] rounded-xl overflow-hidden flex ${
                      viewMode === 'editorial' ? 'flex-col sm:flex-row' : 'flex-col'
                    } justify-between transition-all duration-300 hover:-translate-y-0.5 border border-[#26221d] hover:border-[#c89849]/65 shadow-[0_12px_30px_rgba(0,0,0,0.55)]`}
                  >
                    {/* Clean Media Container + Top-Right Wishlist Button */}
                    <div
                      className={`relative overflow-hidden bg-[#080704] cursor-pointer ${
                        viewMode === 'editorial'
                          ? 'w-full sm:w-64 aspect-[4/3.2] sm:aspect-auto sm:min-h-[220px] shrink-0'
                          : 'w-full aspect-[4/3.1]'
                      }`}
                      onClick={() => onSelectFragrance(fragrance)}
                    >
                      <FragranceVisual
                        fragrance={fragrance}
                        priority={idx < 4}
                        className="group-hover:scale-105 transition-transform duration-700 ease-out"
                      />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(fragrance.id);
                        }}
                        aria-label={
                          isWishlisted
                            ? `Remove ${fragrance.name} from Wishlist`
                            : `Add ${fragrance.name} to Wishlist`
                        }
                        aria-pressed={isWishlisted}
                        className={`absolute top-3 right-3 w-8 h-8 bg-[#080704]/90 border border-[#2d251b] rounded-full flex items-center justify-center transition-colors ${
                          isWishlisted
                            ? 'text-[#efb75a] border-[#efb75a]/75'
                            : 'text-[#f5efe6]/85 hover:text-[#efb75a]'
                        }`}
                      >
                        <Heart
                          className="w-4 h-4"
                          fill={isWishlisted ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between space-y-3.5 bg-[#17100d]">
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectFragrance(fragrance)}
                            className="text-left focus-visible:outline-none focus-visible:text-[#efb75a] min-w-0"
                          >
                            <h3 className="font-display text-lg sm:text-[19px] text-[#f5efe6] group-hover:text-[#f2bc61] transition-colors leading-snug truncate">
                              {fragrance.name}
                            </h3>
                          </button>
                          <span className="text-base font-semibold text-[#ffd769] tabular-nums shrink-0">
                            {formatPrice(activePriceUsd, currency)}
                          </span>
                        </div>

                        <p className="text-[10px] uppercase tracking-wider text-[#9f9282] leading-relaxed truncate">
                          {fragrance.subtitle}
                        </p>

                        {viewMode === 'editorial' && (
                          <p className="text-xs text-[#c9bea9] font-light leading-relaxed pt-1 line-clamp-2">
                            {fragrance.perfumerNote}
                          </p>
                        )}
                      </div>

                      <div className="space-y-3 pt-1">
                        {/* Subtle inline Size Toggle */}
                        <div className="flex items-center justify-between text-[10px] text-[#9f9282]">
                          <div className="flex items-center gap-1.5">
                            {([50, 100] as const).map((ml) => {
                              const isActive = selectedSize === ml;
                              return (
                                <button
                                  key={ml}
                                  type="button"
                                  onClick={() => handleSizeChange(fragrance.id, ml)}
                                  className={`px-2 py-0.5 rounded border tabular-nums transition-colors ${
                                    isActive
                                      ? 'bg-[#1e1813] border-[#efb75a]/60 text-[#efb75a] font-semibold'
                                      : 'bg-transparent border-[#26221d] text-[#9f9282] hover:text-[#f5efe6]'
                                  }`}
                                >
                                  {ml} ML
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectFragrance(fragrance)}
                            className="text-[10px] uppercase tracking-wider text-[#9f9282] hover:text-[#efb75a] transition-colors"
                          >
                            {fragrance.concentration}
                          </button>
                        </div>

                        {/* Action Row matching image_72d09b1c.png: Add to Bag + Square Wishlist Heart */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAcquire(fragrance)}
                            className={`flex-1 py-2.5 px-3 text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-colors min-h-[42px] ${
                              isAdded
                                ? 'bg-[#f7c873] text-[#150f08]'
                                : 'bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61]'
                            }`}
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Added to Bag</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-4 h-4" />
                                <span>Add to Bag</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleWishlist(fragrance.id)}
                            aria-label={
                              isWishlisted
                                ? `Remove ${fragrance.name} from Wishlist`
                                : `Save ${fragrance.name} to Wishlist`
                            }
                            aria-pressed={isWishlisted}
                            className={`w-[42px] h-[42px] rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                              isWishlisted
                                ? 'bg-[#1e1813] border-[#efb75a] text-[#efb75a]'
                                : 'bg-[#15120d] border-[#2d251b] text-[#efb75a]/85 hover:border-[#efb75a] hover:text-[#efb75a]'
                            }`}
                          >
                            <Heart
                              className="w-4 h-4"
                              fill={isWishlisted ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => handlePageChange(Math.max(1, safePage - 1))}
                className="px-4 py-2 bg-[#150f0c] border border-[#26221d] text-[#c9bea9] disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-semibold uppercase tracking-widest rounded-md hover:border-[#efb75a]/60 hover:text-[#efb75a] transition-colors flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => {
                  const isCurrent = page === safePage;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => handlePageChange(page)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`w-8 h-8 rounded-md text-[11px] font-semibold tabular-nums flex items-center justify-center transition-colors ${
                        isCurrent
                          ? 'bg-[#efb75a] text-[#150f08]'
                          : 'bg-[#150f0c] border border-[#26221d] text-[#c9bea9] hover:text-[#efb75a] hover:border-[#efb75a]/50'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
                className="px-4 py-2 bg-[#150f0c] border border-[#26221d] text-[#efb75a] disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-semibold uppercase tracking-widest rounded-md hover:border-[#efb75a]/60 transition-colors flex items-center gap-1.5"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Complimentary Discovery Set Editorial Banner */}
      <section className="w-full bg-[#080704] mt-2 border-t border-[#26221d]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a] block">
              Olfactory Protocol
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#f5efe6] leading-tight">
              The Bespoke <span className="text-[#f2bc61]">Discovery Trio</span>
            </h2>
            <p className="text-base text-[#c9bea9] max-w-xl font-light leading-relaxed">
              Unsure which extraction resonates with your individual skin chemistry? Select any
              three 5ml miniature vaporisateurs from our private archives. The{' '}
              <span className="tabular-nums">{formatPrice(65, currency)}</span> discovery fee is
              entirely redeemable against your first 50ml or 100ml flacon.
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <button
                type="button"
                onClick={onOpenDiscoveryBuilder}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-6 py-3 text-xs font-semibold uppercase tracking-wider rounded-md transition-colors"
              >
                Curate Your Discovery Set ({formatPrice(65, currency)})
              </button>
              <button
                type="button"
                onClick={onOpenConsultation}
                className="text-xs font-semibold uppercase tracking-wider text-[#efb75a] underline underline-offset-8 decoration-[#efb75a]/40 hover:text-[#f2bc61] transition-colors"
              >
                Consult a Master Parfumeur
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="aspect-[16/10] bg-[#150f0c] rounded-xl overflow-hidden relative shadow-2xl border border-[#26221d]">
              <DiscoveryTrioVisual />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080704]/90 via-[#080704]/20 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end gap-4">
                <div>
                  <span className="text-[10px] text-[#9f9282] tracking-widest uppercase block">
                    Includes
                  </span>
                  <span className="text-base font-medium text-[#f5efe6]">
                    3 × 5ml Glass Vaporisateurs
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-[#efb75a] tracking-widest uppercase bg-[#080704]/90 px-3 py-1.5 rounded border border-[#efb75a]/30 whitespace-nowrap">
                  100% Redeemable
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
});
