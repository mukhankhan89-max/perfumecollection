import React, { useState } from 'react';
import { Instagram, Globe, Sparkles, BookOpen, Lock } from 'lucide-react';
import { PageRoute } from '../data/fragrances';
import { DEFAULT_SITE_CONTENT, type ContactContent } from '../data/siteContent';

interface FooterProps {
  isHome?: boolean;
  onNavigate: (route: PageRoute) => void;
  onFilterConcentration: (concentration: string) => void;
  onOpenDiscoveryBuilder: () => void;
  onOpenAccount: () => void;
  onOpenAdmin?: () => void;
  contact?: ContactContent;
  subscribedEmail?: string | null;
  onSubscribeNewsletter?: (email: string) => void;
  onSocialNotify?: (channel: string) => void;
}

export const Footer = React.memo(function Footer({
  isHome = false,
  onNavigate,
  onFilterConcentration,
  onOpenDiscoveryBuilder,
  onOpenAccount,
  onOpenAdmin,
  contact,
  subscribedEmail,
  onSubscribeNewsletter,
  onSocialNotify,
}: FooterProps) {
  const contactInfo = contact ?? DEFAULT_SITE_CONTENT.contact;
  const [email, setEmail] = useState('');
  const [localSubscribed, setLocalSubscribed] = useState(false);
  const [emailError, setEmailError] = useState('');

  const isSubscribed = Boolean(subscribedEmail) || localSubscribed;

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
      setEmailError('Please enter a valid correspondence email address.');
      return;
    }
    setEmailError('');
    setLocalSubscribed(true);
    onSubscribeNewsletter?.(trimmed);
    setEmail('');
  };

  const goToRoute = (route: PageRoute) => {
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isHome) {
    return (
      <footer className="w-full bg-[#060504] text-[#c9bea9] pt-16 pb-10 border-t border-[#26221d]">
        <div className="w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#26221d]">
            {/* Maison Identity */}
            <div className="lg:col-span-4 space-y-5">
              <div className="flex flex-col text-left">
                <span className="font-display text-2xl text-[#efb75a] uppercase tracking-widest">
                  AURA NOIR
                </span>
                <span className="text-[10px] text-[#9f9282] tracking-[0.3em] uppercase mt-1">
                  Haute Parfumerie · Paris
                </span>
              </div>
              <p className="text-sm text-[#c9bea9] max-w-sm font-light leading-relaxed">
                {contactInfo.footerBlurb}
              </p>
              <div className="pt-1">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] mb-1">
                  Bespoke Fragrance Salon
                </p>
                <p className="text-sm text-[#9f9282]">{contactInfo.address}</p>
              </div>
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-2 space-y-3.5">
              <h5 className="text-[11px] font-semibold text-[#efb75a] uppercase tracking-widest">
                Quick Links
              </h5>
              <ul className="space-y-2.5 text-sm text-[#9f9282]">
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('home')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('fragrances')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Collection
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('collections')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Olfactory Families
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('the-art-of-olfaction')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Our Story
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('journal')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Olfactory Journal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('boutiques')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Boutiques
                  </button>
                </li>
              </ul>
            </div>

            {/* Customer Service */}
            <div className="lg:col-span-3 space-y-3.5">
              <h5 className="text-[11px] font-semibold text-[#efb75a] uppercase tracking-widest">
                Customer Service
              </h5>
              <ul className="space-y-2.5 text-sm text-[#9f9282]">
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('contact')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Shipping &amp; Returns
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('contact')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Bespoke Bottle Engraving
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenDiscoveryBuilder}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Discovery Sets &amp; Gifting
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Track Order / Client Vault
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('contact')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    24/7 Client Concierge
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onFilterConcentration('Pure Absolute Flacon');
                      goToRoute('fragrances');
                    }}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Pure Absolute Editions
                  </button>
                </li>
              </ul>
            </div>

            {/* Follow Us & Payment Methods */}
            <div className="lg:col-span-3 space-y-6">
              <div className="space-y-3.5">
                <h5 className="text-[11px] font-semibold text-[#efb75a] uppercase tracking-widest">
                  Follow Us
                </h5>
                <p className="text-xs text-[#9f9282] font-light leading-relaxed">
                  Dispatches from our Place Vendôme salon and seasonal maceration archives.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSocialNotify?.('Instagram @auranoir.paris')}
                    aria-label="Follow AURA NOIR on Instagram"
                    className="w-9 h-9 rounded-full bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] flex items-center justify-center transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToRoute('journal')}
                    aria-label="Read the Olfactory Journal"
                    className="w-9 h-9 rounded-full bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] flex items-center justify-center transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToRoute('boutiques')}
                    aria-label="Explore Global Salons"
                    className="w-9 h-9 rounded-full bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] flex items-center justify-center transition-colors"
                  >
                    <Globe className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToRoute('collections')}
                    aria-label="Explore Five Houses"
                    className="w-9 h-9 rounded-full bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] flex items-center justify-center transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#26221d]">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#efb75a] uppercase tracking-widest">
                  <Lock className="w-3 h-3" />
                  <span>Payment Methods</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {['VISA', 'MASTERCARD', 'AMEX', 'APPLE PAY'].map((method) => (
                    <span
                      key={method}
                      className="px-2.5 py-1 rounded bg-[#150f0c] border border-[#2d251b] text-[10px] font-semibold tracking-wider text-[#f5efe6]"
                    >
                      {method}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Legal & Copyright Row */}
          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[#9f9282] text-[10px] tracking-widest uppercase">
            <p>© 2026 AURA NOIR PARFUMS. ALL RIGHTS RESERVED.</p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <button
                type="button"
                onClick={onOpenAccount}
                className="hover:text-[#efb75a] transition-colors uppercase"
              >
                Bespoke Vault
              </button>
              <button
                type="button"
                onClick={() => goToRoute('contact')}
                className="hover:text-[#efb75a] transition-colors uppercase"
              >
                Privacy Charter
              </button>
              <button
                type="button"
                onClick={() => goToRoute('boutiques')}
                className="hover:text-[#efb75a] transition-colors uppercase"
              >
                Paris Salon
              </button>
              <button
                type="button"
                onClick={() => goToRoute('the-art-of-olfaction')}
                className="hover:text-[#efb75a] transition-colors uppercase"
              >
                Our Story
              </button>
              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-[#efb75a] transition-colors uppercase opacity-70 hover:opacity-100"
                >
                  Admin
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="w-full bg-[#060504] text-[#c9bea9] pt-16 pb-10 border-t border-[#26221d]">
      <div className="w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#26221d]">
          {/* Maison Identity */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex flex-col text-left">
              <span className="font-display text-2xl text-[#efb75a] uppercase tracking-widest">
                AURA NOIR
              </span>
              <span className="text-[10px] text-[#9f9282] tracking-[0.3em] uppercase mt-1">
                Haute Parfumerie · Paris
              </span>
            </div>
            <p className="text-sm text-[#c9bea9] max-w-sm font-light leading-relaxed">
              {contactInfo.footerBlurb}
            </p>
            <div className="pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#efb75a] mb-1.5">
                Bespoke Fragrance Salon
              </p>
              <p className="text-sm text-[#9f9282]">{contactInfo.address}</p>
            </div>
          </div>

          {/* Newsletter / Connoisseurs Circle */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex flex-col">
              <h4 className="font-display text-sm tracking-wider uppercase text-[#efb75a]">
                Connoisseurs Circle
              </h4>
              <p className="text-sm text-[#c9bea9] mt-1 font-light">
                Receive private olfactory previews, salon invitations, and rare bottle releases.
              </p>
            </div>

            {isSubscribed ? (
              <div className="bg-[#150f0c] border border-[#efb75a]/40 p-4 rounded-md text-xs text-[#f5efe6] leading-relaxed">
                Welcome to the Connoisseurs Circle. Your private dossier will arrive ahead of the
                next maceration unveiling.
              </div>
            ) : (
              <form onSubmit={handleJoin} className="space-y-2 mt-4">
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    placeholder="Enter your correspondence address..."
                    aria-label="Correspondence email address"
                    className="w-full bg-[#150f0c] px-4 py-2.5 text-[#f5efe6] placeholder:text-[#9f9282]/60 border border-[#2d251b] focus:border-[#efb75a] focus:outline-none text-xs rounded-md"
                  />
                  <button
                    type="submit"
                    className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-widest rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Join
                  </button>
                </div>
                {emailError && <p className="text-[11px] text-[#ffb4ab]">{emailError}</p>}
                <p className="text-[10px] text-[#9f9282] tracking-wider">
                  Strict privacy assured. Discoveries unveiled tri-annually.
                </p>
              </form>
            )}
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <h5 className="text-[11px] font-semibold text-[#efb75a] uppercase tracking-widest">
                Collections
              </h5>
              <ul className="space-y-2.5 text-sm text-[#9f9282]">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onFilterConcentration('Extrait de Parfum');
                      goToRoute('fragrances');
                    }}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Extrait de Parfum
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onFilterConcentration('Eau de Parfum');
                      goToRoute('fragrances');
                    }}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Eau de Parfum
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onFilterConcentration('Pure Absolute Flacon');
                      goToRoute('fragrances');
                    }}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Pure Absolute Flacons
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenDiscoveryBuilder}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Discovery Sets
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h5 className="text-[11px] font-semibold text-[#efb75a] uppercase tracking-widest">
                Client Care
              </h5>
              <ul className="space-y-2.5 text-sm text-[#9f9282]">
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('contact')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Shipping &amp; Returns
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('contact')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Bottle Engraving
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goToRoute('journal')}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Olfactory Journal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="hover:text-[#efb75a] transition-colors text-left"
                  >
                    Track Order
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[#9f9282] text-[10px] tracking-widest uppercase">
          <p>© 2026 AURA NOIR PARFUMS. ALL RIGHTS RESERVED.</p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={onOpenAccount}
              className="hover:text-[#efb75a] transition-colors uppercase"
            >
              Bespoke Vault
            </button>
            <button
              type="button"
              onClick={() => goToRoute('contact')}
              className="hover:text-[#efb75a] transition-colors uppercase"
            >
              Privacy Charter
            </button>
            <button
              type="button"
              onClick={() => goToRoute('boutiques')}
              className="hover:text-[#efb75a] transition-colors uppercase"
            >
              Paris Salon
            </button>
            <button
              type="button"
              onClick={() => goToRoute('the-art-of-olfaction')}
              className="hover:text-[#efb75a] transition-colors uppercase"
            >
              Our Story
            </button>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#efb75a] transition-colors uppercase opacity-70 hover:opacity-100"
              >
                Admin
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
});
