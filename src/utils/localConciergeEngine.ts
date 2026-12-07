import {
  CONCENTRATIONS,
  CharacterType,
  ConcentrationType,
  FRAGRANCES,
  Fragrance,
  OLFACTORY_FAMILIES,
  OlfactoryFamily,
  PageRoute,
  formatPrice,
} from '../data/fragrances';
import type { ConciergeAction, ConciergeStateSnapshot } from '../types/concierge';

export interface LocalConciergeResult {
  text: string;
  actions: ConciergeAction[];
}

function normalizeStr(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’&]/g, ' ')
    .replace(/[^a-z0-9$\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const BEST_SELLER_IDS = ['oud-celeste', 'aurum-oudh', 'ambre-nocturne', 'rose-imperiale'];

const INDEXED_FRAGRANCES = FRAGRANCES.map((frag) => {
  const normName = normalizeStr(frag.name);
  const tokens = normName.split(' ').filter((w) => w.length >= 3);
  const haystack = normalizeStr(
    [
      frag.id.replace(/-/g, ' '),
      frag.name,
      frag.subtitle,
      frag.family,
      frag.concentration,
      frag.sillage,
      frag.perfumerNote,
      ...frag.characters,
      ...frag.accords,
      ...frag.notes.top,
      ...frag.notes.heart,
      ...frag.notes.base,
    ].join(' ')
  );
  return { frag, normName, tokens, haystack };
});

function findMentionedFragrances(normQuery: string): Fragrance[] {
  // 1. Exact full name substring match (longest names first)
  const exactMatches = [...INDEXED_FRAGRANCES]
    .sort((a, b) => b.normName.length - a.normName.length)
    .filter((entry) => normQuery.includes(entry.normName))
    .map((e) => e.frag);

  if (exactMatches.length > 0) return exactMatches;

  // 2. Distinctive partial name token match (e.g. "celeste", "tresor", "velours", "fumee", "neroli", "pamplemousse")
  const words = normQuery.split(' ').filter((w) => w.length >= 4);
  if (words.length === 0) return [];

  const scored: { frag: Fragrance; score: number }[] = [];
  for (const entry of INDEXED_FRAGRANCES) {
    let score = 0;
    for (const w of words) {
      if (entry.tokens.includes(w)) {
        score += 3;
      } else if (entry.tokens.some((t) => t.startsWith(w) || w.startsWith(t))) {
        score += 2;
      }
    }
    if (score > 0) scored.push({ frag: entry.frag, score });
  }

  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 0 && scored[0].score >= 3) {
    const topScore = scored[0].score;
    return scored.filter((s) => s.score >= topScore).map((s) => s.frag);
  }
  return [];
}

function extractSizeMl(normQuery: string): 50 | 100 | undefined {
  if (/\b100\s*ml\b|\b100ml\b|\blarge\b|\bbig\b/.test(normQuery)) return 100;
  if (/\b50\s*ml\b|\b50ml\b|\bsmall\b|\bstandard\b/.test(normQuery)) return 50;
  return undefined;
}

function extractQuantity(normQuery: string): number | undefined {
  const explicitQtyMatch = normQuery.match(
    /(?:quantity|qty|to|add|buy|make it|set to|barha|kar do)\s*(?:to\s*)?(\d{1,2})\b/
  );
  if (explicitQtyMatch) {
    const n = Number(explicitQtyMatch[1]);
    if (n !== 50 && n !== 100 && n >= 0 && n <= 20) return n;
  }
  const leadingNum = normQuery.match(/\b([1-9]|1\d)\s*(?:bottles?|flacons?|pcs?|pieces?|items?|x)\b/);
  if (leadingNum) return Number(leadingNum[1]);

  if (/\b(?:two|do)\s+(?:bottles?|flacons?|pcs?)\b/.test(normQuery)) return 2;
  if (/\b(?:three|teen)\s+(?:bottles?|flacons?|pcs?)\b/.test(normQuery)) return 3;
  return undefined;
}

function extractMaxPriceUsd(normQuery: string): number | undefined {
  const m = normQuery.match(
    /(?:under|below|less than|max|maximum|upto|up to|within|se kam|ke andar)\s*\$?\s*(\d{2,4})\b/
  );
  if (m) return Number(m[1]);
  const reverse = normQuery.match(/\$?\s*(\d{2,4})\s*(?:or less|se kam|below|under)\b/);
  if (reverse) return Number(reverse[1]);
  return undefined;
}

function hasAny(norm: string, patterns: (string | RegExp)[]): boolean {
  return patterns.some((p) => (typeof p === 'string' ? norm.includes(p) : p.test(norm)));
}

export function processLocalConciergeMessage(
  rawInput: string,
  state: ConciergeStateSnapshot
): LocalConciergeResult {
  const norm = normalizeStr(rawInput);
  if (!norm) {
    return {
      text: 'How may I assist you with AURA NOIR today? Ask about our fragrances, prices, categories, shipping, or your shopping bag.',
      actions: [],
    };
  }

  const mentionedFragrances = findMentionedFragrances(norm);
  const requestedSize = extractSizeMl(norm);
  const requestedQty = extractQuantity(norm);
  const maxPriceUsd = extractMaxPriceUsd(norm);

  // 1. Currency switch
  if (
    hasAny(norm, [/\beur\b/, /\beuro\b/, /\beuros\b/]) &&
    hasAny(norm, ['switch', 'change', 'convert', 'show in', 'currency', 'use ', 'set '])
  ) {
    return {
      text: 'Switched website display currency to **EUR (€)**.',
      actions: [{ type: 'set_currency', currency: 'EUR' }],
    };
  }
  if (
    hasAny(norm, [/\busd\b/, /\bdollar\b/, /\bdollars\b/]) &&
    hasAny(norm, ['switch', 'change', 'convert', 'show in', 'currency', 'use ', 'set '])
  ) {
    return {
      text: 'Switched website display currency to **USD ($)**.',
      actions: [{ type: 'set_currency', currency: 'USD' }],
    };
  }

  // 2. Clear Entire Cart (Always requires confirmation!)
  if (
    hasAny(norm, [
      'clear cart',
      'clear bag',
      'clear my cart',
      'clear my bag',
      'empty cart',
      'empty bag',
      'empty my bag',
      'empty my cart',
      'remove all from cart',
      'remove all from bag',
      'cart khali',
      'bag khali',
      'sab hatao',
    ])
  ) {
    if (state.bagItems.length === 0) {
      return {
        text: 'Your shopping bag is already empty.',
        actions: [{ type: 'show_cart', openDrawer: false }],
      };
    }
    return {
      text: 'Please confirm if you would like to remove all items from your shopping bag.',
      actions: [{ type: 'request_clear_bag' }],
    };
  }

  // 3. Wishlist Management
  const isWishlistIntent = hasAny(norm, ['wishlist', 'saved', 'favorite', 'favourite', 'pasandida']);
  if (isWishlistIntent) {
    if (hasAny(norm, ['remove', 'delete', 'hatao', 'nikal']) && mentionedFragrances.length > 0) {
      const target = mentionedFragrances[0];
      return {
        text: `Updated your wishlist for **${target.name}**.`,
        actions: [
          { type: 'toggle_wishlist', fragranceId: target.id, action: 'remove' },
          { type: 'show_wishlist', openDrawer: false },
        ],
      };
    }
    if (
      hasAny(norm, ['add', 'save', 'daal', 'shamil', 'rakh']) &&
      mentionedFragrances.length > 0
    ) {
      const target = mentionedFragrances[0];
      return {
        text: `Saved **${target.name}** to your wishlist.`,
        actions: [
          { type: 'toggle_wishlist', fragranceId: target.id, action: 'add' },
          { type: 'show_wishlist', openDrawer: false },
        ],
      };
    }
    return {
      text:
        state.wishlistIds.length === 0
          ? 'Your wishlist is currently empty. Tap the heart icon on any fragrance to save it here.'
          : `You have **${state.wishlistIds.length} saved fragrance${state.wishlistIds.length === 1 ? '' : 's'}** in your wishlist:`,
      actions: [
        {
          type: 'show_wishlist',
          openDrawer: hasAny(norm, ['open wishlist drawer', 'open drawer']),
        },
      ],
    };
  }

  // 4. Add to Cart / Bag
  const isAddIntent = hasAny(norm, [
    'add to cart',
    'add to bag',
    'cart mein',
    'bag mein',
    'daal do',
    'shamil',
    /\badd\b/,
    /\bbuy\b/,
    'order this',
    'le lo',
  ]);
  const isCartTerm = hasAny(norm, ['cart', 'bag', 'trolley', 'basket']);

  if (isAddIntent && !hasAny(norm, ['remove', 'delete', 'hatao', 'nikal'])) {
    if (hasAny(norm, ['discovery', 'trio', 'gift set'])) {
      return {
        text: 'Opening the **Bespoke 3 × 5 ML Discovery Trio** builder ($65 USD, complimentary on orders over $200).',
        actions: [{ type: 'open_discovery_builder' }],
      };
    }
    if (mentionedFragrances.length > 0) {
      const target = mentionedFragrances[0];
      const sizeMl = requestedSize ?? 50;
      const qty = requestedQty && requestedQty > 0 ? requestedQty : 1;
      const unitUsd = sizeMl === 50 ? target.price50Usd : target.price100Usd;
      return {
        text: `Added **${qty} × ${target.name}** (${sizeMl} ML, ${formatPrice(unitUsd, state.currency)} each) to your shopping bag. Here is your live bag summary:`,
        actions: [
          { type: 'add_to_bag', fragranceId: target.id, sizeMl, quantity: qty },
          { type: 'show_cart', openDrawer: false },
        ],
      };
    }
    if (isCartTerm) {
      return {
        text: 'Which fragrance would you like to add to your bag? You can say, for example: *"Add Oud Céleste 50ml to cart"*.',
        actions: [
          {
            type: 'search_fragrances',
            query: undefined,
            newOnly: false,
          },
        ],
      };
    }
  }

  // 5. Remove from Cart / Bag
  if (
    hasAny(norm, ['remove', 'delete', 'hatao', 'nikal', 'nikal do']) &&
    (isCartTerm || mentionedFragrances.length > 0 || state.bagItems.length > 0)
  ) {
    if (mentionedFragrances.length > 0) {
      const target = mentionedFragrances[0];
      const inBag = state.bagItems.find(
        (item) =>
          item.fragranceId === target.id && (!requestedSize || item.sizeMl === requestedSize)
      );
      if (inBag) {
        return {
          text: `Removed **${target.name}** from your shopping bag.`,
          actions: [
            {
              type: 'remove_from_bag',
              fragranceId: target.id,
              sizeMl: requestedSize,
              itemKey: inBag.key,
            },
            { type: 'show_cart', openDrawer: false },
          ],
        };
      }
      return {
        text: `**${target.name}** is not currently in your shopping bag.`,
        actions: [{ type: 'show_cart', openDrawer: false }],
      };
    }
    if (state.bagItems.length === 1) {
      const onlyItem = state.bagItems[0];
      return {
        text: `Removed **${onlyItem.name}** from your shopping bag.`,
        actions: [
          { type: 'remove_from_bag', itemKey: onlyItem.key },
          { type: 'show_cart', openDrawer: false },
        ],
      };
    }
    if (state.bagItems.length > 1) {
      return {
        text: 'You have multiple items in your bag. Tap the trash icon on any item below or name the fragrance you want to remove:',
        actions: [{ type: 'show_cart', openDrawer: false }],
      };
    }
    return {
      text: 'Your shopping bag is already empty.',
      actions: [{ type: 'show_cart', openDrawer: false }],
    };
  }

  // 6. Update Quantity in Cart / Bag
  const isQtyIntent = hasAny(norm, [
    'increase',
    'decrease',
    'quantity',
    'qty',
    'make it',
    'set to',
    'barhao',
    'zyada',
    'kam karo',
    'plus',
    'minus',
  ]);
  if (isQtyIntent && (state.bagItems.length > 0 || isCartTerm)) {
    if (state.bagItems.length === 0) {
      return {
        text: 'Your shopping bag is currently empty. Add a fragrance first to adjust its quantity.',
        actions: [{ type: 'show_cart', openDrawer: false }],
      };
    }
    const targetItem =
      (mentionedFragrances.length > 0
        ? state.bagItems.find(
            (i) =>
              i.fragranceId === mentionedFragrances[0].id &&
              (!requestedSize || i.sizeMl === requestedSize)
          )
        : undefined) ?? state.bagItems[0];

    let qty = requestedQty;
    let delta: number | undefined;
    if (qty === undefined) {
      if (hasAny(norm, ['increase', 'plus', 'barhao', 'zyada', 'add 1', 'ek aur'])) {
        delta = 1;
      } else if (hasAny(norm, ['decrease', 'minus', 'kam', 'reduce'])) {
        delta = -1;
      }
    }

    if (qty !== undefined || delta !== undefined) {
      return {
        text:
          qty !== undefined
            ? `Updated **${targetItem.name}** quantity to **${qty}**.`
            : `Updated **${targetItem.name}** quantity.`,
        actions: [
          {
            type: 'update_bag_quantity',
            itemKey: targetItem.key,
            quantity: qty,
            delta,
          },
          { type: 'show_cart', openDrawer: false },
        ],
      };
    }
  }

  // 7. Show Cart / Complete Cart Details / Subtotal / Total
  if (
    isCartTerm ||
    hasAny(norm, [
      'subtotal',
      'total price',
      'kitna total',
      'bill',
      'checkout',
      'whats in my bag',
      'what is in my',
    ])
  ) {
    const openDrawer = hasAny(norm, ['open bag', 'open cart', 'checkout', 'proceed']);
    const totalCount = state.bagItems.reduce((sum, item) => sum + item.quantity, 0);
    return {
      text:
        totalCount === 0
          ? 'Your shopping bag is currently empty.'
          : `You have **${totalCount} item${totalCount === 1 ? '' : 's'}** in your bag with a total of **${formatPrice(state.bagSubtotalUsd, state.currency)}** (Worldwide Express Courier is complimentary):`,
      actions: [{ type: 'show_cart', openDrawer }],
    };
  }

  // 8. Gift Sets & Discovery Trio
  if (hasAny(norm, ['gift', 'discovery', 'trio', 'sample', 'tohfa'])) {
    return {
      text: 'Our **Bespoke 3 × 5 ML Discovery Trio** lets you choose any three extraits for **$65 USD** (or **complimentary** with orders over **$200 USD**), redeemable toward a full-size bottle. Would you like to curate yours now?',
      actions: [{ type: 'open_discovery_builder' }],
    };
  }

  // 9. Explicit Page Navigation & Modals
  if (hasAny(norm, ['consultation', 'consult', 'appointment', 'bespoke session'])) {
    return {
      text: 'Opened our **Private Olfactory Consultation** booking form.',
      actions: [{ type: 'open_consultation' }],
    };
  }
  if (hasAny(norm, ['track order', 'my order', 'orders', 'account', 'login', 'register', 'vault'])) {
    return {
      text: 'Opened your **Client Vault & Order Tracking** modal.',
      actions: [{ type: 'open_account' }],
    };
  }

  const navVerb = hasAny(norm, [
    'go to',
    'open ',
    'navigate',
    'take me',
    'visit',
    'show me the',
    'kholo',
    'le chalo',
  ]);
  if (navVerb) {
    let route: PageRoute | null = null;
    if (hasAny(norm, ['shop', 'catalog', 'all fragrances', 'fragrances page', 'perfumes page'])) {
      route = 'fragrances';
    } else if (hasAny(norm, ['collection', 'collections', 'houses', 'five houses'])) {
      route = 'collections';
    } else if (hasAny(norm, ['about', 'art of olfaction', 'story'])) {
      route = 'the-art-of-olfaction';
    } else if (hasAny(norm, ['blog', 'journal', 'articles', 'article'])) {
      route = 'journal';
    } else if (hasAny(norm, ['boutique', 'boutiques', 'salon', 'salons', 'stores'])) {
      route = 'boutiques';
    } else if (hasAny(norm, ['contact', 'support page', 'concierge page'])) {
      route = 'contact';
    } else if (hasAny(norm, ['home', 'main page'])) {
      route = 'home';
    }
    if (route) {
      return {
        text: `Navigated to the requested page.`,
        actions: [{ type: 'navigate_page', route }],
      };
    }
  }

  // 10. Specific Fragrance Inquiry (Details, Price, Notes, Availability)
  if (mentionedFragrances.length > 0) {
    const frag = mentionedFragrances[0];
    const openModal = hasAny(norm, ['open details', 'open product', 'full details', 'show modal']);
    const topNotes = frag.notes.top.join(', ');
    const heartNotes = frag.notes.heart.join(', ');
    const baseNotes = frag.notes.base.join(', ');
    return {
      text: `**${frag.name}** (${frag.concentration} · ${frag.concentrationPct}%) — **In Stock** and handcrafted in Paris (${frag.macerationDays} days maceration).\n**Prices:** 50 ML **${formatPrice(frag.price50Usd, state.currency)}** | 100 ML **${formatPrice(frag.price100Usd, state.currency)}**\n**Notes:** Top (${topNotes}) · Heart (${heartNotes}) · Base (${baseNotes})\n${frag.perfumerNote}`,
      actions: [{ type: 'open_fragrance_details', fragranceId: frag.id, openModal }],
    };
  }

  // 11. Policy / FAQ / Website Info Questions (English & Roman Urdu)
  if (hasAny(norm, ['shipping', 'delivery', 'courier', 'dispatch', 'free shipping', 'kab aayega', 'kitne din'])) {
    return {
      text: `**Shipping Information:** Worldwide Express Courier is **Complimentary** on all orders, with free worldwide shipping highlighted over ${formatPrice(200, state.currency)}. Orders ship insured directly from our Paris vault with a Certificate of Authenticity and batch seal.`,
      actions: [],
    };
  }

  if (hasAny(norm, ['payment', 'pay', 'card', 'visa', 'mastercard', 'cash on delivery', 'cod', 'kaise pay'])) {
    return {
      text: '**Payment Methods:** We provide 100% protected encrypted checkout inside the Acquisition Bag drawer, supporting major credit/debit cards and express client checkout.',
      actions: [],
    };
  }

  if (hasAny(norm, ['return', 'refund', 'exchange', 'policy', 'wapsi', 'guarantee'])) {
    return {
      text: '**Return & Refund Policy:** Unopened, sealed flacons in original packaging with their Certificate of Authenticity may be returned or exchanged within 14 days via our Paris Concierge. Any transit damage is replaced immediately at no charge.',
      actions: [],
    };
  }

  if (hasAny(norm, ['contact', 'support', 'email', 'phone', 'helpdesk', 'boutique', 'salon', 'location', 'address'])) {
    return {
      text: '**Boutiques & 24/7 Concierge:** Visit our salons in **Paris** (18 Place Vendôme), **London** (Mount Street), **New York** (SoHo), or **Tokyo** (Minami-Aoyama). Contact 24/7 Client Support anytime via our Contact or Boutiques pages.',
      actions: [],
    };
  }

  if (hasAny(norm, ['categories', 'all categories', 'families', 'olfactory', 'kitni categories', 'types of perfume'])) {
    return {
      text: `**Olfactory Families:** ${OLFACTORY_FAMILIES.join(' · ')}\n**Concentrations:** ${CONCENTRATIONS.map((c) => `${c.label} (${c.pctRange})`).join(' · ')}\nAsk for any family or scent note (e.g., *Oud*, *Amber*, *Rose*, *Citrus*, *Leather*) to see matching flacons.`,
      actions: [],
    };
  }

  if (
    hasAny(norm, [
      'about aura noir',
      'about website',
      'what is aura noir',
      'tell me about',
      'website info',
      'ye website',
      'brand',
      'maceration',
      'authentic',
      'original',
    ]) &&
    !hasAny(norm, ['perfumes', 'scents', 'fragrances'])
  ) {
    return {
      text: '**AURA NOIR — Haute Parfumerie · Paris:** We craft small-batch architectural fragrances (18–45% Extrait & Pure Absolute concentrations) from single-harvest botanicals aged up to 290 days in smoked French oak vessels. Every bottle includes complimentary brass plaque engraving.',
      actions: [],
    };
  }

  // 12. Product Catalog Search & Filtering (Family, Character, Concentration, Budget, Best Sellers, Notes)
  let family: OlfactoryFamily | undefined;
  if (hasAny(norm, ['woody', 'wood', 'agarwood', 'cedar', 'vetiver', 'sandalwood'])) family = 'Woody';
  else if (hasAny(norm, ['oriental', 'amber', 'arabic', 'arabian', 'labdanum', 'benzoin', 'incense', 'frankincense']))
    family = 'Oriental & Amber';
  else if (hasAny(norm, ['floral', 'rose', 'jasmine', 'iris', 'tuberose', 'gulab', 'phool']))
    family = 'Floral Rare';
  else if (hasAny(norm, ['citrus', 'fresh', 'bergamot', 'grapefruit', 'neroli', 'summer', 'day']))
    family = 'Citrus & Fresh';
  else if (hasAny(norm, ['leather', 'smoke', 'smoky', 'birch', 'tobacco']))
    family = 'Leather & Smoke';

  let character: CharacterType | undefined;
  if (hasAny(norm, [/\bmen\b/, /\bmens\b/, 'pour homme', /\bmale\b/, 'for him', 'mardon', 'larkon', 'ladkon']))
    character = 'Pour Homme';
  else if (hasAny(norm, ['women', 'womens', 'pour femme', 'female', 'for her', 'ladies', 'khawateen', 'larkiyon', 'ladkiyon']))
    character = 'Pour Femme';
  else if (hasAny(norm, ['unisex', 'both', 'shared'])) character = 'Unisex';
  else if (hasAny(norm, ['nocturnal', 'night', 'evening', 'party', 'raat'])) character = 'Nocturnal';

  let concentration: ConcentrationType | undefined;
  if (hasAny(norm, ['pure absolute', 'absolute', '45%', 'luxury']))
    concentration = 'Pure Absolute Flacon';
  else if (hasAny(norm, ['extrait', '30%', '35%'])) concentration = 'Extrait de Parfum';
  else if (hasAny(norm, ['eau de parfum', 'edp'])) concentration = 'Eau de Parfum';

  const newOnly = hasAny(norm, ['new acquisition', 'new acquisitions', 'latest', 'new arrivals', 'naya', 'nayi']);
  const bestSellersOnly = hasAny(norm, ['best seller', 'best sellers', 'popular', 'bestseller', 'featured', 'top perfumes']);

  // Note / keyword extraction
  const noteKeywords = [
    'oud',
    'saffron',
    'rose',
    'amber',
    'vanilla',
    'cherry',
    'birch',
    'iris',
    'bergamot',
    'neroli',
    'jasmine',
    'tuberose',
    'sandalwood',
    'cedar',
    'vetiver',
    'honey',
    'tobacco',
    'grapefruit',
    'cinnamon',
    'cardamom',
    'tonka',
    'incense',
  ];
  const matchedNote = noteKeywords.find((k) => norm.includes(k));

  const isCatalogQuery =
    Boolean(family) ||
    Boolean(character) ||
    Boolean(concentration) ||
    Boolean(matchedNote) ||
    typeof maxPriceUsd === 'number' ||
    newOnly ||
    bestSellersOnly ||
    hasAny(norm, [
      'show all',
      'all products',
      'all perfumes',
      'all fragrances',
      'available',
      'in stock',
      'cheapest',
      'affordable',
      'budget',
      'price',
      'prices',
      'recommend',
      'suggest',
      'find',
      'search',
      'perfumes',
      'fragrances',
      'scents',
      'kaun se',
      'dikhao',
      'batao',
    ]);

  if (isCatalogQuery) {
    // Handle Best Sellers explicitly
    if (bestSellersOnly && !family && !character && !concentration && !matchedNote && !maxPriceUsd) {
      const bestMatches = BEST_SELLER_IDS.map((id) => FRAGRANCES.find((f) => f.id === id)).filter(
        (f): f is Fragrance => Boolean(f)
      );
      return {
        text: `Here are our **${bestMatches.length} Best-Selling Paris Extraits** (all currently in stock):`,
        actions: [
          {
            type: 'search_fragrances',
            presetIds: bestMatches.map((b) => b.id),
            applyToCatalog: hasAny(norm, ['shop page', 'on page', 'view all in shop']),
          },
        ],
      };
    }

    // Check cheapest / budget question
    if (hasAny(norm, ['cheapest', 'lowest price', 'affordable', 'sabse sasta', 'starting price'])) {
      const sorted = [...FRAGRANCES].sort((a, b) => a.price50Usd - b.price50Usd).slice(0, 4);
      const minPrice = formatPrice(sorted[0].price50Usd, state.currency);
      return {
        text: `Our full 50 ML flacons start at **${minPrice}** (${sorted[0].name}), and our **Bespoke 3 × 5 ML Discovery Trio** is **${formatPrice(65, state.currency)}**. Here are our most accessible creations:`,
        actions: [{ type: 'search_fragrances', maxPriceUsd: 265 }],
      };
    }

    // Filter real FRAGRANCES
    const filtered = INDEXED_FRAGRANCES.filter((entry) => {
      const f = entry.frag;
      if (family && f.family !== family) return false;
      if (character && !f.characters.includes(character)) return false;
      if (concentration && f.concentration !== concentration) return false;
      if (newOnly && !f.isNewAcquisition) return false;
      if (typeof maxPriceUsd === 'number' && f.price50Usd > maxPriceUsd) return false;
      if (matchedNote && !family && !entry.haystack.includes(matchedNote)) return false;
      return true;
    }).map((e) => e.frag);

    if (filtered.length === 0 && typeof maxPriceUsd === 'number') {
      const lowest = [...FRAGRANCES].sort((a, b) => a.price50Usd - b.price50Usd)[0];
      return {
        text: `We don't have full-size flacons under **${formatPrice(maxPriceUsd, state.currency)}**—our Haute Parfumerie collection starts at **${formatPrice(65, state.currency)}** for a **Bespoke 3 × 5 ML Discovery Trio** and **${formatPrice(lowest.price50Usd, state.currency)}** for a 50 ML bottle. Here are our lowest-priced 50 ML flacons:`,
        actions: [{ type: 'search_fragrances', maxPriceUsd: 265 }],
      };
    }

    if (filtered.length > 0) {
      const filterDesc = [
        newOnly ? 'New Acquisition' : '',
        concentration ?? '',
        family ?? '',
        character ?? '',
        matchedNote ? `with ${matchedNote}` : '',
        typeof maxPriceUsd === 'number' ? `under ${formatPrice(maxPriceUsd, state.currency)}` : '',
      ]
        .filter(Boolean)
        .join(' · ');

      const countText =
        filtered.length > 6
          ? `Found **${filtered.length} matching AURA NOIR fragrances**${filterDesc ? ` (${filterDesc})` : ''} — all in stock. Showing the top 6:`
          : `Found **${filtered.length} matching AURA NOIR fragrance${filtered.length === 1 ? '' : 's'}**${filterDesc ? ` (${filterDesc})` : ''} — all in stock:`;

      return {
        text: countText,
        actions: [
          {
            type: 'search_fragrances',
            query: !family && matchedNote ? matchedNote : undefined,
            family,
            concentration,
            character,
            maxPriceUsd,
            newOnly: newOnly || undefined,
            applyToCatalog: hasAny(norm, ['on shop', 'in shop', 'filter shop', 'open shop']),
          },
        ],
      };
    }
  }

  // 13. Greetings & Conversational Politeness (English & Roman Urdu)
  if (
    hasAny(norm, [
      /^(hi|hello|hey|salam|assalam|aoa|hola|bonjour)\b/,
      'good morning',
      'good afternoon',
      'good evening',
      'how are you',
      'kya haal',
      'kaise ho',
      'who are you',
      'what can you do',
      'madad',
      /\bhelp\b/,
    ])
  ) {
    return {
      text: 'Bonjour! I am your **AURA NOIR Shopping Assistant** (100% instant, no API key needed). I can help you search fragrances by scent note or price, open product details, manage your shopping bag & wishlist, explain shipping or policies, and navigate the website.',
      actions: [],
    };
  }

  if (hasAny(norm, [/\bthank/, 'shukriya', 'jazak', 'awesome', 'great', 'nice', 'perfect', 'bye'])) {
    return {
      text: 'You are most welcome. Let me know whenever you would like to explore fragrances, check your bag, or navigate the maison.',
      actions: [],
    };
  }

  // 14. Honest Unrecognized Question Fallback (Never fabricate facts!)
  return {
    text: "I'm sorry, I don't have enough information to answer that question. Please try asking about our products or website.",
    actions: [],
  };
}
