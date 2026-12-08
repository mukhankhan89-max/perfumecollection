import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PageRoute } from '../data/fragrances';

interface HomeViewProps {
  onNavigate: (route: PageRoute) => void;
  onExploreCollection: () => void;
}

const HERO_SLIDES = [
  {
    eyebrow: 'LUXURY PERFUMES  ·  PARIS',
    line1: 'A Scent That',
    line2Start: 'Leaves a',
    line2Gold: 'Mark.',
    description:
      'Discover a bold composition of warm woods, amber, and refined spices. Crafted for those who prefer to be remembered.',
  },
  {
    eyebrow: 'AGED RESINS  ·  PLACE VENDÔME',
    line1: 'Crafted From',
    line2Start: 'Rare',
    line2Gold: 'Elixirs.',
    description:
      'Macerated up to 290 days in smoked French oak, uniting Cambodian agarwood, Florentine iris butter, and Atlantic ambergris.',
  },
  {
    eyebrow: 'ARCHITECTURAL FLACON  ·  PARIS',
    line1: 'Quiet Power',
    line2Start: 'In Pure',
    line2Gold: 'Glass.',
    description:
      'Small-batch extraits de parfum at 30–45% concentration, numbered and sealed for enduring intimacy on warm skin.',
  },
];

export const HomeView = React.memo(function HomeView({
  onNavigate,
  onExploreCollection,
}: HomeViewProps) {
  const [activeSlide] = useState(0);
  const slide = HERO_SLIDES[activeSlide];

  return (
    <div className="flex flex-col w-full">
      {/* Full-Width Luxury Hero Banner */}
      <section className="relative w-full bg-[#070403] border-b border-[#26221d] overflow-hidden">
        {/* Desktop Full-Bleed Right-Anchored Hero Artwork */}
        <div
          className="hidden lg:block absolute inset-0 max-w-[1680px] mx-auto pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          <picture>
            <source
              media="(max-width: 1023px)"
              srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            />
            <source
              media="(min-width: 1024px)"
              type="image/webp"
              srcSet="/assets/aistudio/image_983953c0.webp"
            />
            <img
              src="/assets/aistudio/image_983953c0.png"
              alt="AURA NOIR luxury amber perfume flacon amidst driftwood, maple leaves, and warm golden smoke"
              width={1672}
              height={941}
              referrerPolicy="no-referrer"
              fetchPriority="high"
              decoding="async"
              className="absolute right-[-40px] xl:right-0 w-auto max-w-none h-[248.9%] -top-[26.2%]"
            />
          </picture>
          {/* Smooth left-to-right fade so left typography sits cleanly on #070403 */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #070403 0%, #070403 34%, rgba(7, 4, 3, 0.9) 43%, rgba(7, 4, 3, 0.3) 55%, transparent 68%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7, 4, 3, 0.4) 0%, transparent 14%, transparent 86%, #070403 100%)',
            }}
          />
        </div>

        {/* Hero Foreground Container */}
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-6 lg:py-12 xl:py-14 lg:min-h-[430px] flex flex-col justify-between">
          <div className="max-w-xl space-y-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#efb75a]">
              {slide.eyebrow}
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] text-[#f5efe6] leading-[1.06] tracking-tight">
              {slide.line1}
              <br />
              {slide.line2Start} <span className="text-[#f2bc61]">{slide.line2Gold}</span>
            </h1>

            <p className="text-sm sm:text-[15px] text-[#c9bea9] font-light max-w-md leading-relaxed">
              {slide.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onExploreCollection}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-6 py-3 text-xs font-semibold tracking-wide rounded-lg transition-colors inline-flex items-center gap-2.5 min-h-[44px] shadow-[0_10px_24px_rgba(239,183,90,0.2)]"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigate('the-art-of-olfaction');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[#f5efe6] hover:text-[#f2bc61] px-4 py-3 text-xs font-medium tracking-wide rounded-lg transition-colors inline-flex items-center gap-2 min-h-[44px]"
              >
                <span>Discover Our Story</span>
                <ArrowRight className="w-4 h-4 text-[#f2bc61]" />
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Dedicated Bottle Showcase */}
          <div className="lg:hidden mt-8">
            <div className="relative w-full aspect-[16/8.5] rounded-xl overflow-hidden bg-[#070403] border border-[#2d251b] shadow-2xl">
              <picture>
                <source
                  media="(min-width: 1024px)"
                  srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
                />
                <source
                  media="(max-width: 1023px)"
                  type="image/webp"
                  srcSet="/assets/aistudio/image_983953c0-mobile.webp"
                />
                <img
                  src="/assets/aistudio/image_983953c0.png"
                  alt="AURA NOIR luxury amber perfume flacon amidst driftwood, maple leaves, and warm golden smoke"
                  width={960}
                  height={540}
                  referrerPolicy="no-referrer"
                  fetchPriority="high"
                  decoding="async"
                  className="absolute right-[-6%] sm:right-[-2%] w-auto max-w-none h-[248.9%] -top-[26.2%] select-none pointer-events-none"
                />
              </picture>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  boxShadow: 'inset 0 0 36px 14px rgba(7, 4, 3, 0.78)',
                }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
});
