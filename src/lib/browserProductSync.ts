import { PRODUCTS, ProductItem } from '../data/products';
import {
  InventoryRecord,
  SiteSettingsData,
  saveCustomImageToFirestore,
  seedInitialInventoryIfMissing,
  stripUndefinedDeep,
} from './firebase';

const VALID_FIRESTORE_ID = /^[a-zA-Z0-9_-]{1,128}$/;

export interface BrowserUnsyncedDiff {
  missingCustomProducts: ProductItem[];
  missingEditedProducts: Record<string, Partial<ProductItem>>;
  missingCustomPrices: Record<string, { programPrice?: string; referencePrice?: string }>;
  imagesToUpload: Record<string, string>;
  inlineBloatCustomIds: string[];
}

export interface BrowserSyncResult {
  syncedCustomCount: number;
  syncedEditedCount: number;
  syncedImageCount: number;
  syncedProductNames: string[];
}

function safeReadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function sanitizeIdForFirestore(rawId: string, usedIds: Set<string>): string {
  const trimmed = String(rawId || '').trim();
  if (VALID_FIRESTORE_ID.test(trimmed) && !usedIds.has(trimmed)) {
    usedIds.add(trimmed);
    return trimmed;
  }
  const slug = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  let candidate = `prod-custom-${slug || 'sp'}`.slice(0, 120);
  let suffix = 1;
  while (usedIds.has(candidate) || !VALID_FIRESTORE_ID.test(candidate)) {
    candidate = `prod-custom-${slug || 'sp'}-${suffix++}`.slice(0, 120);
  }
  usedIds.add(candidate);
  return candidate;
}

async function compressDataUrlWithinLimit(imageUrl: string, maxChars = 860_000): Promise<string> {
  if (!imageUrl || imageUrl.length <= maxChars) return imageUrl;
  if (!imageUrl.startsWith('data:image/')) return imageUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        for (const q of [0.85, 0.72, 0.58]) {
          const out = canvas.toDataURL('image/jpeg', q);
          if (out.length <= maxChars) {
            resolve(out);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.45));
      } catch {
        resolve(imageUrl);
      }
    };
    img.onerror = () => resolve(imageUrl);
    img.src = imageUrl;
  });
}

export function stripInlineDataUrlFromProduct(product: ProductItem): ProductItem {
  const cleaned: ProductItem = {
    ...product,
    imageUrl:
      product.imageUrl && product.imageUrl.startsWith('data:') ? '' : product.imageUrl || '',
  };
  return stripUndefinedDeep(cleaned);
}

export function inspectBrowserLocalProductDiff(
  firestoreSettings: Partial<SiteSettingsData>,
  firestoreCustomImages: Record<string, string> = {}
): BrowserUnsyncedDiff {
  const builtInIds = new Set(PRODUCTS.map((p) => p.id));
  const firestoreCustom = Array.isArray(firestoreSettings.customProducts)
    ? (firestoreSettings.customProducts as ProductItem[])
    : [];
  const firestoreCustomIds = new Set(firestoreCustom.map((p) => p.id));
  const firestoreEdited = firestoreSettings.editedProducts || {};
  const firestorePrices = firestoreSettings.customPrices || {};
  const deletedSet = new Set(firestoreSettings.deletedProductIds || []);

  const localCustom = safeReadLocalJson<ProductItem[]>('kdt89_custom_products', []);
  const localImages = safeReadLocalJson<Record<string, string>>('kdt89_custom_images', {});
  const localEdited = safeReadLocalJson<Record<string, Partial<ProductItem>>>(
    'kdt89_edited_products',
    {}
  );
  const localPrices = safeReadLocalJson<
    Record<string, { programPrice?: string; referencePrice?: string }>
  >('kdt89_custom_prices', {});

  const missingCustomProducts: ProductItem[] = [];
  const seenMissingIds = new Set<string>();
  const imagesToUpload: Record<string, string> = {};
  const inlineBloatCustomIds: string[] = [];

  for (const raw of Array.isArray(localCustom) ? localCustom : []) {
    if (!raw || typeof raw !== 'object' || !raw.id || !raw.name) continue;
    if (builtInIds.has(raw.id) || firestoreCustomIds.has(raw.id) || deletedSet.has(raw.id)) {
      continue;
    }
    if (seenMissingIds.has(raw.id)) continue;
    seenMissingIds.add(raw.id);

    missingCustomProducts.push(raw);

    const candidateImg =
      (raw.imageUrl && raw.imageUrl.startsWith('data:image') ? raw.imageUrl : '') ||
      (localImages[raw.id] && localImages[raw.id].startsWith('data:image') ? localImages[raw.id] : '');
    if (candidateImg && !firestoreCustomImages[raw.id]) {
      imagesToUpload[raw.id] = candidateImg;
    }
  }

  // Also check if existing Firestore customProducts contain inline data URLs that risk exceeding 1MB
  for (const cp of firestoreCustom) {
    if (cp?.id && cp.imageUrl && cp.imageUrl.startsWith('data:image')) {
      inlineBloatCustomIds.push(cp.id);
      if (!firestoreCustomImages[cp.id]) {
        imagesToUpload[cp.id] = cp.imageUrl;
      }
    }
  }

  const missingEditedProducts: Record<string, Partial<ProductItem>> = {};
  const missingCustomIds = new Set(missingCustomProducts.map((p) => p.id));

  for (const [id, ov] of Object.entries(localEdited || {})) {
    if (!ov || typeof ov !== 'object' || Object.keys(ov).length === 0) continue;
    if (deletedSet.has(id) || firestoreEdited[id]) continue;
    if (!builtInIds.has(id) && !firestoreCustomIds.has(id) && !missingCustomIds.has(id)) {
      continue;
    }
    missingEditedProducts[id] = stripUndefinedDeep({
      ...ov,
      ...(ov.imageUrl && ov.imageUrl.startsWith('data:') ? { imageUrl: '' } : {}),
    });
    if (ov.imageUrl && ov.imageUrl.startsWith('data:image') && !firestoreCustomImages[id]) {
      imagesToUpload[id] = ov.imageUrl;
    }
  }

  const missingCustomPrices: Record<string, { programPrice?: string; referencePrice?: string }> = {};
  for (const [id, price] of Object.entries(localPrices || {})) {
    if (!price || typeof price !== 'object') continue;
    if (missingCustomIds.has(id) && !firestorePrices[id]) {
      missingCustomPrices[id] = stripUndefinedDeep(price);
    }
  }

  return {
    missingCustomProducts,
    missingEditedProducts,
    missingCustomPrices,
    imagesToUpload,
    inlineBloatCustomIds,
  };
}

export async function syncBrowserProductsToFirestore(params: {
  firestoreSettings: Partial<SiteSettingsData>;
  firestoreCustomImages: Record<string, string>;
  inventoryMap: Record<string, InventoryRecord>;
  persistSettings: (patch: Partial<SiteSettingsData>) => Promise<void>;
}): Promise<BrowserSyncResult> {
  const { firestoreSettings, firestoreCustomImages, inventoryMap, persistSettings } = params;
  const diff = inspectBrowserLocalProductDiff(firestoreSettings, firestoreCustomImages);

  const builtInIds = new Set(PRODUCTS.map((p) => p.id));
  const existingCustom = Array.isArray(firestoreSettings.customProducts)
    ? (firestoreSettings.customProducts as ProductItem[])
    : [];
  const usedIds = new Set<string>([
    ...builtInIds,
    ...existingCustom.map((p) => p.id),
  ]);

  const idRemap = new Map<string, string>();
  const preparedMissingCustom: ProductItem[] = diff.missingCustomProducts.map((item) => {
    const safeId = sanitizeIdForFirestore(item.id, usedIds);
    idRemap.set(item.id, safeId);
    return stripInlineDataUrlFromProduct({
      ...item,
      id: safeId,
    });
  });

  // Upload any inline data:image assets to custom_images/{id}
  let syncedImageCount = 0;
  for (const [origId, rawDataUrl] of Object.entries(diff.imagesToUpload)) {
    const targetId = idRemap.get(origId) || origId;
    if (!VALID_FIRESTORE_ID.test(targetId) || !rawDataUrl) continue;
    try {
      const safeUrl = await compressDataUrlWithinLimit(rawDataUrl);
      if (safeUrl.length <= 900_000) {
        await saveCustomImageToFirestore(targetId, safeUrl);
        syncedImageCount += 1;
      }
    } catch (err) {
      console.warn(`Không thể đồng bộ ảnh sản phẩm ${targetId}:`, err);
    }
  }

  const cleanedExistingCustom = existingCustom.map(stripInlineDataUrlFromProduct);
  const mergedCustomProducts = [...preparedMissingCustom, ...cleanedExistingCustom].slice(0, 200);

  const patch: Partial<SiteSettingsData> = {};
  if (preparedMissingCustom.length > 0 || diff.inlineBloatCustomIds.length > 0) {
    patch.customProducts = mergedCustomProducts;
  }

  const missingEditedEntries = Object.entries(diff.missingEditedProducts);
  if (missingEditedEntries.length > 0) {
    const nextEdited = { ...(firestoreSettings.editedProducts || {}) };
    for (const [id, ov] of missingEditedEntries) {
      const targetId = idRemap.get(id) || id;
      if (!nextEdited[targetId]) {
        nextEdited[targetId] = ov;
      }
    }
    patch.editedProducts = nextEdited;
  }

  const missingPriceEntries = Object.entries(diff.missingCustomPrices);
  if (missingPriceEntries.length > 0) {
    const nextPrices = { ...(firestoreSettings.customPrices || {}) };
    for (const [id, price] of missingPriceEntries) {
      const targetId = idRemap.get(id) || id;
      if (!nextPrices[targetId]) {
        nextPrices[targetId] = price;
      }
    }
    patch.customPrices = nextPrices;
  }

  if (Object.keys(patch).length > 0) {
    await persistSettings(patch);
  }

  if (preparedMissingCustom.length > 0) {
    try {
      localStorage.setItem('kdt89_custom_products', JSON.stringify(mergedCustomProducts));
    } catch {
      // Ignore quota errors
    }

    // Ensure warehouse inventory documents exist for newly synced custom products
    await seedInitialInventoryIfMissing(preparedMissingCustom, inventoryMap).catch((err) =>
      console.warn('Seed inventory for synced custom products warning:', err)
    );
  }

  return {
    syncedCustomCount: preparedMissingCustom.length,
    syncedEditedCount: missingEditedEntries.length,
    syncedImageCount,
    syncedProductNames: preparedMissingCustom.map((p) => p.name),
  };
}
