import React, { useEffect, useRef, useState } from 'react';
import {
  Truck,
  ShieldCheck,
  Headphones,
  Gift,
  Heart,
  ShoppingBag,
  Check,
  ArrowRight,
  Gem,
  Globe,
  Sparkles,
  Star,
  MessageSquarePlus,
} from 'lucide-react';
import {
  Fragrance,
  Currency,
  PageRoute,
  ClientReview,
  FRAGRANCES,
  JOURNAL_ARTICLES,
  formatPrice,
} from '../data/fragrances';
import { FragranceVisual, DiscoveryTrioVisual } from './AuraVisuals';
import { HeroPerfumeCanvas } from './HeroPerfumeCanvas';
import {
  DEFAULT_SITE_CONTENT,
  type AboutContent,
  type PromoBannersContent,
} from '../data/siteContent';

interface HomeBenefitsAndCategoriesProps {
  currency: Currency;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onAddToBag: (fragrance: Fragrance, sizeMl: 50 | 100) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
  onSelectCategoryFilter: (category: {
    family?: 'Oriental & Amber';
    concentration?: 'Pure Absolute Flacon';
    character?: 'Pour Homme' | 'Pour Femme' | 'Unisex';
  }) => void;
  onOpenDiscoveryBuilder: () => void;
  onNavigate: (route: PageRoute) => void;
  onExploreCollection: () => void;
  products?: Fragrance[];
  bestSellerIds?: string[];
  promoBanners?: PromoBannersContent;
}

const BEST_SELLER_IDS = ['oud-celeste', 'aurum-oudh', 'ambre-nocturne', 'rose-imperiale'];

export const HomeBenefitsAndCategories = React.memo(function HomeBenefitsAndCategories({
  currency,
  wishlistIds,
  onToggleWishlist,
  onAddToBag,
  onSelectFragrance,
  onSelectCategoryFilter,
  onOpenDiscoveryBuilder,
  onNavigate,
  onExploreCollection,
  products,
  bestSellerIds,
  promoBanners,
}: HomeBenefitsAndCategoriesProps) {
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const catalog = products && products.length > 0 ? products : FRAGRANCES;
  const activeBestSellerIds =
    bestSellerIds && bestSellerIds.length > 0 ? bestSellerIds : BEST_SELLER_IDS;
  const banners = promoBanners ?? DEFAULT_SITE_CONTENT.promoBanners;

  const bestSellers = activeBestSellerIds
    .map((id) => catalog.find((f) => f.id === id))
    .filter((f): f is Fragrance => Boolean(f));

  const categoryCards: {
    label: string;
    subtitle: string;
    fragranceId?: string;
    isGiftSet?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: "Men's Perfumes",
      subtitle: 'Pour Homme · Smoke & Woods',
      fragranceId: 'cuir-mineral',
      onClick: () => onSelectCategoryFilter({ character: 'Pour Homme' }),
    },
    {
      label: "Women's Perfumes",
      subtitle: 'Pour Femme · Rare Florals',
      fragranceId: 'velours-noir',
      onClick: () => onSelectCategoryFilter({ character: 'Pour Femme' }),
    },
    {
      label: 'Unisex Perfumes',
      subtitle: 'Signature Shared Elixirs',
      fragranceId: 'nocturne-elegance',
      onClick: () => onSelectCategoryFilter({ character: 'Unisex' }),
    },
    {
      label: 'Luxury Perfumes',
      subtitle: '45% Pure Absolute Flacons',
      fragranceId: 'tresor-dambre',
      onClick: () => onSelectCategoryFilter({ concentration: 'Pure Absolute Flacon' }),
    },
    {
      label: 'Arabic Scents',
      subtitle: 'Aged Oud & Oriental Amber',
      fragranceId: 'aurum-oudh',
      onClick: () => onSelectCategoryFilter({ family: 'Oriental & Amber' }),
    },
    {
      label: 'Gift Sets',
      subtitle: 'Bespoke Discovery Trio',
      isGiftSet: true,
      onClick: onOpenDiscoveryBuilder,
    },
  ];

  const handleBestSellerAdd = (frag: Fragrance) => {
    onAddToBag(frag, 50);
    setJustAddedId(frag.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === frag.id ? null : curr));
    }, 1200);
  };

  const luxuryBannerFrag =
    catalog.find((f) => f.id === banners.leftProductId) ??
    catalog.find((f) => f.id === 'encens-sacre') ??
    catalog[0] ??
    FRAGRANCES[0];

  return (
    <div className="w-full bg-[#100d09]">
      {/* C. Shopping Benefits Strip */}
      <section
        aria-label="Maison Shopping Benefits"
        className="w-full bg-[#080704] border-b border-[#26221d]"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#150f0c] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f5efe6] tracking-wide">
                Free Shipping
              </p>
              <p className="text-[11px] text-[#9f9282] truncate">
                Express delivery over {formatPrice(200, currency)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#150f0c] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f5efe6] tracking-wide">
                Secure Payment
              </p>
              <p className="text-[11px] text-[#9f9282] truncate">
                100% protected client checkout
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onNavigate('contact');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3.5 text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-[#150f0c] border border-[#2d251b] group-hover:border-[#efb75a]/60 flex items-center justify-center text-[#efb75a] shrink-0 transition-colors">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f5efe6] group-hover:text-[#efb75a] tracking-wide transition-colors">
                24/7 Customer Support
              </p>
              <p className="text-[11px] text-[#9f9282] truncate">
                Paris concierge always here
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenDiscoveryBuilder}
            className="flex items-center gap-3.5 text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-[#150f0c] border border-[#2d251b] group-hover:border-[#efb75a]/60 flex items-center justify-center text-[#efb75a] shrink-0 transition-colors">
              <Gift className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f5efe6] group-hover:text-[#efb75a] tracking-wide transition-colors">
                Perfect Gift
              </p>
              <p className="text-[11px] text-[#9f9282] truncate">
                Complimentary brass engraving
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* D. Shop by Category */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-6">
        <div className="flex flex-col items-center text-center space-y-1.5 mb-7">
          <div className="flex items-center justify-center gap-4 w-full max-w-md">
            <span className="w-12 sm:w-24 h-px bg-gradient-to-r from-transparent to-[#c89849]/70" />
            <h2 className="font-display text-lg sm:text-xl uppercase tracking-[0.24em] text-[#f2bc61] whitespace-nowrap">
              Shop by Category
            </h2>
            <span className="w-12 sm:w-24 h-px bg-gradient-to-l from-transparent to-[#c89849]/70" />
          </div>
          <p className="text-xs text-[#9f9282] tracking-wide">
            Select an olfactory character or collector curation
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categoryCards.map((cat) => {
            const frag = cat.fragranceId
              ? catalog.find((f) => f.id === cat.fragranceId)
              : undefined;

            return (
              <button
                key={cat.label}
                type="button"
                onClick={cat.onClick}
                className="group relative bg-[#150f0c] border border-[#26221d] hover:border-[#c89849]/75 rounded-xl overflow-hidden text-left transition-all duration-300 hover:-translate-y-0.5 shadow-[0_10px_24px_rgba(0,0,0,0.45)] flex flex-col"
              >
                <div className="relative w-full aspect-[4/3.6] bg-[#080704] overflow-hidden">
                  {cat.isGiftSet ? (
                    <DiscoveryTrioVisual />
                  ) : frag ? (
                    <FragranceVisual
                      fragrance={frag}
                      compact
                      className="group-hover:scale-105 transition-transform duration-700"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080704] via-[#080704]/25 to-transparent" />
                </div>

                <div className="px-3.5 py-3 bg-[#17100d] border-t border-[#26221d] w-full">
                  <p className="font-display text-sm text-[#f5efe6] group-hover:text-[#f2bc61] transition-colors truncate">
                    {cat.label}
                  </p>
                  <p className="text-[10px] text-[#9f9282] truncate mt-0.5">
                    {cat.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* E. Our Best Sellers */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-6">
        <div className="flex flex-col items-center text-center space-y-1.5 mb-7">
          <div className="flex items-center justify-center gap-4 w-full max-w-md">
            <span className="w-12 sm:w-24 h-px bg-gradient-to-r from-transparent to-[#c89849]/70" />
            <h2 className="font-display text-lg sm:text-xl uppercase tracking-[0.24em] text-[#f2bc61] whitespace-nowrap">
              Our Best Sellers
            </h2>
            <span className="w-12 sm:w-24 h-px bg-gradient-to-l from-transparent to-[#c89849]/70" />
          </div>
          <p className="text-xs text-[#9f9282] tracking-wide">
            Most sought-after extraits from our Paris archive
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {bestSellers.map((fragrance) => {
            const isWishlisted = wishlistIds.includes(fragrance.id);
            const isAdded = justAddedId === fragrance.id;

            return (
              <article
                key={fragrance.id}
                className="group bg-[#150f0c] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 border border-[#26221d] hover:border-[#c89849]/65 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
              >
                <div
                  className="relative overflow-hidden bg-[#080704] cursor-pointer w-full aspect-[4/3.1]"
                  onClick={() => onSelectFragrance(fragrance)}
                >
                  <FragranceVisual
                    fragrance={fragrance}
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
                        {formatPrice(fragrance.price50Usd, currency)}
                      </span>
                    </div>

                    <p className="text-[10px] uppercase tracking-wider text-[#9f9282] leading-relaxed truncate">
                      {fragrance.subtitle}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#c9bea9]/80">
                      {fragrance.concentration} · {fragrance.concentrationPct}% · 50 ML
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleBestSellerAdd(fragrance)}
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
              </article>
            );
          })}
        </div>
      </section>

      {/* F. Two Promotional Banners */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Banner 1: Luxury Perfumes Collection */}
          <div className="relative bg-[#080704] border border-[#26221d] hover:border-[#c89849]/60 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-center transition-colors">
            <div className="sm:col-span-7 p-6 sm:p-8 space-y-3.5 relative z-10">
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#efb75a] block">
                {banners.leftEyebrow}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl text-[#f5efe6] leading-tight">
                {banners.leftTitle}{' '}
                <span className="text-[#f2bc61]">{banners.leftHighlight}</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#c9bea9] font-light leading-relaxed">
                {banners.leftDescription}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onExploreCollection}
                  className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-5 py-2.5 text-xs font-semibold tracking-wide rounded-full transition-colors inline-flex items-center gap-2"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div
              onClick={() => onSelectFragrance(luxuryBannerFrag)}
              className="sm:col-span-5 h-52 sm:h-full min-h-[210px] bg-[#070403] overflow-hidden cursor-pointer relative"
            >
              <FragranceVisual
                fragrance={luxuryBannerFrag}
                className="hover:scale-105 transition-transform duration-700"
              />
              <div className="hidden sm:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#080704] to-transparent pointer-events-none" />
            </div>
          </div>

          {/* Banner 2: Special Gift Offers */}
          <div className="relative bg-[#080704] border border-[#26221d] hover:border-[#c89849]/60 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-center transition-colors">
            <div className="sm:col-span-7 p-6 sm:p-8 space-y-3.5 relative z-10">
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#efb75a] block">
                {banners.rightEyebrow}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl text-[#f5efe6] leading-tight">
                {banners.rightTitle}{' '}
                <span className="text-[#f2bc61]">{banners.rightHighlight}</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#c9bea9] font-light leading-relaxed">
                {banners.rightDescription}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenDiscoveryBuilder}
                  className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-5 py-2.5 text-xs font-semibold tracking-wide rounded-full transition-colors inline-flex items-center gap-2"
                >
                  <span>Shop Gift Offers</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div
              onClick={onOpenDiscoveryBuilder}
              className="sm:col-span-5 h-52 sm:h-full min-h-[210px] bg-[#070403] overflow-hidden cursor-pointer relative"
            >
              <DiscoveryTrioVisual />
              <div className="hidden sm:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#080704] to-transparent pointer-events-none" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
});

function LazyMaisonVideo() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setShouldLoad(true);
          if (!prefersReducedMotion) {
            videoRef.current?.play().catch(() => {});
          }
        } else {
          videoRef.current?.pause();
        }
      },
      { rootMargin: '250px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="lg:col-span-4 h-[380px] sm:h-[420px] lg:h-auto bg-black border border-[#2d251b] rounded-xl overflow-hidden relative flex items-center justify-center"
    >
      <video
        ref={videoRef}
        src={shouldLoad ? '/assets/aistudio/final_5_bottles_14738c96_opt.mp4' : undefined}
        autoPlay={shouldLoad}
        loop
        muted
        playsInline
        preload="none"
        aria-label="AURA NOIR luxury perfume showcase animation"
        className="w-full h-full lg:absolute lg:inset-0 object-contain select-none pointer-events-none"
      />
      <div
        className="hidden sm:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black to-transparent pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden sm:block absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black to-transparent pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}

interface HomeEditorialAndCommunityProps {
  reviews: ClientReview[];
  onAddReview: (review: Omit<ClientReview, 'id' | 'date'>) => void;
  onNavigate: (route: PageRoute) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
  products?: Fragrance[];
  about?: AboutContent;
}

export const HomeEditorialAndCommunity = React.memo(function HomeEditorialAndCommunity({
  reviews,
  onAddReview,
  onNavigate,
  onSelectFragrance,
  products,
  about,
}: HomeEditorialAndCommunityProps) {
  const catalog = products && products.length > 0 ? products : FRAGRANCES;
  const aboutContent = about ?? DEFAULT_SITE_CONTENT.about;
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [fragranceId, setFragranceId] = useState(catalog[0]?.id ?? FRAGRANCES[0].id);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) return;
    onAddReview({
      authorName: authorName.trim(),
      fragranceId,
      rating,
      comment: comment.trim(),
    });
    setAuthorName('');
    setComment('');
    setRating(5);
    setReviewFormOpen(false);
  };

  return (
    <div className="w-full bg-[#100d09] space-y-12 pb-14">
      {/* G. About AURA NOIR */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10">
        <div className="bg-[#150f0c] border border-[#26221d] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Maison Animation Showcase */}
          <div className="lg:col-span-4 h-80 sm:h-96 lg:h-full min-h-[320px] lg:min-h-[400px] bg-[#050505] relative overflow-hidden flex items-center justify-center">
            <HeroPerfumeCanvas className="w-full h-full object-contain" />
            <div className="hidden lg:block absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#150f0c] to-transparent pointer-events-none" />
          </div>

          {/* Maison Narrative */}
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#efb75a]">
                {aboutContent.eyebrow}
              </span>
              <span className="w-12 h-px bg-[#c89849]/60" />
            </div>
            <h2 className="font-display text-3xl text-[#f5efe6] leading-tight">
              {aboutContent.heading}{' '}
              <span className="text-[#f2bc61]">{aboutContent.highlight}</span>
            </h2>
            <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
              {aboutContent.description}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  onNavigate('the-art-of-olfaction');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-6 py-2.5 text-xs font-semibold tracking-wide rounded-full transition-colors inline-flex items-center gap-2"
              >
                <span>Learn More</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Supported Brand Highlights */}
          <div className="lg:col-span-3 p-6 sm:p-8 lg:border-l border-t lg:border-t-0 border-[#26221d] bg-[#17100d] space-y-5 h-full flex flex-col justify-center">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#150f0c] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                <Gem className="w-4 h-4" />
              </div>
              <div>
                <p className="font-display text-base text-[#f5efe6]">{aboutContent.highlight1Title}</p>
                <p className="text-[11px] text-[#9f9282]">
                  {aboutContent.highlight1Subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#150f0c] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="font-display text-base text-[#f5efe6]">{aboutContent.highlight2Title}</p>
                <p className="text-[11px] text-[#9f9282]">
                  {aboutContent.highlight2Subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#150f0c] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <p className="font-display text-base text-[#f5efe6]">{aboutContent.highlight3Title}</p>
                <p className="text-[11px] text-[#9f9282]">
                  {aboutContent.highlight3Subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. Customer Testimonials (Genuine Client Reviews Only — Zero Fake Names/Photos/Quotes) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col items-center text-center space-y-1.5 mb-7">
          <div className="flex items-center justify-center gap-4 w-full max-w-md">
            <span className="w-12 sm:w-24 h-px bg-gradient-to-r from-transparent to-[#c89849]/70" />
            <h2 className="font-display text-lg sm:text-xl uppercase tracking-[0.24em] text-[#f2bc61] whitespace-nowrap">
              What Our Clients Say
            </h2>
            <span className="w-12 sm:w-24 h-px bg-gradient-to-l from-transparent to-[#c89849]/70" />
          </div>
          <p className="text-xs text-[#9f9282] tracking-wide">
            Authentic impressions shared by verified AURA NOIR collectors
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-[#150f0c] border border-[#26221d] rounded-xl p-8 text-center space-y-4">
            <p className="text-sm text-[#c9bea9] font-light max-w-lg mx-auto leading-relaxed">
              No client reviews have been submitted yet. Only genuine impressions contributed by
              our collectors are displayed here.
            </p>
            <button
              type="button"
              onClick={() => setReviewFormOpen((prev) => !prev)}
              className="bg-[#1e1813] border border-[#2d251b] hover:border-[#efb75a] text-[#efb75a] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-widest rounded-md transition-colors inline-flex items-center gap-2"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>{reviewFormOpen ? 'Close Review Form' : 'Write a Client Review'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.map((rev) => {
                const reviewedFrag = catalog.find((f) => f.id === rev.fragranceId);
                return (
                  <article
                    key={rev.id}
                    className="bg-[#150f0c] border border-[#26221d] rounded-xl p-6 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base text-[#f5efe6]">
                          {rev.authorName}
                        </span>
                        <div className="flex items-center gap-0.5 text-[#efb75a]" aria-label={`${rev.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }, (_, idx) => (
                            <Star
                              key={idx}
                              className="w-3.5 h-3.5"
                              fill={idx < rev.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-[#c9bea9] font-light leading-relaxed italic">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#26221d] flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9f9282]">
                      <span>{reviewedFrag?.name ?? 'AURA NOIR Flacon'}</span>
                      <span>{rev.date}</span>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setReviewFormOpen((prev) => !prev)}
                className="bg-[#1e1813] border border-[#2d251b] hover:border-[#efb75a] text-[#efb75a] px-5 py-2 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors inline-flex items-center gap-2"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>{reviewFormOpen ? 'Close Review Form' : 'Share Your Impression'}</span>
              </button>
            </div>
          </div>
        )}

        {reviewFormOpen && (
          <form
            onSubmit={handleReviewSubmit}
            className="mt-5 bg-[#150f0c] border border-[#2d251b] rounded-xl p-6 max-w-2xl mx-auto space-y-4"
          >
            <h3 className="font-display text-xl text-[#f5efe6]">
              Submit a Fragrance Impression
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3 py-2 text-xs text-[#f5efe6] rounded-md"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                  Fragrance
                </label>
                <select
                  value={fragranceId}
                  onChange={(e) => setFragranceId(e.target.value)}
                  className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3 py-2 text-xs text-[#f5efe6] rounded-md"
                >
                  {catalog.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                  Rating
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3 py-2 text-xs text-[#f5efe6] rounded-md"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                Your Review
              </label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your impression of the sillage, notes, and longevity..."
                className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3 py-2 text-xs text-[#f5efe6] rounded-md resize-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewFormOpen(false)}
                className="px-4 py-2 text-[10px] font-semibold uppercase tracking-widest text-[#9f9282] hover:text-[#f5efe6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-5 py-2 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors"
              >
                Publish Review
              </button>
            </div>
          </form>
        )}
      </section>

      {/* I. Latest from Our Blog + J. Perfume Animation Showcase */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Latest from Our Blog (Existing Journal Articles) */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl sm:text-2xl text-[#f2bc61]">
                  Latest from Our Blog
                </h2>
                <span className="hidden sm:block w-16 h-px bg-[#c89849]/60" />
              </div>
              <button
                type="button"
                onClick={() => {
                  onNavigate('journal');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[11px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>All Articles</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {JOURNAL_ARTICLES.map((art) => {
                const frag =
                  catalog.find((f) => f.id === art.featuredId) ?? catalog[0] ?? FRAGRANCES[0];
                return (
                  <article
                    key={art.issue}
                    className="bg-[#150f0c] border border-[#26221d] hover:border-[#c89849]/60 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div
                        onClick={() => onSelectFragrance(frag)}
                        className="aspect-[16/10] bg-[#080704] overflow-hidden cursor-pointer relative"
                      >
                        <FragranceVisual
                          fragrance={frag}
                          compact
                          className="hover:scale-105 transition-transform duration-700"
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <span className="text-[9px] uppercase tracking-widest text-[#9f9282] block">
                          {art.date} · {art.readTime}
                        </span>
                        <h3 className="font-display text-base text-[#f5efe6] leading-snug line-clamp-2">
                          {art.title}
                        </h3>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-[#26221d]">
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('journal');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-[11px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61] inline-flex items-center gap-1"
                      >
                        <span>Read More</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Right: Optimized Lazy-Loaded Perfume Animation Video */}
          <LazyMaisonVideo />
        </div>
      </section>
    </div>
  );
});
