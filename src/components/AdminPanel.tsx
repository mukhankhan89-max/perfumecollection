import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { CONCENTRATIONS, SILLAGE_OPTIONS } from '../data/fragrances';
import type { SiteContentBundle, StorefrontCategory } from '../data/siteContent';
import { DEFAULT_SITE_CONTENT, isSafeImageUrl } from '../data/siteContent';
import { AuraNoirEmblem } from './AuraVisuals';
import {
  type AdminActivityEntry,
  AdminApiError,
  type AdminDashboardMetrics,
  type AdminUser,
  type ManagedCustomer,
  type ManagedOrder,
  type ManagedProduct,
  type ManagedReview,
  type UploadedMediaItem,
  adminCreateCategory,
  adminCreateProduct,
  adminCreateReview,
  adminDeleteCategory,
  adminDeleteCustomer,
  adminDeleteMedia,
  adminDeleteOrder,
  adminDeleteProduct,
  adminDeleteReview,
  adminGetContent,
  adminGetDashboard,
  adminGetSession,
  adminListActivity,
  adminListCategories,
  adminListCustomers,
  adminListMedia,
  adminListOrders,
  adminListProducts,
  adminListReviews,
  adminLogin,
  adminLogout,
  adminSaveContentSection,
  adminSetup,
  adminUpdateCategory,
  adminUpdateCustomer,
  adminUpdateOrder,
  adminUpdateProduct,
  adminUpdateReview,
  setInMemoryAdminToken,
} from '../utils/adminApi';
import {
  AdminContentSection,
  AdminReviewsSection,
  AdminSettingsSection,
  ImageUploadField,
} from './AdminContentAndReviews';

type AdminSection =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'content'
  | 'reviews'
  | 'settings';

const INPUT_CLASS =
  'w-full bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md placeholder:text-[#7c7162]';
const LABEL_CLASS = 'text-[10px] font-semibold uppercase tracking-widest text-[#9e8f76] block mb-1';

const ORDER_STATUS_OPTIONS = [
  'Submitted via WhatsApp Concierge',
  'Sent via WhatsApp — Confirmed by Client',
  'Pending Verification',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUS_OPTIONS = ['Pending', 'Paid', 'Partially Paid', 'Refunded', 'Failed'];

const PAGE_SIZE = 8;

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

interface AdminPanelProps {
  onExitToStore: () => void;
  onStorefrontDataChanged: () => void;
}

export default function AdminPanel({
  onExitToStore,
  onStorefrontDataChanged,
}: AdminPanelProps) {
  const [authChecking, setAuthChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [envPartial, setEnvPartial] = useState(false);
  const [envHashInvalid, setEnvHashInvalid] = useState(false);

  // Login / Setup Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginConfirmPassword, setLoginConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Admin Workspace State
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [products, setProducts] = useState<ManagedProduct[]>([]);
  const [categories, setCategories] = useState<StorefrontCategory[]>([]);
  const [orders, setOrders] = useState<ManagedOrder[]>([]);
  const [customers, setCustomers] = useState<ManagedCustomer[]>([]);
  const [reviews, setReviews] = useState<ManagedReview[]>([]);
  const [content, setContent] = useState<SiteContentBundle>(DEFAULT_SITE_CONTENT);
  const [mediaItems, setMediaItems] = useState<UploadedMediaItem[]>([]);
  const [activityLog, setActivityLog] = useState<AdminActivityEntry[]>([]);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);

  // Notifications & Confirm Modal
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Search / Filter / Pagination States
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productPage, setProductPage] = useState(1);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('all');
  const [orderPage, setOrderPage] = useState(1);

  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPage, setCustomerPage] = useState(1);

  // Product Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ManagedProduct | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    subtitle: '',
    family: 'Woody',
    concentration: 'Extrait de Parfum',
    concentrationPct: '32',
    sillage: 'Intense Projection',
    price50Usd: '295',
    price100Usd: '420',
    stock: '24',
    year: '2026',
    macerationDays: '180',
    batchCode: '',
    perfumerNote: '',
    image: '',
    characters: 'Unisex',
    accords: '',
    topNotes: '',
    heartNotes: '',
    baseNotes: '',
    isNewAcquisition: false,
    isActive: true,
  });
  const [savingProduct, setSavingProduct] = useState(false);

  // Category Modal State
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<StorefrontCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    roman: 'VI',
    tagline: '',
    description: '',
    heroProductId: 'oud-celeste',
    image: '',
    sortOrder: '6',
  });
  const [savingCategory, setSavingCategory] = useState(false);

  // Order Detail Drawer State
  const [activeOrder, setActiveOrder] = useState<ManagedOrder | null>(null);
  const [orderEditStatus, setOrderEditStatus] = useState('');
  const [orderEditPayment, setOrderEditPayment] = useState('');
  const [orderEditNotes, setOrderEditNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Customer Edit Modal & Order History Drawer State
  const [editingCustomer, setEditingCustomer] = useState<ManagedCustomer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<ManagedCustomer | null>(null);
  const [customerEditName, setCustomerEditName] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [togglingCustomerId, setTogglingCustomerId] = useState<string | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3800);
  }, []);

  const clearWorkspaceState = useCallback(() => {
    setMetrics(null);
    setProducts([]);
    setCategories([]);
    setOrders([]);
    setCustomers([]);
    setReviews([]);
    setMediaItems([]);
    setActivityLog([]);
    setContent(DEFAULT_SITE_CONTENT);
    setLoadError(null);
    setActiveOrder(null);
    setEditingCustomer(null);
    setHistoryCustomer(null);
    setEditingProduct(null);
    setEditingCategory(null);
    setProductModalOpen(false);
    setCategoryModalOpen(false);
    setConfirmDialog(null);
    setTogglingProductId(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    setInMemoryAdminToken(null);
    setAdminUser(null);
    clearWorkspaceState();
    setAuthError('Your admin session has expired. Please sign in again.');
    window.history.replaceState({}, '', '/admin/login');
  }, [clearWorkspaceState]);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const [dash, prods, cats, ords, custs, revs, cnt, media, activity] = await Promise.all([
        adminGetDashboard(),
        adminListProducts(),
        adminListCategories(),
        adminListOrders(),
        adminListCustomers(),
        adminListReviews(),
        adminGetContent(),
        adminListMedia(),
        adminListActivity(),
      ]);
      setMetrics(dash);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
      setCustomers(custs);
      setReviews(revs);
      setContent(cnt);
      setMediaItems(media);
      setActivityLog(activity);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        handleUnauthorized();
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to load admin data.';
        setLoadError(msg);
        notify('error', msg);
      }
    } finally {
      setLoadingData(false);
    }
  }, [handleUnauthorized, notify]);

  const refreshMetrics = useCallback(async () => {
    try {
      const [dash, activity] = await Promise.all([
        adminGetDashboard(),
        adminListActivity().catch(() => null),
      ]);
      setMetrics(dash);
      if (activity) setActivityLog(activity);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        handleUnauthorized();
      }
    }
  }, [handleUnauthorized]);

  const handleMediaUploaded = useCallback((item: UploadedMediaItem) => {
    setMediaItems((prev) => [item, ...prev.filter((row) => row.id !== item.id)]);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const state = await adminGetSession();
        if (!active) return;
        setEnvConfigured(state.envConfigured);
        setSetupRequired(state.setupRequired);
        setEnvPartial(Boolean(state.envPartial));
        setEnvHashInvalid(Boolean(state.envHashInvalid));
        if (state.authenticated && state.admin) {
          setAdminUser(state.admin);
          if (window.location.pathname === '/admin/login') {
            window.history.replaceState({}, '', '/admin');
          }
          await loadAllAdminData();
        } else {
          setAdminUser(null);
          if (window.location.pathname !== '/admin/login') {
            window.history.replaceState({}, '', '/admin/login');
          }
        }
      } catch (err) {
        if (!active) return;
        setAdminUser(null);
        setAuthError(err instanceof Error ? err.message : 'Unable to reach admin authentication server.');
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAllAdminData]);

  // Allow Escape key to dismiss active admin modals/drawers cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmDialog && !confirmBusy) setConfirmDialog(null);
      else if (productModalOpen && !savingProduct) setProductModalOpen(false);
      else if (categoryModalOpen && !savingCategory) setCategoryModalOpen(false);
      else if (editingCustomer && !savingCustomer) setEditingCustomer(null);
      else if (historyCustomer) setHistoryCustomer(null);
      else if (activeOrder && !savingOrder) setActiveOrder(null);
      else if (sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmDialog,
    confirmBusy,
    productModalOpen,
    savingProduct,
    categoryModalOpen,
    savingCategory,
    editingCustomer,
    savingCustomer,
    historyCustomer,
    activeOrder,
    savingOrder,
    sidebarOpen,
  ]);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError('');

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Please enter a valid admin email address.');
      return;
    }

    if (setupRequired) {
      if (loginPassword.length < 8) {
        setAuthError('Admin password must be at least 8 characters.');
        return;
      }
      if (loginPassword !== loginConfirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    } else if (!loginPassword) {
      setAuthError('Please enter your admin password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = setupRequired
        ? await adminSetup(cleanEmail, loginPassword)
        : await adminLogin(cleanEmail, loginPassword);
      setAdminUser(res.admin);
      setSetupRequired(false);
      setLoginPassword('');
      setLoginConfirmPassword('');
      window.history.replaceState({}, '', '/admin');
      await loadAllAdminData();
      notify('success', setupRequired ? 'Admin account created and signed in.' : 'Signed in to Admin Panel.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch {
      // Local session state is cleared regardless
    } finally {
      setInMemoryAdminToken(null);
      setAdminUser(null);
      clearWorkspaceState();
      setSection('dashboard');
      setLoginPassword('');
      setLoginConfirmPassword('');
      setAuthError('');
      window.history.replaceState({}, '', '/admin/login');
    }
  };

  // Filtered Lists
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCategoryFilter !== 'all' && p.family !== productCategoryFilter) return false;
      if (q && !`${p.name} ${p.subtitle} ${p.family} ${p.batchCode}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, productSearch, productCategoryFilter]);

  const paginatedProducts = filteredProducts.slice(
    (productPage - 1) * PAGE_SIZE,
    productPage * PAGE_SIZE
  );
  const productTotalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && !o.status.toLowerCase().includes(orderStatusFilter.toLowerCase())) {
        return false;
      }
      if (
        orderPaymentFilter !== 'all' &&
        (o.paymentStatus || 'Pending').toLowerCase() !== orderPaymentFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        q &&
        !`${o.orderNumber} ${o.customerName} ${o.customerEmail || ''} ${o.city} ${o.itemsSummary}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter, orderPaymentFilter]);

  const paginatedOrders = filteredOrders.slice(
    (orderPage - 1) * PAGE_SIZE,
    orderPage * PAGE_SIZE
  );
  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.email}`.toLowerCase().includes(q);
    });
  }, [customers, customerSearch]);

  const paginatedCustomers = filteredCustomers.slice(
    (customerPage - 1) * PAGE_SIZE,
    customerPage * PAGE_SIZE
  );
  const customerTotalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));

  // Clamp pagination indices if items are deleted or filtered out
  useEffect(() => {
    if (productPage > productTotalPages) setProductPage(productTotalPages);
  }, [productPage, productTotalPages]);
  useEffect(() => {
    if (orderPage > orderTotalPages) setOrderPage(orderTotalPages);
  }, [orderPage, orderTotalPages]);
  useEffect(() => {
    if (customerPage > customerTotalPages) setCustomerPage(customerTotalPages);
  }, [customerPage, customerTotalPages]);

  // Product Modal Handlers
  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      subtitle: '',
      family: categories[0]?.name || 'Woody',
      concentration: 'Extrait de Parfum',
      concentrationPct: '32',
      sillage: 'Intense Projection',
      price50Usd: '295',
      price100Usd: '420',
      stock: '20',
      year: '2026',
      macerationDays: '180',
      batchCode: `AN-26-${String(Math.floor(100 + Math.random() * 899))}`,
      perfumerNote: '',
      image: '',
      characters: 'Unisex',
      accords: '',
      topNotes: '',
      heartNotes: '',
      baseNotes: '',
      isNewAcquisition: true,
      isActive: true,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: ManagedProduct) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      subtitle: p.subtitle,
      family: p.family,
      concentration: p.concentration,
      concentrationPct: String(p.concentrationPct),
      sillage: p.sillage,
      price50Usd: String(p.price50Usd),
      price100Usd: String(p.price100Usd),
      stock: String(p.stock),
      year: String(p.year),
      macerationDays: String(p.macerationDays),
      batchCode: p.batchCode,
      perfumerNote: p.perfumerNote,
      image: p.image ?? '',
      characters: p.characters.join(', '),
      accords: p.accords.join(', '),
      topNotes: p.notes.top.join(', '),
      heartNotes: p.notes.heart.join(', '),
      baseNotes: p.notes.base.join(', '),
      isNewAcquisition: Boolean(p.isNewAcquisition),
      isActive: p.isActive,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) {
      notify('error', 'Product name is required.');
      return;
    }
    if (productForm.image.trim() && !isSafeImageUrl(productForm.image)) {
      notify('error', 'Product image must start with https://, http://, or /.');
      return;
    }
    setSavingProduct(true);
    const payload = {
      name: productForm.name.trim(),
      subtitle: productForm.subtitle.trim(),
      family: productForm.family,
      concentration: productForm.concentration,
      concentrationPct: Number(productForm.concentrationPct) || 30,
      sillage: productForm.sillage,
      price50Usd: Number(productForm.price50Usd) || 0,
      price100Usd: Number(productForm.price100Usd) || 0,
      stock: Number(productForm.stock) || 0,
      year: Number(productForm.year) || 2026,
      macerationDays: Number(productForm.macerationDays) || 180,
      batchCode: productForm.batchCode.trim(),
      perfumerNote: productForm.perfumerNote.trim(),
      image: productForm.image.trim(),
      characters: productForm.characters.split(',').map((s) => s.trim()).filter(Boolean),
      accords: productForm.accords.split(',').map((s) => s.trim()).filter(Boolean),
      notes: {
        top: productForm.topNotes.split(',').map((s) => s.trim()).filter(Boolean),
        heart: productForm.heartNotes.split(',').map((s) => s.trim()).filter(Boolean),
        base: productForm.baseNotes.split(',').map((s) => s.trim()).filter(Boolean),
      },
      isNewAcquisition: productForm.isNewAcquisition,
      isActive: productForm.isActive,
    };

    try {
      if (editingProduct) {
        const updated = await adminUpdateProduct(editingProduct.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        notify('success', `${updated.name} updated live.`);
      } else {
        const created = await adminCreateProduct(payload);
        setProducts((prev) => [...prev, created]);
        notify('success', `${created.name} added to catalog.`);
      }
      setProductModalOpen(false);
      refreshMetrics();
      onStorefrontDataChanged();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) handleUnauthorized();
      else notify('error', err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  // Category Modal Handlers
  const openAddCategory = () => {
    setEditingCategory(null);
    setCategoryForm({
      name: '',
      roman: 'VI',
      tagline: '',
      description: '',
      heroProductId: products[0]?.id ?? 'oud-celeste',
      image: '',
      sortOrder: String(categories.length + 1),
    });
    setCategoryModalOpen(true);
  };

  const openEditCategory = (cat: StorefrontCategory) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      roman: cat.roman,
      tagline: cat.tagline,
      description: cat.description,
      heroProductId: cat.heroProductId,
      image: cat.image ?? '',
      sortOrder: String(cat.sortOrder),
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    if (categoryForm.image.trim() && !isSafeImageUrl(categoryForm.image)) {
      notify('error', 'Category image must start with https://, http://, or /.');
      return;
    }
    setSavingCategory(true);
    try {
      const payload = {
        name: categoryForm.name.trim(),
        roman: categoryForm.roman.trim(),
        tagline: categoryForm.tagline.trim(),
        description: categoryForm.description.trim(),
        heroProductId: categoryForm.heroProductId,
        image: categoryForm.image.trim(),
        sortOrder: Number(categoryForm.sortOrder) || 1,
      };
      if (editingCategory) {
        const updated = await adminUpdateCategory(editingCategory.id, payload);
        setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        // Reload products so renamed category labels sync immediately
        if (updated.name !== editingCategory.name) {
          const refreshedProducts = await adminListProducts().catch(() => null);
          if (refreshedProducts) setProducts(refreshedProducts);
        }
        notify('success', `Category "${updated.name}" updated.`);
      } else {
        const created = await adminCreateCategory(payload);
        setCategories((prev) => [...prev, created]);
        notify('success', `Category "${created.name}" created.`);
      }
      setCategoryModalOpen(false);
      refreshMetrics();
      onStorefrontDataChanged();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) handleUnauthorized();
      else notify('error', err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSavingCategory(false);
    }
  };

  // Order Detail Handlers
  const openOrderDetail = (ord: ManagedOrder) => {
    setActiveOrder(ord);
    setOrderEditStatus(ord.status);
    setOrderEditPayment(ord.paymentStatus || 'Pending');
    setOrderEditNotes(ord.adminNotes || '');
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setSavingOrder(true);
    try {
      const updated = await adminUpdateOrder(activeOrder.id, {
        status: orderEditStatus,
        paymentStatus: orderEditPayment,
        adminNotes: orderEditNotes,
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setActiveOrder(updated);
      refreshMetrics();
      notify('success', `Order #${updated.orderNumber} updated.`);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) handleUnauthorized();
      else notify('error', err instanceof Error ? err.message : 'Failed to update order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderOpen },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Loading session screen
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#080704] flex items-center justify-center text-[#efb75a]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#efb75a]/30 border-t-[#efb75a] animate-spin" />
          <p className="text-[11px] uppercase tracking-[0.25em]">Verifying Admin Session...</p>
        </div>
      </div>
    );
  }

  // Separate Admin Login / First-Run Setup Page
  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#070503] text-[#f5efe6] flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-[#0e0b08] border border-[#2d251b] rounded-2xl p-7 sm:p-9 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <AuraNoirEmblem className="w-11 h-11" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#efb75a]">
                AURA NOIR · Admin Portal
              </p>
              <h1 className="font-display text-2xl sm:text-3xl text-[#f5efe6] mt-1">
                {setupRequired ? 'First-Run Admin Setup' : 'Administrator Sign In'}
              </h1>
              <p className="text-xs text-[#9e8f76] mt-2 leading-relaxed">
                {setupRequired
                  ? 'No admin credentials are configured in environment secrets yet. Create the primary administrator login now, or set ADMIN_EMAIL and ADMIN_PASSWORD_HASH in Settings → Secrets.'
                  : 'Authorized personnel only. All admin sessions are verified server-side with HTTP-only cookies.'}
              </p>
            </div>
          </div>

          {(envPartial || envHashInvalid) && (
            <div
              role="alert"
              className="bg-[#2a1d10] border border-[#efb75a]/50 rounded-lg px-3.5 py-2.5 text-xs text-[#f2bc61] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {envPartial
                  ? 'Environment configuration is incomplete. Please set both ADMIN_EMAIL and ADMIN_PASSWORD_HASH.'
                  : 'ADMIN_PASSWORD_HASH format is invalid. Use scrypt$<salt_hex>$<128_hex_hash>.'}
              </span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="bg-[#2a1210] border border-[#f02c24]/50 rounded-lg px-3.5 py-2.5 text-xs text-[#ffb4ab] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className={LABEL_CLASS}>
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@auranoir.fr"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="admin-password" className={LABEL_CLASS}>
                {setupRequired ? 'Create Admin Password (Min 8 Chars)' : 'Admin Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter administrator password"
                className={INPUT_CLASS}
              />
            </div>

            {setupRequired && (
              <div>
                <label htmlFor="admin-password-confirm" className={LABEL_CLASS}>
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={loginConfirmPassword}
                  onChange={(e) => setLoginConfirmPassword(e.target.value)}
                  placeholder="Re-enter administrator password"
                  className={INPUT_CLASS}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-60 py-3 rounded-lg text-xs font-semibold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Lock className="w-4 h-4" />
              <span>
                {authSubmitting
                  ? setupRequired
                    ? 'Configuring Admin...'
                    : 'Verifying...'
                  : setupRequired
                  ? 'Claim Admin Access'
                  : 'Sign In to Admin Panel'}
              </span>
            </button>
          </form>

          {!envConfigured && !setupRequired && (
            <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3 text-[11px] text-[#9e8f76] leading-relaxed">
              Tip: Configure <code className="text-[#efb75a]">ADMIN_EMAIL</code> and{' '}
              <code className="text-[#efb75a]">ADMIN_PASSWORD_HASH</code> in environment secrets to override the claimed admin credential before publishing.
            </div>
          )}

          <button
            type="button"
            onClick={onExitToStore}
            className="w-full py-2 text-xs text-[#9e8f76] hover:text-[#efb75a] transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Live Storefront</span>
          </button>
        </div>
      </div>
    );
  }

  const maxSale = Math.max(
    1,
    ...(metrics?.salesOverview.map((d) => d.revenueUsd) ?? [0])
  );

  return (
    <div className="min-h-screen bg-[#070503] text-[#f5efe6] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0b0806] border-r border-[#26221d] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-[#26221d] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AuraNoirEmblem className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base text-[#efb75a] tracking-widest truncate">
                AURA NOIR
              </p>
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#9e8f76]">
                Admin Control
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[#9e8f76] hover:text-[#efb75a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#efb75a] text-[#150f08] font-semibold'
                    : 'text-[#c9bea9] hover:bg-[#150f0c] hover:text-[#efb75a]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#26221d] space-y-2.5">
          <div className="px-2">
            <p className="text-[9px] uppercase tracking-widest text-[#9e8f76]">Signed In</p>
            <p className="text-xs text-[#f5efe6] truncate mt-0.5">{adminUser.email}</p>
          </div>
          <button
            type="button"
            onClick={onExitToStore}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-xs text-[#c9bea9] hover:text-[#efb75a] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>View Live Website</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-xs text-[#ffb4ab] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0b0806]/95 backdrop-blur border-b border-[#26221d] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg bg-[#150f0c] border border-[#2d251b] text-[#efb75a]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl text-[#f5efe6] truncate">
              {navItems.find((n) => n.id === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#9e8f76]">
            <button
              type="button"
              disabled={loadingData}
              onClick={() => void loadAllAdminData()}
              aria-label="Refresh admin data"
              className="px-2.5 py-1.5 rounded-lg bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] disabled:opacity-50 text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#efb75a] shrink-0" />
              <span className="hidden sm:inline">Protected Session</span>
            </div>
          </div>
        </header>

        {/* Notice Toast */}
        {notice && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`fixed bottom-6 right-4 sm:right-6 z-50 max-w-sm px-4 py-3 rounded-lg border shadow-2xl flex items-center gap-2.5 text-xs ${
              notice.type === 'success'
                ? 'bg-[#150f0c] border-[#efb75a]/60 text-[#f5efe6]'
                : 'bg-[#2a1210] border-[#f02c24]/60 text-[#ffb4ab]'
            }`}
          >
            {notice.type === 'success' ? (
              <Check className="w-4 h-4 text-[#efb75a] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#f02c24] shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Section Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {loadError && (
            <div
              role="alert"
              className="bg-[#2a1210] border border-[#f02c24]/50 rounded-xl px-4 py-3 text-xs text-[#ffb4ab] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadAllAdminData()}
                className="px-3 py-1 rounded bg-[#f02c24]/20 border border-[#f02c24]/50 hover:bg-[#f02c24]/30 text-white text-[11px] font-semibold"
              >
                Retry
              </button>
            </div>
          )}

          {loadingData && !metrics ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#efb75a]">
              <div className="w-8 h-8 rounded-full border-2 border-[#efb75a]/30 border-t-[#efb75a] animate-spin" />
              <p className="text-xs uppercase tracking-widest">Loading Store Data...</p>
            </div>
          ) : section === 'dashboard' ? (
            !metrics ? (
              <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-[#c9bea9]">Dashboard metrics are currently unavailable.</p>
                <button
                  type="button"
                  onClick={() => void loadAllAdminData()}
                  className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-widest"
                >
                  Reload Dashboard
                </button>
              </div>
            ) : (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#9e8f76]">Total Products</p>
                    <p className="font-display text-3xl text-[#f5efe6] mt-1 tabular-nums">
                      {metrics.totalProducts}
                    </p>
                    <p className="text-[11px] text-[#c9bea9] mt-1">
                      {metrics.activeProducts} active · {metrics.lowStockProducts} low stock
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#1e1813] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                    <Package className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#9e8f76]">Total Categories</p>
                    <p className="font-display text-3xl text-[#f5efe6] mt-1 tabular-nums">
                      {metrics.totalCategories}
                    </p>
                    <p className="text-[11px] text-[#c9bea9] mt-1">
                      Olfactory families
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#1e1813] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#9e8f76]">Total Orders</p>
                    <p className="font-display text-3xl text-[#f5efe6] mt-1 tabular-nums">
                      {metrics.totalOrders}
                    </p>
                    <p className="text-[11px] text-[#c9bea9] mt-1">
                      Live SQLite archive
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#1e1813] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#9e8f76]">Total Customers</p>
                    <p className="font-display text-3xl text-[#f5efe6] mt-1 tabular-nums">
                      {metrics.totalCustomers}
                    </p>
                    <p className="text-[11px] text-[#c9bea9] mt-1">
                      Private accounts
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#1e1813] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#9e8f76]">Total Revenue</p>
                    <p className="font-display text-3xl text-[#efb75a] mt-1 tabular-nums">
                      ${metrics.totalRevenueUsd.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-[#c9bea9] mt-1">
                      Excludes cancelled
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#1e1813] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Sales Overview + Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-xl text-[#f5efe6]">Sales Overview</h2>
                      <p className="text-xs text-[#9e8f76]">Revenue recorded over the last 7 days</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
                    {metrics.salesOverview.map((day) => {
                      const heightPct = day.revenueUsd > 0 ? Math.max(10, Math.round((day.revenueUsd / maxSale) * 100)) : 4;
                      return (
                        <div key={day.label} className="flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-[10px] text-[#efb75a] tabular-nums">
                            {day.revenueUsd > 0 ? `$${day.revenueUsd}` : ''}
                          </span>
                          <div
                            className={`w-full max-w-[44px] rounded-t-md transition-all ${
                              day.revenueUsd > 0 ? 'bg-[#efb75a]' : 'bg-[#26221d]'
                            }`}
                            style={{ height: `${heightPct}%` }}
                            title={`${day.label}: $${day.revenueUsd} (${day.orders} orders)`}
                          />
                          <span className="text-[10px] text-[#9e8f76] whitespace-nowrap">{day.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-4 bg-[#0d0a08] border border-[#26221d] rounded-xl p-5 sm:p-6 space-y-4">
                  <h2 className="font-display text-xl text-[#f5efe6]">Quick Actions</h2>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSection('products');
                        openAddProduct();
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] text-xs font-semibold uppercase tracking-wider flex items-center justify-between"
                    >
                      <span>Add New Fragrance</span>
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('orders')}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-xs text-[#f5efe6] flex items-center justify-between"
                    >
                      <span>Manage Customer Orders</span>
                      <ShoppingBag className="w-4 h-4 text-[#efb75a]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('content')}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-xs text-[#f5efe6] flex items-center justify-between"
                    >
                      <span>Edit Homepage Banner</span>
                      <FileText className="w-4 h-4 text-[#efb75a]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('categories')}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-xs text-[#f5efe6] flex items-center justify-between"
                    >
                      <span>Manage Categories</span>
                      <FolderOpen className="w-4 h-4 text-[#efb75a]" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden">
                <div className="p-5 border-b border-[#26221d] flex items-center justify-between">
                  <h2 className="font-display text-xl text-[#f5efe6]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setSection('orders')}
                    className="text-[11px] uppercase tracking-widest text-[#efb75a] hover:underline"
                  >
                    View All
                  </button>
                </div>
                {metrics.recentOrders.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#9e8f76]">No orders recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#150f0c] text-[#9e8f76] uppercase tracking-wider text-[10px]">
                        <tr>
                          <th className="px-4 py-3">Order #</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Items</th>
                          <th className="px-4 py-3">Total</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Payment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#26221d]">
                        {metrics.recentOrders.map((ord) => (
                          <tr
                            key={ord.id}
                            onClick={() => {
                              setSection('orders');
                              openOrderDetail(ord);
                            }}
                            className="hover:bg-[#150f0c]/70 cursor-pointer"
                          >
                            <td className="px-4 py-3 font-semibold text-[#efb75a] tabular-nums">
                              #{ord.orderNumber}
                            </td>
                            <td className="px-4 py-3">{ord.customerName}</td>
                            <td className="px-4 py-3 text-[#c9bea9] max-w-xs truncate">
                              {ord.itemsSummary}
                            </td>
                            <td className="px-4 py-3 font-semibold tabular-nums">
                              ${Number(ord.totalUsd).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-[#c9bea9]">{ord.status}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded bg-[#1e1813] border border-[#2d251b] text-[10px] uppercase tracking-wider text-[#efb75a]">
                                {ord.paymentStatus || 'Pending'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Recent Admin Activity */}
              <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden">
                <div className="p-5 border-b border-[#26221d] flex items-center justify-between">
                  <h2 className="font-display text-xl text-[#f5efe6] inline-flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#efb75a]" />
                    <span>Recent Activity</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('settings')}
                    className="text-[11px] uppercase tracking-widest text-[#efb75a] hover:underline"
                  >
                    Full Log
                  </button>
                </div>
                {metrics.recentActivity.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#9e8f76]">No admin activity logged yet.</p>
                ) : (
                  <ul className="divide-y divide-[#26221d]">
                    {metrics.recentActivity.slice(0, 6).map((entry) => (
                      <li
                        key={entry.id}
                        className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[#150f0c]/60"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="px-2 py-0.5 rounded bg-[#1e1813] border border-[#2d251b] text-[10px] uppercase tracking-wider text-[#efb75a] shrink-0">
                            {entry.action}
                          </span>
                          <span className="text-[#f5efe6] font-medium truncate">{entry.target}</span>
                          {entry.details && (
                            <span className="text-[#9e8f76] hidden sm:inline truncate max-w-xs">
                              — {entry.details}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#7c7162] tabular-nums whitespace-nowrap">
                          {new Date(entry.createdAt).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            )
          ) : section === 'products' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-[#f5efe6]">Product Management</h2>
                  <p className="text-xs text-[#9e8f76] mt-1">
                    Add, update prices, descriptions, images, stock, or remove fragrances.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddProduct}
                  className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-4 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              {/* Search & Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#9e8f76] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => {
                      setProductSearch(e.target.value);
                      setProductPage(1);
                    }}
                    placeholder="Search products by name, batch code, or notes..."
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
                <select
                  value={productCategoryFilter}
                  onChange={(e) => {
                    setProductCategoryFilter(e.target.value);
                    setProductPage(1);
                  }}
                  className="sm:w-52 bg-[#150f0c] border border-[#2d251b] focus:border-[#efb75a] focus:outline-none px-3.5 py-2.5 text-sm text-[#f5efe6] rounded-md"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Products Table */}
              <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#150f0c] text-[#9e8f76] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">50ML / 100ML</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26221d]">
                      {paginatedProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#150f0c]/60">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              {p.image && isSafeImageUrl(p.image) ? (
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  className="w-10 h-10 rounded object-cover border border-[#2d251b] shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded bg-[#1e1813] border border-[#2d251b] flex items-center justify-center text-[#efb75a] shrink-0">
                                  <Package className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold text-[#f5efe6] truncate">{p.name}</p>
                                <p className="text-[11px] text-[#9e8f76] truncate">{p.concentration}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#c9bea9]">{p.family}</td>
                          <td className="px-4 py-3 tabular-nums font-medium text-[#efb75a]">
                            ${p.price50Usd} / ${p.price100Usd}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <span className={p.stock <= 5 ? 'text-[#ffb4ab] font-semibold' : 'text-[#c9bea9]'}>
                              {p.stock}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold ${
                                p.isActive
                                  ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/50'
                                  : 'bg-[#2a1f16] text-[#9e8f76] border border-[#443628]'
                              }`}
                            >
                              {p.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              disabled={togglingProductId === p.id}
                              aria-label={p.isActive ? `Deactivate ${p.name}` : `Activate ${p.name}`}
                              onClick={async () => {
                                setTogglingProductId(p.id);
                                try {
                                  const updated = await adminUpdateProduct(p.id, {
                                    isActive: !p.isActive,
                                  });
                                  setProducts((prev) =>
                                    prev.map((item) => (item.id === updated.id ? updated : item))
                                  );
                                  refreshMetrics();
                                  onStorefrontDataChanged();
                                  notify(
                                    'success',
                                    updated.isActive
                                      ? `${updated.name} is now active on the storefront.`
                                      : `${updated.name} hidden from the storefront.`
                                  );
                                } catch (err) {
                                  if (err instanceof AdminApiError && err.status === 401) {
                                    handleUnauthorized();
                                  } else {
                                    notify(
                                      'error',
                                      err instanceof Error ? err.message : 'Could not toggle product visibility.'
                                    );
                                  }
                                } finally {
                                  setTogglingProductId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] disabled:opacity-50 text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1"
                            >
                              {p.isActive ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {togglingProductId === p.id
                                  ? 'Saving...'
                                  : p.isActive
                                  ? 'Deactivate'
                                  : 'Activate'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProduct(p)}
                              aria-label={`Edit ${p.name}`}
                              className="px-2.5 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${p.name}`}
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Delete Product?',
                                  message: `Permanently delete "${p.name}" from the database and live storefront?`,
                                  confirmLabel: 'Delete Product',
                                  onConfirm: async () => {
                                    await adminDeleteProduct(p.id);
                                    setProducts((prev) => prev.filter((item) => item.id !== p.id));
                                    const [cats, cnt] = await Promise.all([
                                      adminListCategories().catch(() => null),
                                      adminGetContent().catch(() => null),
                                    ]);
                                    if (cats) setCategories(cats);
                                    if (cnt) setContent(cnt);
                                    refreshMetrics();
                                    onStorefrontDataChanged();
                                    notify('success', `"${p.name}" deleted.`);
                                  },
                                })
                              }
                              className="px-2.5 py-1.5 rounded bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-[#ffb4ab] inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {paginatedProducts.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-[#9e8f76]">
                            No products match your search.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {productTotalPages > 1 && (
                  <div className="px-4 py-3 border-t border-[#26221d] flex items-center justify-between text-xs text-[#9e8f76]">
                    <span>
                      Page {productPage} of {productTotalPages} ({filteredProducts.length} items)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={productPage <= 1}
                        onClick={() => setProductPage((p) => p - 1)}
                        className="px-3 py-1 rounded border border-[#2d251b] disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={productPage >= productTotalPages}
                        onClick={() => setProductPage((p) => p + 1)}
                        className="px-3 py-1 rounded border border-[#2d251b] disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : section === 'categories' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-[#f5efe6]">Category Management</h2>
                  <p className="text-xs text-[#9e8f76] mt-1">
                    Manage olfactory families and collection stories across the storefront.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCategory}
                  className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-4 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    {cat.image && isSafeImageUrl(cat.image) && (
                      <div className="h-28 w-full bg-[#150f0c] border-b border-[#26221d] overflow-hidden">
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[#efb75a]">
                          <span>House {cat.roman}</span>
                          <span className="text-[#9e8f76]">Order #{cat.sortOrder}</span>
                        </div>
                        <h3 className="font-display text-xl text-[#f5efe6]">{cat.name}</h3>
                        <p className="text-xs text-[#efb75a]/90">{cat.tagline}</p>
                        <p className="text-xs text-[#c9bea9] leading-relaxed">{cat.description}</p>
                      </div>
                      <div className="flex items-center gap-2 pt-3 border-t border-[#26221d]">
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          className="px-3 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[11px] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: 'Delete Category?',
                              message: `Remove category "${cat.name}"? Existing products keep their label until reassigned.`,
                              confirmLabel: 'Delete Category',
                              onConfirm: async () => {
                                await adminDeleteCategory(cat.id);
                                setCategories((prev) => prev.filter((c) => c.id !== cat.id));
                                refreshMetrics();
                                onStorefrontDataChanged();
                                notify('success', `Category "${cat.name}" deleted.`);
                              },
                            })
                          }
                          className="ml-auto px-3 py-1.5 rounded bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-[11px] text-[#ffb4ab] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : section === 'orders' ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl text-[#f5efe6]">Order Management</h2>
                <p className="text-xs text-[#9e8f76] mt-1">
                  Review customer orders, update fulfillment and payment statuses, or delete cancelled orders.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#9e8f76] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => {
                      setOrderSearch(e.target.value);
                      setOrderPage(1);
                    }}
                    placeholder="Search order #, customer, city..."
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setOrderPage(1);
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="all">All Order Statuses</option>
                  {ORDER_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={orderPaymentFilter}
                  onChange={(e) => {
                    setOrderPaymentFilter(e.target.value);
                    setOrderPage(1);
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="all">All Payment Statuses</option>
                  {PAYMENT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#150f0c] text-[#9e8f76] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Order Status</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26221d]">
                      {paginatedOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#150f0c]/60">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#efb75a] tabular-nums">#{ord.orderNumber}</p>
                            <p className="text-[10px] text-[#9e8f76]">{ord.date}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-[#f5efe6]">{ord.customerName}</p>
                            <p className="text-[10px] text-[#9e8f76]">{ord.city}</p>
                          </td>
                          <td className="px-4 py-3 font-semibold tabular-nums">
                            ${Number(ord.totalUsd).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-[#c9bea9] max-w-[200px] truncate">
                            {ord.status}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded bg-[#1e1813] border border-[#2d251b] text-[10px] uppercase tracking-wider text-[#efb75a]">
                              {ord.paymentStatus || 'Pending'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => openOrderDetail(ord)}
                              className="px-2.5 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a]"
                            >
                              Manage
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: `Delete Order #${ord.orderNumber}?`,
                                  message: `Permanently delete this order for ${ord.customerName}?`,
                                  confirmLabel: 'Delete Order',
                                  onConfirm: async () => {
                                    await adminDeleteOrder(ord.id);
                                    setOrders((prev) => prev.filter((o) => o.id !== ord.id));
                                    if (activeOrder?.id === ord.id) setActiveOrder(null);
                                    refreshMetrics();
                                    notify('success', `Order #${ord.orderNumber} deleted.`);
                                  },
                                })
                              }
                              className="px-2.5 py-1.5 rounded bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-[#ffb4ab]"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                      {paginatedOrders.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-[#9e8f76]">
                            No orders found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {orderTotalPages > 1 && (
                  <div className="px-4 py-3 border-t border-[#26221d] flex items-center justify-between text-xs text-[#9e8f76]">
                    <span>
                      Page {orderPage} of {orderTotalPages} ({filteredOrders.length} orders)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={orderPage <= 1}
                        onClick={() => setOrderPage((p) => p - 1)}
                        className="px-3 py-1 rounded border border-[#2d251b] disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={orderPage >= orderTotalPages}
                        onClick={() => setOrderPage((p) => p + 1)}
                        className="px-3 py-1 rounded border border-[#2d251b] disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : section === 'customers' ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl text-[#f5efe6]">Customer Management</h2>
                <p className="text-xs text-[#9e8f76] mt-1">
                  View registered collector accounts, order activity, and suspend or remove accounts securely.
                </p>
              </div>

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#9e8f76] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    setCustomerPage(1);
                  }}
                  placeholder="Search customers by name or email..."
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>

              <div className="bg-[#0d0a08] border border-[#26221d] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#150f0c] text-[#9e8f76] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Orders</th>
                        <th className="px-4 py-3">Total Spend</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26221d]">
                      {paginatedCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-[#150f0c]/60">
                          <td className="px-4 py-3 font-medium text-[#f5efe6]">{c.name}</td>
                          <td className="px-4 py-3 text-[#c9bea9]">{c.email}</td>
                          <td className="px-4 py-3 tabular-nums">{c.orderCount}</td>
                          <td className="px-4 py-3 tabular-nums text-[#efb75a] font-semibold">
                            ${Number(c.totalSpentUsd).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold ${
                                c.isDisabled
                                  ? 'bg-[#2a1210] text-[#ffb4ab] border border-[#f02c24]/40'
                                  : 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/50'
                              }`}
                            >
                              {c.isDisabled ? 'Suspended' : 'Active'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setHistoryCustomer(c)}
                              className="px-2.5 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1"
                            >
                              <History className="w-3.5 h-3.5" />
                              <span>History</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCustomer(c);
                                setCustomerEditName(c.name);
                              }}
                              className="px-2.5 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] text-[#c9bea9] hover:text-[#efb75a]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={togglingCustomerId === c.id}
                              onClick={async () => {
                                setTogglingCustomerId(c.id);
                                try {
                                  const updated = await adminUpdateCustomer(c.id, {
                                    isDisabled: !c.isDisabled,
                                  });
                                  setCustomers((prev) =>
                                    prev.map((row) => (row.id === updated.id ? updated : row))
                                  );
                                  notify(
                                    'success',
                                    updated.isDisabled
                                      ? `${updated.name} suspended & active sessions revoked.`
                                      : `${updated.name} reactivated.`
                                  );
                                } catch (err) {
                                  if (err instanceof AdminApiError && err.status === 401) {
                                    handleUnauthorized();
                                  } else {
                                    notify('error', err instanceof Error ? err.message : 'Could not update customer status.');
                                  }
                                } finally {
                                  setTogglingCustomerId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded bg-[#150f0c] border border-[#2d251b] hover:border-[#efb75a] disabled:opacity-50 text-[#c9bea9] hover:text-[#efb75a] inline-flex items-center gap-1"
                            >
                              {c.isDisabled ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                              <span>{togglingCustomerId === c.id ? 'Saving...' : c.isDisabled ? 'Enable' : 'Suspend'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Delete Customer Account?',
                                  message: `Permanently delete ${c.name} (${c.email}) along with their saved bag and sessions?`,
                                  confirmLabel: 'Delete Account',
                                  onConfirm: async () => {
                                    await adminDeleteCustomer(c.id);
                                    setCustomers((prev) => prev.filter((row) => row.id !== c.id));
                                    refreshMetrics();
                                    notify('success', `Account ${c.email} deleted.`);
                                  },
                                })
                              }
                              className="px-2.5 py-1.5 rounded bg-[#2a1210] border border-[#f02c24]/40 hover:border-[#f02c24] text-[#ffb4ab]"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                      {paginatedCustomers.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-[#9e8f76]">
                            No registered customers found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {customerTotalPages > 1 && (
                  <div className="px-4 py-3 border-t border-[#26221d] flex items-center justify-between text-xs text-[#9e8f76]">
                    <span>
                      Page {customerPage} of {customerTotalPages} ({filteredCustomers.length} customers)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={customerPage <= 1}
                        onClick={() => setCustomerPage((p) => p - 1)}
                        className="px-3 py-1 rounded border border-[#2d251b] disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={customerPage >= customerTotalPages}
                        onClick={() => setCustomerPage((p) => p + 1)}
                        className="px-3 py-1 rounded border border-[#2d251b] disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : section === 'content' ? (
            <AdminContentSection
              content={content}
              products={products}
              onSaveSection={async (sec, val) => {
                const updated = await adminSaveContentSection(sec, val);
                setContent(updated);
                refreshMetrics();
                onStorefrontDataChanged();
              }}
              onNotify={notify}
              onUnauthorized={handleUnauthorized}
              onMediaUploaded={handleMediaUploaded}
            />
          ) : section === 'reviews' ? (
            <AdminReviewsSection
              reviews={reviews}
              products={products}
              onCreateReview={async (payload) => {
                const created = await adminCreateReview(payload);
                setReviews((prev) => [created, ...prev]);
                refreshMetrics();
                onStorefrontDataChanged();
              }}
              onUpdateReview={async (id, payload) => {
                const updated = await adminUpdateReview(id, payload);
                setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
                refreshMetrics();
                onStorefrontDataChanged();
              }}
              onDeleteReview={async (id) => {
                await adminDeleteReview(id);
                setReviews((prev) => prev.filter((r) => r.id !== id));
                refreshMetrics();
                onStorefrontDataChanged();
              }}
              onNotify={notify}
              onUnauthorized={handleUnauthorized}
            />
          ) : section === 'settings' ? (
            <AdminSettingsSection
              adminUser={adminUser}
              envConfigured={envConfigured}
              envPartial={envPartial}
              envHashInvalid={envHashInvalid}
              content={content}
              mediaItems={mediaItems}
              activityLog={activityLog}
              onUploadedMedia={handleMediaUploaded}
              onDeleteMedia={(item) =>
                setConfirmDialog({
                  title: 'Delete Uploaded Image?',
                  message: `Permanently delete "${item.filename}" (${item.url})? Any product, category, or banner referencing it will lose the image.`,
                  confirmLabel: 'Delete Image',
                  onConfirm: async () => {
                    await adminDeleteMedia(item.id);
                    setMediaItems((prev) => prev.filter((row) => row.id !== item.id));
                    refreshMetrics();
                    notify('success', `Image "${item.filename}" deleted.`);
                  },
                })
              }
              onRefreshActivity={async () => {
                try {
                  const latest = await adminListActivity();
                  setActivityLog(latest);
                } catch (err) {
                  if (err instanceof AdminApiError && err.status === 401) handleUnauthorized();
                  else notify('error', err instanceof Error ? err.message : 'Could not load activity log.');
                }
              }}
              onOpenContent={() => setSection('content')}
              onSignOut={() => void handleLogout()}
              onNotify={notify}
              onUnauthorized={handleUnauthorized}
            />
          ) : null}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-[#0d0a08] border border-[#2d251b] rounded-xl max-w-2xl w-full p-6 space-y-4 relative max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="absolute top-4 right-4 text-[#9e8f76] hover:text-[#efb75a]"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-2xl text-[#f5efe6]">
              {editingProduct ? `Edit ${editingProduct.name}` : 'Add New Fragrance'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={LABEL_CLASS}>Product Name *</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Subtitle / Key Notes</label>
                <input
                  type="text"
                  value={productForm.subtitle}
                  onChange={(e) => setProductForm({ ...productForm, subtitle: e.target.value })}
                  placeholder="Rich Oud · Saffron · Leather"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Category / Family</label>
                <select
                  value={productForm.family}
                  onChange={(e) => setProductForm({ ...productForm, family: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {productForm.family && !categories.some((c) => c.name === productForm.family) && (
                    <option value={productForm.family}>{productForm.family}</option>
                  )}
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Concentration</label>
                <select
                  value={productForm.concentration}
                  onChange={(e) => setProductForm({ ...productForm, concentration: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {CONCENTRATIONS.map((c) => (
                    <option key={c.label} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>50 ML Price (USD) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={productForm.price50Usd}
                  onChange={(e) => setProductForm({ ...productForm, price50Usd: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>100 ML Price (USD) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={productForm.price100Usd}
                  onChange={(e) => setProductForm({ ...productForm, price100Usd: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Stock Quantity</label>
                <input
                  type="number"
                  min={0}
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Concentration %</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={productForm.concentrationPct}
                  onChange={(e) => setProductForm({ ...productForm, concentrationPct: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Sillage</label>
                <select
                  value={productForm.sillage}
                  onChange={(e) => setProductForm({ ...productForm, sillage: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {SILLAGE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Batch Code</label>
                <input
                  type="text"
                  value={productForm.batchCode}
                  onChange={(e) => setProductForm({ ...productForm, batchCode: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Release Year</label>
                <input
                  type="number"
                  min={1900}
                  max={2100}
                  value={productForm.year}
                  onChange={(e) => setProductForm({ ...productForm, year: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Maceration Days</label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={productForm.macerationDays}
                  onChange={(e) => setProductForm({ ...productForm, macerationDays: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <ImageUploadField
              label="Product Image"
              value={productForm.image}
              onChange={(url) => setProductForm({ ...productForm, image: url })}
              onNotify={notify}
              onUnauthorized={handleUnauthorized}
              onUploaded={handleMediaUploaded}
            />

            <div>
              <label className={LABEL_CLASS}>Perfumer Description</label>
              <textarea
                rows={2}
                value={productForm.perfumerNote}
                onChange={(e) => setProductForm({ ...productForm, perfumerNote: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={LABEL_CLASS}>Top Notes (comma-separated)</label>
                <input
                  type="text"
                  value={productForm.topNotes}
                  onChange={(e) => setProductForm({ ...productForm, topNotes: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Heart Notes</label>
                <input
                  type="text"
                  value={productForm.heartNotes}
                  onChange={(e) => setProductForm({ ...productForm, heartNotes: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Base Notes</label>
                <input
                  type="text"
                  value={productForm.baseNotes}
                  onChange={(e) => setProductForm({ ...productForm, baseNotes: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Characters (comma-separated)</label>
                <input
                  type="text"
                  value={productForm.characters}
                  onChange={(e) => setProductForm({ ...productForm, characters: e.target.value })}
                  placeholder="Unisex, Nocturnal"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Accords (comma-separated)</label>
                <input
                  type="text"
                  value={productForm.accords}
                  onChange={(e) => setProductForm({ ...productForm, accords: e.target.value })}
                  placeholder="Warm Amber, Smoked Wood"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-xs text-[#c9bea9]">
                <input
                  type="checkbox"
                  checked={productForm.isActive}
                  onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })}
                  className="accent-[#efb75a]"
                />
                <span>Visible on Live Storefront</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#c9bea9]">
                <input
                  type="checkbox"
                  checked={productForm.isNewAcquisition}
                  onChange={(e) =>
                    setProductForm({ ...productForm, isNewAcquisition: e.target.checked })
                  }
                  className="accent-[#efb75a]"
                />
                <span>Mark as New Acquisition</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#26221d]">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 text-xs text-[#9e8f76] hover:text-[#f5efe6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-60 px-6 py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest"
              >
                {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Modal */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCategory}
            className="bg-[#0d0a08] border border-[#2d251b] rounded-xl max-w-lg w-full p-6 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setCategoryModalOpen(false)}
              className="absolute top-4 right-4 text-[#9e8f76] hover:text-[#efb75a]"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-xl text-[#f5efe6]">
              {editingCategory ? `Edit ${editingCategory.name}` : 'Add New Category'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Roman Numeral</label>
                <input
                  type="text"
                  value={categoryForm.roman}
                  onChange={(e) => setCategoryForm({ ...categoryForm, roman: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Tagline</label>
              <input
                type="text"
                value={categoryForm.tagline}
                onChange={(e) => setCategoryForm({ ...categoryForm, tagline: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                rows={3}
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Hero Product</label>
                <select
                  value={categoryForm.heroProductId}
                  onChange={(e) => setCategoryForm({ ...categoryForm, heroProductId: e.target.value })}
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
                <label className={LABEL_CLASS}>Sort Order</label>
                <input
                  type="number"
                  value={categoryForm.sortOrder}
                  onChange={(e) => setCategoryForm({ ...categoryForm, sortOrder: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <ImageUploadField
              label="Category Image (Optional)"
              value={categoryForm.image}
              onChange={(url) => setCategoryForm({ ...categoryForm, image: url })}
              onNotify={notify}
              onUnauthorized={handleUnauthorized}
              onUploaded={handleMediaUploaded}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="px-4 py-2 text-xs text-[#9e8f76]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCategory}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] px-5 py-2 rounded-md text-xs font-semibold uppercase tracking-widest"
              >
                {savingCategory ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Management Drawer */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end">
          <div className="bg-[#0d0a08] border-l border-[#2d251b] w-full max-w-md h-full p-6 overflow-y-auto space-y-5 relative">
            <button
              type="button"
              onClick={() => setActiveOrder(null)}
              className="absolute top-5 right-5 text-[#9e8f76] hover:text-[#efb75a]"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#efb75a]">Order Dossier</p>
              <h3 className="font-display text-2xl text-[#f5efe6] mt-0.5">
                Order #{activeOrder.orderNumber}
              </h3>
              <p className="text-xs text-[#9e8f76]">{activeOrder.date}</p>
            </div>

            <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-4 space-y-2 text-xs">
              <p><span className="text-[#9e8f76]">Customer:</span> {activeOrder.customerName}</p>
              {activeOrder.customerEmail && (
                <p><span className="text-[#9e8f76]">Email:</span> {activeOrder.customerEmail}</p>
              )}
              {activeOrder.customerPhone && (
                <p><span className="text-[#9e8f76]">Phone:</span> {activeOrder.customerPhone}</p>
              )}
              <p><span className="text-[#9e8f76]">City:</span> {activeOrder.city}</p>
              {activeOrder.address && (
                <p><span className="text-[#9e8f76]">Address:</span> {activeOrder.address}</p>
              )}
              {activeOrder.postalCode && (
                <p><span className="text-[#9e8f76]">Postal Code:</span> {activeOrder.postalCode}</p>
              )}
              {activeOrder.notes && (
                <p><span className="text-[#9e8f76]">Client Notes:</span> {activeOrder.notes}</p>
              )}
              <p><span className="text-[#9e8f76]">Items:</span> {activeOrder.itemsSummary}</p>
              <p className="text-sm font-semibold text-[#efb75a] pt-1 border-t border-[#26221d]">
                Total: ${Number(activeOrder.totalUsd).toLocaleString()}
              </p>
            </div>

            <form onSubmit={handleSaveOrder} className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Order Status</label>
                <select
                  value={orderEditStatus}
                  onChange={(e) => setOrderEditStatus(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {!ORDER_STATUS_OPTIONS.includes(orderEditStatus) && (
                    <option value={orderEditStatus}>{orderEditStatus}</option>
                  )}
                  {ORDER_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Payment Status</label>
                <select
                  value={orderEditPayment}
                  onChange={(e) => setOrderEditPayment(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {PAYMENT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Internal Admin Notes</label>
                <textarea
                  rows={3}
                  value={orderEditNotes}
                  onChange={(e) => setOrderEditNotes(e.target.value)}
                  placeholder="Courier tracking number, verification details..."
                  className={INPUT_CLASS}
                />
              </div>
              <button
                type="submit"
                disabled={savingOrder}
                className="w-full bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] py-2.5 rounded-md text-xs font-semibold uppercase tracking-widest"
              >
                {savingOrder ? 'Saving...' : 'Update Order'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Customer Edit Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!customerEditName.trim()) {
                notify('error', 'Customer name cannot be empty.');
                return;
              }
              setSavingCustomer(true);
              try {
                const updated = await adminUpdateCustomer(editingCustomer.id, {
                  name: customerEditName.trim(),
                });
                setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                setEditingCustomer(null);
                notify('success', 'Customer profile updated.');
              } catch (err) {
                if (err instanceof AdminApiError && err.status === 401) {
                  handleUnauthorized();
                } else {
                  notify('error', err instanceof Error ? err.message : 'Failed to update customer.');
                }
              } finally {
                setSavingCustomer(false);
              }
            }}
            className="bg-[#0d0a08] border border-[#2d251b] rounded-xl max-w-md w-full p-6 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setEditingCustomer(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-[#9e8f76] hover:text-[#efb75a]"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-xl text-[#f5efe6]">Edit Customer</h3>
            <p className="text-xs text-[#9e8f76]">{editingCustomer.email}</p>
            <div>
              <label className={LABEL_CLASS}>Full Name</label>
              <input
                type="text"
                required
                value={customerEditName}
                onChange={(e) => setCustomerEditName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={savingCustomer}
                onClick={() => setEditingCustomer(null)}
                className="px-4 py-2 text-xs text-[#9e8f76] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCustomer}
                className="bg-[#efb75a] text-[#150f08] hover:bg-[#f2bc61] disabled:opacity-60 px-5 py-2 rounded-md text-xs font-semibold uppercase tracking-widest"
              >
                {savingCustomer ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customer Order History Drawer */}
      {historyCustomer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end">
          <div className="bg-[#0d0a08] border-l border-[#2d251b] w-full max-w-md h-full p-6 overflow-y-auto space-y-5 relative">
            <button
              type="button"
              onClick={() => setHistoryCustomer(null)}
              aria-label="Close customer order history"
              className="absolute top-5 right-5 text-[#9e8f76] hover:text-[#efb75a]"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#efb75a]">Collector Order History</p>
              <h3 className="font-display text-2xl text-[#f5efe6] mt-0.5">{historyCustomer.name}</h3>
              <p className="text-xs text-[#9e8f76]">{historyCustomer.email}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9e8f76]">Total Orders</p>
                <p className="font-display text-2xl text-[#f5efe6] tabular-nums mt-0.5">
                  {historyCustomer.orderCount}
                </p>
              </div>
              <div className="bg-[#150f0c] border border-[#26221d] rounded-lg p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9e8f76]">Lifetime Spend</p>
                <p className="font-display text-2xl text-[#efb75a] tabular-nums mt-0.5">
                  ${Number(historyCustomer.totalSpentUsd).toLocaleString()}
                </p>
              </div>
            </div>

            {(() => {
              const customerOrders = orders.filter(
                (o) =>
                  o.userId === historyCustomer.id ||
                  (o.customerEmail &&
                    o.customerEmail.toLowerCase() === historyCustomer.email.toLowerCase())
              );
              if (customerOrders.length === 0) {
                return (
                  <div className="bg-[#150f0c] border border-dashed border-[#2d251b] rounded-lg p-8 text-center text-xs text-[#9e8f76]">
                    No orders found for this customer account yet.
                  </div>
                );
              }
              return (
                <div className="space-y-3">
                  {customerOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-[#150f0c] border border-[#26221d] rounded-lg p-4 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#efb75a] tabular-nums">
                          #{ord.orderNumber}
                        </span>
                        <span className="text-[10px] text-[#9e8f76]">{ord.date}</span>
                      </div>
                      <p className="text-[#c9bea9] leading-relaxed">{ord.itemsSummary}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-[#26221d]">
                        <div>
                          <span className="font-semibold text-[#f5efe6] tabular-nums">
                            ${Number(ord.totalUsd).toLocaleString()}
                          </span>
                          <span className="ml-2 text-[10px] text-[#9e8f76]">
                            {ord.paymentStatus || 'Pending'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setHistoryCustomer(null);
                            setSection('orders');
                            openOrderDetail(ord);
                          }}
                          className="text-[11px] text-[#efb75a] hover:underline font-medium"
                        >
                          Manage Order
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Reusable Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0d0a08] border border-[#2d251b] rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-xl text-[#f5efe6]">{confirmDialog.title}</h3>
            <p className="text-xs text-[#c9bea9] leading-relaxed">{confirmDialog.message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 text-xs border border-[#2d251b] rounded-md text-[#c9bea9]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } catch (err) {
                    if (err instanceof AdminApiError && err.status === 401) {
                      handleUnauthorized();
                    } else {
                      notify('error', err instanceof Error ? err.message : 'Action failed.');
                    }
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="px-4 py-2 text-xs bg-[#f02c24] text-white rounded-md font-semibold disabled:opacity-50"
              >
                {confirmBusy ? 'Processing...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
