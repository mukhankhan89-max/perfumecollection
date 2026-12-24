import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { SiteContentBundle } from '../data/siteContent';
import { isSafeImageUrl } from '../data/siteContent';
import {
  type AdminActivityEntry,
  AdminApiError,
  type AdminUser,
  type ManagedProduct,
  type ManagedReview,
  type UploadedMediaItem,
  adminUploadImage,
} from '../utils/adminApi';

const INPUT_CLASS =
  'w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md placeholder:text-[#7c7162]';
const LABEL_CLASS = 'text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76] block mb-1';

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = '/assets/aistudio/... or https://...',
  onNotify,
  onUnauthorized,
  onUploaded,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onUnauthorized?: () => void;
  onUploaded?: (item: UploadedMediaItem) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const item = await adminUploadImage(file);
      onChange(item.url);
      if (onUploaded) onUploaded(item);
      onNotify('success', `Uploaded "${item.filename}".`);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401 && onUnauthorized) {
        onUnauthorized();
      } else {
        onNotify('error', err instanceof Error ? err.message : 'Image upload failed.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className={LABEL_CLASS}>{label}</label>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={INPUT_CLASS}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0 px-3.5 py-2.5 rounded-md bg-[#1e1813] border border-[#efb75a]/50 hover:bg-[#efb75a] hover:text-[#150f08] disabled:opacity-50 text-[#efb75a] text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading...' : value.trim() ? 'Replace' : 'Upload'}</span>
        </button>
        {value.trim() && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={`Clear ${label}`}
            title="Clear image"
            className="shrink-0 p-2.5 rounded-md bg-[#150f0c] border border-[#2d251b] hover:border-[#f02c24] text-[#9e8f76] hover:text-[#ffb4ab] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {value.trim() && isSafeImageUrl(value) && (
          <img
            src={value.trim()}
            alt="Preview"
            className="w-11 h-11 rounded object-cover border border-[#2d251b] shrink-0"
          />
        )}
      </div>
      <p className="text-[10px] text-[#7c7162]">
        Paste a secure URL or upload PNG, JPEG, or WebP (max 2 MB).
      </p>
    </div>
  );
}

export function AdminContentSection({
  content,
  products,
  onSaveSection,
  onNotify,
  onUnauthorized,
  onMediaUploaded,
}: {
  content: SiteContentBundle;
  products: ManagedProduct[];
  onSaveSection: (section: keyof SiteContentBundle, value: unknown) => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onUnauthorized?: () => void;
  onMediaUploaded?: (item: UploadedMediaItem) => void;
}) {
  const [subTab, setSubTab] = useState<'hero' | 'announcement' | 'promoBanners' | 'about' | 'contact' | 'bestSellerIds'>('hero');
  const [hero, setHero] = useState(content.hero);
  const [announcement, setAnnouncement] = useState(content.announcement);
  const [promoBanners, setPromoBanners] = useState(content.promoBanners);
  const [about, setAbout] = useState(content.about);
  const [contact, setContact] = useState(content.contact);
  const [bestSellerIds, setBestSellerIds] = useState<string[]>(content.bestSellerIds);
  const [saving, setSaving] = useState(false);

  // Keep form fields synced whenever content is reloaded or updated from the server
  useEffect(() => {
    setHero(content.hero);
    setAnnouncement(content.announcement);
    setPromoBanners(content.promoBanners);
    setAbout(content.about);
    setContact(content.contact);
    setBestSellerIds(content.bestSellerIds);
  }, [content]);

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
      if (err instanceof AdminApiError && err.status === 401 && onUnauthorized) {
        onUnauthorized();
      } else {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save content.');
      }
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
            <ImageUploadField
              label="Desktop Banner Image"
              value={hero.desktopImage}
              onChange={(url) => setHero({ ...hero, desktopImage: url })}
              onNotify={onNotify}
              onUnauthorized={onUnauthorized}
              onUploaded={onMediaUploaded}
            />
            <ImageUploadField
              label="Mobile Banner Image"
              value={hero.mobileImage}
              onChange={(url) => setHero({ ...hero, mobileImage: url })}
              onNotify={onNotify}
              onUnauthorized={onUnauthorized}
              onUploaded={onMediaUploaded}
            />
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
  onUnauthorized,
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
  onUnauthorized?: () => void;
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
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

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
      if (err instanceof AdminApiError && err.status === 401 && onUnauthorized) {
        onUnauthorized();
      } else {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save review.');
      }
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
                    disabled={togglingId === rev.id}
                    onClick={async () => {
                      setTogglingId(rev.id);
                      try {
                        await onUpdateReview(rev.id, { isApproved: !rev.isApproved });
                        onNotify('success', rev.isApproved ? 'Review hidden from site.' : 'Review published live.');
                      } catch (err) {
                        if (err instanceof AdminApiError && err.status === 401 && onUnauthorized) {
                          onUnauthorized();
                        } else {
                          onNotify('error', err instanceof Error ? err.message : 'Failed to update review.');
                        }
                      } finally {
                        setTogglingId(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] disabled:opacity-50 text-[11px] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1.5"
                  >
                    {rev.isApproved ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{togglingId === rev.id ? 'Updating...' : rev.isApproved ? 'Hide' : 'Publish'}</span>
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
                {!products.some((p) => p.id === fragranceId) && fragranceId && (
                  <option value={fragranceId}>{fragranceId}</option>
                )}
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
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs border border-[#2d251b] rounded-md text-[#c9bea9] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await onDeleteReview(deleteTarget.id);
                    setDeleteTarget(null);
                    onNotify('success', 'Review deleted.');
                  } catch (err) {
                    if (err instanceof AdminApiError && err.status === 401 && onUnauthorized) {
                      onUnauthorized();
                    } else {
                      onNotify('error', err instanceof Error ? err.message : 'Failed to delete review.');
                    }
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-4 py-2 text-xs bg-[#f02c24] text-white rounded-md font-semibold disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSettingsSection({
  adminUser,
  envConfigured,
  envPartial,
  envHashInvalid,
  content,
  mediaItems,
  activityLog,
  onUploadedMedia,
  onDeleteMedia,
  onRefreshActivity,
  onOpenContent,
  onSignOut,
  onNotify,
  onUnauthorized,
}: {
  adminUser: AdminUser;
  envConfigured: boolean;
  envPartial: boolean;
  envHashInvalid: boolean;
  content: SiteContentBundle;
  mediaItems: UploadedMediaItem[];
  activityLog: AdminActivityEntry[];
  onUploadedMedia: (item: UploadedMediaItem) => void;
  onDeleteMedia: (item: UploadedMediaItem) => void;
  onRefreshActivity: () => Promise<void>;
  onOpenContent: () => void;
  onSignOut: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onUnauthorized?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [refreshingLog, setRefreshingLog] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleLibraryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const item = await adminUploadImage(file);
      onUploadedMedia(item);
      onNotify('success', `Uploaded "${item.filename}" to Media Library.`);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401 && onUnauthorized) {
        onUnauthorized();
      } else {
        onNotify('error', err instanceof Error ? err.message : 'Upload failed.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (item: UploadedMediaItem) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      onNotify('success', 'Image URL copied.');
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      onNotify('error', 'Unable to copy URL to clipboard.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-[#f5efe6]">Settings, Media &amp; Audit Log</h2>
        <p className="text-xs text-[#9e8f76] mt-1">
          Review administrator authentication status, manage uploaded images, and inspect recent admin actions.
        </p>
      </div>

      {/* Account & Storefront Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg text-[#f5efe6] inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#efb75a]" />
              <span>Admin Session &amp; Security</span>
            </h3>
            <span
              className={`px-2.5 py-1 rounded text-[10px] font-semibold uppercase tracking-wider ${
                envPartial || envHashInvalid
                  ? 'bg-[#2a1d10] text-[#f2bc61] border border-[#efb75a]/50'
                  : envConfigured
                  ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/50'
                  : 'bg-[#1e1813] text-[#c9bea9] border border-[#2d251b]'
              }`}
            >
              {envPartial
                ? 'Env Incomplete'
                : envHashInvalid
                ? 'Invalid Hash'
                : envConfigured
                ? 'Env Verified'
                : 'DB Credential'}
            </span>
          </div>

          <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#9e8f76]">Signed-in Email</span>
              <span className="text-[#f5efe6] font-medium truncate">{adminUser.email}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#9e8f76]">Environment Secrets</span>
              <span className="text-[#c9bea9]">
                {envConfigured
                  ? 'ADMIN_EMAIL & ADMIN_PASSWORD_HASH active'
                  : 'Using claimed database credential'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#9e8f76]">Session Duration</span>
              <span className="text-[#c9bea9]">24 hours (HTTP-only cookie, server-revoked)</span>
            </div>
          </div>

          {(envPartial || envHashInvalid) && (
            <div className="bg-[#2a1d10] border border-[#efb75a]/40 rounded-lg px-3.5 py-2.5 text-xs text-[#f2bc61] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {envPartial
                  ? 'Set both ADMIN_EMAIL and ADMIN_PASSWORD_HASH in your environment variables.'
                  : 'ADMIN_PASSWORD_HASH must use scrypt$<salt_hex>$<128_hex_hash> format.'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2 rounded-md bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-xs text-[#ffb4ab] inline-flex items-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out of Admin Panel</span>
          </button>
        </div>

        <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg text-[#f5efe6] inline-flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#efb75a]" />
              <span>Store &amp; Concierge Details</span>
            </h3>
            <button
              type="button"
              onClick={onOpenContent}
              className="text-[11px] uppercase tracking-widest text-[#efb75a] hover:underline"
            >
              Edit Content
            </button>
          </div>
          <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#9e8f76]">Concierge Email</span>
              <span className="text-[#f5efe6] truncate">{content.contact.email}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#9e8f76]">Concierge Phone</span>
              <span className="text-[#f5efe6]">{content.contact.phone}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[#9e8f76] shrink-0">Salon Address</span>
              <span className="text-[#c9bea9] text-right">{content.contact.address}</span>
            </div>
          </div>
          <p className="text-[11px] text-[#7c7162] leading-relaxed">
            Uploaded media files are validated for PNG, JPEG, or WebP magic bytes (max 2 MB) and served safely from SQLite at <code className="text-[#efb75a]">/api/media/:id</code>.
          </p>
        </div>
      </div>

      {/* Media Library */}
      <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl text-[#f5efe6] inline-flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#efb75a]" />
              <span>Media Library</span>
            </h3>
            <p className="text-xs text-[#9e8f76] mt-0.5">
              {mediaItems.length} uploaded image{mediaItems.length === 1 ? '' : 's'} available for products, categories, and banners.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLibraryUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-50 px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            </button>
          </div>
        </div>

        {mediaItems.length === 0 ? (
          <div className="bg-[#150f0c] border border-dashed border-[#2d251b] rounded-lg p-8 text-center text-xs text-[#9e8f76]">
            No images uploaded yet. Upload PNG, JPEG, or WebP files (max 2 MB) here or directly inside Products, Categories, or Hero Banner.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mediaItems.map((item) => (
              <div
                key={item.id}
                className="bg-[#150f0c] border border-[#26221d] rounded-lg overflow-hidden flex flex-col"
              >
                <div className="h-32 bg-[#0b0806] flex items-center justify-center overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.filename}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#f5efe6] truncate" title={item.filename}>
                      {item.filename}
                    </p>
                    <p className="text-[10px] text-[#9e8f76]">
                      {item.mimeType.replace('image/', '').toUpperCase()} · {Math.max(1, Math.round(item.sizeBytes / 1024))} KB
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(item)}
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#0d0a08] border border-[#2d251b] hover:border-[#efb75a] text-[10px] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center justify-center gap-1"
                    >
                      {copiedId === item.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === item.id ? 'Copied' : 'Copy URL'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMedia(item)}
                      aria-label={`Delete ${item.filename}`}
                      className="p-1.5 rounded bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-[#ffb4ab]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin Activity Log */}
      <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#26221d] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl text-[#f5efe6] inline-flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#efb75a]" />
              <span>Admin Activity Log</span>
            </h3>
            <p className="text-xs text-[#9e8f76] mt-0.5">
              Latest actions performed inside the Admin Panel (retains up to 250 entries).
            </p>
          </div>
          <button
            type="button"
            disabled={refreshingLog}
            onClick={async () => {
              setRefreshingLog(true);
              try {
                await onRefreshActivity();
              } finally {
                setRefreshingLog(false);
              }
            }}
            className="px-3 py-1.5 rounded-md bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] disabled:opacity-50 text-[11px] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshingLog ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {activityLog.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#9e8f76]">No admin activity recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#150f0c] text-[#9e8f76] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26221d]">
                {activityLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#150f0c]/60">
                    <td className="px-4 py-3 font-medium text-[#efb75a] whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3 text-[#f5efe6] max-w-[180px] truncate">
                      {entry.target}
                    </td>
                    <td className="px-4 py-3 text-[#c9bea9] max-w-[260px] truncate">
                      {entry.details || '—'}
                    </td>
                    <td className="px-4 py-3 text-[#9e8f76] whitespace-nowrap">
                      {entry.adminEmail}
                    </td>
                    <td className="px-4 py-3 text-right text-[#9e8f76] whitespace-nowrap tabular-nums">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
