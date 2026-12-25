import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, getFirebaseStorage, isFirebaseConfigured } from '../lib/firebase';
import { DEFAULT_CATEGORIES, DEFAULT_ITEMS, DEFAULT_SETTINGS } from '../data/cafeMenuData';

const DEMO_STORAGE_KEYS = {
  settings: 'cafe_qr_demo_settings_v1',
  categories: 'cafe_qr_demo_categories_v1',
  items: 'cafe_qr_demo_items_v1',
  orders: 'cafe_qr_demo_orders_v1',
};

const DEMO_STORAGE_KEY_SET = new Set(Object.values(DEMO_STORAGE_KEYS));
const DEMO_CHANGE_EVENT = 'cafe-qr-demo-updated';

const DEFAULT_CAT_BY_NAME = new Map(
  DEFAULT_CATEGORIES.map((c) => [c.name.trim().toLowerCase(), c])
);
const DEFAULT_ITEM_BY_NAME = new Map(
  DEFAULT_ITEMS.map((i) => [i.name.trim().toLowerCase(), i])
);

const SETTINGS_DOC_REF = () => doc(db, 'settings', 'cafe');
const CATEGORIES_COL = () => collection(db, 'categories');
const ITEMS_COL = () => collection(db, 'menuItems');
const ORDERS_COL = () => collection(db, 'orders');

function notifyDemoChange() {
  window.dispatchEvent(new CustomEvent(DEMO_CHANGE_EVENT));
}

function readDemoStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return structuredClone(fallback);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeDemoStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  notifyDemoChange();
}

function getDemoMenuData() {
  return {
    settings: readDemoStore(DEMO_STORAGE_KEYS.settings, DEFAULT_SETTINGS),
    categories: readDemoStore(DEMO_STORAGE_KEYS.categories, DEFAULT_CATEGORIES),
    items: readDemoStore(DEMO_STORAGE_KEYS.items, DEFAULT_ITEMS),
    isEmptyDb: false,
    mode: 'demo',
  };
}

function mapSettingsDoc(settingsSnap) {
  return settingsSnap.exists()
    ? { ...DEFAULT_SETTINGS, ...settingsSnap.data(), id: 1 }
    : DEFAULT_SETTINGS;
}

function mapCategoryDoc(docSnap) {
  const data = docSnap.data();
  const fallback = DEFAULT_CAT_BY_NAME.get(String(data.name || '').trim().toLowerCase());
  return {
    id: docSnap.id,
    ...data,
    image_url: data.image_url || fallback?.image_url || '',
    image_position: data.image_position || fallback?.image_position || 'center',
    image_fit: data.image_fit || fallback?.image_fit || '',
  };
}

function mapItemDoc(docSnap) {
  const data = docSnap.data();
  const fallback = DEFAULT_ITEM_BY_NAME.get(String(data.name || '').trim().toLowerCase());
  return {
    id: docSnap.id,
    ...data,
    description: data.description || fallback?.description || '',
    price: Number(data.price || 0),
    variants: Array.isArray(data.variants) ? data.variants : [],
    addons: Array.isArray(data.addons) ? data.addons : [],
    image_url: data.image_url || fallback?.image_url || '',
    image_position: data.image_position || fallback?.image_position || 'center',
    image_fit: data.image_fit || fallback?.image_fit || 'cover',
    image_aspect: data.image_aspect || fallback?.image_aspect || '',
    is_special: Boolean(data.is_special || fallback?.is_special),
  };
}

function buildFirebaseMenuPayload(settings, categories, items) {
  const isEmptyDb = categories.length === 0 && items.length === 0;
  return {
    settings,
    categories: isEmptyDb ? DEFAULT_CATEGORIES : categories,
    items: isEmptyDb ? DEFAULT_ITEMS : items,
    isEmptyDb,
    mode: 'firebase',
  };
}

export async function fetchAllMenuData() {
  if (!isFirebaseConfigured) {
    return getDemoMenuData();
  }

  const [settingsSnap, categoriesSnap, itemsSnap] = await Promise.all([
    getDoc(SETTINGS_DOC_REF()),
    getDocs(query(CATEGORIES_COL(), orderBy('sort_order', 'asc'))),
    getDocs(query(ITEMS_COL(), orderBy('sort_order', 'asc'))),
  ]);

  return buildFirebaseMenuPayload(
    mapSettingsDoc(settingsSnap),
    categoriesSnap.docs.map(mapCategoryDoc),
    itemsSnap.docs.map(mapItemDoc)
  );
}

export function subscribeToMenuData({ onData, onError }) {
  if (!isFirebaseConfigured) {
    onData(getDemoMenuData());
    const handleCustom = () => onData(getDemoMenuData());
    const handleStorage = (e) => {
      if (e.key === null || DEMO_STORAGE_KEY_SET.has(e.key)) {
        onData(getDemoMenuData());
      }
    };
    window.addEventListener(DEMO_CHANGE_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DEMO_CHANGE_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }

  let latestSettings = DEFAULT_SETTINGS;
  let latestCategories = [];
  let latestItems = [];
  const ready = { settings: false, categories: false, items: false };

  const emitIfReady = () => {
    if (ready.settings && ready.categories && ready.items) {
      onData(buildFirebaseMenuPayload(latestSettings, latestCategories, latestItems));
    }
  };

  const handleErr = (err) => {
    onError?.(err);
  };

  const unsubSettings = onSnapshot(
    SETTINGS_DOC_REF(),
    (snap) => {
      latestSettings = mapSettingsDoc(snap);
      ready.settings = true;
      emitIfReady();
    },
    handleErr
  );

  const unsubCats = onSnapshot(
    query(CATEGORIES_COL(), orderBy('sort_order', 'asc')),
    (snap) => {
      latestCategories = snap.docs.map(mapCategoryDoc);
      ready.categories = true;
      emitIfReady();
    },
    handleErr
  );

  const unsubItems = onSnapshot(
    query(ITEMS_COL(), orderBy('sort_order', 'asc')),
    (snap) => {
      latestItems = snap.docs.map(mapItemDoc);
      ready.items = true;
      emitIfReady();
    },
    handleErr
  );

  return () => {
    unsubSettings();
    unsubCats();
    unsubItems();
  };
}

export async function updateSettings(nextSettings) {
  const payload = {
    ...nextSettings,
    id: 1,
    updated_at: new Date().toISOString(),
  };

  if (!isFirebaseConfigured) {
    writeDemoStore(DEMO_STORAGE_KEYS.settings, payload);
    return payload;
  }

  await setDoc(SETTINGS_DOC_REF(), payload, { merge: true });
  return payload;
}

export async function saveCategory(category) {
  const imageFit =
    category.image_fit === 'contain' || category.image_fit === 'cover'
      ? category.image_fit
      : '';
  const payload = {
    name: category.name.trim(),
    image_url: (category.image_url || '').trim(),
    image_fit: imageFit,
    ...(category.image_position
      ? { image_position: String(category.image_position).trim() }
      : {}),
    sort_order: Number(category.sort_order ?? 0),
    is_active: category.is_active ?? true,
  };

  if (!isFirebaseConfigured) {
    const list = readDemoStore(DEMO_STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
    const id = category.id || `cat-${Date.now()}`;
    const record = { ...category, ...payload, id };
    const idx = list.findIndex((c) => c.id === id);
    if (idx >= 0) list[idx] = record;
    else list.push(record);
    list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    writeDemoStore(DEMO_STORAGE_KEYS.categories, list);
    return record;
  }

  if (category.id) {
    await updateDoc(doc(db, 'categories', category.id), payload);
    return { id: category.id, ...payload };
  }

  const created = await addDoc(CATEGORIES_COL(), payload);
  return { id: created.id, ...payload };
}

export async function deleteCategory(categoryId) {
  if (!isFirebaseConfigured) {
    const cats = readDemoStore(DEMO_STORAGE_KEYS.categories, DEFAULT_CATEGORIES).filter(
      (c) => c.id !== categoryId
    );
    const items = readDemoStore(DEMO_STORAGE_KEYS.items, DEFAULT_ITEMS).filter(
      (i) => i.category_id !== categoryId
    );
    writeDemoStore(DEMO_STORAGE_KEYS.categories, cats);
    writeDemoStore(DEMO_STORAGE_KEYS.items, items);
    return;
  }

  const itemsSnap = await getDocs(
    query(ITEMS_COL(), where('category_id', '==', categoryId))
  );

  const batch = writeBatch(db);
  itemsSnap.docs.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, 'categories', categoryId));
  await batch.commit();
}

function normalizeItemPayload(item) {
  return {
    category_id: item.category_id,
    name: item.name.trim(),
    description: (item.description || '').trim(),
    price: Number(item.price || 0),
    rating: (item.rating || '4.8').trim(),
    review_count: (item.review_count || '').trim(),
    image_url: (item.image_url || '').trim(),
    image_fit: item.image_fit === 'contain' ? 'contain' : 'cover',
    image_aspect: (item.image_aspect || '').trim(),
    is_veg: Boolean(item.is_veg),
    is_available: item.is_available !== false,
    is_special: Boolean(item.is_special),
    is_bestseller: Boolean(item.is_bestseller),
    variants: Array.isArray(item.variants) ? item.variants : [],
    addons: Array.isArray(item.addons) ? item.addons : [],
    sort_order: Number(item.sort_order ?? 0),
  };
}

export async function saveMenuItem(item) {
  const normalized = normalizeItemPayload(item);

  if (!isFirebaseConfigured) {
    const list = readDemoStore(DEMO_STORAGE_KEYS.items, DEFAULT_ITEMS);
    const id = item.id || `item-${Date.now()}`;
    const record = { ...item, ...normalized, id };
    const idx = list.findIndex((i) => i.id === id);
    if (idx >= 0) list[idx] = record;
    else list.push(record);
    list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    writeDemoStore(DEMO_STORAGE_KEYS.items, list);
    return record;
  }

  if (item.id) {
    await updateDoc(doc(db, 'menuItems', item.id), normalized);
    return { id: item.id, ...normalized };
  }

  const created = await addDoc(ITEMS_COL(), normalized);
  return { id: created.id, ...normalized };
}

export async function deleteMenuItem(itemId) {
  if (!isFirebaseConfigured) {
    const items = readDemoStore(DEMO_STORAGE_KEYS.items, DEFAULT_ITEMS).filter(
      (i) => i.id !== itemId
    );
    writeDemoStore(DEMO_STORAGE_KEYS.items, items);
    return;
  }

  await deleteDoc(doc(db, 'menuItems', itemId));
}

function fileToCompressedDataUrl(file, maxDimension = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const { width, height } = img;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        if (scale >= 1 && file.size <= 150 * 1024) {
          resolve(dataUrl);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadMenuImage(file) {
  if (!file) return '';

  // Local Demo Mode: resize & compress before storing in localStorage
  if (!isFirebaseConfigured) {
    return fileToCompressedDataUrl(file);
  }

  // Optional 100% free Cloudinary unsigned upload
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (cloudName && uploadPreset) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Cloudinary image upload failed.');
    }
    return data.secure_url;
  }

  // Try Firebase Storage upload, falling back to compressed inline Data URL on Spark/rules failure
  try {
    const storage = await getFirebaseStorage();
    if (storage) {
      const { getDownloadURL, ref, uploadBytes } = await import('firebase/storage');
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileRef = ref(
        storage,
        `menu-images/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      );
      await uploadBytes(fileRef, file);
      return await getDownloadURL(fileRef);
    }
  } catch {
    // Firebase Storage unavailable (e.g., Spark plan or missing Storage rules) — use inline fallback
  }

  return fileToCompressedDataUrl(file, 720, 0.76);
}

export async function swapSortOrders(collectionName, firstDoc, secondDoc) {
  if (!firstDoc || !secondDoc) return;
  const firstOrder = Number(firstDoc.sort_order ?? 0);
  const secondOrder = Number(secondDoc.sort_order ?? 0);
  const nextFirst = firstOrder === secondOrder ? secondOrder + 1 : secondOrder;
  const nextSecond = firstOrder === secondOrder ? firstOrder : firstOrder;

  if (!isFirebaseConfigured) {
    const storageKey =
      collectionName === 'categories'
        ? DEMO_STORAGE_KEYS.categories
        : DEMO_STORAGE_KEYS.items;
    const fallback =
      collectionName === 'categories' ? DEFAULT_CATEGORIES : DEFAULT_ITEMS;
    const list = readDemoStore(storageKey, fallback).map((entry) => {
      if (entry.id === firstDoc.id) return { ...entry, sort_order: nextFirst };
      if (entry.id === secondDoc.id) return { ...entry, sort_order: nextSecond };
      return entry;
    });
    list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    writeDemoStore(storageKey, list);
    return;
  }

  const batch = writeBatch(db);
  batch.update(doc(db, collectionName, firstDoc.id), { sort_order: nextFirst });
  batch.update(doc(db, collectionName, secondDoc.id), { sort_order: nextSecond });
  await batch.commit();
}

export async function saveOrderRecord(order) {
  const payload = {
    orderId: order.orderId,
    status: order.status || 'new',
    customerName: (order.customerName || '').trim(),
    customerPhone: (order.customerPhone || '').trim(),
    orderType: order.orderType || 'Dine-In',
    customerLocation: (order.customerLocation || '').trim(),
    locationMapUrl: (order.locationMapUrl || '').trim(),
    insideBillMart: typeof order.insideBillMart === 'boolean' ? order.insideBillMart : null,
    paymentMethod: order.paymentMethod || '',
    estimatedTime: order.estimatedTime || '',
    notes: (order.notes || '').trim(),
    items: Array.isArray(order.items) ? order.items : [],
    subtotal: Number(order.subtotal || 0),
    gstAmount: Number(order.gstAmount || 0),
    discountAmount: Number(order.discountAmount || 0),
    total: Number(order.total || 0),
    createdAt: order.createdAt || new Date().toISOString(),
  };

  if (!isFirebaseConfigured) {
    const list = readDemoStore(DEMO_STORAGE_KEYS.orders, []);
    const record = { id: `ord-${Date.now()}`, ...payload };
    writeDemoStore(DEMO_STORAGE_KEYS.orders, [record, ...list].slice(0, 100));
    return record;
  }

  const created = await addDoc(ORDERS_COL(), payload);
  return { id: created.id, ...payload };
}

export function subscribeToOrders({ onData, onError }) {
  if (!isFirebaseConfigured) {
    const emitDemo = () => {
      const list = readDemoStore(DEMO_STORAGE_KEYS.orders, []);
      onData(list);
    };
    emitDemo();
    const handleCustom = () => emitDemo();
    const handleStorage = (e) => {
      if (e.key === null || e.key === DEMO_STORAGE_KEYS.orders) {
        emitDemo();
      }
    };
    window.addEventListener(DEMO_CHANGE_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DEMO_CHANGE_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }

  return onSnapshot(
    query(ORDERS_COL(), orderBy('createdAt', 'desc'), limit(100)),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => onError?.(err)
  );
}

export async function updateOrderStatus(orderDocId, status) {
  if (!isFirebaseConfigured) {
    const list = readDemoStore(DEMO_STORAGE_KEYS.orders, []).map((o) =>
      o.id === orderDocId ? { ...o, status } : o
    );
    writeDemoStore(DEMO_STORAGE_KEYS.orders, list);
    return;
  }

  await updateDoc(doc(db, 'orders', orderDocId), { status });
}

export async function deleteOrderRecord(orderDocId) {
  if (!isFirebaseConfigured) {
    const list = readDemoStore(DEMO_STORAGE_KEYS.orders, []).filter(
      (o) => o.id !== orderDocId
    );
    writeDemoStore(DEMO_STORAGE_KEYS.orders, list);
    return;
  }

  await deleteDoc(doc(db, 'orders', orderDocId));
}

export async function seedSampleMenuToFirebase() {
  if (!isFirebaseConfigured) {
    resetDemoStore();
    return;
  }

  const [settingsSnap, existingCatsSnap, existingItemsSnap] = await Promise.all([
    getDoc(SETTINGS_DOC_REF()),
    getDocs(CATEGORIES_COL()),
    getDocs(ITEMS_COL()),
  ]);

  const existingByName = new Map();
  existingCatsSnap.docs.forEach((d) => {
    const name = String(d.data().name || '').trim().toLowerCase();
    if (name) existingByName.set(name, { id: d.id, data: d.data() });
  });

  const existingItemByName = new Map();
  existingItemsSnap.docs.forEach((d) => {
    const name = String(d.data().name || '').trim().toLowerCase();
    if (name) existingItemByName.set(name, { id: d.id, data: d.data() });
  });

  const ops = [];
  // Only initialize settings if none exist yet so existing client config is never overwritten
  if (!settingsSnap.exists()) {
    ops.push((batch) =>
      batch.set(
        SETTINGS_DOC_REF(),
        { ...DEFAULT_SETTINGS, id: 1, updated_at: new Date().toISOString() },
        { merge: true }
      )
    );
  }

  const categoryIdMap = {};

  for (const cat of DEFAULT_CATEGORIES) {
    const existing = existingByName.get(cat.name.trim().toLowerCase());
    if (existing) {
      categoryIdMap[cat.id] = existing.id;
      if (!existing.data.image_url && cat.image_url) {
        ops.push((batch) =>
          batch.update(doc(db, 'categories', existing.id), {
            image_url: cat.image_url,
          })
        );
      }
    } else {
      const newRef = doc(CATEGORIES_COL());
      categoryIdMap[cat.id] = newRef.id;
      const payload = {
        name: cat.name.trim(),
        image_url: (cat.image_url || '').trim(),
        sort_order: Number(cat.sort_order ?? 0),
        is_active: cat.is_active ?? true,
      };
      ops.push((batch) => batch.set(newRef, payload));
    }
  }

  for (const item of DEFAULT_ITEMS) {
    const existing = existingItemByName.get(item.name.trim().toLowerCase());
    if (existing) {
      if (!existing.data.image_url && item.image_url) {
        ops.push((batch) =>
          batch.update(doc(db, 'menuItems', existing.id), {
            image_url: item.image_url,
          })
        );
      }
      continue;
    }
    const newRef = doc(ITEMS_COL());
    const payload = normalizeItemPayload({
      ...item,
      category_id: categoryIdMap[item.category_id],
    });
    ops.push((batch) => batch.set(newRef, payload));
  }

  // Commit in chunks of 450 (Firestore limit is 500 writes per batch)
  const CHUNK_SIZE = 450;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    ops.slice(i, i + CHUNK_SIZE).forEach((fn) => fn(batch));
    await batch.commit();
  }
}

export function resetDemoStore() {
  writeDemoStore(DEMO_STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  writeDemoStore(DEMO_STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
  writeDemoStore(DEMO_STORAGE_KEYS.items, DEFAULT_ITEMS);
}