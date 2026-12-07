export type OlfactoryFamily =
  | 'Woody'
  | 'Oriental & Amber'
  | 'Floral Rare'
  | 'Citrus & Fresh'
  | 'Leather & Smoke';

export type ConcentrationType =
  | 'Extrait de Parfum'
  | 'Eau de Parfum'
  | 'Pure Absolute Flacon';

export type CharacterType =
  | 'Unisex'
  | 'Pour Femme'
  | 'Pour Homme'
  | 'Nocturnal';

export type SillageLevel =
  | 'Moderate Aura'
  | 'Intense Projection'
  | 'Eternal Trail';

export type Currency = 'USD' | 'EUR';

export type PageRoute =
  | 'home'
  | 'fragrances'
  | 'collections'
  | 'the-art-of-olfaction'
  | 'journal'
  | 'boutiques'
  | 'contact';

export interface Fragrance {
  id: string;
  name: string;
  subtitle: string;
  family: OlfactoryFamily;
  concentration: ConcentrationType;
  concentrationPct: number;
  characters: CharacterType[];
  sillage: SillageLevel;
  price50Usd: number;
  price100Usd: number;
  accords: string[];
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  year: number;
  macerationDays: number;
  batchCode: string;
  perfumerNote: string;
  image?: string;
  visualSpec: {
    silhouette: 'monolith' | 'octagonal' | 'apothecary' | 'crystal' | 'arch';
    elixirColor: string;
    capTone: 'gold' | 'gunmetal' | 'obsidian';
    accentColor: string;
  };
  isNewAcquisition?: boolean;
}

export const DISCOVERY_TRIO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDHYluCUamgIaFE8NTH7aeeDT5Ek9NNDDqSOPu5Q8SKFSd9l6rehvwAZQCtBRUFT0L-L1TQvFkEBxaFhtMPzYchXMucaaTwCVWW7wSqHZvOl56Zk3sf9UsNrvr0lNazGVtRTFuSVi0zzT2T4SnqDslfOTpavBqKE149vpEE4AAVX50oircKQpYylO-s1B-wEsOoK3n4NSs9xoTXSY8W7leyiYkIGfNP5DbmVTXSpjay';

export const OLFACTORY_FAMILIES: OlfactoryFamily[] = [
  'Woody',
  'Oriental & Amber',
  'Floral Rare',
  'Citrus & Fresh',
  'Leather & Smoke',
];

export const CONCENTRATIONS: { label: ConcentrationType; pctRange: string }[] = [
  { label: 'Extrait de Parfum', pctRange: '30-35%' },
  { label: 'Eau de Parfum', pctRange: '18-22%' },
  { label: 'Pure Absolute Flacon', pctRange: '45%' },
];

export const CHARACTERS: CharacterType[] = [
  'Unisex',
  'Pour Femme',
  'Pour Homme',
  'Nocturnal',
];

export const SILLAGE_OPTIONS: SillageLevel[] = [
  'Moderate Aura',
  'Intense Projection',
  'Eternal Trail',
];

export const FRAGRANCES: Fragrance[] = [
  {
    id: 'oud-celeste',
    name: 'Oud Céleste',
    subtitle: 'Rich Oud · Agarwood · Red Saffron',
    family: 'Woody',
    concentration: 'Extrait de Parfum',
    concentrationPct: 35,
    characters: ['Unisex', 'Nocturnal', 'Pour Homme'],
    sillage: 'Eternal Trail',
    price50Usd: 340,
    price100Usd: 485,
    accords: ['Sacred Oud', 'Leathery', 'Enigmatic'],
    notes: {
      top: ['Kashmiri Red Saffron', 'Nutmeg', 'Smoked Cade'],
      heart: ['Wild Cambodian Agarwood', 'Cypriol Nagarmotha', 'Black Tea'],
      base: ['Saddle Leather', 'Castoreum Accord', 'Aged Guaiac Wood'],
    },
    year: 2024,
    macerationDays: 240,
    batchCode: 'AN-24-041',
    perfumerNote:
      'An unfiltered study in nocturnal depth—rare resinous agarwood wrapped in burnished leather and crimson saffron.',
    image: '/assets/aistudio/Oud_Celeste_99c97615.jpg',
    visualSpec: {
      silhouette: 'apothecary',
      elixirColor: '#253256',
      capTone: 'gold',
      accentColor: '#d4af37',
    },
  },
  {
    id: 'cuir-mineral',
    name: 'Cuir Minéral',
    subtitle: 'Smoky Birch · Tuscan Iris · Grey Amber',
    family: 'Leather & Smoke',
    concentration: 'Eau de Parfum',
    concentrationPct: 19,
    characters: ['Pour Homme', 'Unisex'],
    sillage: 'Moderate Aura',
    price50Usd: 260,
    price100Usd: 370,
    accords: ['Mineralic', 'Powdery Iris', 'Raw Birch'],
    notes: {
      top: ['Volcanic Sea Salt', 'Juniper Berry', 'Aldehydic Mist'],
      heart: ['Tuscan Iris Pallida', 'White Suede', 'Angelica Root'],
      base: ['Smoked Birch Tar', 'Mineral Ambergris', 'Oakmoss'],
    },
    year: 2025,
    macerationDays: 140,
    batchCode: 'AN-25-011',
    perfumerNote:
      'Contrasting cold Atlantic basalt stone and powdery iris rhizome with dry, smoky silver birch leather.',
    image: '/assets/aistudio/image_765d09d5.png',
    visualSpec: {
      silhouette: 'crystal',
      elixirColor: '#7a8086',
      capTone: 'gunmetal',
      accentColor: '#c9c6c1',
    },
    isNewAcquisition: true,
  },
  {
    id: 'ambre-nocturne',
    name: 'Ambre Nocturne',
    subtitle: 'Golden Labdanum · Siam Benzoin · Tonka',
    family: 'Oriental & Amber',
    concentration: 'Extrait de Parfum',
    concentrationPct: 32,
    characters: ['Nocturnal', 'Unisex'],
    sillage: 'Eternal Trail',
    price50Usd: 315,
    price100Usd: 450,
    accords: ['Warm Amber', 'Vanilla Bean', 'Nocturnal'],
    notes: {
      top: ['Cognac Cask Accord', 'Bitter Almond', 'Ceylon Cinnamon'],
      heart: ['Andalusian Labdanum', 'Siam Benzoin Tears', 'Cacao Nib'],
      base: ['Roasted Venezuelan Tonka', 'Charred Bourbon Oak', 'Black Musk'],
    },
    year: 2024,
    macerationDays: 195,
    batchCode: 'AN-24-052',
    perfumerNote:
      'Velvet warmth forged from wild Andalusian rockrose resin, roasted tonka bean, and charred oak staves.',
    image: '/assets/aistudio/Ambre_Nocturne_96e0948a.jpg',
    visualSpec: {
      silhouette: 'arch',
      elixirColor: '#9b4819',
      capTone: 'gold',
      accentColor: '#e9c349',
    },
  },
  {
    id: 'nocturne-elegance',
    name: 'Nocturne Élégance',
    subtitle: 'Black Rose · Patchouli · Amber',
    family: 'Oriental & Amber',
    concentration: 'Extrait de Parfum',
    concentrationPct: 34,
    characters: ['Unisex', 'Nocturnal'],
    sillage: 'Eternal Trail',
    price50Usd: 290,
    price100Usd: 425,
    accords: ['Black Rose', 'Dark Patchouli', 'Golden Amber'],
    notes: {
      top: ['Black Cardamom', 'Bergamot Zest', 'Pink Peppercorn'],
      heart: ['Velvet Black Rose', 'Aged Sumatra Patchouli', 'Omani Frankincense'],
      base: ['Warm Amber Resin', 'Bourbon Vanilla', 'Smoked Woods'],
    },
    year: 2026,
    macerationDays: 220,
    batchCode: 'AN-26-004',
    perfumerNote:
      'An opulent evening monolith where velvet black rose petals meet dark Sumatra patchouli and molten amber.',
    image: '/assets/aistudio/Etoile_Doree_e7bc2d9b.jpg',
    visualSpec: {
      silhouette: 'octagonal',
      elixirColor: '#b58428',
      capTone: 'gold',
      accentColor: '#f2ca50',
    },
    isNewAcquisition: true,
  },
  {
    id: 'aurum-oudh',
    name: 'Gold Reserve',
    subtitle: 'Driftwood · Orange Blossom · Golden Amber',
    family: 'Oriental & Amber',
    concentration: 'Pure Absolute Flacon',
    concentrationPct: 45,
    characters: ['Unisex', 'Nocturnal'],
    sillage: 'Eternal Trail',
    price50Usd: 370,
    price100Usd: 510,
    accords: ['Golden Amber', 'Neroli Blossom', 'Aged Driftwood'],
    notes: {
      top: ['White Orange Blossom', 'Roasted Tonka', 'Elemi Resin'],
      heart: ['Fossilized Golden Amber', 'Aged Agarwood', 'Myrrh'],
      base: ['Weathered Driftwood', 'Bourbon Vanilla', 'Cistus Labdanum'],
    },
    year: 2026,
    macerationDays: 260,
    batchCode: 'AN-26-001',
    perfumerNote:
      'Matte noir flacon crowned with sculpted golden filigree—raw amber stones, white neroli petals, and dark roasted tonka.',
    image: '/assets/aistudio/Aurum_Noir_187b3a65.jpg',
    visualSpec: {
      silhouette: 'apothecary',
      elixirColor: '#b58428',
      capTone: 'gold',
      accentColor: '#e5b94c',
    },
    isNewAcquisition: true,
  },
  {
    id: 'encens-sacre',
    name: 'Encens Sacré',
    subtitle: 'Star Anise · Ceylon Cinnamon · Smoked Oud',
    family: 'Oriental & Amber',
    concentration: 'Extrait de Parfum',
    concentrationPct: 33,
    characters: ['Nocturnal', 'Unisex'],
    sillage: 'Eternal Trail',
    price50Usd: 325,
    price100Usd: 460,
    accords: ['Cathedral Incense', 'Spiced Cinnamon', 'Cobalt Oud'],
    notes: {
      top: ['Whole Star Anise', 'Ceylon Cinnamon Bark', 'Black Cardamom'],
      heart: ['Green Hojari Frankincense', 'Somali Myrrh', 'Labdanum'],
      base: ['Aged Oud Heartwood', 'Sumatra Patchouli', 'Ebony Wood'],
    },
    year: 2026,
    macerationDays: 210,
    batchCode: 'AN-26-019',
    perfumerNote:
      'Housed in fluted midnight cobalt glass—aromatic star anise and warm cinnamon bark rising through sacred frankincense.',
    image: '/assets/aistudio/image_e913b200.png',
    visualSpec: {
      silhouette: 'crystal',
      elixirColor: '#253256',
      capTone: 'gold',
      accentColor: '#e5b94c',
    },
    isNewAcquisition: true,
  },
  {
    id: 'cerise-imperiale',
    name: 'Cerise & Oud',
    subtitle: 'Black Cherry · Cinnamon Bark · Incense Smoke',
    family: 'Oriental & Amber',
    concentration: 'Extrait de Parfum',
    concentrationPct: 35,
    characters: ['Unisex', 'Nocturnal'],
    sillage: 'Eternal Trail',
    price50Usd: 355,
    price100Usd: 495,
    accords: ['Spiced Cherry', 'Sacred Smoke', 'Crimson Amber'],
    notes: {
      top: ['Morello Crimson Cherry', 'Star Anise', 'Clove Bud'],
      heart: ['Smoked Bakhoor Incense', 'White Jasmine', 'Cinnamon'],
      base: ['Royal Agarwood', 'Warm Benzoin', 'Sandalwood'],
    },
    year: 2026,
    macerationDays: 230,
    batchCode: 'AN-26-022',
    perfumerNote:
      'Lustrous crimson nectar steeped with spiced cherries, smoldering temple incense, and burnished eastern oud.',
    image: '/assets/aistudio/Mystique_Rouge_a4642f5b.jpg',
    visualSpec: {
      silhouette: 'arch',
      elixirColor: '#9e1b24',
      capTone: 'gold',
      accentColor: '#e5b94c',
    },
    isNewAcquisition: true,
  },
  {
    id: 'velours-noir',
    name: 'Velours Noir',
    subtitle: 'Crimson Rose · Black Vanilla · White Blossom',
    family: 'Floral Rare',
    concentration: 'Extrait de Parfum',
    concentrationPct: 34,
    characters: ['Pour Femme', 'Nocturnal', 'Unisex'],
    sillage: 'Eternal Trail',
    price50Usd: 330,
    price100Usd: 470,
    accords: ['Velvet Rose', 'Dark Vanilla', 'Nocturnal Floral'],
    notes: {
      top: ['Bitter Orange Flower', 'Blackcurrant Bud', 'Pink Pepper'],
      heart: ['Midnight Crimson Rose', 'Tuberose Absolute', 'Clove'],
      base: ['Cured Madagascar Vanilla Bean', 'Black Musk', 'Patchouli'],
    },
    year: 2026,
    macerationDays: 190,
    batchCode: 'AN-26-025',
    perfumerNote:
      'Dark plum velvet wrapped around nocturnal crimson rose petals, white neroli buds, and cured black vanilla pods.',
    image: '/assets/aistudio/image_0a0b6d7e.png',
    visualSpec: {
      silhouette: 'monolith',
      elixirColor: '#5c1836',
      capTone: 'gold',
      accentColor: '#e5b94c',
    },
    isNewAcquisition: true,
  },
  {
    id: 'rose-imperiale',
    name: 'Rose Impériale',
    subtitle: 'Damask Rose · Aged Oud · Spiced Plum',
    family: 'Floral Rare',
    concentration: 'Eau de Parfum',
    concentrationPct: 21,
    characters: ['Pour Femme', 'Unisex'],
    sillage: 'Intense Projection',
    price50Usd: 280,
    price100Usd: 395,
    accords: ['Velvet Floral', 'Deep Balsamic', 'Noble'],
    notes: {
      top: ['Black Plum Nectar', 'Pink Pepper', 'Saffron Stigma'],
      heart: ['Isparta Damask Rose Otto', 'Centifolia Absolute', 'Clove Bud'],
      base: ['Vintage Assam Oud', 'Dark Patchouli', 'Madagascar Benzoin'],
    },
    year: 2024,
    macerationDays: 120,
    batchCode: 'AN-24-029',
    perfumerNote:
      'Harvested at dawn before dew evaporates, crimson Damask petals are anchored by twenty-year-aged agarwood.',
    image: '/assets/aistudio/Rose_Imperiale_d95773af.jpg',
    visualSpec: {
      silhouette: 'crystal',
      elixirColor: '#a6264c',
      capTone: 'gold',
      accentColor: '#c85a53',
    },
  },
  {
    id: 'tresor-dambre',
    name: "Trésor d'Ambre",
    subtitle: 'Citrine Amber · Cognac Oak · Warm Labdanum',
    family: 'Oriental & Amber',
    concentration: 'Pure Absolute Flacon',
    concentrationPct: 45,
    characters: ['Unisex', 'Pour Femme'],
    sillage: 'Eternal Trail',
    price50Usd: 445,
    price100Usd: 610,
    accords: ['Jewel Amber', 'Aged Cognac', 'Golden Resin'],
    notes: {
      top: ['Candied Mandarin', 'Saffron Thread', 'Coriander'],
      heart: ['Golden Labdanum Resin', 'Siam Benzoin', 'Honeycomb'],
      base: ['Atlantic Ambergris', 'Oak Cask Vanilla', 'Sandalwood'],
    },
    year: 2026,
    macerationDays: 290,
    batchCode: 'AN-26-009',
    perfumerNote:
      'Jeweled octagonal crystal crowned with faceted glass—sunlit amber resins and aged oak cask warmth.',
    image: '/assets/aistudio/image_236ad383.png',
    visualSpec: {
      silhouette: 'octagonal',
      elixirColor: '#b57219',
      capTone: 'gold',
      accentColor: '#e5b94c',
    },
    isNewAcquisition: true,
  },
  {
    id: 'santal-noir',
    name: 'Santal Noir',
    subtitle: 'Mysore Sandalwood · Cardamom · Ambergris',
    family: 'Woody',
    concentration: 'Extrait de Parfum',
    concentrationPct: 32,
    characters: ['Unisex', 'Nocturnal'],
    sillage: 'Intense Projection',
    price50Usd: 295,
    price100Usd: 420,
    accords: ['Dry Woody', 'Warm Spiced', 'Smoky'],
    notes: {
      top: ['Green Guatemalan Cardamom', 'Black Peppercorn', 'Roasted Coriander'],
      heart: ['Aged Mysore Sandalwood', 'Papyrus Reed', 'Florentine Orris'],
      base: ['Atlantic Grey Ambergris', 'Labdanum Resin', 'Charred Cedar'],
    },
    year: 2024,
    macerationDays: 180,
    batchCode: 'AN-24-014',
    perfumerNote:
      'Cold-macerated in smoked French oak for six months, pairing creamy Mysore heartwood with saline mineral ambergris.',
    image: '/assets/aistudio/Aurum_Noir_2_250c738d.jpg',
    visualSpec: {
      silhouette: 'monolith',
      elixirColor: '#8c5a2b',
      capTone: 'gold',
      accentColor: '#d4af37',
    },
  },
  {
    id: 'rose-de-grasse',
    name: 'Rose de Grasse',
    subtitle: 'Centifolia Petals · Smoked Tea · White Musk',
    family: 'Floral Rare',
    concentration: 'Eau de Parfum',
    concentrationPct: 20,
    characters: ['Pour Femme', 'Unisex'],
    sillage: 'Moderate Aura',
    price50Usd: 270,
    price100Usd: 385,
    accords: ['Dewey Rose', 'Cashmere Musk', 'Spiced Honey'],
    notes: {
      top: ['Bergamot Mist', 'Pink Pepper', 'Lychee Dew'],
      heart: ['Grasse Centifolia Rose', 'Peony', 'Oolong Leaf'],
      base: ['Cashmere Wood', 'White Amber', 'Clean Musk'],
    },
    year: 2025,
    macerationDays: 120,
    batchCode: 'AN-25-034',
    perfumerNote:
      'Velvet May rose petals infused with smoked oolong tea and luminous white musk.',
    image: '/assets/aistudio/image_8100b9e6.png',
    visualSpec: {
      silhouette: 'crystal',
      elixirColor: '#7c2d23',
      capTone: 'gold',
      accentColor: '#c85a53',
    },
  },
  {
    id: 'vetiver-fume',
    name: 'Vétiver Fumé',
    subtitle: 'Haitian Vetiver · Black Pepper · Charred Cedar',
    family: 'Woody',
    concentration: 'Eau de Parfum',
    concentrationPct: 21,
    characters: ['Pour Homme', 'Unisex'],
    sillage: 'Moderate Aura',
    price50Usd: 250,
    price100Usd: 355,
    accords: ['Earthy Root', 'Dry Smoke', 'Crisp Timber'],
    notes: {
      top: ['Madagascar Black Pepper', 'Bitter Grapefruit', 'Elemi'],
      heart: ['Double-Distilled Haitian Vetiver', 'Cypress', 'Nutmeg'],
      base: ['Charred Virginia Cedar', 'Patchouli Heart', 'Dry Moss'],
    },
    year: 2023,
    macerationDays: 110,
    batchCode: 'AN-23-088',
    perfumerNote:
      'Earthy roots unearthed after autumn rain, balanced by crisp cedar shavings and cracked Tellicherry pepper.',
    image: '/assets/aistudio/Vert_Elysee_cbb2e889.jpg',
    visualSpec: {
      silhouette: 'monolith',
      elixirColor: '#5c6642',
      capTone: 'gunmetal',
      accentColor: '#99907c',
    },
  },
  {
    id: 'iris-de-vendome',
    name: 'Iris de Vendôme',
    subtitle: 'Florentine Orris Butter · White Suede · Violet Leaf',
    family: 'Floral Rare',
    concentration: 'Pure Absolute Flacon',
    concentrationPct: 45,
    characters: ['Pour Femme', 'Unisex'],
    sillage: 'Eternal Trail',
    price50Usd: 430,
    price100Usd: 590,
    accords: ['Imperial Orris', 'Silken Suede', 'Cool Powder'],
    notes: {
      top: ['Crushed Violet Leaf', 'Carrot Seed', 'Bergamot Mist'],
      heart: ['Three-Year Aged Orris Butter', 'Mimosa', 'Ylang-Ylang'],
      base: ['Chamois White Suede', 'Ambrette Seed', 'Sandalwood Milk'],
    },
    year: 2025,
    macerationDays: 270,
    batchCode: 'AN-25-001',
    perfumerNote:
      'Our highest concentration tribute to Place Vendôme—45% pure absolute anchored by three-year-cured Florentine iris butter.',
    image: '/assets/aistudio/Fleur_de_Mystere_4d583ee7.jpg',
    visualSpec: {
      silhouette: 'octagonal',
      elixirColor: '#8d839b',
      capTone: 'gold',
      accentColor: '#e4e1e7',
    },
    isNewAcquisition: true,
  },
  {
    id: 'neroli-dor',
    name: "Néroli d'Or",
    subtitle: 'Bitter Orange Blossom · Amalfi Citron · White Musk',
    family: 'Citrus & Fresh',
    concentration: 'Eau de Parfum',
    concentrationPct: 18,
    characters: ['Unisex'],
    sillage: 'Moderate Aura',
    price50Usd: 235,
    price100Usd: 330,
    accords: ['Sunlit Citrus', 'Orange Blossom', 'Linen Musk'],
    notes: {
      top: ['Amalfi Citron', 'Petitgrain Bigarade', 'Mandarin Leaf'],
      heart: ['Tunisian Neroli', 'Orange Flower Water', 'White Tea'],
      base: ['Clean Ambrette', 'Cedarwood', 'Crystalline Musk'],
    },
    year: 2023,
    macerationDays: 90,
    batchCode: 'AN-23-064',
    perfumerNote:
      'First morning light across Mediterranean citrus groves, suspended in luminous white musk and crushed petitgrain.',
    image: '/assets/aistudio/Etoile_Doree_2_fdf0fa71.jpg',
    visualSpec: {
      silhouette: 'crystal',
      elixirColor: '#c9a646',
      capTone: 'gold',
      accentColor: '#ffe088',
    },
  },
  {
    id: 'cedre-absolu',
    name: 'Cèdre Absolu',
    subtitle: 'Atlas Cedarwood · Juniper Berry · Cypress Needle',
    family: 'Woody',
    concentration: 'Extrait de Parfum',
    concentrationPct: 30,
    characters: ['Pour Homme', 'Unisex'],
    sillage: 'Intense Projection',
    price50Usd: 290,
    price100Usd: 410,
    accords: ['Alpine Timber', 'Aromatic Gin', 'Resinous Bark'],
    notes: {
      top: ['Crushed Juniper Berry', 'Silver Fir', 'Pink Pepper'],
      heart: ['Moroccan Atlas Cedar', 'Tuscan Cypress', 'Clary Sage'],
      base: ['Hinoki Wood', 'Dry Amber', 'Mossy Vetiver'],
    },
    year: 2024,
    macerationDays: 160,
    batchCode: 'AN-24-019',
    perfumerNote:
      'High-altitude cedar forests distilled at full resinous intensity with crisp juniper and wild mountain cypress.',
    image: '/assets/aistudio/image_122f3c77.png',
    visualSpec: {
      silhouette: 'monolith',
      elixirColor: '#7b5432',
      capTone: 'gunmetal',
      accentColor: '#c9c6c1',
    },
  },
  {
    id: 'tubereuse-obscure',
    name: 'Tubéreuse Obscure',
    subtitle: 'Night-Blooming Tuberose · Black Fig · Cacao Husk',
    family: 'Floral Rare',
    concentration: 'Extrait de Parfum',
    concentrationPct: 31,
    characters: ['Pour Femme', 'Nocturnal'],
    sillage: 'Intense Projection',
    price50Usd: 330,
    price100Usd: 470,
    accords: ['Carnal White Floral', 'Dark Fig', 'Bitter Cacao'],
    notes: {
      top: ['Black Mission Fig', 'Blood Mandarin', 'Pimento Berry'],
      heart: ['Indian Night Tuberose', 'Jasmine Grandiflorum', 'Nutmeg'],
      base: ['Roasted Cacao Husk', 'Peru Balsam', 'Suede Musk'],
    },
    year: 2025,
    macerationDays: 175,
    batchCode: 'AN-25-008',
    perfumerNote:
      'A nocturnal floral stripped of sweetness—creamy tuberose petals steeped in bitter roasted cacao and black fig.',
    image: '/assets/aistudio/image_2ee96095.png',
    visualSpec: {
      silhouette: 'arch',
      elixirColor: '#6d3048',
      capTone: 'gold',
      accentColor: '#d0cdd3',
    },
    isNewAcquisition: true,
  },
  {
    id: 'bergamote-sauvage',
    name: 'Bergamote Sauvage',
    subtitle: 'Green Bergamot · Crushed Basil · Silver Moss',
    family: 'Citrus & Fresh',
    concentration: 'Eau de Parfum',
    concentrationPct: 18,
    characters: ['Unisex', 'Pour Homme'],
    sillage: 'Moderate Aura',
    price50Usd: 220,
    price100Usd: 310,
    accords: ['Zesty Green', 'Herbal Crisp', 'Chypre Moss'],
    notes: {
      top: ['Unripe Calabrian Bergamot', 'Yuzu Zest', 'Crushed Sweet Basil'],
      heart: ['Verbena Leaf', 'Galbanum', 'Green Neroli'],
      base: ['Silver Tree Moss', 'White Cedar', 'Dry Vetiver'],
    },
    year: 2023,
    macerationDays: 85,
    batchCode: 'AN-23-071',
    perfumerNote:
      'First-harvest green bergamot pressed with stems and leaves, grounded in classic Parisian chypre moss.',
    image: '/assets/aistudio/image_624401e0.png',
    visualSpec: {
      silhouette: 'crystal',
      elixirColor: '#7d9254',
      capTone: 'gunmetal',
      accentColor: '#d0c5af',
    },
  },
  {
    id: 'tabac-royal',
    name: 'Tabac Royal',
    subtitle: 'Cured Virginia Leaf · Cognac Cask · Beeswax',
    family: 'Leather & Smoke',
    concentration: 'Pure Absolute Flacon',
    concentrationPct: 45,
    characters: ['Nocturnal', 'Pour Homme', 'Unisex'],
    sillage: 'Eternal Trail',
    price50Usd: 445,
    price100Usd: 610,
    accords: ['Cured Leaf', 'Aged Cognac', 'Warm Beeswax'],
    notes: {
      top: ['XO Cognac Accord', 'Dried Date', 'Cinnamon'],
      heart: ['Virginia Tobacco Absolute', 'Wild Beeswax', 'Immortelle'],
      base: ['Tonka Bean', 'Smoked Vanilla', 'Russian Leather'],
    },
    year: 2025,
    macerationDays: 290,
    batchCode: 'AN-25-002',
    perfumerNote:
      'Nine months in oak casks yields an opulent, syrupy tobacco absolute layered with dark honeycomb and aged spirits.',
    image: '/assets/aistudio/Ambre_Nocturne_2_fc59884c.jpg',
    visualSpec: {
      silhouette: 'octagonal',
      elixirColor: '#8d3b18',
      capTone: 'gold',
      accentColor: '#f2ca50',
    },
    isNewAcquisition: true,
  },
  {
    id: 'safran-miel',
    name: 'Safran & Miel',
    subtitle: 'Kashmir Saffron · Chestnut Honey · Guaiac Wood',
    family: 'Oriental & Amber',
    concentration: 'Extrait de Parfum',
    concentrationPct: 32,
    characters: ['Unisex'],
    sillage: 'Intense Projection',
    price50Usd: 305,
    price100Usd: 435,
    accords: ['Spiced Nectar', 'Smoked Honey', 'Golden Wood'],
    notes: {
      top: ['Kashmir Saffron', 'Bitter Orange', 'Cardamom'],
      heart: ['Corsican Chestnut Honey', 'Turkish Rose', 'Cumin'],
      base: ['Smoked Guaiac Wood', 'Amber Resin', 'Sandalwood'],
    },
    year: 2024,
    macerationDays: 165,
    batchCode: 'AN-24-067',
    perfumerNote:
      'Dry, metallic crimson saffron threads steeped in dark bitter chestnut honey and smoky Paraguayan guaiac.',
    image: '/assets/aistudio/image_28d77b69.png',
    visualSpec: {
      silhouette: 'arch',
      elixirColor: '#b36b22',
      capTone: 'gold',
      accentColor: '#e9c349',
    },
  },
  {
    id: 'jasmin-minuit',
    name: 'Jasmin Minuit',
    subtitle: 'Grasse Sambac Jasmine · Tea Leaf · Cashmere Wood',
    family: 'Floral Rare',
    concentration: 'Eau de Parfum',
    concentrationPct: 22,
    characters: ['Pour Femme', 'Nocturnal'],
    sillage: 'Moderate Aura',
    price50Usd: 275,
    price100Usd: 390,
    accords: ['Luminous Jasmine', 'Smoked Tea', 'Cashmere'],
    notes: {
      top: ['Oolong Tea Leaf', 'White Peach Skin', 'Bergamot'],
      heart: ['Grasse Jasmine Sambac', 'Osmanthus', 'Orange Blossom'],
      base: ['Cashmere Wood', 'White Amber', 'Clean Musk'],
    },
    year: 2024,
    macerationDays: 130,
    batchCode: 'AN-24-049',
    perfumerNote:
      'Hand-picked midnight jasmine from Grasse infused into dark roasted oolong tea and pale cashmere woods.',
    image: '/assets/aistudio/image_d9477009.png',
    visualSpec: {
      silhouette: 'apothecary',
      elixirColor: '#a3895d',
      capTone: 'gold',
      accentColor: '#ffe088',
    },
  },
  {
    id: 'pamplemousse-noir',
    name: 'Pamplemousse Noir',
    subtitle: 'Ruby Grapefruit · Pink Peppercorn · Vetiver Root',
    family: 'Citrus & Fresh',
    concentration: 'Eau de Parfum',
    concentrationPct: 19,
    characters: ['Unisex'],
    sillage: 'Moderate Aura',
    price50Usd: 240,
    price100Usd: 340,
    accords: ['Bitter Citrus', 'Effervescent Spice', 'Mineral Wood'],
    notes: {
      top: ['Corsican Ruby Grapefruit', 'Rhubarb Stalk', 'Pink Pepper'],
      heart: ['Blackcurrant Bud', 'Geranium Bourbon', 'Cardamom'],
      base: ['Java Vetiver', 'Ambroxan', 'White Cedar'],
    },
    year: 2024,
    macerationDays: 95,
    batchCode: 'AN-24-077',
    perfumerNote:
      'Tart, pithy dark grapefruit cut with sparkling pink peppercorn and grounded by smoky Java vetiver.',
    image: '/assets/aistudio/image_9fdc0cdf.png',
    visualSpec: {
      silhouette: 'monolith',
      elixirColor: '#8c4c47',
      capTone: 'obsidian',
      accentColor: '#d0c5af',
    },
  },
  {
    id: 'fumee-de-russie',
    name: 'Fumée de Russie',
    subtitle: 'Birch Tar · Cade Juniper · Castoreum Accord',
    family: 'Leather & Smoke',
    concentration: 'Extrait de Parfum',
    concentrationPct: 35,
    characters: ['Pour Homme', 'Nocturnal'],
    sillage: 'Eternal Trail',
    price50Usd: 350,
    price100Usd: 495,
    accords: ['Imperial Leather', 'Woodsmoke', 'Resinous Tar'],
    notes: {
      top: ['Cade Oil', 'Black Tea Smoke', 'Coriander'],
      heart: ['Rectified Birch Tar', 'Styrax', 'Cypress'],
      base: ['Botanical Castoreum', 'Aged Labdanum', 'Oak Bark'],
    },
    year: 2023,
    macerationDays: 250,
    batchCode: 'AN-23-095',
    perfumerNote:
      'Inspired by 19th-century equestrian boots cured with birch bark oil, juniper smoke, and warm styrax resin.',
    image: '/assets/aistudio/image_af4a6adf.png',
    visualSpec: {
      silhouette: 'apothecary',
      elixirColor: '#4e3528',
      capTone: 'obsidian',
      accentColor: '#d4af37',
    },
  },
];

export interface JournalArticle {
  issue: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  featuredId: string;
}

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    issue: 'No. XIV · Maceration Notes',
    title: 'Why Smoked French Oak Transforms Agarwood',
    date: 'Autumn 2026',
    readTime: '4 min read',
    excerpt:
      'Inside our Place Vendôme cellar, high-concentration extraits rest 240 days in lightly charred oak staves so volatile top spices fuse into velvety dark resin.',
    featuredId: 'oud-celeste',
  },
  {
    issue: 'No. XIII · Raw Harvest',
    title: 'Atlantic Ambergris & Volcanic Mineral Accords',
    date: 'Autumn 2026',
    readTime: '5 min read',
    excerpt:
      'Exploring how sun-cured coastal ambergris softens cold Tuscan iris pallida and birch tar smoke without sweetness.',
    featuredId: 'cuir-mineral',
  },
  {
    issue: 'No. XII · Alchemy',
    title: 'Gold Leaf & Labdanum: Composing Ambre Nocturne',
    date: 'Summer 2026',
    readTime: '3 min read',
    excerpt:
      'How wild Andalusian rockrose tears harvested at high noon create radiant amber warmth that lingers past midnight.',
    featuredId: 'ambre-nocturne',
  },
];

export interface ClientReview {
  id: string;
  authorName: string;
  fragranceId: string;
  rating: number;
  comment: string;
  date: string;
}

export const EUR_RATE = 0.92;

export function formatPrice(usdAmount: number, currency: Currency): string {
  const val = currency === 'EUR' ? Math.round(usdAmount * EUR_RATE) : usdAmount;
  return currency === 'EUR' ? `€${val.toLocaleString()}` : `$${val.toLocaleString()}`;
}
