import {
  CharacterType,
  ConcentrationType,
  Currency,
  OlfactoryFamily,
  PageRoute,
  SillageLevel,
} from '../data/fragrances';

export type ConciergeAction =
  | {
      type: 'search_fragrances';
      query?: string;
      family?: OlfactoryFamily;
      concentration?: ConcentrationType;
      character?: CharacterType;
      sillage?: SillageLevel;
      maxPriceUsd?: number;
      newOnly?: boolean;
      applyToCatalog?: boolean;
      presetIds?: string[];
    }
  | {
      type: 'open_fragrance_details';
      fragranceId: string;
      openModal?: boolean;
    }
  | {
      type: 'add_to_bag';
      fragranceId: string;
      sizeMl?: 50 | 100;
      quantity?: number;
      engraving?: string;
    }
  | {
      type: 'remove_from_bag';
      fragranceId?: string;
      sizeMl?: 50 | 100;
      itemKey?: string;
    }
  | {
      type: 'update_bag_quantity';
      fragranceId?: string;
      sizeMl?: 50 | 100;
      itemKey?: string;
      quantity?: number;
      delta?: number;
    }
  | {
      type: 'request_clear_bag';
    }
  | {
      type: 'toggle_wishlist';
      fragranceId: string;
      action?: 'add' | 'remove' | 'toggle';
    }
  | {
      type: 'show_cart';
      openDrawer?: boolean;
    }
  | {
      type: 'show_wishlist';
      openDrawer?: boolean;
    }
  | {
      type: 'navigate_page';
      route: PageRoute;
    }
  | {
      type: 'open_discovery_builder';
    }
  | {
      type: 'open_consultation';
    }
  | {
      type: 'open_account';
    }
  | {
      type: 'set_currency';
      currency: Currency;
    };

export interface ConciergeStateSnapshot {
  currency: Currency;
  currentRoute: PageRoute;
  wishlistIds: string[];
  bagItems: {
    key: string;
    type: 'fragrance' | 'discovery-trio';
    fragranceId?: string;
    name: string;
    sizeMl?: 50 | 100;
    unitPriceUsd: number;
    quantity: number;
    engraving?: string;
    discoverySelection?: string[];
  }[];
  bagSubtotalUsd: number;
}

export interface ChatMessageCardData {
  productIds?: string[];
  showLiveCart?: boolean;
  showLiveWishlist?: boolean;
  confirmClearBag?: boolean;
  clearBagHandled?: 'confirmed' | 'cancelled';
  navigationRoute?: PageRoute;
}

export interface ConciergeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  card?: ChatMessageCardData;
  error?: boolean;
}
