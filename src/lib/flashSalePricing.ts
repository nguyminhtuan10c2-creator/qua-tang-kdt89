import type { ProductItem } from '../data/products';
import type { FlashSaleTimeSlot, SiteDecorSettings } from './firebase';

export type ActivePriceTier = 'livestream' | 'flash_sale' | 'regular';

export interface EffectiveCustomPrice {
  programPrice?: string;
  referencePrice?: string;
  regularSalePrice?: string;
  isFlashSaleActive?: boolean;
  isLivestreamPriceActive?: boolean;
  activePriceTier?: ActivePriceTier;
}

export interface FlashSaleWindowStatus {
  isActive: boolean;
  isExpired: boolean;
  targetEndMs: number | null;
  nextStartMs?: number | null;
  activeSlotLabel?: string;
  nextSlotLabel?: string;
  mode: 'daily_slots' | 'custom_timer' | 'daily' | 'disabled';
}

export interface LivestreamWindowStatus {
  isActive: boolean;
  isExpired: boolean;
  targetEndMs: number | null;
}

export const DEFAULT_FLASH_SALE_SLOTS: FlashSaleTimeSlot[] = [
  { id: 'slot-morning', startTime: '08:00', endTime: '10:00', enabled: true },
  { id: 'slot-noon', startTime: '12:00', endTime: '13:00', enabled: true },
  { id: 'slot-evening', startTime: '17:00', endTime: '19:00', enabled: true },
];

export function parseTimeHmToMinutes(raw?: string): number | null {
  const m = (raw || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (Number.isNaN(hh) || Number.isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return null;
  }
  return hh * 60 + mm;
}

export function addHoursToTimeHm(raw: string, deltaHours: number): string {
  const mins = parseTimeHmToMinutes(raw);
  const base = mins !== null ? mins : 8 * 60;
  const next = Math.min(23 * 60 + 59, Math.max(0, base + Math.round(deltaHours * 60)));
  const hh = String(Math.floor(next / 60)).padStart(2, '0');
  const mm = String(next % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function parseLivestreamEndMs(endTime?: string): number | null {
  const raw = (endTime || '').trim();
  if (!raw) return null;
  const parsed = new Date(raw).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export function getLivestreamWindowStatus(
  decorSettings?: SiteDecorSettings,
  nowMs: number = Date.now()
): LivestreamWindowStatus {
  if (decorSettings?.livestreamActive !== true) {
    return {
      isActive: false,
      isExpired: false,
      targetEndMs: null,
    };
  }

  const endMs = parseLivestreamEndMs(decorSettings?.livestreamSessionEndTime);
  if (endMs !== null && nowMs > endMs) {
    return {
      isActive: false,
      isExpired: true,
      targetEndMs: endMs,
    };
  }

  return {
    isActive: true,
    isExpired: false,
    targetEndMs: endMs,
  };
}

function evaluateDailySlotsWindow(
  slots: FlashSaleTimeSlot[],
  nowMs: number
): FlashSaleWindowStatus {
  const validSlots = slots
    .filter((s) => s.enabled !== false)
    .map((s) => {
      const startMin = parseTimeHmToMinutes(s.startTime);
      const endMin = parseTimeHmToMinutes(s.endTime);
      if (startMin === null || endMin === null || endMin <= startMin) return null;
      return {
        ...s,
        startMin,
        endMin,
      };
    })
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .sort((a, b) => a.startMin - b.startMin);

  if (validSlots.length === 0) {
    return {
      isActive: false,
      isExpired: true,
      targetEndMs: null,
      nextStartMs: null,
      mode: 'daily_slots',
    };
  }

  const nowDate = new Date(nowMs);
  const year = nowDate.getFullYear();
  const month = nowDate.getMonth();
  const day = nowDate.getDate();

  const toTodayMs = (mins: number) =>
    new Date(year, month, day, Math.floor(mins / 60), mins % 60, 0, 0).getTime();

  for (const slot of validSlots) {
    const startMs = toTodayMs(slot.startMin);
    const endMs = toTodayMs(slot.endMin);
    if (nowMs >= startMs && nowMs < endMs) {
      return {
        isActive: true,
        isExpired: false,
        targetEndMs: endMs,
        nextStartMs: null,
        activeSlotLabel: `${slot.startTime} – ${slot.endTime}`,
        mode: 'daily_slots',
      };
    }
  }

  // Not currently inside any slot -> compute next upcoming slot today or tomorrow
  let nextStartMs: number | null = null;
  let nextSlotLabel: string | undefined;

  for (const slot of validSlots) {
    const startMs = toTodayMs(slot.startMin);
    if (startMs > nowMs) {
      nextStartMs = startMs;
      nextSlotLabel = `${slot.startTime} – ${slot.endTime}`;
      break;
    }
  }

  if (nextStartMs === null) {
    const first = validSlots[0];
    nextStartMs = new Date(
      year,
      month,
      day + 1,
      Math.floor(first.startMin / 60),
      first.startMin % 60,
      0,
      0
    ).getTime();
    nextSlotLabel = `${first.startTime} – ${first.endTime} (ngày mai)`;
  }

  return {
    isActive: false,
    isExpired: true,
    targetEndMs: null,
    nextStartMs,
    nextSlotLabel,
    mode: 'daily_slots',
  };
}

export function getFlashSaleWindowStatus(
  decorSettings?: SiteDecorSettings,
  hiddenSections: string[] = [],
  nowMs: number = Date.now()
): FlashSaleWindowStatus {
  if (
    decorSettings?.showFlagshipDeals === false ||
    hiddenSections.includes('flash_sale') ||
    decorSettings?.flashSalePricesEnabled === false
  ) {
    return {
      isActive: false,
      isExpired: false,
      targetEndMs: null,
      nextStartMs: null,
      mode: 'disabled',
    };
  }

  const rawSlots = decorSettings?.flashSaleDailySlots || [];
  const hasAnyValidSlot = rawSlots.some((s) => {
    if (s.enabled === false) return false;
    const st = parseTimeHmToMinutes(s.startTime);
    const en = parseTimeHmToMinutes(s.endTime);
    return st !== null && en !== null && en > st;
  });

  // Prefer dedicated flashSaleEndTime; fallback to legacy livestreamEndTime if flashSaleEndTime is unset
  const rawEndTime =
    decorSettings?.flashSaleEndTime !== undefined
      ? decorSettings.flashSaleEndTime
      : decorSettings?.livestreamEndTime;
  const customEndMs = parseLivestreamEndMs(rawEndTime);

  const explicitMode = decorSettings?.flashSaleScheduleMode;
  const resolvedMode: 'daily_slots' | 'single_end' | 'always_today' =
    explicitMode === 'daily_slots' ||
    explicitMode === 'single_end' ||
    explicitMode === 'always_today'
      ? explicitMode
      : hasAnyValidSlot
      ? 'daily_slots'
      : customEndMs !== null
      ? 'single_end'
      : 'always_today';

  if (resolvedMode === 'daily_slots') {
    return evaluateDailySlotsWindow(rawSlots, nowMs);
  }

  if (resolvedMode === 'single_end') {
    if (customEndMs === null || nowMs >= customEndMs) {
      return {
        isActive: false,
        isExpired: true,
        targetEndMs: customEndMs,
        nextStartMs: null,
        mode: 'custom_timer',
      };
    }
    return {
      isActive: true,
      isExpired: false,
      targetEndMs: customEndMs,
      nextStartMs: null,
      mode: 'custom_timer',
    };
  }

  const endOfDay = new Date(nowMs);
  endOfDay.setHours(23, 59, 59, 999);
  return {
    isActive: true,
    isExpired: false,
    targetEndMs: endOfDay.getTime(),
    nextStartMs: null,
    mode: 'daily',
  };
}

export function buildEffectiveCustomPrices(params: {
  products: ProductItem[];
  baseCustomPrices: Record<string, { programPrice?: string; referencePrice?: string }>;
  decorSettings?: SiteDecorSettings;
  hiddenSections?: string[];
  nowMs?: number;
}): {
  effectivePrices: Record<string, EffectiveCustomPrice>;
  windowStatus: FlashSaleWindowStatus;
  livestreamStatus: LivestreamWindowStatus;
} {
  const {
    products,
    baseCustomPrices,
    decorSettings,
    hiddenSections = [],
    nowMs = Date.now(),
  } = params;

  const windowStatus = getFlashSaleWindowStatus(decorSettings, hiddenSections, nowMs);
  const livestreamStatus = getLivestreamWindowStatus(decorSettings, nowMs);
  const flashMap = decorSettings?.flashSalePrices || {};
  const liveMap = decorSettings?.livestreamPrices || {};
  const effectivePrices: Record<string, EffectiveCustomPrice> = {};

  for (const prod of products) {
    const base = baseCustomPrices[prod.id];
    const regularSalePrice = (base?.programPrice || prod.programPrice || '').trim();
    const baseReferencePrice = (base?.referencePrice || prod.referencePrice || '').trim();
    const liveRaw = (liveMap[prod.id] || '').trim();
    const flashRaw = (flashMap[prod.id] || '').trim();

    if (livestreamStatus.isActive && liveRaw) {
      const hasDistinctRegular = regularSalePrice !== '' && regularSalePrice !== liveRaw;
      effectivePrices[prod.id] = {
        programPrice: liveRaw,
        referencePrice:
          baseReferencePrice && baseReferencePrice !== liveRaw
            ? baseReferencePrice
            : regularSalePrice || baseReferencePrice,
        regularSalePrice: hasDistinctRegular ? regularSalePrice : undefined,
        isLivestreamPriceActive: true,
        activePriceTier: 'livestream',
      };
    } else if (windowStatus.isActive && flashRaw) {
      const hasDistinctRegular = regularSalePrice !== '' && regularSalePrice !== flashRaw;
      effectivePrices[prod.id] = {
        programPrice: flashRaw,
        referencePrice:
          baseReferencePrice && baseReferencePrice !== flashRaw
            ? baseReferencePrice
            : regularSalePrice || baseReferencePrice,
        regularSalePrice: hasDistinctRegular ? regularSalePrice : undefined,
        isFlashSaleActive: true,
        activePriceTier: 'flash_sale',
      };
    } else if (base) {
      effectivePrices[prod.id] = {
        programPrice: base.programPrice,
        referencePrice: base.referencePrice,
        activePriceTier: 'regular',
      };
    }
  }

  // Also preserve any orphaned customPrice keys if not in products list
  for (const [pid, base] of Object.entries(baseCustomPrices)) {
    if (!effectivePrices[pid] && base) {
      effectivePrices[pid] = {
        programPrice: base.programPrice,
        referencePrice: base.referencePrice,
        activePriceTier: 'regular',
      };
    }
  }

  return { effectivePrices, windowStatus, livestreamStatus };
}
