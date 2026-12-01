import type { ProductItem } from '../data/products';
import type {
  FlashSaleScheduledCampaign,
  FlashSaleTimeSlot,
  SiteDecorSettings,
} from './firebase';
import { normalizePriceStringVnd } from './priceFormat';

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
  activeCampaignId?: string;
  activeCampaignTitle?: string;
  activeCampaignBadge?: string;
  activeCampaignHint?: string;
  activeProductIds?: string[];
  activeFlashPrices?: Record<string, string>;
  upcomingCampaignTitle?: string;
  mode: 'scheduled_campaign' | 'daily_slots' | 'custom_timer' | 'daily' | 'disabled';
}

export interface LivestreamWindowStatus {
  isActive: boolean;
  isExpired: boolean;
  targetEndMs: number | null;
}

export interface ScheduledCampaignEvaluation {
  status: 'active' | 'upcoming' | 'ended' | 'disabled' | 'invalid';
  startMs: number | null;
  endMs: number | null;
  slotLabel?: string;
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

const formatShortDateTimeLabel = (ms: number): string => {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(
    d.getMonth() + 1
  )}`;
};

export function evaluateScheduledCampaign(
  campaign: FlashSaleScheduledCampaign,
  nowMs: number = Date.now()
): ScheduledCampaignEvaluation {
  if (campaign.enabled === false) {
    return { status: 'disabled', startMs: null, endMs: null };
  }

  if (campaign.scheduleType === 'datetime_range') {
    const startMs = parseLivestreamEndMs(campaign.startDateTime);
    const endMs = parseLivestreamEndMs(campaign.endDateTime);
    if (startMs === null || endMs === null || endMs <= startMs) {
      return { status: 'invalid', startMs, endMs };
    }
    const label = `${formatShortDateTimeLabel(startMs)} – ${formatShortDateTimeLabel(endMs)}`;
    if (nowMs >= startMs && nowMs < endMs) {
      return { status: 'active', startMs, endMs, slotLabel: label };
    }
    if (nowMs < startMs) {
      return { status: 'upcoming', startMs, endMs, slotLabel: label };
    }
    return { status: 'ended', startMs, endMs, slotLabel: label };
  }

  // daily_slot
  const startMin = parseTimeHmToMinutes(campaign.dailyStartTime);
  const endMin = parseTimeHmToMinutes(campaign.dailyEndTime);
  if (startMin === null || endMin === null || endMin <= startMin) {
    return { status: 'invalid', startMs: null, endMs: null };
  }

  const nowDate = new Date(nowMs);
  const year = nowDate.getFullYear();
  const month = nowDate.getMonth();
  const day = nowDate.getDate();

  const todayStart = new Date(
    year,
    month,
    day,
    Math.floor(startMin / 60),
    startMin % 60,
    0,
    0
  ).getTime();
  const todayEnd = new Date(
    year,
    month,
    day,
    Math.floor(endMin / 60),
    endMin % 60,
    0,
    0
  ).getTime();

  const label = `${campaign.dailyStartTime} – ${campaign.dailyEndTime}`;
  if (nowMs >= todayStart && nowMs < todayEnd) {
    return { status: 'active', startMs: todayStart, endMs: todayEnd, slotLabel: label };
  }
  if (nowMs < todayStart) {
    return { status: 'upcoming', startMs: todayStart, endMs: todayEnd, slotLabel: label };
  }

  const tomorrowStart = new Date(
    year,
    month,
    day + 1,
    Math.floor(startMin / 60),
    startMin % 60,
    0,
    0
  ).getTime();
  const tomorrowEnd = new Date(
    year,
    month,
    day + 1,
    Math.floor(endMin / 60),
    endMin % 60,
    0,
    0
  ).getTime();
  return {
    status: 'upcoming',
    startMs: tomorrowStart,
    endMs: tomorrowEnd,
    slotLabel: `${label} (ngày mai)`,
  };
}

export function resolveScheduledFlashCampaigns(
  campaigns: FlashSaleScheduledCampaign[] | undefined,
  nowMs: number = Date.now()
): {
  active?: {
    campaign: FlashSaleScheduledCampaign;
    evalResult: ScheduledCampaignEvaluation;
  };
  nextUpcoming?: {
    campaign: FlashSaleScheduledCampaign;
    evalResult: ScheduledCampaignEvaluation;
  };
} {
  const list = Array.isArray(campaigns) ? campaigns : [];
  if (list.length === 0) return {};

  let activeDateRange:
    | { campaign: FlashSaleScheduledCampaign; evalResult: ScheduledCampaignEvaluation }
    | undefined;
  let activeDailySlot:
    | { campaign: FlashSaleScheduledCampaign; evalResult: ScheduledCampaignEvaluation }
    | undefined;
  let nextUpcoming:
    | { campaign: FlashSaleScheduledCampaign; evalResult: ScheduledCampaignEvaluation }
    | undefined;

  for (const campaign of list) {
    const evalResult = evaluateScheduledCampaign(campaign, nowMs);
    if (evalResult.status === 'active') {
      if (campaign.scheduleType === 'datetime_range' && !activeDateRange) {
        activeDateRange = { campaign, evalResult };
      } else if (campaign.scheduleType === 'daily_slot' && !activeDailySlot) {
        activeDailySlot = { campaign, evalResult };
      }
    } else if (evalResult.status === 'upcoming' && evalResult.startMs !== null) {
      if (
        !nextUpcoming ||
        (nextUpcoming.evalResult.startMs !== null &&
          evalResult.startMs < nextUpcoming.evalResult.startMs)
      ) {
        nextUpcoming = { campaign, evalResult };
      }
    }
  }

  return {
    active: activeDateRange || activeDailySlot,
    nextUpcoming,
  };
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
    hiddenSections.includes('flash_sale')
  ) {
    return {
      isActive: false,
      isExpired: false,
      targetEndMs: null,
      nextStartMs: null,
      mode: 'disabled',
    };
  }

  // 1. Pre-scheduled campaigns take automatic priority whenever their window matches
  const { active: activeScheduled, nextUpcoming } = resolveScheduledFlashCampaigns(
    decorSettings?.flashSaleScheduledCampaigns,
    nowMs
  );

  if (activeScheduled) {
    const { campaign, evalResult } = activeScheduled;
    return {
      isActive: true,
      isExpired: false,
      targetEndMs: evalResult.endMs,
      nextStartMs: null,
      activeSlotLabel: evalResult.slotLabel,
      activeCampaignId: campaign.id,
      activeCampaignTitle: campaign.title,
      activeCampaignBadge: campaign.badge,
      activeCampaignHint: campaign.hint,
      activeProductIds: campaign.productIds,
      activeFlashPrices: campaign.prices,
      mode: 'scheduled_campaign',
    };
  }

  const upcomingInfo = nextUpcoming
    ? {
        nextStartMs: nextUpcoming.evalResult.startMs,
        nextSlotLabel: nextUpcoming.evalResult.slotLabel,
        upcomingCampaignTitle: nextUpcoming.campaign.title,
      }
    : undefined;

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
  const resolvedMode: 'scheduled_only' | 'daily_slots' | 'single_end' | 'always_today' =
    explicitMode === 'scheduled_only' ||
    explicitMode === 'daily_slots' ||
    explicitMode === 'single_end' ||
    explicitMode === 'always_today'
      ? explicitMode
      : hasAnyValidSlot
      ? 'daily_slots'
      : customEndMs !== null
      ? 'single_end'
      : 'always_today';

  if (resolvedMode === 'scheduled_only') {
    return {
      isActive: false,
      isExpired: true,
      targetEndMs: null,
      nextStartMs: upcomingInfo?.nextStartMs ?? null,
      nextSlotLabel: upcomingInfo?.nextSlotLabel,
      upcomingCampaignTitle: upcomingInfo?.upcomingCampaignTitle,
      mode: 'scheduled_campaign',
    };
  }

  if (resolvedMode === 'daily_slots') {
    const slotStatus = evaluateDailySlotsWindow(rawSlots, nowMs);
    if (!slotStatus.isActive && upcomingInfo?.nextStartMs) {
      if (
        slotStatus.nextStartMs === null ||
        slotStatus.nextStartMs === undefined ||
        upcomingInfo.nextStartMs < slotStatus.nextStartMs
      ) {
        return {
          ...slotStatus,
          nextStartMs: upcomingInfo.nextStartMs,
          nextSlotLabel: upcomingInfo.nextSlotLabel,
          upcomingCampaignTitle: upcomingInfo.upcomingCampaignTitle,
        };
      }
    }
    return slotStatus;
  }

  if (resolvedMode === 'single_end') {
    if (customEndMs === null || nowMs >= customEndMs) {
      return {
        isActive: false,
        isExpired: true,
        targetEndMs: customEndMs,
        nextStartMs: upcomingInfo?.nextStartMs ?? null,
        nextSlotLabel: upcomingInfo?.nextSlotLabel,
        upcomingCampaignTitle: upcomingInfo?.upcomingCampaignTitle,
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
  const isUsingScheduledCampaign = Boolean(windowStatus.activeCampaignId);
  const flashMap = isUsingScheduledCampaign
    ? windowStatus.activeFlashPrices || {}
    : decorSettings?.flashSalePrices || {};
  const scheduledProductSet = isUsingScheduledCampaign
    ? new Set(windowStatus.activeProductIds || [])
    : null;
  const fallbackFlashMap = decorSettings?.flashSalePrices || {};
  const liveMap = decorSettings?.livestreamPrices || {};
  const effectivePrices: Record<string, EffectiveCustomPrice> = {};

  for (const prod of products) {
    const base = baseCustomPrices[prod.id];
    const regularSalePrice = normalizePriceStringVnd(
      (base?.programPrice || prod.programPrice || '').trim()
    );
    const baseReferencePrice = normalizePriceStringVnd(
      (base?.referencePrice || prod.referencePrice || '').trim()
    );
    const liveRaw = normalizePriceStringVnd((liveMap[prod.id] || '').trim());

    let flashRaw = normalizePriceStringVnd((flashMap[prod.id] || '').trim());
    if (!flashRaw && isUsingScheduledCampaign && scheduledProductSet?.has(prod.id)) {
      // If scheduled campaign includes this product without an explicit override, fallback to default flash sale price if any
      flashRaw = normalizePriceStringVnd((fallbackFlashMap[prod.id] || '').trim());
    }

    const isFlashPricingEnabled = decorSettings?.flashSalePricesEnabled !== false;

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
    } else if (windowStatus.isActive && isFlashPricingEnabled && flashRaw) {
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
        programPrice: base.programPrice ? normalizePriceStringVnd(base.programPrice) : undefined,
        referencePrice: base.referencePrice
          ? normalizePriceStringVnd(base.referencePrice)
          : undefined,
        activePriceTier: 'regular',
      };
    }
  }

  // Also preserve any orphaned customPrice keys if not in products list
  for (const [pid, base] of Object.entries(baseCustomPrices)) {
    if (!effectivePrices[pid] && base) {
      effectivePrices[pid] = {
        programPrice: base.programPrice ? normalizePriceStringVnd(base.programPrice) : undefined,
        referencePrice: base.referencePrice
          ? normalizePriceStringVnd(base.referencePrice)
          : undefined,
        activePriceTier: 'regular',
      };
    }
  }

  return { effectivePrices, windowStatus, livestreamStatus };
}
