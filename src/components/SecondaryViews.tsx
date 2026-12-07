import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Clock, Check, Sparkles } from 'lucide-react';
import {
  Fragrance,
  OlfactoryFamily,
  Currency,
  PageRoute,
  FRAGRANCES,
  JOURNAL_ARTICLES,
  formatPrice,
} from '../data/fragrances';
import { FragranceVisual } from './AuraVisuals';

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

export function HomeView({
  onNavigate,
  onExploreCollection,
}: HomeViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const slide = HERO_SLIDES[activeSlide];

  return (
    <div className="flex flex-col w-full">
      {/* Full-Width Luxury Hero Banner matching Reference Image 3 */}
      <section className="relative w-full bg-[#070403] border-b border-[#26221d] overflow-hidden">
        {/* Desktop Full-Bleed Right-Anchored Hero Artwork (exact unstretched bottle & golden smoke from reference image 3) */}
        <div
          className="hidden lg:block absolute inset-0 max-w-[1680px] mx-auto pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          <img
            src="/assets/aistudio/image_983953c0.png"
            alt="AURA NOIR luxury amber perfume flacon amidst driftwood, maple leaves, and warm golden smoke"
            referrerPolicy="no-referrer"
            fetchPriority="high"
            decoding="async"
            className="absolute right-[-40px] xl:right-0 w-auto max-w-none h-[248.9%] -top-[26.2%]"
          />
          {/* Smooth left-to-right fade so left typography sits cleanly on #070403 while right bottle & smoke stay luminous */}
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
            {/* Uppercase Gold Eyebrow matching LUXURY PERFUMES · PARIS */}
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

          {/* Mobile & Tablet Dedicated Bottle Showcase (centered on bottle, zero distortion) */}
          <div className="lg:hidden mt-8">
            <div className="relative w-full aspect-[16/8.5] rounded-xl overflow-hidden bg-[#070403] border border-[#2d251b] shadow-2xl">
              <img
                src="/assets/aistudio/image_983953c0.png"
                alt="AURA NOIR luxury amber perfume flacon amidst driftwood, maple leaves, and warm golden smoke"
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="async"
                className="absolute right-[-6%] sm:right-[-2%] w-auto max-w-none h-[248.9%] -top-[26.2%] select-none pointer-events-none"
              />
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
}

interface CollectionsViewProps {
  currency: Currency;
  onFilterByFamily: (family: OlfactoryFamily) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
}

const COLLECTION_STORIES: {
  family: OlfactoryFamily;
  roman: string;
  tagline: string;
  description: string;
  heroId: string;
}[] = [
  {
    family: 'Woody',
    roman: 'I',
    tagline: 'Sacred Woods & Smoked Roots',
    description:
      'Anchored in vintage Mysore sandalwood, wild Cambodian agarwood, and charred Atlas cedar.',
    heroId: 'oud-celeste',
  },
  {
    family: 'Oriental & Amber',
    roman: 'II',
    tagline: 'Balsamic Resins & Nocturnal Gold',
    description:
      'Luminous Omani frankincense, Andalusian labdanum, and roasted Venezuelan tonka bean.',
    heroId: 'aurum-oudh',
  },
  {
    family: 'Floral Rare',
    roman: 'III',
    tagline: 'Velvet Petals & Three-Year Orris',
    description:
      'Dawn-harvested Isparta Damask rose, Grasse sambac jasmine, and aged Florentine iris butter.',
    heroId: 'rose-imperiale',
  },
  {
    family: 'Leather & Smoke',
    roman: 'IV',
    tagline: 'Mineral Basalt & Birch Tar',
    description:
      'Contrasting cold volcanic stone and powdery iris with cured Virginia leaf and smoked birch.',
    heroId: 'cuir-mineral',
  },
  {
    family: 'Citrus & Fresh',
    roman: 'V',
    tagline: 'Sunlit Rinds & Chypre Moss',
    description:
      'First-press Calabrian bergamot, Tunisian neroli, and Corsican ruby grapefruit over silver moss.',
    heroId: 'neroli-dor',
  },
];

export function CollectionsView({
  currency,
  onFilterByFamily,
  onSelectFragrance,
}: CollectionsViewProps) {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-12">
      <div className="space-y-3 max-w-2xl">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a]">
          Curated Olfactory Families
        </span>
        <h1 className="font-display text-4xl text-[#f5efe6] tracking-tight">
          The Five Houses of <span className="text-[#efb75a]">Aura Noir</span>
        </h1>
        <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
          Each collection explores a distinct architectural material—from raw mineral leather to
          cathedral frankincense. Select a collection to filter the archive directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {COLLECTION_STORIES.map((col) => {
          const heroFrag = FRAGRANCES.find((f) => f.id === col.heroId) ?? FRAGRANCES[0];
          const count = FRAGRANCES.filter((f) => f.family === col.family).length;
          return (
            <article
              key={col.family}
              className="bg-[#150f0c] border border-[#26221d] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 hover:border-[#efb75a]/45 transition-colors"
            >
              <div
                onClick={() => onSelectFragrance(heroFrag)}
                className="sm:col-span-5 aspect-[4/5] sm:aspect-auto bg-[#080704] cursor-pointer overflow-hidden relative"
              >
                <FragranceVisual
                  fragrance={heroFrag}
                  className="hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#efb75a]">
                    <span>Collection {col.roman}</span>
                    <span className="text-[#9e8f76] tabular-nums">{count} Creations</span>
                  </div>
                  <h2 className="font-display text-2xl text-[#f5efe6]">{col.family}</h2>
                  <p className="text-xs uppercase tracking-wider text-[#c9bea9]">{col.tagline}</p>
                  <p className="text-sm text-[#c9bea9] font-light leading-relaxed pt-2">
                    {col.description}
                  </p>
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-[#26221d]">
                  <span className="text-xs text-[#9e8f76]">
                    Flagship:{' '}
                    <button
                      type="button"
                      onClick={() => onSelectFragrance(heroFrag)}
                      className="text-[#f5efe6] hover:text-[#efb75a] underline underline-offset-4"
                    >
                      {heroFrag.name} ({formatPrice(heroFrag.price50Usd, currency)})
                    </button>
                  </span>
                  <button
                    type="button"
                    onClick={() => onFilterByFamily(col.family)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61]"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function ArtOfOlfactionView({
  onNavigate,
  onOpenConsultation,
}: {
  onNavigate: (route: PageRoute) => void;
  onOpenConsultation: () => void;
}) {
  const rawMaterials = [
    {
      origin: 'Mysore & Karnataka, India',
      name: 'Aged Santalum Album Heartwood',
      method: '72-Hour Steam Hydro-Distillation',
      notes: 'Creamy lactonic wood, warm skin musk, subtle dry spice',
    },
    {
      origin: 'Dhofar Mountains, Oman',
      name: 'Royal Green Hojari Frankincense',
      method: 'Cold Resin Extraction & CO2',
      notes: 'Crisp balsamic citrus, mineral temple stone, warm resin',
    },
    {
      origin: 'Florence, Tuscany',
      name: 'Three-Year Cured Iris Pallida',
      method: 'Rhizome Drying & Butter Pressing',
      notes: 'Velvet suede, cool silver violet, fine dry powder',
    },
    {
      origin: 'Isparta Valley, Turkey',
      name: 'Dawn-Picked Rosa Damascena',
      method: 'Copper Alembic Steam Otto',
      notes: 'Deep crimson honey, spiced plum skin, green stem',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-14">
      <div className="max-w-3xl space-y-4">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a]">
          Maison Methodology · Paris &amp; Grasse
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-[#f5efe6] leading-tight">
          Our Story &amp; The Art of <span className="text-[#efb75a]">Olfaction</span>
        </h1>
        <p className="text-base text-[#c9bea9] font-light leading-relaxed">
          We treat fragrance as liquid architecture. Every creation begins with single-harvest
          botanicals sourced directly from smallholder distillers, aged in temperature-controlled
          dark vessels until their sharp edges dissolve into a singular seamless chord.
        </p>
      </div>

      {/* Extraction Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#150f0c] border border-[#26221d] rounded-xl p-6 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76]">
              Tier I
            </span>
            <span className="text-lg font-display text-[#efb75a] tabular-nums">18–22%</span>
          </div>
          <h2 className="font-display text-2xl text-[#f5efe6]">Eau de Parfum</h2>
          <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
            Balanced projection crafted for luminous daytime clarity. Macerated for 85–140 days
            in organic beetroot alcohol.
          </p>
        </div>

        <div className="bg-[#150f0c] border border-[#efb75a]/45 rounded-xl p-6 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#efb75a]">
              Tier II · Signature
            </span>
            <span className="text-lg font-display text-[#efb75a] tabular-nums">30–35%</span>
          </div>
          <h2 className="font-display text-2xl text-[#f5efe6]">Extrait de Parfum</h2>
          <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
            Dense resinous concentration engineered for 12–16 hour skin evolution, enveloping the
            wearer in an intimate, tactile aura.
          </p>
        </div>

        <div className="bg-[#150f0c] border border-[#26221d] rounded-xl p-6 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76]">
              Tier III · Vault
            </span>
            <span className="text-lg font-display text-[#efb75a] tabular-nums">45%</span>
          </div>
          <h2 className="font-display text-2xl text-[#f5efe6]">Pure Absolute Flacon</h2>
          <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
            Small-batch collector editions resting up to 290 days in smoked oak. Numbered plaques
            and hand-sealed stoppers.
          </p>
        </div>
      </div>

      {/* Raw Material Provenance */}
      <div className="space-y-6">
        <h2 className="font-display text-2xl text-[#f5efe6]">Botanical Provenance Archive</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {rawMaterials.map((mat) => (
            <div
              key={mat.name}
              className="bg-[#150f0c] border border-[#26221d] rounded-xl p-6 space-y-2"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[#efb75a]">
                <span>{mat.origin}</span>
                <span className="text-[#9e8f76]">{mat.method}</span>
              </div>
              <h3 className="font-display text-xl text-[#f5efe6]">{mat.name}</h3>
              <p className="text-sm text-[#c9bea9] font-light">{mat.notes}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Private Consultation CTA */}
      <div className="bg-[#080705] border border-[#26221d] rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h3 className="font-display text-2xl text-[#f5efe6]">
            Private Olfactory Profiling
          </h3>
          <p className="text-sm text-[#c9bea9] font-light">
            Schedule a 45-minute session with a Master Parfumeur in Paris or via private video salon
            to identify your skin chemistry signature.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={onOpenConsultation}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-6 py-3 text-[11px] font-semibold uppercase tracking-widest rounded-md transition-colors"
          >
            Book Consultation
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fragrances')}
            className="border border-[#2d251b] text-[#f5efe6] hover:border-[#efb75a] hover:text-[#efb75a] px-6 py-3 text-[11px] font-semibold uppercase tracking-widest rounded-md transition-colors"
          >
            Browse Collection
          </button>
        </div>
      </div>
    </div>
  );
}

export function JournalView({
  onSelectFragrance,
  onNavigate,
}: {
  onSelectFragrance: (fragrance: Fragrance) => void;
  onNavigate: (route: PageRoute) => void;
}) {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-12">
      <div className="max-w-2xl space-y-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a]">
          L&apos;Archive Éditoriale · Paris
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-[#f5efe6]">
          The Olfactory <span className="text-[#efb75a]">Journal</span>
        </h1>
        <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
          Field dispatches from our raw botanical harvests, oak cellar experiments, and bespoke
          flacon craftsmanship.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {JOURNAL_ARTICLES.map((art) => {
          const frag = FRAGRANCES.find((f) => f.id === art.featuredId) ?? FRAGRANCES[0];
          return (
            <article
              key={art.issue}
              className="bg-[#150f0c] border border-[#26221d] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#efb75a]/45 transition-colors"
            >
              <div>
                <div
                  onClick={() => onSelectFragrance(frag)}
                  className="aspect-[16/10] bg-[#080704] overflow-hidden cursor-pointer relative"
                >
                  <FragranceVisual
                    fragrance={frag}
                    className="hover:scale-105 transition-transform duration-700"
                  />
                  <span className="absolute bottom-3 left-3 bg-[#080704]/85 border border-[#2d251b] px-2.5 py-1 rounded text-[10px] uppercase tracking-widest text-[#efb75a]">
                    {art.issue}
                  </span>
                </div>
                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[#9e8f76]">
                    <span>{art.date}</span>
                    <span>{art.readTime}</span>
                  </div>
                  <h2 className="font-display text-2xl text-[#f5efe6] leading-snug">
                    {art.title}
                  </h2>
                  <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
                    {art.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-3 border-t border-[#26221d] flex items-center justify-between">
                <span className="text-xs text-[#9e8f76] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#efb75a]" />
                  <span>{frag.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onSelectFragrance(frag)}
                  className="text-[11px] font-semibold uppercase tracking-widest text-[#efb75a] hover:text-[#f2bc61] inline-flex items-center gap-1"
                >
                  <span>Inspect Flacon</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => onNavigate('fragrances')}
          className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-7 py-3 text-xs font-semibold uppercase tracking-widest rounded-md transition-colors inline-flex items-center gap-2"
        >
          <span>Explore Full Collection</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function BoutiquesView({ onOpenConsultation }: { onOpenConsultation: () => void }) {
  const salons = [
    {
      city: 'Paris Flagship',
      address: '18 Place Vendôme, 75001 Paris, France',
      hours: 'Mon – Sat · 10:30 – 19:30',
      services: 'Bespoke Formulation Vault · Refill Bar · Monogram Engraving',
    },
    {
      city: 'London Salon',
      address: '42 Mount Street, Mayfair, London W1K 2TH',
      hours: 'Mon – Sat · 10:00 – 19:00',
      services: 'Private Olfactory Profiling · Archive Editions',
    },
    {
      city: 'New York Gallery',
      address: '114 Mercer Street, SoHo, New York, NY 10012',
      hours: 'Tue – Sun · 11:00 – 19:00',
      services: 'Discovery Curation · Express Flacon Engraving',
    },
    {
      city: 'Tokyo Atelier',
      address: '6-10-1 Ginza, Chuo-ku, Tokyo 104-0061',
      hours: 'Daily · 11:00 – 20:00',
      services: 'Rare Oud Library · Pure Absolute Flacons',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-10">
      <div className="max-w-2xl space-y-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a]">
          Global Salons
        </span>
        <h1 className="font-display text-4xl text-[#f5efe6]">
          Boutiques &amp; <span className="text-[#efb75a]">Private Vaults</span>
        </h1>
        <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
          Experience the complete AURA NOIR archive in an intimate architectural setting designed
          around quiet obsidian, warm bronze, and uninterrupted olfactory focus.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {salons.map((salon, idx) => (
          <div
            key={salon.city}
            className="bg-[#150f0c] border border-[#26221d] rounded-xl p-6 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-[#efb75a] font-semibold">
                  {idx === 0 ? 'Maison Flagship' : 'International Salon'}
                </span>
                <span className="text-[10px] text-[#9e8f76] uppercase tracking-wider">
                  By Appointment &amp; Walk-In
                </span>
              </div>
              <h2 className="font-display text-2xl text-[#f5efe6]">{salon.city}</h2>
              <div className="space-y-1.5 text-sm text-[#c9bea9] font-light">
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#efb75a] shrink-0" />
                  <span>{salon.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#9e8f76] shrink-0" />
                  <span>{salon.hours}</span>
                </p>
              </div>
              <p className="text-xs text-[#9e8f76] pt-1">{salon.services}</p>
            </div>

            <button
              type="button"
              onClick={onOpenConsultation}
              className="w-fit bg-[#1e1813] border border-[#2d251b] hover:border-[#efb75a] text-[#efb75a] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-widest rounded-md transition-colors"
            >
              Reserve Private Salon Visit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactView() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Bottle Engraving & Gifting');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div className="space-y-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a]">
            Client Concierge
          </span>
          <h1 className="font-display text-4xl text-[#f5efe6]">
            Contact &amp; <span className="text-[#efb75a]">Care</span>
          </h1>
          <p className="text-sm text-[#c9bea9] font-light leading-relaxed">
            Our Paris concierge responds to bespoke engraving requests, international courier
            arrangements, and private vault inquiries within one business day.
          </p>
        </div>

        <div className="space-y-4 border-t border-[#26221d] pt-6 text-sm text-[#c9bea9] font-light">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#efb75a] font-semibold mb-1">
              Worldwide Express Courier
            </p>
            <p>
              Complimentary climate-controlled delivery on all flacons over $200, accompanied by a
              complimentary Discovery Trio voucher.
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#efb75a] font-semibold mb-1">
              Bespoke Bottle Engraving
            </p>
            <p>
              Hand-engraved brass neck plaques up to 12 characters are complimentary on all 50 ML
              and 100 ML flacons.
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#efb75a] font-semibold mb-1">
              Direct Correspondence
            </p>
            <p className="text-[#9e8f76]">concierge@auranoir-paris.example · +33 1 42 68 55 00</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-[#150f0c] border border-[#26221d] rounded-xl p-6 sm:p-8">
        {submitted ? (
          <div className="py-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#efb75a]/15 text-[#efb75a] flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl text-[#f5efe6]">
              Correspondence Received
            </h2>
            <p className="text-sm text-[#c9bea9] max-w-md mx-auto font-light">
              Thank you, {name}. Our Place Vendôme concierge will reply regarding{' '}
              <span className="text-[#efb75a]">{topic}</span> at {email}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
              className="bg-[#1e1813] border border-[#2d251b] text-[#efb75a] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-widest rounded-md hover:border-[#efb75a] transition-colors"
            >
              Send Another Note
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2 className="font-display text-2xl text-[#f5efe6]">Direct Inquiry</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Camille Laurent"
                  className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-4 py-2.5 text-sm text-[#f5efe6] rounded-md"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="camille@example.com"
                  className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-4 py-2.5 text-sm text-[#f5efe6] rounded-md"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                Subject
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-4 py-2.5 text-sm text-[#f5efe6] rounded-md"
              >
                <option>Bottle Engraving &amp; Gifting</option>
                <option>Shipping &amp; Returns</option>
                <option>Private Vault Allocation</option>
                <option>Refill Program Inquiry</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-widest text-[#9f9282] block">
                Message
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your flacon request, engraving monogram, or order reference..."
                className="w-full bg-[#1e1813] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-4 py-2.5 text-sm text-[#f5efe6] rounded-md resize-none"
              />
            </div>

            <button
              type="submit"
              className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-7 py-3 text-[11px] font-semibold uppercase tracking-widest rounded-md transition-colors"
            >
              Transmit to Paris Salon
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
