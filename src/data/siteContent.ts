export interface HeroContent {
  eyebrow: string;
  line1: string;
  line2Start: string;
  line2Gold: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
}

export interface AnnouncementContent {
  homeMobilePrefix: string;
  homeDesktopPrefix: string;
  innerPrefix: string;
  innerSuffix: string;
}

export interface PromoBannersContent {
  leftEyebrow: string;
  leftTitle: string;
  leftHighlight: string;
  leftDescription: string;
  leftProductId: string;
  rightEyebrow: string;
  rightTitle: string;
  rightHighlight: string;
  rightDescription: string;
}

export interface AboutContent {
  eyebrow: string;
  heading: string;
  highlight: string;
  description: string;
  highlight1Title: string;
  highlight1Subtitle: string;
  highlight2Title: string;
  highlight2Subtitle: string;
  highlight3Title: string;
  highlight3Subtitle: string;
}

export interface ContactContent {
  address: string;
  email: string;
  phone: string;
  shippingNote: string;
  engravingNote: string;
  footerBlurb: string;
}

export interface SiteContentBundle {
  hero: HeroContent;
  announcement: AnnouncementContent;
  promoBanners: PromoBannersContent;
  about: AboutContent;
  contact: ContactContent;
  bestSellerIds: string[];
}

export interface StorefrontCategory {
  id: string;
  name: string;
  roman: string;
  tagline: string;
  description: string;
  heroProductId: string;
  image?: string;
  sortOrder: number;
}

export const DEFAULT_SITE_CONTENT: SiteContentBundle = {
  hero: {
    eyebrow: 'LUXURY PERFUMES  ·  PARIS',
    line1: 'A Scent That',
    line2Start: 'Leaves a',
    line2Gold: 'Mark.',
    description:
      'Discover a bold composition of warm woods, amber, and refined spices. Crafted for those who prefer to be remembered.',
    desktopImage: '/assets/aistudio/image_983953c0.png',
    mobileImage: '/assets/aistudio/image_983953c0.png',
  },
  announcement: {
    homeMobilePrefix: 'Free Shipping Over',
    homeDesktopPrefix: 'Free Worldwide Shipping on orders over',
    innerPrefix: 'Complimentary Discovery Trio with all orders over',
    innerSuffix: 'Worldwide Express Delivery',
  },
  promoBanners: {
    leftEyebrow: 'Vault Editions · 30–45%',
    leftTitle: 'Luxury Perfumes',
    leftHighlight: 'Collection',
    leftDescription:
      'Small-batch Extraits de Parfum and Pure Absolute Flacons macerated in smoked French oak for lasting presence.',
    leftProductId: 'encens-sacre',
    rightEyebrow: 'Complimentary Engraving & Discovery',
    rightTitle: 'Special Gift',
    rightHighlight: 'Offers',
    rightDescription:
      'Curate a bespoke 3 × 5ml Discovery Trio or enjoy a complimentary Discovery Trio on qualifying orders.',
  },
  about: {
    eyebrow: 'About AURA NOIR',
    heading: 'Liquid Architecture from',
    highlight: 'Paris',
    description:
      'We treat fragrance as liquid architecture. Every creation begins with single-harvest botanicals sourced directly from smallholder distillers, aged up to 290 days in smoked French oak vessels until raw spices and resins fuse into a seamless signature.',
    highlight1Title: 'Single-Harvest',
    highlight1Subtitle: '18–45% Botanical Extrait & Pure Absolute Tiers',
    highlight2Title: '4 Global Salons',
    highlight2Subtitle: 'Paris · London · New York · Tokyo',
    highlight3Title: 'Worldwide Shipping',
    highlight3Subtitle: 'Climate-controlled express delivery worldwide',
  },
  contact: {
    address: '18 Place Vendôme, 75001 Paris, France',
    email: 'concierge@auranoir-paris.example',
    phone: '+33 1 42 68 55 00',
    shippingNote:
      'Complimentary climate-controlled delivery on all flacons over $200, accompanied by a complimentary Discovery Trio voucher.',
    engravingNote:
      'Hand-engraved brass neck plaques up to 12 characters are complimentary on all 50 ML and 100 ML flacons.',
    footerBlurb:
      'An architectural approach to niche perfumery. Conceived in Paris, composed with rare raw distillates, and bottled in monolithic flacons intended as personal talismans.',
  },
  bestSellerIds: ['oud-celeste', 'aurum-oudh', 'ambre-nocturne', 'rose-imperiale'],
};

export const DEFAULT_CATEGORIES: StorefrontCategory[] = [
  {
    id: 'woody',
    name: 'Woody',
    roman: 'I',
    tagline: 'Sacred Woods & Smoked Roots',
    description:
      'Anchored in vintage Mysore sandalwood, wild Cambodian agarwood, and charred Atlas cedar.',
    heroProductId: 'oud-celeste',
    sortOrder: 1,
  },
  {
    id: 'oriental-amber',
    name: 'Oriental & Amber',
    roman: 'II',
    tagline: 'Balsamic Resins & Nocturnal Gold',
    description:
      'Luminous Omani frankincense, Andalusian labdanum, and roasted Venezuelan tonka bean.',
    heroProductId: 'aurum-oudh',
    sortOrder: 2,
  },
  {
    id: 'floral-rare',
    name: 'Floral Rare',
    roman: 'III',
    tagline: 'Velvet Petals & Three-Year Orris',
    description:
      'Dawn-harvested Isparta Damask rose, Grasse sambac jasmine, and aged Florentine iris butter.',
    heroProductId: 'rose-imperiale',
    sortOrder: 3,
  },
  {
    id: 'leather-smoke',
    name: 'Leather & Smoke',
    roman: 'IV',
    tagline: 'Mineral Basalt & Birch Tar',
    description:
      'Contrasting cold volcanic stone and powdery iris with cured Virginia leaf and smoked birch.',
    heroProductId: 'cuir-mineral',
    sortOrder: 4,
  },
  {
    id: 'citrus-fresh',
    name: 'Citrus & Fresh',
    roman: 'V',
    tagline: 'Sunlit Rinds & Chypre Moss',
    description:
      'First-press Calabrian bergamot, Tunisian neroli, and Corsican ruby grapefruit over silver moss.',
    heroProductId: 'neroli-dor',
    sortOrder: 5,
  },
];

export function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
