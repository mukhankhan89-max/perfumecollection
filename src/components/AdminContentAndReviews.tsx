import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { SiteContentBundle } from '../data/siteContent';
import { isSafeImageUrl } from '../data/siteContent';
import type { ManagedProduct, ManagedReview } from '../utils/adminApi';

const INPUT_CLASS =
  'w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md placeholder:text-[#7c7162]';
const LABEL_CLASS = 'text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76] block mb-1';

export function AdminContentSection({
  content,
  products,
  onSaveSection,
  onNotify,
}: {
  content: SiteContentBundle;
  products: ManagedProduct[];
  onSaveSection: (section: keyof SiteContentBundle, value: unknown) => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [subTab, setSubTab] = useState<'hero' | 'announcement' | 'promoBanners' | 'about' | 'contact' | 'bestSellerIds'>('hero');
  const [hero, setHero] = useState(content.hero);
  const [announcement, setAnnouncement] = useState(content.announcement);
  const [promoBanners, setPromoBanners] = useState(content.promoBanners);
  const [about, setAbout] = useState(content.about);
  const [contact, setContact] = useState(content.contact);
  const [bestSellerIds, setBestSellerIds] = useState<string[]>(content.bestSellerIds);
  const [saving, setSaving] = useState(false);

  const handleSave = async (section: keyof SiteContentBundle, payload: unknown) => {
    if (section === 'hero') {
      const h = payload as typeof hero;
      if (h.desktopImage && !isSafeImageUrl(h.desktopImage)) {
        onNotify('error', 'Hero desktop image must be a valid https://, http://, or / path.');
        return;
      }
      if (h.mobileImage && !isSafeImageUrl(h.mobileImage)) {
        onNotify('error', 'Hero mobile image must be a valid https://, http://, or / path.');
        return;
      }
    }
    setSaving(true);
    try {
      await onSaveSection(section, payload);
      onNotify('success', 'Website content updated and published live.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save content.');
    } finally {
      setSaving(false);
    }
  };

  const toggleBestSeller = (id: string) => {
    setBestSellerIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 4
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const tabs: Array<{ id: typeof subTab; label: string }> = [
    { id: 'hero', label: 'Hero Banner' },
    { id: 'announcement', label: 'Top Announcement' },
    { id: 'promoBanners', label: 'Promo Banners' },
    { id: 'bestSellerIds', label: 'Best Sellers' },
    { id: 'about', label: 'About Us' },
    { id: 'contact', label: 'Contact & Footer' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-[#f5efe6]">Website Content Management</h2>
        <p className="text-xs text-[#9e8f76] mt-1">
          Changes saved here update the live storefront immediately and persist in SQLite.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#26221d] pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 rounded-md text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              subTab === t.id
                ? 'bg-[#efb75a] text-[#150f08]'
                : 'bg-[#150f0c] border border-[#26221d] text-[#c9bea9] hover:text-[#efb75a]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'hero' && (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Eyebrow Text</label>
              <input
                type="text"
                value={hero.eyebrow}
                onChange={(e) => setHero({ ...hero, eyebrow: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Headline Line 1</label>
              <input
                type="text"
                value={hero.line1}
                onChange={(e) => setHero({ ...hero, line1: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Headline Line 2 (White)</label>
              <input
                type="text"
                value={hero.line2Start}
                onChange={(e) => setHero({ ...hero, line2Start: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Headline Line 2 (Gold Highlight)</label>
              <input
                type="text"
                value={hero.line2Gold}
                onChange={(e) => setHero({ ...hero, line2Gold: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Hero Description</label>
            <textarea
              rows={3}
              value={hero.description}
              onChange={(e) => setHero({ ...hero, description: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Desktop Banner Image URL</label>
              <input
                type="text"
                value={hero.desktopImage}
                onChange={(e) => setHero({ ...hero, desktopImage: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Mobile Banner Image URL</label>
              <input
                type="text"
                value={hero.mobileImage}
                onChange={(e) => setHero({ ...hero, mobileImage: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('hero', hero)}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Hero Banner'}</span>
          </button>
        </div>
      )}

      {subTab === 'announcement' && (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Home Top Bar (Mobile Prefix)</label>
              <input
                type="text"
                value={announcement.homeMobilePrefix}
                onChange={(e) => setAnnouncement({ ...announcement, homeMobilePrefix: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Home Top Bar (Desktop Prefix)</label>
              <input
                type="text"
                value={announcement.homeDesktopPrefix}
                onChange={(e) => setAnnouncement({ ...announcement, homeDesktopPrefix: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Inner Pages Prefix</label>
              <input
                type="text"
                value={announcement.innerPrefix}
                onChange={(e) => setAnnouncement({ ...announcement, innerPrefix: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Inner Pages Suffix</label>
              <input
                type="text"
                value={announcement.innerSuffix}
                onChange={(e) => setAnnouncement({ ...announcement, innerSuffix: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('announcement', announcement)}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Announcement Bar'}</span>
          </button>
        </div>
      )}

      {subTab === 'promoBanners' && (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-6">
          <div className="space-y-4">
            <h3 className="font-display text-lg text-[#efb75a]">Left Promotional Banner</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS}>Eyebrow</label>
                <input
                  type="text"
                  value={promoBanners.leftEyebrow}
                  onChange={(e) => setPromoBanners({ ...promoBanners, leftEyebrow: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Featured Product</label>
                <select
                  value={promoBanners.leftProductId}
                  onChange={(e) => setPromoBanners({ ...promoBanners, leftProductId: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Heading</label>
                <input
                  type="text"
                  value={promoBanners.leftTitle}
                  onChange={(e) => setPromoBanners({ ...promoBanners, leftTitle: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Gold Highlight</label>
                <input
                  type="text"
                  value={promoBanners.leftHighlight}
                  onChange={(e) => setPromoBanners({ ...promoBanners, leftHighlight: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                rows={2}
                value={promoBanners.leftDescription}
                onChange={(e) => setPromoBanners({ ...promoBanners, leftDescription: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-[#26221d]">
            <h3 className="font-display text-lg text-[#efb75a]">Right Gift Offer Banner</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={LABEL_CLASS}>Eyebrow</label>
                <input
                  type="text"
                  value={promoBanners.rightEyebrow}
                  onChange={(e) => setPromoBanners({ ...promoBanners, rightEyebrow: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Heading</label>
                <input
                  type="text"
                  value={promoBanners.rightTitle}
                  onChange={(e) => setPromoBanners({ ...promoBanners, rightTitle: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Gold Highlight</label>
                <input
                  type="text"
                  value={promoBanners.rightHighlight}
                  onChange={(e) => setPromoBanners({ ...promoBanners, rightHighlight: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                rows={2}
                value={promoBanners.rightDescription}
                onChange={(e) => setPromoBanners({ ...promoBanners, rightDescription: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('promoBanners', promoBanners)}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Promo Banners'}</span>
          </button>
        </div>
      )}

      {subTab === 'bestSellerIds' && (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <p className="text-xs text-[#c9bea9]">
            Select up to 4 fragrances featured in the homepage <strong className="text-[#efb75a]">Our Best Sellers</strong> grid ({bestSellerIds.length}/4 selected).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1">
            {products.map((p) => {
              const selected = bestSellerIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleBestSeller(p.id)}
                  className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                    selected
                      ? 'bg-[#1e1813] border-[#efb75a] text-[#f5efe6]'
                      : 'bg-[#150f0c] border-[#26221d] text-[#c9bea9] hover:border-[#efb75a]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-[11px] text-[#9e8f76]">${p.price50Usd} · {p.family}</p>
                  </div>
                  {selected && <Check className="w-4 h-4 text-[#efb75a] shrink-0" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={saving || bestSellerIds.length === 0}
            onClick={() => handleSave('bestSellerIds', bestSellerIds)}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Best Sellers'}</span>
          </button>
        </div>
      )}

      {subTab === 'about' && (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Eyebrow</label>
              <input
                type="text"
                value={about.eyebrow}
                onChange={(e) => setAbout({ ...about, eyebrow: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Heading</label>
              <input
                type="text"
                value={about.heading}
                onChange={(e) => setAbout({ ...about, heading: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Gold Highlight</label>
              <input
                type="text"
                value={about.highlight}
                onChange={(e) => setAbout({ ...about, highlight: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>About Narrative</label>
            <textarea
              rows={4}
              value={about.description}
              onChange={(e) => setAbout({ ...about, description: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className={LABEL_CLASS}>Highlight 1</label>
              <input
                type="text"
                value={about.highlight1Title}
                onChange={(e) => setAbout({ ...about, highlight1Title: e.target.value })}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                value={about.highlight1Subtitle}
                onChange={(e) => setAbout({ ...about, highlight1Subtitle: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-2">
              <label className={LABEL_CLASS}>Highlight 2</label>
              <input
                type="text"
                value={about.highlight2Title}
                onChange={(e) => setAbout({ ...about, highlight2Title: e.target.value })}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                value={about.highlight2Subtitle}
                onChange={(e) => setAbout({ ...about, highlight2Subtitle: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-2">
              <label className={LABEL_CLASS}>Highlight 3</label>
              <input
                type="text"
                value={about.highlight3Title}
                onChange={(e) => setAbout({ ...about, highlight3Title: e.target.value })}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                value={about.highlight3Subtitle}
                onChange={(e) => setAbout({ ...about, highlight3Subtitle: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('about', about)}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save About Section'}</span>
          </button>
        </div>
      )}

      {subTab === 'contact' && (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Salon Address</label>
              <input
                type="text"
                value={contact.address}
                onChange={(e) => setContact({ ...contact, address: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Concierge Email</label>
              <input
                type="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Concierge Phone</label>
              <input
                type="text"
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Footer Brand Description</label>
            <textarea
              rows={2}
              value={contact.footerBlurb}
              onChange={(e) => setContact({ ...contact, footerBlurb: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Shipping Note</label>
              <textarea
                rows={2}
                value={contact.shippingNote}
                onChange={(e) => setContact({ ...contact, shippingNote: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Engraving Note</label>
              <textarea
                rows={2}
                value={contact.engravingNote}
                onChange={(e) => setContact({ ...contact, engravingNote: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('contact', contact)}
            className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Contact & Footer'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminReviewsSection({
  reviews,
  products,
  onCreateReview,
  onUpdateReview,
  onDeleteReview,
  onNotify,
}: {
  reviews: ManagedReview[];
  products: ManagedProduct[];
  onCreateReview: (payload: {
    authorName: string;
    fragranceId: string;
    rating: number;
    comment: string;
    isApproved: boolean;
  }) => Promise<void>;
  onUpdateReview: (
    id: string,
    payload: Partial<{
      authorName: string;
      fragranceId: string;
      rating: number;
      comment: string;
      isApproved: boolean;
    }>
  ) => Promise<void>;
  onDeleteReview: (id: string) => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedReview | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [fragranceId, setFragranceId] = useState(products[0]?.id ?? 'oud-celeste');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isApproved, setIsApproved] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ManagedReview | null>(null);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setAuthorName('');
    setFragranceId(products[0]?.id ?? 'oud-celeste');
    setRating(5);
    setComment('');
    setIsApproved(true);
    setModalOpen(true);
  };

  const openEdit = (rev: ManagedReview) => {
    setEditing(rev);
    setAuthorName(rev.authorName);
    setFragranceId(rev.fragranceId);
    setRating(rev.rating);
    setComment(rev.comment);
    setIsApproved(rev.isApproved);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await onUpdateReview(editing.id, { authorName, fragranceId, rating, comment, isApproved });
        onNotify('success', 'Review updated.');
      } else {
        await onCreateReview({ authorName, fragranceId, rating, comment, isApproved });
        onNotify('success', 'Review added to live storefront.');
      }
      setModalOpen(false);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-[#f5efe6]">Reviews &amp; Testimonials</h2>
          <p className="text-xs text-[#9e8f76] mt-1">
            Approve, edit, hide, or remove client impressions displayed on the homepage.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-4 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Review</span>
        </button>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-10 text-center text-sm text-[#9e8f76]">
          No client reviews recorded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => {
            const product = products.find((p) => p.id === rev.fragranceId);
            return (
              <div
                key={rev.id}
                className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-lg text-[#f5efe6]">{rev.authorName}</p>
                      <p className="text-[11px] text-[#9e8f76]">
                        {product?.name ?? rev.fragranceId} · {rev.date}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded text-[10px] font-semibold uppercase tracking-wider ${
                        rev.isApproved
                          ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/50'
                          : 'bg-[#2a1f16] text-[#c9bea9] border border-[#443628]'
                      }`}
                    >
                      {rev.isApproved ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#efb75a]">
                    {Array.from({ length: 5 }, (_, idx) => (
                      <Star
                        key={idx}
                        className="w-3.5 h-3.5"
                        fill={idx < rev.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#c9bea9] italic leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#26221d]">
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateReview(rev.id, { isApproved: !rev.isApproved });
                      onNotify('success', rev.isApproved ? 'Review hidden from site.' : 'Review published live.');
                    }}
                    className="px-3 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[11px] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1.5"
                  >
                    {rev.isApproved ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{rev.isApproved ? 'Hide' : 'Publish'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(rev)}
                    className="px-3 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[11px] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(rev)}
                    className="ml-auto px-3 py-1.5 rounded bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-[11px] text-[#ffb4ab] inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-[#0d0a08] border border-[#2d251b] rounded-xl max-w-lg w-full p-6 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-[#9e8f76] hover:text-[#efb75a]"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-xl text-[#f5efe6]">
              {editing ? 'Edit Client Review' : 'Add Client Review'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Author Name</label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Rating</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Fragrance</label>
              <select
                value={fragranceId}
                onChange={(e) => setFragranceId(e.target.value)}
                className={INPUT_CLASS}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Comment</label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#c9bea9]">
              <input
                type="checkbox"
                checked={isApproved}
                onChange={(e) => setIsApproved(e.target.checked)}
                className="accent-[#efb75a]"
              />
              <span>Publish live on website</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs text-[#9e8f76] hover:text-[#f5efe6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-5 py-2 rounded-md text-xs font-semibold uppercase tracking-widest"
              >
                {saving ? 'Saving...' : 'Save Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0d0a08] border border-[#2d251b] rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-xl text-[#f5efe6]">Delete Review?</h3>
            <p className="text-xs text-[#c9bea9]">
              Remove the review by <strong>{deleteTarget.authorName}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs border border-[#2d251b] rounded-md text-[#c9bea9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteReview(deleteTarget.id);
                  setDeleteTarget(null);
                  onNotify('success', 'Review deleted.');
                }}
                className="px-4 py-2 text-xs bg-[#f02c24] text-white rounded-md font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
