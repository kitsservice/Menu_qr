import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Bell,
  BellOff,
  Check,
  Clock,
  Coffee,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  FolderPlus,
  Globe,
  ImagePlus,
  LayoutGrid,
  List,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Percent,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Save,
  Search,
  Settings,
  Sparkles,
  Store,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { getFirebaseAuth, isFirebaseConfigured } from '../lib/firebase';
import { useMenuData } from '../hooks/useMenuData';
import {
  deleteCategory,
  deleteMenuItem,
  deleteOrderRecord,
  resetDemoStore,
  saveCategory,
  saveMenuItem,
  seedSampleMenuToFirebase,
  subscribeToOrders,
  swapSortOrders,
  updateOrderStatus,
  updateSettings,
  uploadMenuImage,
} from '../services/menuService';
import VegBadge from '../components/VegBadge';
import MenuImage from '../components/MenuImage';
import OrderSoundCards from '../components/OrderSoundCards';
import { formatCurrency } from '../utils/whatsapp';
import { shouldContainCategoryImage } from '../utils/imageFraming';
import {
  DEFAULT_DINE_IN_SOUND_TONE,
  DEFAULT_OUTSIDE_SOUND_TONE,
  getNotificationPermission,
  getToneForOrder,
  isBrowserNotificationSupported,
  isOutsideCafeOrder,
  playOrderBell,
  requestNotificationPermission,
  showAlertsEnabledNotification,
  showOrderNotification,
  triggerOrderAlert,
  unlockOrderAudio,
} from '../utils/orderAlert';

const AdminItemModal = lazy(() => import('../components/AdminItemModal'));
const AdminOrdersTab = lazy(() => import('../components/AdminOrdersTab'));
const QrCodePanel = lazy(() => import('../components/QrCodePanel'));

const INPUT_CLASS =
  'w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-[#B85028] focus:bg-white focus:ring-2 focus:ring-[#B85028]/15';

const TAB_META = {
  menu: {
    label: 'Menu Items',
    title: 'Menu Management',
    subtitle: 'Manage dishes, prices, availability, and daily specials.',
  },
  orders: {
    label: 'Orders',
    title: 'Live Orders & Sales',
    subtitle: 'Track incoming orders, update status, and view today’s revenue.',
  },
  categories: {
    label: 'Categories',
    title: 'Categories',
    subtitle: 'Organize menu sections and control storefront visibility.',
  },
  settings: {
    label: 'Café & WhatsApp',
    title: 'Café & WhatsApp Settings',
    subtitle: 'Configure branding, WhatsApp ordering, taxes, promos, and Wi-Fi.',
  },
  qr: {
    label: 'Print QR Code',
    title: 'Table & Counter QR Code',
    subtitle: 'Generate, preview, and export printable QR standees.',
  },
};

function readStoredFlag(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

function writeStoredFlag(key, value) {
  try {
    localStorage.setItem(key, String(Boolean(value)));
  } catch {
    // ignore storage quota errors
  }
}

export default function AdminDashboard() {
  const {
    settings,
    categories,
    items,
    mode,
    isEmptyDb,
    loading,
    error: loadError,
    refresh,
  } = useMenuData();

  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(!isFirebaseConfigured);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('menu'); // menu | categories | settings | qr
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // all | available | soldout | special
  const [viewHistory, setViewHistory] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // list | grid
  const [editingItem, setEditingItem] = useState(null);
  const [showItemModal, setShowItemModal] = useState(false);

  // Category form state
  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [newCatImageFit, setNewCatImageFit] = useState('');
  const [editingCat, setEditingCat] = useState(null);
  const [catBusy, setCatBusy] = useState(false);
  const [catUploadingTarget, setCatUploadingTarget] = useState(''); // '' | 'new' | 'edit'

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(settings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [togglingField, setTogglingField] = useState(''); // '' | 'is_open' | 'promo_enabled'
  const [statusNotice, setStatusNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState('');
  const [orderSound, setOrderSound] = useState(() =>
    readStoredFlag('cafe_qr_admin_order_sound', true)
  );
  const [repeatRing, setRepeatRing] = useState(() =>
    readStoredFlag('cafe_qr_admin_repeat_ring', true)
  );
  const [voiceAlert, setVoiceAlert] = useState(() =>
    readStoredFlag('cafe_qr_admin_voice_alert', true)
  );
  const [notificationPermission, setNotificationPermission] = useState(() =>
    getNotificationPermission()
  );
  const [desktopAlerts, setDesktopAlerts] = useState(() =>
    getNotificationPermission() === 'granted' &&
    readStoredFlag('cafe_qr_admin_desktop_alerts', true)
  );
  const [ringingOrderIds, setRingingOrderIds] = useState([]);
  const orderSoundRef = useRef(orderSound);
  const voiceAlertRef = useRef(voiceAlert);
  const desktopAlertsRef = useRef(desktopAlerts);
  const settingsRef = useRef(settings);
  const ordersReadyRef = useRef(false);
  const seenOrderIdsRef = useRef(new Set());
  const noticeTimerRef = useRef(null);
  const savedTimerRef = useRef(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    orderSoundRef.current = orderSound;
    writeStoredFlag('cafe_qr_admin_order_sound', orderSound);
  }, [orderSound]);

  useEffect(() => {
    writeStoredFlag('cafe_qr_admin_repeat_ring', repeatRing);
  }, [repeatRing]);

  useEffect(() => {
    voiceAlertRef.current = voiceAlert;
    writeStoredFlag('cafe_qr_admin_voice_alert', voiceAlert);
  }, [voiceAlert]);

  useEffect(() => {
    desktopAlertsRef.current = desktopAlerts;
    writeStoredFlag('cafe_qr_admin_desktop_alerts', desktopAlerts);
  }, [desktopAlerts]);

  useEffect(() => {
    const syncPermission = () => {
      const perm = getNotificationPermission();
      setNotificationPermission(perm);
      if (perm !== 'granted') {
        setDesktopAlerts(false);
      }
    };
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', syncPermission);
    return () => {
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', syncPermission);
    };
  }, []);

  useEffect(() => {
    const handleUnlock = () => {
      unlockOrderAudio().then((unlocked) => {
        if (unlocked) {
          window.removeEventListener('pointerdown', handleUnlock);
          window.removeEventListener('keydown', handleUnlock);
        }
      });
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    return () => {
      clearTimeout(noticeTimerRef.current);
      clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let active = true;
    let unsubscribe = () => {};

    Promise.all([getFirebaseAuth(), import('firebase/auth')]).then(
      ([auth, { onAuthStateChanged }]) => {
        if (!active || !auth) return;
        unsubscribe = onAuthStateChanged(auth, (user) => {
          setSession(user);
          setAuthChecked(true);
          if (user && loadError) {
            refresh();
          }
        });
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadError, refresh]);

  useEffect(() => {
    if (isFirebaseConfigured && !session) return;

    let active = true;
    const unsubscribe = subscribeToOrders({
      onData: (nextOrders) => {
        if (!active) return;
        setOrders(nextOrders);
        setOrdersError('');
        if (!ordersReadyRef.current) {
          ordersReadyRef.current = true;
          seenOrderIdsRef.current = new Set(nextOrders.map((o) => o.id));
          return;
        }
        setRingingOrderIds((prev) => {
          if (prev.length === 0) return prev;
          const stillNewIds = new Set(
            nextOrders
              .filter((o) => (o.status || 'new') === 'new')
              .map((o) => o.id)
          );
          const filtered = prev.filter((id) => stillNewIds.has(id));
          return filtered.length === prev.length ? prev : filtered;
        });
        const incomingNew = nextOrders.filter(
          (o) => !seenOrderIdsRef.current.has(o.id)
        );
        if (incomingNew.length > 0) {
          incomingNew.forEach((o) => seenOrderIdsRef.current.add(o.id));
          const freshUnacceptedIds = incomingNew
            .filter((o) => (o.status || 'new') === 'new')
            .map((o) => o.id);
          if (freshUnacceptedIds.length > 0) {
            setRingingOrderIds((prev) => [
              ...new Set([...prev, ...freshUnacceptedIds]),
            ]);
          }
          const latestOrder = incomingNew[0];
          const outsideOrder = isOutsideCafeOrder(latestOrder);
          if (orderSoundRef.current) {
            triggerOrderAlert(latestOrder, {
              voiceEnabled: voiceAlertRef.current,
              toneId: getToneForOrder(latestOrder),
            });
          }
          if (desktopAlertsRef.current && getNotificationPermission() === 'granted') {
            showOrderNotification(latestOrder, {
              cafeName: settingsRef.current?.cafe_name || '',
              currency: settingsRef.current?.currency_symbol || '₹',
              onClick: () => setActiveTab('orders'),
            });
          }
          flashNotice(
            `${outsideOrder ? 'Outside Café Order' : 'In-Café / Dine-In Order'} received: ${latestOrder.orderId || ''}`
          );
        }
      },
      onError: (err) => {
        if (active) {
          setOrdersError(err?.message || 'Unable to load orders.');
        }
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [session]);

  const latestRingingOrder = useMemo(() => {
    if (ringingOrderIds.length === 0) return null;
    const ringingSet = new Set(ringingOrderIds);
    return orders.find((o) => ringingSet.has(o.id)) || null;
  }, [orders, ringingOrderIds]);

  const latestRingingTone = getToneForOrder(latestRingingOrder);

  useEffect(() => {
    if (!orderSound || !repeatRing || ringingOrderIds.length === 0) return;
    const intervalId = window.setInterval(() => {
      playOrderBell(latestRingingTone);
    }, 7000);
    return () => window.clearInterval(intervalId);
  }, [orderSound, repeatRing, ringingOrderIds.length, latestRingingTone]);

  const flashNotice = (msg) => {
    clearTimeout(noticeTimerRef.current);
    setErrorNotice('');
    setStatusNotice(msg);
    noticeTimerRef.current = setTimeout(() => setStatusNotice(''), 3500);
  };

  const showError = (err, fallback) => {
    const msg = err?.message || fallback;
    setErrorNotice(msg);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const [auth, { signInWithEmailAndPassword }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth'),
      ]);
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
    } catch (err) {
      setAuthError(err?.message || 'Invalid email or password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured) {
      const [auth, { signOut }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth'),
      ]);
      if (auth) await signOut(auth);
    }
  };

  const menuStats = useMemo(() => {
    let available = 0;
    let soldOut = 0;
    let specials = 0;
    for (const item of items) {
      if (item.is_available) available += 1;
      else soldOut += 1;
      if (item.is_special) specials += 1;
    }
    const activeCategories = categories.filter((c) => c.is_active !== false).length;
    return {
      total: items.length,
      available,
      soldOut,
      specials,
      activeCategories,
      totalCategories: categories.length,
    };
  }, [items, categories]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter !== 'all' && item.category_id !== catFilter) return false;
      if (statusFilter === 'available' && !item.is_available) return false;
      if (statusFilter === 'soldout' && item.is_available) return false;
      if (statusFilter === 'special' && !item.is_special) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, catFilter, statusFilter]);

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const itemCountByCategory = useMemo(() => {
    const counts = new Map();
    for (const item of items) {
      counts.set(item.category_id, (counts.get(item.category_id) || 0) + 1);
    }
    return counts;
  }, [items]);

  const todayStats = useMemo(() => {
    const todayStr = new Date().toDateString();
    let count = 0;
    let revenue = 0;
    let newCount = 0;
    for (const ord of orders) {
      if ((ord.status || 'new') === 'new') newCount += 1;
      if (ord.status !== 'cancelled' && ord.createdAt) {
        const d = new Date(ord.createdAt);
        if (!Number.isNaN(d.getTime()) && d.toDateString() === todayStr) {
          count += 1;
          revenue += Number(ord.total || 0);
        }
      }
    }
    return { count, revenue, newCount };
  }, [orders]);

  const defaultTitleRef = useRef(
    typeof document !== 'undefined' ? document.title : 'RC X Factor — Digital Café Menu'
  );

  useEffect(() => {
    const baseTitle = `${settings.cafe_name || 'Digital Menu'} Admin`;
    document.title =
      todayStats.newCount > 0 ? `(${todayStats.newCount} New) ${baseTitle}` : baseTitle;
  }, [todayStats.newCount, settings.cafe_name]);

  useEffect(() => {
    const initialTitle = defaultTitleRef.current;
    return () => {
      document.title = initialTitle;
    };
  }, []);

  const handleToggleOrderSound = async () => {
    const next = !orderSound;
    setOrderSound(next);
    if (next) {
      await unlockOrderAudio();
      await playOrderBell(DEFAULT_DINE_IN_SOUND_TONE);
    } else {
      setRingingOrderIds([]);
    }
    flashNotice(`Order sound turned ${next ? 'ON' : 'OFF'}.`);
  };

  const handleToggleRepeatRing = async () => {
    const next = !repeatRing;
    await unlockOrderAudio();
    setRepeatRing(next);
    flashNotice(`Repeat ring turned ${next ? 'ON' : 'OFF'}.`);
  };

  const handleToggleVoiceAlert = async () => {
    const next = !voiceAlert;
    setVoiceAlert(next);
    await unlockOrderAudio();
    flashNotice(`Voice hint turned ${next ? 'ON' : 'OFF'}.`);
  };

  const handleToggleDesktopAlerts = async () => {
    if (!isBrowserNotificationSupported()) {
      showError(null, 'Browser desktop notifications are not supported on this browser.');
      return;
    }

    if (desktopAlerts) {
      setDesktopAlerts(false);
      flashNotice('Desktop popup notifications turned OFF.');
      return;
    }

    const perm = await requestNotificationPermission();
    setNotificationPermission(perm);

    if (perm === 'granted') {
      setDesktopAlerts(true);
      showAlertsEnabledNotification(settings.cafe_name || '');
      flashNotice('Desktop popup notifications enabled!');
      return;
    }

    setDesktopAlerts(false);
    if (perm === 'denied') {
      showError(
        null,
        'Notifications are blocked by your browser. Click the site info/lock icon in the address bar and allow Notifications.'
      );
    } else {
      flashNotice('Notification permission was dismissed.');
    }
  };

  const handleToggleSettingFlag = async (field, nextValue, noticeMsg, errorFallback) => {
    if (togglingField) return;
    setTogglingField(field);
    try {
      await updateSettings({ ...settings, [field]: nextValue });
      flashNotice(noticeMsg);
    } catch (err) {
      showError(err, errorFallback);
    } finally {
      setTogglingField('');
    }
  };

  const handleToggleCafeOpen = () => {
    const nextOpen = settings.is_open === false;
    handleToggleSettingFlag(
      'is_open',
      nextOpen,
      nextOpen
        ? 'Café is now OPEN for WhatsApp orders.'
        : 'Café is now PAUSED for new orders.',
      'Failed to update store status.'
    );
  };

  const handleTogglePromoToday = () => {
    const currentlyEnabled = settings.promo_enabled !== false;
    if (currentlyEnabled) {
      handleToggleSettingFlag(
        'promo_enabled',
        false,
        'Promo code turned OFF for today.',
        'Failed to update promo status.'
      );
      return;
    }

    const hasValidPromo =
      Boolean(settings.promo_code?.trim()) &&
      Number(settings.promo_discount_percent || 0) > 0;
    if (!hasValidPromo) {
      setSettingsForm((prev) => ({ ...prev, promo_enabled: true }));
      navigateAdmin({ tab: 'settings' });
      flashNotice('Set your Promo Code and Discount % below, then save.');
      return;
    }

    handleToggleSettingFlag(
      'promo_enabled',
      true,
      `Promo code ${settings.promo_code.trim().toUpperCase()} (${settings.promo_discount_percent}% off) is ON today.`,
      'Failed to enable promo code.'
    );
  };

  const handleToggleAvailable = async (item) => {
    try {
      await saveMenuItem({ ...item, is_available: !item.is_available });
      flashNotice(
        `${item.name} marked ${!item.is_available ? 'In Stock' : 'Sold Out'}.`
      );
    } catch (err) {
      showError(err, 'Failed to update availability.');
    }
  };

  const handleToggleSpecial = async (item) => {
    try {
      await saveMenuItem({ ...item, is_special: !item.is_special });
      flashNotice(
        `${item.name} ${!item.is_special ? "added to Today's Specials" : 'removed from Specials'}.`
      );
    } catch (err) {
      showError(err, 'Failed to update special status.');
    }
  };

  const handleSaveItem = async (payload) => {
    await saveMenuItem(payload);
    flashNotice(`Saved "${payload.name}" to live menu.`);
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await deleteMenuItem(item.id);
      flashNotice(`Deleted "${item.name}".`);
    } catch (err) {
      showError(err, 'Failed to delete item.');
    }
  };

  const handleCategoryImageFile = async (e, target) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCatUploadingTarget(target);
    setErrorNotice('');
    try {
      const url = await uploadMenuImage(file);
      if (target === 'new') {
        setNewCatImage(url);
      } else {
        setEditingCat((prev) => (prev ? { ...prev, image_url: url } : prev));
      }
      flashNotice('Category photo uploaded.');
    } catch (err) {
      showError(err, 'Category image upload failed.');
    } finally {
      setCatUploadingTarget('');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCatBusy(true);
    try {
      await saveCategory({
        name: newCatName.trim(),
        image_url: newCatImage.trim(),
        image_fit: newCatImageFit,
        sort_order: categories.length + 1,
        is_active: true,
      });
      setNewCatName('');
      setNewCatImage('');
      setNewCatImageFit('');
      flashNotice('Category added.');
    } catch (err) {
      showError(err, 'Failed to add category.');
    } finally {
      setCatBusy(false);
    }
  };

  const handleSaveCategoryEdit = async (e) => {
    e.preventDefault();
    if (!editingCat?.name?.trim()) return;
    setCatBusy(true);
    try {
      await saveCategory({
        ...editingCat,
        name: editingCat.name.trim(),
        image_url: (editingCat.image_url || '').trim(),
      });
      setEditingCat(null);
      flashNotice('Category updated.');
    } catch (err) {
      showError(err, 'Failed to update category.');
    } finally {
      setCatBusy(false);
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await saveCategory({ ...cat, is_active: !cat.is_active });
      flashNotice(
        `${cat.name} is now ${!cat.is_active ? 'visible' : 'hidden'} on menu.`
      );
    } catch (err) {
      showError(err, 'Failed to update category.');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (
      !window.confirm(
        `Delete category "${cat.name}" and all items inside it?`
      )
    ) {
      return;
    }
    try {
      await deleteCategory(cat.id);
      flashNotice(`Deleted category "${cat.name}".`);
    } catch (err) {
      showError(err, 'Failed to delete category.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await updateSettings(settingsForm);
      clearTimeout(savedTimerRef.current);
      setSettingsSaved(true);
      flashNotice('Café & WhatsApp settings updated.');
      savedTimerRef.current = setTimeout(() => setSettingsSaved(false), 2500);
    } catch (err) {
      showError(err, 'Failed to save café settings.');
    }
  };

  const handleSeedDemo = async () => {
    if (
      !isEmptyDb &&
      !window.confirm(
        'Sync missing default items and photos from code into Firebase? Existing Café & WhatsApp settings will be kept untouched.'
      )
    ) {
      return;
    }
    setSeeding(true);
    try {
      await seedSampleMenuToFirebase();
      flashNotice('Synced starter menu & photos to Firebase!');
    } catch (err) {
      showError(err, 'Failed to seed sample menu.');
    } finally {
      setSeeding(false);
    }
  };

  const handleMoveDoc = async (collectionName, list, index, delta) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    try {
      await swapSortOrders(collectionName, list[index], list[targetIdx]);
      flashNotice('Order updated.');
    } catch (err) {
      showError(err, 'Failed to reorder.');
    }
  };

  const handleUpdateOrderStatus = async (orderDocId, nextStatus) => {
    try {
      await updateOrderStatus(orderDocId, nextStatus);
      flashNotice(`Order marked as ${nextStatus}.`);
    } catch (err) {
      showError(err, 'Failed to update order status.');
    }
  };

  const handleDeleteOrder = async (order) => {
    if (!window.confirm(`Delete order record ${order.orderId}?`)) return;
    try {
      await deleteOrderRecord(order.id);
      flashNotice(`Deleted order ${order.orderId}.`);
    } catch (err) {
      showError(err, 'Failed to delete order.');
    }
  };

  const handleResetDemo = () => {
    resetDemoStore();
    flashNotice('Demo menu reset to defaults.');
  };

  const navigateAdmin = ({
    tab = activeTab,
    cat = catFilter,
    status = statusFilter,
    queryText = search,
  }) => {
    if (
      tab === activeTab &&
      cat === catFilter &&
      status === statusFilter &&
      queryText === search
    ) {
      return;
    }
    setViewHistory((prev) => [
      ...prev.slice(-14),
      { activeTab, catFilter, statusFilter, search },
    ]);
    setActiveTab(tab);
    setCatFilter(cat);
    setStatusFilter(status);
    setSearch(queryText);
  };

  const handleGoBack = () => {
    if (viewHistory.length > 0) {
      const previous = viewHistory[viewHistory.length - 1];
      setViewHistory((prev) => prev.slice(0, -1));
      setActiveTab(previous.activeTab);
      setCatFilter(previous.catFilter);
      setStatusFilter(previous.statusFilter);
      setSearch(previous.search);
      return;
    }
    if (catFilter !== 'all' || statusFilter !== 'all' || search) {
      setCatFilter('all');
      setStatusFilter('all');
      setSearch('');
      return;
    }
    if (activeTab !== 'menu') {
      setActiveTab('menu');
    }
  };

  const jumpToMenuFilter = (filter) => {
    navigateAdmin({ tab: 'menu', cat: 'all', status: filter });
  };

  const jumpToCategoryMenu = (catId) => {
    navigateAdmin({ tab: 'menu', cat: catId, status: 'all', queryText: '' });
  };

  if (!authChecked || loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F6F3] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-sm font-semibold text-stone-700 shadow-xs">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#B85028] border-t-transparent" />
          Loading Admin Console...
        </div>
      </div>
    );
  }

  // Firebase Auth Login Gate
  if (isFirebaseConfigured && !session) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F6F3] px-4 py-8 text-stone-900">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B85028] text-white shadow-xs">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B85028]">
                  Admin Console
                </p>
                <p className="text-sm font-bold text-stone-900">
                  {settings.cafe_name || 'Digital Menu'}
                </p>
              </div>
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-50 hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Menu
            </Link>
          </div>

          <h1 className="text-xl font-bold tracking-tight text-stone-900">
            Sign in to your dashboard
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-stone-500">
            Authenticate with your Firebase Admin credentials to manage items,
            categories, and store settings.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@yourcafe.com"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className={INPUT_CLASS}
              />
            </div>

            {authError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B85028] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#9F421E] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {authLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const currency = settings.currency_symbol || '₹';
  const isCafeOpen = settings.is_open !== false;
  const hasConfiguredPromo =
    Boolean(settings.promo_code?.trim()) &&
    Number(settings.promo_discount_percent || 0) > 0;
  const isPromoActiveToday = settings.promo_enabled !== false && hasConfiguredPromo;
  const navItems = [
    { id: 'menu', label: 'Menu Items', shortLabel: 'Menu', badge: items.length, icon: Coffee },
    {
      id: 'orders',
      label: 'Orders',
      shortLabel: 'Orders',
      badge: todayStats.newCount > 0 ? todayStats.newCount : orders.length,
      icon: Receipt,
    },
    { id: 'categories', label: 'Categories', shortLabel: 'Categories', badge: categories.length, icon: FolderOpen },
    { id: 'settings', label: 'Café & WhatsApp', shortLabel: 'Settings', icon: Settings },
    { id: 'qr', label: 'Print QR Code', shortLabel: 'QR Code', icon: QrCode },
  ];
  const currentMeta = TAB_META[activeTab];
  const previousEntry = viewHistory[viewHistory.length - 1];
  const canGoBack =
    viewHistory.length > 0 ||
    activeTab !== 'menu' ||
    catFilter !== 'all' ||
    statusFilter !== 'all';
  const backLabel = previousEntry
    ? `Back to ${TAB_META[previousEntry.activeTab]?.label || 'Previous'}`
    : catFilter !== 'all' || statusFilter !== 'all'
      ? 'Back to All Items'
      : 'Back to Menu Items';

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F7F6F3] text-stone-900 lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-stone-200 lg:bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-stone-100 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B85028] text-white shadow-xs">
            <Store className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-stone-900">
              {settings.cafe_name}
            </p>
            <p className="text-[11px] font-medium text-stone-500">
              Menu &amp; QR Console
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Workspace
          </p>
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateAdmin({ tab: tab.id })}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-[#FDF3EE] text-[#B85028]'
                    : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-[#B85028]' : 'text-stone-400'
                    }`}
                  />
                  {tab.label}
                </span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active
                        ? 'bg-[#FCE7DD] text-[#9F421E]'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-stone-100 p-3">
          <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-stone-500">Sync Mode</p>
              <p className="truncate text-xs font-bold text-stone-800">
                {mode === 'firebase' ? 'Firebase Live' : 'Local Demo'}
              </p>
            </div>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                mode === 'firebase' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </div>

          <Link
            to="/"
            className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            <span className="flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-stone-500" />
              View Live Menu
            </span>
            <ExternalLink className="h-3 w-3 text-stone-400" />
          </Link>

          {isFirebaseConfigured && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-stone-600 transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3.5">
            <div className="flex items-center justify-between gap-2 sm:min-w-0 sm:flex-1">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                {canGoBack && (
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition hover:bg-stone-50 hover:text-stone-900 sm:px-3"
                    title={backLabel}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{backLabel}</span>
                    <span className="sm:hidden">Back</span>
                  </button>
                )}
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B85028] text-white ${canGoBack ? 'hidden' : 'lg:hidden'}`}>
                  <Store className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold tracking-tight text-stone-900 sm:text-lg">
                    {currentMeta.title}
                  </h1>
                  <p className="hidden truncate text-xs text-stone-500 sm:block">
                    {currentMeta.subtitle}
                  </p>
                </div>
              </div>

              {/* Compact Mobile Utility Buttons */}
              <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition hover:bg-stone-50"
                  title="View Live Menu"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Menu</span>
                </Link>

                {isFirebaseConfigured && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white p-1.5 text-stone-700 transition hover:bg-stone-50"
                    title="Sign Out"
                    aria-label="Sign Out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* 1-Tap Promo Code Today Pill */}
              <button
                type="button"
                onClick={handleTogglePromoToday}
                disabled={Boolean(togglingField)}
                title="Click to enable or disable today's promo code for customers"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition sm:px-3 sm:py-1.5 sm:text-xs ${
                  isPromoActiveToday
                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Tag className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {isPromoActiveToday
                    ? `Promo: ${settings.promo_code.trim().toUpperCase()} (${settings.promo_discount_percent}%)`
                    : 'Promo: Off Today'}
                </span>
              </button>

              {/* 1-Tap Café Open / Closed Pill */}
              <button
                type="button"
                onClick={handleToggleCafeOpen}
                disabled={Boolean(togglingField)}
                title="Click to open or pause incoming WhatsApp orders"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                  isCafeOpen
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isCafeOpen ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span>{isCafeOpen ? 'Accepting Orders' : 'Orders Paused'}</span>
              </button>

              <Link
                to="/"
                className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:inline-flex lg:hidden"
              >
                <Eye className="h-3.5 w-3.5" />
                Live Menu
              </Link>

              {isFirebaseConfigured && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:inline-flex lg:hidden"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              )}
            </div>
          </div>

          {/* Demo Mode Notice */}
          {mode === 'demo' && (
            <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
              <strong>Local Demo Mode:</strong> Changes save in this browser only. Add{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                VITE_FIREBASE_*
              </code>{' '}
              keys in <code className="font-mono text-[11px]">.env</code> to sync live across devices.
            </div>
          )}
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-3.5 pb-24 pt-4 sm:space-y-6 sm:px-6 sm:py-6 lg:pb-8">
          {/* Initial Load Error Banner */}
          {loadError && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="space-y-1">
                <p className="font-bold">{loadError}</p>
                {String(loadError)
                  .toLowerCase()
                  .includes('permission') && (
                  <p className="text-rose-800">
                    Make sure you pasted <code>firebase/firestore.rules</code> into{' '}
                    <strong>Firebase Console → Firestore Database → Rules</strong> and
                    clicked <strong>Publish</strong>.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Overview KPI Cards */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => navigateAdmin({ tab: 'orders' })}
              className="group col-span-2 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-[#B85028]/50 hover:shadow-sm sm:col-span-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">Orders Today</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF3EE] text-[#B85028]">
                  <Receipt className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
                {todayStats.count}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#2E5A44]">
                {formatCurrency(todayStats.revenue, currency)} revenue
                {todayStats.newCount > 0 ? ` • ${todayStats.newCount} new` : ''}
              </p>
            </button>

            <button
              type="button"
              onClick={() => jumpToMenuFilter('all')}
              className="group rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-[#B85028]/50 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">Total Items</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF3EE] text-[#B85028]">
                  <Coffee className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
                {menuStats.total}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-stone-500">
                {menuStats.available} in stock
              </p>
            </button>

            <button
              type="button"
              onClick={() => jumpToMenuFilter('soldout')}
              className="group rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-rose-300 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">Sold Out</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <EyeOff className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
                {menuStats.soldOut}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-stone-500">
                Click to restock
              </p>
            </button>

            <button
              type="button"
              onClick={() => jumpToMenuFilter('special')}
              className="group rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-amber-300 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">
                  Today&apos;s Specials
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Sparkles className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
                {menuStats.specials}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-stone-500">
                Featured on home
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigateAdmin({ tab: 'categories' })}
              className="group rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-[#2E5A44]/40 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">Categories</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF5F0] text-[#2E5A44]">
                  <FolderOpen className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
                {menuStats.activeCategories}
                <span className="text-sm font-medium text-stone-400">
                  /{menuStats.totalCategories}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-stone-500">
                Active sections
              </p>
            </button>
          </section>

          {/* TAB 1: DAILY MENU */}
          {activeTab === 'menu' && (
            <div className="space-y-4">
              {/* Filter & Action Toolbar */}
              <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
                {(viewHistory.length > 0 || catFilter !== 'all' || statusFilter !== 'all') && (
                  <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      {backLabel}
                    </button>
                    {catFilter !== 'all' && (
                      <span className="truncate text-xs font-semibold text-[#B85028]">
                        {categoryById.get(catFilter)?.name || 'Category'}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-1 flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search menu items..."
                        className="w-full rounded-xl border border-stone-200 bg-stone-50/70 py-2 pl-9 pr-3 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-[#B85028] focus:bg-white focus:ring-2 focus:ring-[#B85028]/15"
                      />
                    </div>
                    <select
                      value={catFilter}
                      onChange={(e) => setCatFilter(e.target.value)}
                      className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-800 outline-none transition focus:border-[#B85028] focus:bg-white sm:max-w-[220px]"
                    >
                      <option value="all">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* View Switcher */}
                    <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5">
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          viewMode === 'list'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                        title="List view"
                      >
                        <List className="h-3.5 w-3.5" />
                        List
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          viewMode === 'grid'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                        title="Grid view"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Grid
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setShowItemModal(true);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B85028] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9F421E] sm:flex-none"
                    >
                      <Plus className="h-4 w-4" />
                      Add Menu Item
                    </button>
                  </div>
                </div>

                {/* Quick Status Filter Chips */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: `All (${items.length})` },
                      { id: 'available', label: `In Stock (${menuStats.available})` },
                      { id: 'soldout', label: `Sold Out (${menuStats.soldOut})` },
                      { id: 'special', label: `Specials (${menuStats.specials})` },
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setStatusFilter(chip.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          statusFilter === chip.id
                            ? 'bg-stone-900 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    {catFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setCatFilter('all')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FDF3EE] px-2.5 py-1 text-xs font-semibold text-[#B85028] transition hover:bg-[#FCE7DD]"
                        title="Clear category filter"
                      >
                        <span>{categoryById.get(catFilter)?.name || 'Category'}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    )}
                    <p>
                      Showing <strong className="text-stone-800">{filteredItems.length}</strong>{' '}
                      items
                    </p>
                  </div>
                </div>
              </div>

              {/* Empty / No Match States */}
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                  <Database className="mx-auto h-9 w-9 text-[#B85028]" />
                  <h3 className="mt-3 text-base font-bold text-stone-900">
                    Your menu is currently empty
                  </h3>
                  <p className="mt-1 text-xs text-stone-500">
                    Load the starter café menu with 1 click or add your own items.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                    {mode === 'firebase' && (
                      <button
                        type="button"
                        onClick={handleSeedDemo}
                        disabled={seeding}
                        className="rounded-xl bg-[#B85028] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9F421E] disabled:opacity-60"
                      >
                        {seeding ? 'Syncing Menu...' : 'Load Starter Menu to Firebase'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setShowItemModal(true);
                      }}
                      className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      Add Item Manually
                    </button>
                  </div>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                  <Search className="mx-auto h-8 w-8 text-stone-400" />
                  <h3 className="mt-3 text-base font-bold text-stone-900">
                    No matching items found
                  </h3>
                  <p className="mt-1 text-xs text-stone-500">
                    Try clearing your search or resetting the category/status filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCatFilter('all');
                      setStatusFilter('all');
                    }}
                    className="mt-4 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : viewMode === 'grid' ? (
                /* GRID VIEW */
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredItems.map((item) => {
                    const cat = categoryById.get(item.category_id);
                    const thumbUrl = item.image_url || cat?.image_url;
                    const thumbFit = item.image_url ? item.image_fit : 'cover';
                    const thumbPos =
                      item.image_position || cat?.image_position || 'center';

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition hover:shadow-sm ${
                          item.is_available
                            ? 'border-stone-200'
                            : 'border-stone-200 bg-stone-50/70 opacity-85'
                        }`}
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            {thumbUrl ? (
                              <MenuImage
                                src={thumbUrl}
                                alt={item.name}
                                fit={thumbFit}
                                position={thumbPos}
                                className="h-16 w-16 shrink-0 rounded-xl ring-1 ring-stone-200"
                              />
                            ) : (
                              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
                                <Coffee className="h-6 w-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <VegBadge isVeg={item.is_veg} />
                                <h4 className="truncate text-sm font-bold text-stone-900">
                                  {item.name}
                                </h4>
                              </div>
                              <p className="mt-0.5 text-xs text-stone-500">
                                {cat?.name || 'Uncategorized'}
                              </p>
                              <p className="mt-1.5 text-sm font-bold text-stone-900">
                                {formatCurrency(item.price, currency)}
                              </p>
                            </div>
                          </div>

                          {(item.is_bestseller ||
                            item.variants?.length > 0 ||
                            item.addons?.length > 0) && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {item.is_bestseller && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3EE] px-2 py-0.5 text-[10px] font-semibold text-[#B85028]">
                                  <Award className="h-3 w-3" />
                                  Bestseller
                                </span>
                              )}
                              {item.variants?.length > 0 && (
                                <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                                  {item.variants.length} sizes
                                </span>
                              )}
                              {item.addons?.length > 0 && (
                                <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                                  {item.addons.length} add-ons
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleAvailable(item)}
                              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                item.is_available
                                  ? 'bg-[#EEF5F0] text-[#2E5A44] ring-1 ring-[#C8DFCE] hover:bg-[#E1EFE5]'
                                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100'
                              }`}
                            >
                              {item.is_available ? 'In Stock' : 'Sold Out'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSpecial(item)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                item.is_special
                                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                  : 'border border-stone-200 text-stone-500 hover:bg-stone-50'
                              }`}
                              title="Toggle Today's Special"
                            >
                              <Sparkles className="h-3 w-3" />
                              Special
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setShowItemModal(true);
                              }}
                              className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                              title="Edit item"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item)}
                              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Delete item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* LIST VIEW */
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
                  <div className="divide-y divide-stone-100">
                    {filteredItems.map((item, idx) => {
                      const cat = categoryById.get(item.category_id);
                      const thumbUrl = item.image_url || cat?.image_url;
                      const thumbFit = item.image_url ? item.image_fit : 'cover';
                      const thumbPos =
                        item.image_position || cat?.image_position || 'center';

                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col justify-between gap-3 px-4 py-3.5 transition hover:bg-stone-50/70 sm:flex-row sm:items-center ${
                            !item.is_available ? 'bg-stone-50/50' : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            {thumbUrl ? (
                              <MenuImage
                                src={thumbUrl}
                                alt={item.name}
                                fit={thumbFit}
                                position={thumbPos}
                                className="h-12 w-12 shrink-0 rounded-xl ring-1 ring-stone-200"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
                                <Coffee className="h-5 w-5" />
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <VegBadge isVeg={item.is_veg} />
                                <h4 className="truncate text-sm font-bold text-stone-900">
                                  {item.name}
                                </h4>
                                {item.is_bestseller && (
                                  <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FDF3EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#B85028]">
                                    <Award className="h-2.5 w-2.5" />
                                    Bestseller
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500">
                                <span>{cat?.name || 'Uncategorized'}</span>
                                <span className="text-stone-300">•</span>
                                <strong className="font-semibold text-stone-900">
                                  {formatCurrency(item.price, currency)}
                                </strong>
                                {item.variants?.length > 0 && (
                                  <>
                                    <span className="text-stone-300">•</span>
                                    <span>{item.variants.length} sizes</span>
                                  </>
                                )}
                                {item.addons?.length > 0 && (
                                  <>
                                    <span className="text-stone-300">•</span>
                                    <span>{item.addons.length} add-ons</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Row Actions */}
                          <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                            <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveDoc('menuItems', filteredItems, idx, -1)}
                                className="rounded-md p-1 text-stone-500 transition hover:bg-white hover:text-stone-900 disabled:opacity-30"
                                title="Move up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === filteredItems.length - 1}
                                onClick={() => handleMoveDoc('menuItems', filteredItems, idx, 1)}
                                className="rounded-md p-1 text-stone-500 transition hover:bg-white hover:text-stone-900 disabled:opacity-30"
                                title="Move down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleAvailable(item)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                item.is_available
                                  ? 'bg-[#EEF5F0] text-[#2E5A44] ring-1 ring-[#C8DFCE] hover:bg-[#E1EFE5]'
                                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100'
                              }`}
                            >
                              {item.is_available ? 'In Stock' : 'Sold Out'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSpecial(item)}
                              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                item.is_special
                                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                  : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                              }`}
                            >
                              <Sparkles className="h-3 w-3" />
                              Special
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setShowItemModal(true);
                              }}
                              className="rounded-lg border border-stone-200 bg-white p-2 text-stone-600 transition hover:bg-stone-50 hover:text-stone-900"
                              title="Edit item"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item)}
                              className="rounded-lg border border-stone-200 bg-white p-2 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Advanced Database Utilities (Protected for Client Handover) */}
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-stone-800">
                    Starter Data Utilities
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {mode === 'firebase'
                      ? 'Only needed when importing default items or missing photos from code.'
                      : 'Restore the local browser demo catalog to its default state.'}
                  </p>
                </div>

                {mode === 'firebase' ? (
                  <button
                    type="button"
                    onClick={handleSeedDemo}
                    disabled={seeding}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
                  >
                    <Database className="h-3.5 w-3.5 text-[#B85028]" />
                    {seeding
                      ? 'Syncing Menu...'
                      : isEmptyDb
                        ? 'Load Starter Menu to Firebase'
                        : 'Sync Default Menu & Photos'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo Data
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB: LIVE ORDERS */}
          {activeTab === 'orders' && (
            <Suspense
              fallback={
                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs font-semibold text-stone-500">
                  Loading live orders...
                </div>
              }
            >
              <AdminOrdersTab
                orders={orders}
                ordersError={ordersError}
                currency={currency}
                soundEnabled={orderSound}
                repeatEnabled={repeatRing}
                voiceEnabled={voiceAlert}
                desktopAlertsEnabled={desktopAlerts}
                notificationPermission={notificationPermission}
                onToggleSound={handleToggleOrderSound}
                onToggleRepeat={handleToggleRepeatRing}
                onToggleVoice={handleToggleVoiceAlert}
                onToggleDesktopAlerts={handleToggleDesktopAlerts}
                onUpdateStatus={handleUpdateOrderStatus}
                onDeleteOrder={handleDeleteOrder}
                onBack={handleGoBack}
                backLabel={backLabel}
              />
            </Suspense>
          )}

          {/* TAB 2: CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="space-y-5">
              {/* Add Category Card */}
              <form
                onSubmit={handleAddCategory}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                    <FolderPlus className="h-3.5 w-3.5 text-[#B85028]" />
                    Create Category
                  </p>
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {backLabel}
                  </button>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Category name (e.g. Cold Coffee, Snacks)"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={newCatImage}
                      onChange={(e) => setNewCatImage(e.target.value)}
                      placeholder="Photo URL or /images/... (optional)"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {newCatImage && (
                        <img
                          src={newCatImage}
                          alt="Category preview"
                          className={`h-10 w-10 rounded-lg ring-1 ring-stone-200 ${
                            shouldContainCategoryImage({
                              name: newCatName,
                              image_url: newCatImage,
                              image_fit: newCatImageFit,
                            })
                              ? 'bg-[#141210] object-contain p-0.5'
                              : 'bg-stone-100 object-cover'
                          }`}
                        />
                      )}
                      <select
                        value={newCatImageFit}
                        onChange={(e) => setNewCatImageFit(e.target.value)}
                        aria-label="Category photo framing"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 outline-none focus:border-[#B85028] focus:bg-white"
                      >
                        <option value="">Framing: Auto (Smart Fit)</option>
                        <option value="cover">Fill Card (Cover)</option>
                        <option value="contain">Fit Whole Image (Contain)</option>
                      </select>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100">
                        <ImagePlus className="h-3.5 w-3.5 text-[#B85028]" />
                        {catUploadingTarget === 'new' ? 'Uploading...' : 'Upload Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleCategoryImageFile(e, 'new')}
                          disabled={catUploadingTarget === 'new'}
                          className="hidden"
                        />
                      </label>
                      {newCatImage && (
                        <button
                          type="button"
                          onClick={() => setNewCatImage('')}
                          className="text-xs font-semibold text-stone-500 hover:text-rose-600"
                        >
                          Remove photo
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={catBusy || catUploadingTarget === 'new'}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#B85028] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9F421E] disabled:opacity-60"
                    >
                      <Plus className="h-4 w-4" />
                      Add Category
                    </button>
                  </div>
                </div>
              </form>

              {/* Category Cards Grid */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {categories.map((cat, idx) =>
                  editingCat?.id === cat.id ? (
                    <form
                      key={cat.id}
                      onSubmit={handleSaveCategoryEdit}
                      className="space-y-3 rounded-2xl border-2 border-[#B85028] bg-white p-4 shadow-sm sm:col-span-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#B85028]">
                          Editing Category
                        </p>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Back
                        </button>
                      </div>
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <input
                          type="text"
                          value={editingCat.name}
                          onChange={(e) =>
                            setEditingCat({ ...editingCat, name: e.target.value })
                          }
                          placeholder="Category name"
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          value={editingCat.image_url || ''}
                          onChange={(e) =>
                            setEditingCat({
                              ...editingCat,
                              image_url: e.target.value,
                            })
                          }
                          placeholder="/images/pizza.jpg or https://..."
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {editingCat.image_url && (
                            <img
                              src={editingCat.image_url}
                              alt="Category preview"
                              className={`h-10 w-10 rounded-lg ring-1 ring-stone-200 ${
                                shouldContainCategoryImage(editingCat)
                                  ? 'bg-[#141210] object-contain p-0.5'
                                  : 'bg-stone-100 object-cover'
                              }`}
                            />
                          )}
                          <select
                            value={editingCat.image_fit || ''}
                            onChange={(e) =>
                              setEditingCat({
                                ...editingCat,
                                image_fit: e.target.value,
                              })
                            }
                            aria-label="Category photo framing"
                            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 outline-none focus:border-[#B85028] focus:bg-white"
                          >
                            <option value="">Framing: Auto (Smart Fit)</option>
                            <option value="cover">Fill Card (Cover)</option>
                            <option value="contain">Fit Whole Image (Contain)</option>
                          </select>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100">
                            <ImagePlus className="h-3.5 w-3.5 text-[#B85028]" />
                            {catUploadingTarget === 'edit' ? 'Uploading...' : 'Upload Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleCategoryImageFile(e, 'edit')}
                              disabled={catUploadingTarget === 'edit'}
                              className="hidden"
                            />
                          </label>
                          {editingCat.image_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCat({ ...editingCat, image_url: '' })
                              }
                              className="text-xs font-semibold text-stone-500 hover:text-rose-600"
                            >
                              Remove photo
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCat(null)}
                            className="rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={catBusy || catUploadingTarget === 'edit'}
                            className="rounded-xl bg-[#B85028] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9F421E] disabled:opacity-60"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div
                      key={cat.id}
                      onClick={() => jumpToCategoryMenu(cat.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          jumpToCategoryMenu(cat.id);
                        }
                      }}
                      className="group flex cursor-pointer flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs transition hover:border-[#B85028]/50 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        {cat.image_url ? (
                          <img
                            src={cat.image_url}
                            alt={cat.name}
                            loading="lazy"
                            decoding="async"
                            style={{
                              objectPosition: cat.image_position || 'center',
                            }}
                            className={`h-12 w-12 shrink-0 rounded-xl ring-1 ring-stone-200 ${
                              shouldContainCategoryImage(cat)
                                ? 'bg-[#141210] object-contain p-0.5'
                                : 'bg-stone-100 object-cover'
                            }`}
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
                            <Coffee className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-stone-900 transition group-hover:text-[#B85028]">
                            {cat.name}
                          </h4>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {itemCountByCategory.get(cat.id) || 0} items
                            <span className="ml-1.5 hidden font-semibold text-[#B85028] opacity-0 transition group-hover:opacity-100 sm:inline">
                              • View menu →
                            </span>
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-1.5 sm:shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveDoc('categories', categories, idx, -1)}
                            className="rounded-md p-1 text-stone-500 transition hover:bg-white hover:text-stone-900 disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={() => handleMoveDoc('categories', categories, idx, 1)}
                            className="rounded-md p-1 text-stone-500 transition hover:bg-white hover:text-stone-900 disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleCategory(cat)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                            cat.is_active !== false
                              ? 'bg-[#EEF5F0] text-[#2E5A44] ring-1 ring-[#C8DFCE] hover:bg-[#E1EFE5]'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                          }`}
                        >
                          {cat.is_active !== false ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Visible
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Hidden
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingCat({ ...cat })}
                          className="rounded-lg border border-stone-200 p-2 text-stone-600 transition hover:bg-stone-50 hover:text-stone-900"
                          title="Edit category"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="rounded-lg border border-stone-200 p-2 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete category"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CAFE & WHATSAPP SETTINGS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Section 1: Storefront & Branding */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-[#B85028]" />
                    <h2 className="text-sm font-bold text-stone-900">
                      Storefront &amp; Branding
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {backLabel}
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Café Name
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsForm.cafe_name || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          cafe_name: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Currency Symbol
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsForm.currency_symbol || '₹'}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          currency_symbol: e.target.value,
                        })
                      }
                      placeholder="₹ or $"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsForm.tagline || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          tagline: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Hero Subtitle
                    </label>
                    <input
                      type="text"
                      value={settingsForm.hero_subtitle || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          hero_subtitle: e.target.value,
                        })
                      }
                      placeholder="Sip • Savor • Smile"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Sub-brand Badge
                    </label>
                    <input
                      type="text"
                      value={settingsForm.sub_brand || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          sub_brand: e.target.value,
                        })
                      }
                      placeholder="CAFÉ & MORE"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Order ID Prefix
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={settingsForm.order_id_prefix || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          order_id_prefix: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="RCX"
                      className={`${INPUT_CLASS} uppercase`}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                      <Megaphone className="h-3.5 w-3.5 text-stone-400" />
                      Today&apos;s Announcement Banner
                    </label>
                    <input
                      type="text"
                      value={settingsForm.announcement_text || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          announcement_text: e.target.value,
                        })
                      }
                      placeholder="e.g. Happy Hour: 15% off all Cold Brews from 3–5 PM!"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: WhatsApp Ordering & Store Hours */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
                    <MessageSquare className="h-4 w-4 text-[#2E5A44]" />
                    <h2 className="text-sm font-bold text-stone-900">
                      WhatsApp Ordering
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                        WhatsApp Order Number (with Country Code, no +) *
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsForm.whatsapp_number || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            whatsapp_number: e.target.value,
                          })
                        }
                        placeholder="Enter WhatsApp number"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                          <Clock className="h-3.5 w-3.5 text-[#B85028]" />
                          Approx. Making Time (mins)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="180"
                          value={settingsForm.prep_time_mins ?? 15}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              prep_time_mins: Number(e.target.value || 0),
                            })
                          }
                          placeholder="15"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                          <Clock className="h-3.5 w-3.5 text-[#2E5A44]" />
                          Approx. Delivery Time (mins)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="180"
                          value={settingsForm.delivery_time_mins ?? 30}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              delivery_time_mins: Number(e.target.value || 0),
                            })
                          }
                          placeholder="30"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                    <p className="-mt-2 text-[11px] text-stone-500">
                      Set to <code>0</code> to hide estimated time from checkout.
                    </p>

                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:bg-stone-50">
                      <div>
                        <p className="text-xs font-bold text-stone-900">
                          Café Open for Orders
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Turn off at closing time to pause WhatsApp ordering
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settingsForm.is_open !== false}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            is_open: e.target.checked,
                          })
                        }
                        className="h-4.5 w-4.5 accent-[#B85028]"
                      />
                    </label>
                  </div>
                </div>

                {/* Section 3: Tax & Promo + Wi-Fi */}
                <div className="space-y-5">
                  <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                    <div className="mb-4 flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Percent className="h-4 w-4 text-amber-700" />
                        <h2 className="text-sm font-bold text-stone-900">
                          Tax &amp; Promo Codes
                        </h2>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          settingsForm.promo_enabled !== false
                            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {settingsForm.promo_enabled !== false
                          ? 'Promo Active Today'
                          : 'Promo Off Today'}
                      </span>
                    </div>

                    <div className="space-y-4">
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:bg-stone-50">
                        <div>
                          <p className="text-xs font-bold text-stone-900">
                            Offer Promo Code Today
                          </p>
                          <p className="text-[11px] text-stone-500">
                            Turn off to hide the promo code option from customer carts today
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settingsForm.promo_enabled !== false}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              promo_enabled: e.target.checked,
                            })
                          }
                          className="h-4.5 w-4.5 accent-[#B85028]"
                        />
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                            GST %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="30"
                            value={settingsForm.gst_percent ?? 0}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                gst_percent: Number(e.target.value || 0),
                              })
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div
                          className={
                            settingsForm.promo_enabled === false ? 'opacity-50' : ''
                          }
                        >
                          <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                            Promo Code
                          </label>
                          <input
                            type="text"
                            disabled={settingsForm.promo_enabled === false}
                            value={settingsForm.promo_code || ''}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                promo_code: e.target.value.toUpperCase(),
                              })
                            }
                            placeholder="RCX15"
                            className={`${INPUT_CLASS} uppercase disabled:cursor-not-allowed`}
                          />
                        </div>
                        <div
                          className={
                            settingsForm.promo_enabled === false ? 'opacity-50' : ''
                          }
                        >
                          <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                            Discount %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            disabled={settingsForm.promo_enabled === false}
                            value={settingsForm.promo_discount_percent ?? 15}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                promo_discount_percent: Number(
                                  e.target.value || 0
                                ),
                              })
                            }
                            className={`${INPUT_CLASS} disabled:cursor-not-allowed`}
                          />
                        </div>
                        <div
                          className={
                            settingsForm.promo_enabled === false ? 'opacity-50' : ''
                          }
                        >
                          <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                            Min Order Above ({currency})
                          </label>
                          <input
                            type="number"
                            min="0"
                            disabled={settingsForm.promo_enabled === false}
                            value={settingsForm.promo_min_order ?? 249}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                promo_min_order: Number(e.target.value || 0),
                              })
                            }
                            placeholder="249"
                            className={`${INPUT_CLASS} disabled:cursor-not-allowed`}
                          />
                        </div>
                      </div>
                      {settingsForm.promo_enabled !== false &&
                        settingsForm.promo_code?.trim() && (
                          <p className="text-[11px] text-stone-500">
                            Rule: Customers{' '}
                            {Number(settingsForm.promo_min_order ?? 249) > 0
                              ? `ordering above ${formatCurrency(
                                  Number(settingsForm.promo_min_order ?? 249),
                                  currency
                                )}`
                              : 'on any order'}{' '}
                            get{' '}
                            <strong>
                              {Number(settingsForm.promo_discount_percent ?? 15)}% off
                            </strong>{' '}
                            with code{' '}
                            <strong className="uppercase">
                              {settingsForm.promo_code.trim()}
                            </strong>
                            .
                          </p>
                        )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Order Sounds & Desktop Alerts */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#B85028]" />
                    <h2 className="text-sm font-bold text-stone-900">
                      Order Sounds &amp; Desktop Alerts
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      orderSound
                        ? 'bg-[#EEF5F0] text-[#2E5A44] ring-1 ring-[#C8DFCE]'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {orderSound ? 'Sound Alerts ON' : 'Sound Alerts OFF'}
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:bg-stone-50">
                      <div>
                        <p className="text-xs font-bold text-stone-900">
                          Order Sound
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Play bell on new orders
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={orderSound}
                        onChange={handleToggleOrderSound}
                        className="h-4.5 w-4.5 accent-[#B85028]"
                      />
                    </label>

                    <label
                      className={`flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:bg-stone-50 ${
                        !orderSound ? 'opacity-50' : ''
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-stone-900">
                          Repeat Ring (7s)
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Ring until accepted
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        disabled={!orderSound}
                        checked={repeatRing}
                        onChange={handleToggleRepeatRing}
                        className="h-4.5 w-4.5 accent-[#B85028] disabled:cursor-not-allowed"
                      />
                    </label>

                    <label
                      className={`flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:bg-stone-50 ${
                        !orderSound ? 'opacity-50' : ''
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-stone-900">
                          Voice Hint
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Announce table &amp; guest
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        disabled={!orderSound}
                        checked={voiceAlert}
                        onChange={handleToggleVoiceAlert}
                        className="h-4.5 w-4.5 accent-[#B85028] disabled:cursor-not-allowed"
                      />
                    </label>

                    {notificationPermission !== 'unsupported' && (
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:bg-stone-50">
                        <div>
                          <p className="text-xs font-bold text-stone-900">
                            Desktop Popups
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {notificationPermission === 'denied'
                              ? 'Blocked in browser'
                              : 'OS notification card'}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={
                            desktopAlerts && notificationPermission === 'granted'
                          }
                          onChange={handleToggleDesktopAlerts}
                          className="h-4.5 w-4.5 accent-[#2E5A44]"
                        />
                      </label>
                    )}
                  </div>

                  {notificationPermission === 'denied' && (
                    <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-800">
                      Desktop notifications are blocked in your browser settings. Click the lock / site-info icon next to the URL bar, set <strong>Notifications</strong> to <strong>Allow</strong>, then enable <strong>Desktop Popups</strong>.
                    </p>
                  )}

                  <OrderSoundCards showDetails />
                </div>
              </div>

              {/* Section 5: Social & Google Review Links */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
                  <Globe className="h-4 w-4 text-[#B85028]" />
                  <h2 className="text-sm font-bold text-stone-900">
                    Google Review &amp; Social Links
                  </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Google Review Link
                    </label>
                    <input
                      type="url"
                      value={settingsForm.google_review_url || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          google_review_url: e.target.value,
                        })
                      }
                      placeholder="https://g.page/r/..."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Instagram URL
                    </label>
                    <input
                      type="url"
                      value={settingsForm.instagram_url || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          instagram_url: e.target.value,
                        })
                      }
                      placeholder="https://instagram.com/..."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Facebook URL
                    </label>
                    <input
                      type="url"
                      value={settingsForm.facebook_url || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          facebook_url: e.target.value,
                        })
                      }
                      placeholder="https://facebook.com/..."
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              {/* Save Settings Bar */}
              <div className="flex flex-col-reverse gap-2.5 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:w-auto"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {backLabel}
                </button>
                <button
                  type="submit"
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition sm:w-auto ${
                    settingsSaved
                      ? 'bg-[#2E5A44] hover:bg-[#244735]'
                      : 'bg-[#B85028] hover:bg-[#9F421E]'
                  }`}
                >
                  {settingsSaved ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {settingsSaved ? 'Settings Saved!' : 'Save All Settings'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: PRINT QR CODE */}
          {activeTab === 'qr' && (
            <Suspense
              fallback={
                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs font-semibold text-stone-500">
                  Loading QR generator...
                </div>
              }
            >
              <QrCodePanel
                cafeName={settings.cafe_name}
                onBack={handleGoBack}
                backLabel={backLabel}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Fixed On-Screen Notifications (always visible regardless of scroll) */}
      {(statusNotice || errorNotice || ringingOrderIds.length > 0) && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-3 bottom-18 z-40 flex flex-col gap-2.5 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm lg:bottom-6"
        >
          {ringingOrderIds.length > 0 && (() => {
            const isOutside = isOutsideCafeOrder(latestRingingOrder);
            return (
              <div
                className={`pointer-events-auto animate-fade-in rounded-2xl border p-3.5 text-xs shadow-xl backdrop-blur-md ${
                  isOutside
                    ? 'border-amber-300 bg-amber-50/95 text-amber-950'
                    : 'border-[#F4D3C4] bg-[#FDF3EE]/95 text-[#7D3115]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                      isOutside ? 'bg-amber-600' : 'bg-[#B85028]'
                    }`}
                  >
                    <Bell className="h-3.5 w-3.5 animate-bounce" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold">
                        {ringingOrderIds.length} New Order
                        {ringingOrderIds.length > 1 ? 's' : ''} Waiting!
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isOutside
                            ? 'bg-amber-200/80 text-amber-950'
                            : 'bg-[#FCE7DD] text-[#9F421E]'
                        }`}
                      >
                        {isOutside ? 'Outside Café' : 'In Café / Dine-In'}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        isOutside ? 'text-amber-800' : 'text-[#9F421E]'
                      }`}
                    >
                      {latestRingingOrder?.orderId ? `${latestRingingOrder.orderId} • ` : ''}
                      Accept in Orders to stop the ring.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {activeTab !== 'orders' && (
                        <button
                          type="button"
                          onClick={() => navigateAdmin({ tab: 'orders' })}
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition ${
                            isOutside
                              ? 'bg-amber-600 hover:bg-amber-700'
                              : 'bg-[#B85028] hover:bg-[#9F421E]'
                          }`}
                        >
                          View Orders
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setRingingOrderIds([])}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                      >
                        <BellOff className="h-3.5 w-3.5" />
                        Mute Ring
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {errorNotice && (
            <div className="pointer-events-auto animate-fade-in flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50/95 px-3.5 py-3 text-xs text-rose-900 shadow-lg backdrop-blur-md">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-bold">{errorNotice}</p>
                {String(errorNotice).toLowerCase().includes('permission') && (
                  <p className="text-[11px] text-rose-800">
                    Publish <code>firebase/firestore.rules</code> in Firebase Console →
                    Firestore Database → Rules.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setErrorNotice('')}
                className="shrink-0 rounded-lg p-1 text-rose-500 transition hover:bg-rose-100 hover:text-rose-800"
                aria-label="Dismiss error"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {statusNotice && (
            <div className="pointer-events-auto animate-fade-in flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-3.5 py-3 text-xs font-semibold text-emerald-950 shadow-lg backdrop-blur-md">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2E5A44] text-white">
                <Check className="h-3 w-3" />
              </span>
              <span className="min-w-0 flex-1">{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice('')}
                className="shrink-0 rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-100 hover:text-emerald-950"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mobile / Tablet Fixed Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 px-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-6px_20px_rgba(28,25,23,0.06)] backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-5 items-center gap-0.5">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateAdmin({ tab: tab.id })}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-[#FDF3EE] text-[#B85028]'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-4 w-4 ${active ? 'stroke-[2.3]' : ''}`} />
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className={`absolute -right-2.5 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                        tab.id === 'orders' && todayStats.newCount > 0
                          ? 'bg-[#B85028] text-white'
                          : active
                            ? 'bg-[#B85028] text-white'
                            : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add / Edit Item Modal */}
      {showItemModal && (
        <Suspense fallback={null}>
          <AdminItemModal
            item={editingItem}
            categories={categories}
            currency={currency}
            onClose={() => {
              setShowItemModal(false);
              setEditingItem(null);
            }}
            onSave={handleSaveItem}
          />
        </Suspense>
      )}
    </div>
  );
}
