export interface CategoryItem {
  id: string;
  name: string;
  subTitle?: string;
  tagline?: string;
  isCustom?: boolean;
}

export interface ProductItem {
  id: string;
  name: string;
  modelCode?: string;
  category: string;
  categoryLabel: string;
  budgetTier: '<1m' | '1m-2m' | '2m-4m' | '>4m';
  budgetLabel: string;
  programPrice: string;
  referencePrice: string;
  stockStatus: string;
  stockCountNumber?: number;
  warranty: string;
  deliveryCondition: string;
  highlightTag?: string;
  promoBanner?: string;
  featureBadge?: string;
  soldText?: string;
  slotText?: string;
  practicalValue: string;
  imageUrl?: string;
  specs?: string;
}

export interface ComboItem {
  id: string;
  name: string;
  subtitle: string;
  targetAudience: string;
  itemsIncluded: string[];
  image: string;
  priceNote: string;
  deliveryCondition: string;
  description: string;
  recommendFor: string;
}

export const HERO_IMAGE = '/images/hero_family_gift_1791983319829.jpg';
export const COMBO_MOM_IMAGE = '/images/combo_rice_cooker_gift_1791983319681.jpg';
export const COMBO_KITCHEN_IMAGE = '/images/combo_warm_kitchen_induction_1791983321206.jpg';
export const COMBO_COOL_IMAGE = '/images/combo_cool_air_conditioner_1791983322621.jpg';
export const IMG_SMART_TV_LIVING_ROOM = '/images/smart_tv_living_room_1792035624606.jpg';
export const IMG_SMART_TV_PRODUCT = '/images/casper_smart_tv_product_1792035644185.jpg';

// Dedicated exact product model photos
export const IMG_CUCKOO_CR1021_WHITE = '/images/cuckoo_cr1021_white_1792031605550.jpg';
export const IMG_CUCKOO_CR1021_RED = '/images/cuckoo_cr1021_red_exact_1792031661964.jpg';
export const IMG_CUCKOO_CR0671 = '/images/cuckoo_cr0671_rice_cooker_1791984756731.jpg';
export const IMG_SANAKY_INFRARED = '/images/sanaky_infrared_stove_1791984756980.jpg';
export const IMG_LADOMAX_INDUCTION = '/images/ladomax_induction_stove_1791984757414.jpg';
export const IMG_FERROLI_IC4200BN = '/images/combo_warm_kitchen_induction_1791983321206.jpg';
export const IMG_MICROWAVE_OVEN = '/images/microwave_oven_kitchen_1792046904538.jpg';
export const IMG_QUAT_NETA_NT8800 = '/images/quat_neta_nt8800.png';
export const IMG_QUAT_DAICHIPRO_DCP68 = '/images/quat_daichipro_dcp68.png';
export const IMG_ARISTON_AURES_PREMIUM_PLUS_45P = '/images/ariston_aures_premium_plus_45p.png';
export const IMG_ARISTON_AURES_PREMIUM_45P_IVORY = '/images/ariston_aures_premium_45p_ivory.png';
export const IMG_ARISTON_AURES_PREMIUM_45 = '/images/ariston_aures_premium_45.png';
export const IMG_ARISTON_AURES_EASY_45P = '/images/ariston_aures_easy_45p.png';
export const IMG_ARISTON_AURES_EASY_35 = '/images/ariston_aures_easy_35.png';
export const IMG_ARISTON_AN2_30_LUX_D_AG = '/images/ariston_an2_30_lux_d_ag.png';
export const IMG_ARISTON_BLU_AN_25 = '/images/ariston_blu_an_25.png';

export const BUDGET_TIERS = [
  { id: 'all', label: 'Tất cả ngân sách', range: 'Mọi mức giá' },
  { id: '<1m', label: 'Dưới 1.000.000đ', range: '< 1 triệu' },
  { id: '1m-2m', label: 'Từ 1.000.000đ đến 2.000.000đ', range: '1 – 2 triệu' },
  { id: '2m-4m', label: 'Từ 2.000.000đ đến 4.000.000đ', range: '2 – 4 triệu' },
  { id: '>4m', label: 'Trên 4.000.000đ', range: '> 4 triệu' },
] as const;

export const MAX_CATALOG_PRICE = 12000000; // 12 triệu VND

export const DEFAULT_FLAGSHIP_PRODUCT_IDS: string[] = [
  'prod-cuckoo-cr1021-white',
  'prod-cuckoo-cr1021-red',
  'prod-cuckoo-cr0671',
  'prod-ferroli-ic4200bn',
  'prod-atlantic-lona-lite-4000',
  'prod-tivi-casper-43fga610',
];

export function extractProductPrice(
  product: ProductItem,
  customPrice?: { programPrice?: string; referencePrice?: string }
): { min: number; max: number; rep: number } {
  const programStr = customPrice?.programPrice || product.programPrice || '';
  const refStr = customPrice?.referencePrice || product.referencePrice || '';

  const parseNum = (str: string): number | null => {
    if (!str) return null;

    // Check for explicit "X.Xtr" or "X.X triệu"
    const trieuMatch = str.match(/(\d+(?:[.,]\d+)?)\s*(?:tr|triệu)/i);
    if (trieuMatch) {
      const val = parseFloat(trieuMatch[1].replace(',', '.'));
      if (!isNaN(val)) return Math.round(val * 1000000);
    }

    // Check for "~X.Xxxk" e.g. ~1.3xxk -> 1,300,000
    const dotKMatch = str.match(/~?(\d+)[.,](\d+)\s*(?:xx|x)?k/i);
    if (dotKMatch) {
      const whole = parseInt(dotKMatch[1], 10);
      const dec = parseInt(dotKMatch[2], 10);
      return whole * 1000000 + dec * 100000;
    }

    // Check for "~Xxxk" or "Xxxk"
    const kMatch = str.match(/~?(\d+)\s*(?:xx|x)?k/i);
    if (kMatch) {
      let num = parseInt(kMatch[1], 10);
      if (num < 10) num = num * 100;
      else if (num < 100) num = num * 10;
      return num * 1000;
    }

    // Check for standard format e.g. 1.990.000đ or 1,990,000 or 500.000
    const digitsOnly = str.replace(/[^\d]/g, '');
    if (digitsOnly.length >= 5) {
      const val = parseInt(digitsOnly, 10);
      if (val >= 50000 && val <= 100000000) return val;
    }

    return null;
  };

  const parsedProgram = parseNum(programStr);
  const parsedRef = parseNum(refStr);

  if (parsedProgram !== null) {
    return { min: parsedProgram, max: parsedProgram, rep: parsedProgram };
  }
  if (parsedRef !== null) {
    return { min: parsedRef, max: parsedRef, rep: parsedRef };
  }

  // Fallback based on budgetTier
  switch (product.budgetTier) {
    case '<1m':
      return { min: 200000, max: 990000, rep: 650000 };
    case '1m-2m':
      return { min: 1000000, max: 2000000, rep: 1500000 };
    case '2m-4m':
      return { min: 2000000, max: 4000000, rep: 3000000 };
    case '>4m':
    default:
      if (product.category === 'televisions' || product.category === 'air_conditioners') {
        return { min: 4000000, max: 12000000, rep: 5800000 };
      }
      return { min: 4000000, max: 9000000, rep: 4800000 };
  }
}

export function isProductInPriceRange(
  product: ProductItem,
  minSlider: number,
  maxSlider: number,
  customPrice?: { programPrice?: string; referencePrice?: string }
): boolean {
  if (minSlider <= 0 && maxSlider >= MAX_CATALOG_PRICE) {
    return true;
  }
  const { min, max, rep } = extractProductPrice(product, customPrice);

  if (rep >= minSlider && rep <= maxSlider) {
    return true;
  }

  return max >= minSlider && min <= maxSlider;
}

export function sortCategoriesByOrder<T extends { id: string }>(
  categories: T[],
  categoryOrder?: string[]
): T[] {
  if (!Array.isArray(categoryOrder) || categoryOrder.length === 0) {
    return categories;
  }
  const orderMap = new Map<string, number>();
  categoryOrder.forEach((id, idx) => {
    if (!orderMap.has(id)) {
      orderMap.set(id, idx);
    }
  });
  return categories
    .map((cat, origIdx) => ({ cat, origIdx }))
    .sort((a, b) => {
      const aPos = orderMap.has(a.cat.id) ? orderMap.get(a.cat.id)! : 10000 + a.origIdx;
      const bPos = orderMap.has(b.cat.id) ? orderMap.get(b.cat.id)! : 10000 + b.origIdx;
      return aPos - bPos;
    })
    .map((entry) => entry.cat);
}

export const CATEGORIES = [
  {
    id: 'rice_cooker_appliances',
    name: 'Nồi cơm và gia dụng',
    subTitle: 'Nhóm sản phẩm chủ lực – nồi cơm Cuckoo giá rẻ rẻ & Toshiba sẵn kho',
    tagline: 'Món quà dễ chọn, mẹ và vợ nấu cơm mỗi ngày đều nhớ đến anh.',
  },
  {
    id: 'kitchen_stoves',
    name: 'Bếp – món quà cho căn bếp',
    subTitle: 'Tặng người giữ lửa căn bếp một món quà dùng được mỗi ngày.',
    tagline: 'Bếp từ & bếp hồng ngoại không kén nồi, nấu nướng sạch sẽ, an toàn.',
  },
  {
    id: 'water_heaters',
    name: 'Máy tắm nóng – chăm sóc gia đình',
    subTitle: 'Bao gồm công lắp đặt theo điều kiện áp dụng, vật tư phát sinh tính riêng nếu có.',
    tagline: 'Chăm sóc sức khỏe mẹ và vợ khi thời tiết chuyển lạnh cuối năm.',
  },
  {
    id: 'air_conditioners',
    name: 'Máy lạnh – nâng cấp không gian sống',
    subTitle: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    tagline: 'Không gian mát lành, êm ái cho giấc ngủ trọn vẹn của cả gia đình.',
  },
  {
    id: 'cooling_fans',
    name: 'Quạt hơi nước – Làm mát tiết kiệm',
    subTitle: 'Động cơ 100% lõi đồng bền bỉ, lưu lượng gió mạnh, bình chứa nước lớn dùng cả ngày.',
    tagline: 'Hạ nhiệt nhanh cho phòng khách, sân vườn, quán xá mà không lo tốn điện.',
  },
  {
    id: 'televisions',
    name: 'Tivi – Giải trí sum vầy gia đình',
    subTitle: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; vật tư giá treo tính riêng nếu có.',
    tagline: 'Màn hình 4K sống động, mẹ xem phim truyền hình, vợ con sum vầy ấm cúng mỗi tối.',
  },
] as const;

export const COMBOS: ComboItem[] = [
  {
    id: 'combo-me',
    name: 'Combo Quà cho mẹ',
    subtitle: 'Nồi cơm Cuckoo CR-1021 + Thiệp 20/10 viết tay',
    targetAudience: 'Tặng Mẹ',
    itemsIncluded: [
      'Nồi cơm điện Cuckoo CR-1021 1.8L chính hãng',
      'Thiệp chúc mừng 20/10 in lời chúc riêng',
      'Hỗ trợ kiểm tra hướng dẫn mẹ sử dụng',
    ],
    image: COMBO_MOM_IMAGE,
    priceNote: '[Liên hệ Sale nhận giá thợ]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89 hoặc giao tận nhà cho mẹ',
    description: 'Bát cơm dẻo nóng mỗi ngày là lời yêu thương thiết thực nhất gửi đến người mẹ tảo tần.',
    recommendFor: 'Món quà ấm lòng, dễ dùng, phím bấm to rõ phù hợp cho người lớn tuổi.',
  },
  {
    id: 'combo-bep-am',
    name: 'Combo Bếp ấm',
    subtitle: 'Bếp điện từ Ferroli IC4200BN + Bộ nồi Inox',
    targetAudience: 'Tặng Vợ / Người giữ lửa',
    itemsIncluded: [
      'Bếp điện từ đôi Ferroli IC4200BN (Kho sẵn 42 cái)',
      'Bộ nồi Inox cao cấp bắt từ',
      'Hỗ trợ tư vấn khoét đá, đấu điện chuẩn kỹ thuật',
    ],
    image: COMBO_KITCHEN_IMAGE,
    priceNote: '[Liên hệ Sale nhận giá thợ]',
    deliveryCondition: 'Hàng sẵn tại kho, giao nhanh hoặc hỗ trợ hướng dẫn lắp',
    description: 'Giúp vợ bớt khói bụi dầu mỡ, lau chùi mặt kính chỉ trong 1 phút sau khi nấu.',
    recommendFor: 'Đổi từ bếp gas cũ sang bếp từ hiện đại, sang đẹp và an toàn hơn hẳn.',
  },
  {
    id: 'combo-nha-mat',
    name: 'Combo Nhà mát',
    subtitle: 'Máy lạnh Casper Inverter + Hỗ trợ lắp đặt',
    targetAudience: 'Nâng cấp phòng ngủ vợ chồng / phòng mẹ',
    itemsIncluded: [
      'Máy lạnh Casper QC-09 / QC-12 Inverter tiết kiệm điện',
      'Hỗ trợ công lắp đặt theo khu vực áp dụng',
      'Gói bảo hành kỹ thuật đối tác KDT-89',
    ],
    image: COMBO_COOL_IMAGE,
    priceNote: '[Liên hệ Sale nhận giá thợ]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    description: 'Giấc ngủ sâu mát mẻ, xua tan oi bức mệt nhọc cho người phụ nữ đã đồng hành cùng anh suốt năm.',
    recommendFor: 'Lắp nhanh, máy chạy êm, chế độ bảo hành rõ ràng từ KDT-89.',
  },
  {
    id: 'combo-sum-vay',
    name: 'Combo Sum vầy',
    subtitle: 'Smart Tivi Casper 43/50 inch + Gói hỗ trợ giao lắp',
    targetAudience: 'Tặng Cả gia đình / Mẹ & Vợ',
    itemsIncluded: [
      'Smart Tivi Casper chính hãng tràn viền Full HD / 4K',
      'Hỗ trợ công giao lắp và kiểm tra tín hiệu tận nhà',
      'Bảo hành chính hãng 24 tháng tận tâm',
    ],
    image: IMG_SMART_TV_LIVING_ROOM,
    priceNote: '[Liên hệ Sale nhận giá thợ]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    description: 'Nâng cấp phòng khách gia đình, món quà gắn kết tình cảm mẹ và con cái sau mỗi ngày làm việc vất vả.',
    recommendFor: 'Tivi to rõ, giọng nói tiếng Việt dễ dùng cho người lớn tuổi và trẻ nhỏ sum vầy.',
  },
];

export const PRODUCTS: ProductItem[] = [
  // 1. NỒI CƠM VÀ GIA DỤNG (Chủ lực Cuckoo giá rẻ rẻ, Toshiba, Nồi chiên, Lò vi sóng, Bộ nồi)
  {
    id: 'prod-cuckoo-cr1021-white',
    name: 'Nồi cơm điện CUCKOO CR-1021 Trắng (1.8L)',
    modelCode: 'CR-1021-TR (Hình 1)',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm Cuckoo',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 10 cái (Hình 1 - Màu Trắng)',
    stockCountNumber: 10,
    warranty: '[Chính hãng Cuckoo]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89 hoặc ship tận nơi theo yêu cầu',
    highlightTag: 'Hình 1 · Sẵn kho 10 cái',
    practicalValue: 'Dáng nồi tròn thanh nhã màu trắng tinh khiết, lòng nồi dày tráng men chống dính siêu bền, giữ ấm 24h cơm không khô.',
    imageUrl: IMG_CUCKOO_CR1021_WHITE,
    specs: '1.8L · Nắp gài giữ nhiệt · Vỏ trắng ngọc · 650W',
  },
  {
    id: 'prod-cuckoo-cr1021-red',
    name: 'Nồi cơm điện CUCKOO CR-1021 Đỏ (1.8L)',
    modelCode: 'CR-1021-DO (Hình 2)',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm Cuckoo',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 5 cái (Hình 2 - Màu Đỏ)',
    stockCountNumber: 5,
    warranty: '[Chính hãng Cuckoo]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89 hoặc ship tận nơi theo yêu cầu',
    highlightTag: 'Hình 2 · Sẵn kho 5 cái',
    practicalValue: 'Màu đỏ may mắn rực rỡ cho ngày 20/10, quai xách vòm cong tiện lợi, phím gạt cơ đơn giản mẹ lớn tuổi dùng cực quen.',
    imageUrl: IMG_CUCKOO_CR1021_RED,
    specs: '1.8L · Nắp gài có quai xách · Vỏ đỏ bóng sang trọng · 650W',
  },
  {
    id: 'prod-cuckoo-cr0671',
    name: 'Nồi cơm điện CUCKOO CR-0671 (1.0L Vàng / Tím)',
    modelCode: 'CR-0671',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm Cuckoo',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ siêu rẻ ~7xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 6 cái (3 Vàng + 3 Tím)',
    stockCountNumber: 6,
    warranty: '[Chính hãng Cuckoo]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89 hoặc gửi chành xe',
    highlightTag: 'Giá rẻ rẻ · Màu sắc ấm cúng',
    practicalValue: 'Dáng tròn quả trứng xinh xắn, màu vàng/tím ấm áp mẹ và vợ đều ưng, nấu cơm nhanh dẻo.',
    imageUrl: IMG_CUCKOO_CR0671,
    specs: '1.0L · Thích hợp gia đình 2-3 người · Nấu cơm siêu tốc',
  },
  {
    id: 'prod-cuckoo-cr1001do',
    name: 'Nồi cơm điện CUCKOO CR-1001 (1.8L Đỏ)',
    modelCode: 'CR-1001',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm Cuckoo',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ cực rẻ ~5xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 1 cái (Màu đỏ may mắn)',
    stockCountNumber: 1,
    warranty: '[Chính hãng Cuckoo]',
    deliveryCondition: 'Có sẵn tại kho KDT-89, anh em ghé lấy ngay',
    highlightTag: 'Giá rẻ nhất phân khúc 1.8L',
    practicalValue: 'Màu đỏ tượng trưng may mắn ngày 20/10, dung tích 1.8L nấu thoải mái, giá mềm dễ mua.',
    imageUrl: IMG_CUCKOO_CR1021_RED,
    specs: '1.8L · Nắp gài · Màu đỏ may mắn',
  },
  {
    id: 'prod-cuckoo-cr0661',
    name: 'Nồi cơm điện CUCKOO CR-0661 (1.0L Cam / Xanh Lá)',
    modelCode: 'CR-0661',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm Cuckoo',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 6 cái (3 Cam + 3 Xanh)',
    stockCountNumber: 6,
    warranty: '[Chính hãng Cuckoo]',
    deliveryCondition: 'Giao nhanh tại kho hoặc giao quà tận nhà',
    highlightTag: 'Thiết kế trẻ trung',
    practicalValue: 'Kiểu dáng hiện đại, vỏ bóng dễ lau chùi, cơm chín đều tơi xốp.',
    imageUrl: IMG_CUCKOO_CR0671,
    specs: '1.0L · Nắp gài · Giữ ấm tự động',
  },
  {
    id: 'prod-cuckoo-cr0331',
    name: 'Nồi cơm điện CUCKOO CR-0331 (0.5L Màu Ngà)',
    modelCode: 'CR-0331',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm Cuckoo',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 3 cái',
    stockCountNumber: 3,
    warranty: '[Chính hãng Cuckoo]',
    deliveryCondition: 'Hàng sẵn kho KDT-89, giao ngay',
    highlightTag: 'Mini nhỏ gọn cho Mẹ',
    practicalValue: 'Dung tích 0.5L rất gọn, hoàn hảo cho mẹ ở một mình hoặc 2 vợ chồng trẻ.',
    imageUrl: COMBO_MOM_IMAGE,
    specs: '0.5L Mini · Nấu 1-2 bát cơm không dính cháy',
  },
  {
    id: 'prod-toshiba-18dr3pv-g',
    name: 'Nồi cơm điện tử Toshiba RC-18DR3PV(G) 1.8L',
    modelCode: 'RC-18DR3PV(G)',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi cơm điện tử Toshiba',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi ~1.3xxk]',
    referencePrice: '1.990.000đ',
    stockStatus: 'Sẵn kho: 12 cái (Màu Xám Vàng Gold)',
    stockCountNumber: 12,
    warranty: '[Chính hãng Toshiba 12 tháng]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89 hoặc giao tận nơi cho gia đình',
    highlightTag: 'Lòng nồi niêu 4mm · 11 chế độ nấu tự động',
    practicalValue: 'Lòng nồi dạng niêu dày 4mm phủ chống dính Binchotan cao cấp, 11 chế độ nấu tự động, cơm chín ngọt dẻo từng hạt, mẹ và vợ đều thích mê.',
    imageUrl: '/images/combo_rice_cooker_gift_1791983319681.jpg',
    specs: '1.8L · Lòng nồi niêu dày 4mm · 11 chế độ tự động · Bảng điều khiển LED tiếng Việt',
  },
  {
    id: 'prod-airfryer-toshiba',
    name: 'Nồi chiên không dầu Toshiba AF-74CS1SRVN(H)',
    modelCode: 'AF-74CS1SRVN(H)',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Nồi chiên không dầu',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Giá thợ ưu đãi]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 2 cái',
    stockCountNumber: 2,
    warranty: '[Theo hãng Toshiba]',
    deliveryCondition: 'Đóng thùng nguyên kiện, giao nhanh',
    highlightTag: 'Vợ thích mê',
    practicalValue: 'Dung tích lớn nướng nguyên con gà, giảm 80% dầu mỡ tốt cho sức khỏe cả nhà.',
    specs: 'Công nghệ nhiệt đối lưu · Bảng cảm ứng thông minh',
  },
  {
    id: 'prod-microwave-toshiba-20l',
    name: 'Lò vi sóng cơ Toshiba MWP-MM20P(WH) 20L',
    modelCode: 'MWP-MM20P(WH)',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Lò vi sóng',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi ~1.1xxk]',
    referencePrice: '1.690.000đ',
    stockStatus: 'Sẵn kho: 8 cái',
    stockCountNumber: 8,
    warranty: '[Chính hãng Toshiba 12 tháng]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89 hoặc giao tận nhà cho mẹ/vợ',
    highlightTag: 'Núm vặn tiếng Việt · Dễ dùng cho Mẹ',
    practicalValue: '2 núm vặn cơ bằng tiếng Việt cực dễ dùng, mẹ và vợ hâm nóng thức ăn chỉ 1-2 phút, rã đông thịt cá nhanh chóng mỗi bữa cơm.',
    imageUrl: IMG_MICROWAVE_OVEN,
    specs: '20L · 700W · 5 mức công suất · Núm vặn cơ tiếng Việt · Đĩa xoay thủy tinh',
  },
  {
    id: 'prod-microwave-sharp-grill-23l',
    name: 'Lò vi sóng điện tử có nướng Toshiba 23L',
    modelCode: 'ER-SGS23(S1)VN',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Lò vi sóng có nướng',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Giá thợ ưu đãi ~1.8xxk]',
    referencePrice: '2.490.000đ',
    stockStatus: 'Sẵn kho: 5 cái',
    stockCountNumber: 5,
    warranty: '[Chính hãng 12 tháng]',
    deliveryCondition: 'Hàng nguyên thùng, giao nhanh theo yêu cầu',
    highlightTag: 'Có nướng vàng giòn · 23 Lít rộng rãi',
    practicalValue: 'Vừa vi sóng rã đông hâm nóng siêu tốc, vừa có thanh nhiệt nướng thịt, nướng pizza, bánh mì giòn tan cho gia đình sum vầy.',
    imageUrl: IMG_MICROWAVE_OVEN,
    specs: '23L · Vi sóng 800W + Nướng 1000W · Khoang tráng men dễ lau · Bảng điện tử LED',
  },
  {
    id: 'prod-sunhouse-pot-set',
    name: 'Bộ nồi Inox 5 đáy Sunhouse SHG788',
    modelCode: 'SHG788',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Bộ nồi inox',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ siêu rẻ ~500k]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 1 bộ',
    stockCountNumber: 1,
    warranty: '[Theo hãng Sunhouse]',
    deliveryCondition: 'Lấy ngay tại kho KDT-89',
    highlightTag: 'Thiết thực tiết kiệm',
    practicalValue: 'Inox sáng bóng, 5 đáy truyền nhiệt đều, dùng mượt mà trên bếp từ và bếp gas.',
    specs: 'Đáy 5 lớp bắt từ siêu nhạy · Quai tán chắc chắn',
  },
  {
    id: 'prod-microwave-toshiba',
    name: 'Lò vi sóng Toshiba MWP-MM20P(WH)',
    modelCode: 'MWP-MM20P(WH)',
    category: 'rice_cooker_appliances',
    categoryLabel: 'Lò vi sóng',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Giá thợ ưu đãi]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 5 cái',
    stockCountNumber: 5,
    warranty: '[Theo hãng Toshiba]',
    deliveryCondition: 'Giao nhanh tại kho hoặc ship tận nơi',
    highlightTag: 'Hâm nóng tích tắc',
    practicalValue: 'Hâm nóng canh cơm trong 1 phút, rã đông thực phẩm nhanh gọn cho mẹ.',
    specs: '20L · Núm xoay cơ bền bỉ dễ thao tác',
  },

  // 2. BẾP – BẾP TỪ, BẾP HỒNG NGOẠI, BẾP GAS
  {
    id: 'prod-sanaky-vh3100hg',
    name: 'Bếp hồng ngoại đơn Sanaky VH3100HG',
    modelCode: 'VH3100HG',
    category: 'kitchen_stoves',
    categoryLabel: 'Bếp hồng ngoại',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ siêu rẻ ~2xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 1 cái',
    stockCountNumber: 1,
    warranty: '[Chính hãng Sanaky]',
    deliveryCondition: 'Lấy ngay tại kho KDT-89',
    highlightTag: 'Không kén nồi · Giá cực mềm',
    practicalValue: 'Mặt kính chịu nhiệt cao, đặc biệt dùng được TẤT CẢ các loại nồi chảo nhôm, thủy tinh, gốm sứ có sẵn ở nhà!',
    imageUrl: IMG_SANAKY_INFRARED,
    specs: 'Mặt kính Ceramic · Nướng trực tiếp trên mặt bếp · 2000W',
  },
  {
    id: 'prod-ladomax-ha667',
    name: 'Bếp điện từ đơn Ladomax HA-667',
    modelCode: 'HA-667',
    category: 'kitchen_stoves',
    categoryLabel: 'Bếp điện từ',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ siêu rẻ ~6xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 3 cái',
    stockCountNumber: 3,
    warranty: '[Chính hãng Ladomax]',
    deliveryCondition: 'Hàng sẵn tại kho, kiểm tra kỹ trước khi giao',
    highlightTag: 'Nấu nhanh · Tiết kiệm điện',
    practicalValue: 'Mâm từ công suất lớn nấu nước sôi trong tích tắc, tặng kèm nồi lẩu inox cho bữa cơm gia đình quây quần.',
    imageUrl: IMG_LADOMAX_INDUCTION,
    specs: 'Mặt kính cường lực · Bảng điều khiển cảm ứng tiếng Việt',
  },
  {
    id: 'prod-ferroli-ic4200bn',
    name: 'Bếp điện từ đôi Ferroli IC4200BN',
    modelCode: 'IC4200BN',
    category: 'kitchen_stoves',
    categoryLabel: 'Bếp điện từ',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Giá thợ ưu đãi đặc biệt]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho số lượng lớn: 42 cái',
    stockCountNumber: 42,
    warranty: '[Chính hãng Ferroli]',
    deliveryCondition: 'Giao nhanh tại kho KDT-89, tư vấn kích thước khoét đá chuẩn xác',
    highlightTag: 'Kho sẵn 42 cái · Bếp đôi sang trọng',
    practicalValue: 'Bếp đôi lắp âm hoặc để nổi đều đẹp. Mặt kính Schott cao cấp, 2 vùng nấu cảm ứng độc lập, vợ nấu ăn nhàn tênh.',
    imageUrl: IMG_FERROLI_IC4200BN,
    specs: 'Bếp đôi 2 vùng nấu · Mặt kính chịu lực chịu sốc nhiệt · Khóa an toàn trẻ em',
  },
  {
    id: 'prod-ladomax-ha1186',
    name: 'Bếp nướng điện Ladomax HA-1186',
    modelCode: 'HA-1186',
    category: 'kitchen_stoves',
    categoryLabel: 'Bếp nướng điện',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ cực tốt ~4xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 6 cái',
    stockCountNumber: 6,
    warranty: '[Chính hãng Ladomax]',
    deliveryCondition: 'Hàng sẵn kho, đóng hộp làm quà tặng sang đẹp',
    highlightTag: 'Gia đình quây quần cuối tuần',
    practicalValue: 'Mặt nướng phủ chống dính vân đá, khay hứng mỡ thông minh không khói, tụ họp ăn nướng tại nhà cực vui.',
    specs: 'Chống dính cao cấp · Điều chỉnh nhiệt nhiều mức · Không khói',
  },
  {
    id: 'prod-rinnai-hongngoai',
    name: 'Bếp Gas Rinai Hồng Ngoại - Chén Đồng',
    modelCode: 'RINAI-HN',
    category: 'kitchen_stoves',
    categoryLabel: 'Bếp gas hồng ngoại',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ cực tốt ~3xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 7 cái',
    stockCountNumber: 7,
    warranty: '[Theo hãng]',
    deliveryCondition: 'Giao nhanh tại kho hoặc gửi chành xe',
    highlightTag: 'Tiết kiệm 30% gas · Chén đồng siêu bền',
    practicalValue: 'Đầu đốt hồng ngoại gốm chén đồng không bị đen đáy nồi, mẹ lớn tuổi dùng quen thuộc không sợ khó.',
    specs: 'Đầu đốt Ceramic hồng ngoại · Điếu chén đồng · Lửa gom đều',
  },
  {
    id: 'prod-toshiba-ic20r2sv',
    name: 'Bếp điện từ Toshiba IC-20R2SV',
    modelCode: 'IC-20R2SV',
    category: 'kitchen_stoves',
    categoryLabel: 'Bếp điện từ',
    budgetTier: '<1m',
    budgetLabel: 'Dưới 1 triệu',
    programPrice: '[Giá thợ ưu đãi ~9xxk]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 4 cái',
    stockCountNumber: 4,
    warranty: '[Theo hãng Toshiba]',
    deliveryCondition: 'Hàng sẵn tại kho KDT-89',
    highlightTag: 'Thương hiệu Nhật Bản',
    practicalValue: 'Công nghệ mâm từ kép gia nhiệt ổn định, phím bấm êm ái, hoạt động bền bỉ.',
    specs: 'Mặt kính Ceramic chịu lực · Bảng điều khiển cảm ứng',
  },

  // 3. MÁY NƯỚC NÓNG
  {
    id: 'prod-ariston-aures-premium-plus-45p',
    name: 'Máy nước nóng Ariston AURES PREMIUM+ 4.5P',
    modelCode: 'AURES PREMIUM+ 4.5P',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '3.000.000đ',
    referencePrice: '4.850.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Có bơm 4.5kW · Mặt đen sang trọng',
    practicalValue: 'Máy nước nóng trực tiếp Ariston có bơm trợ lực siêu êm, công suất 4.5kW làm nóng tức thì, cầu dao chống giật ELCB an toàn cho cả gia đình.',
    imageUrl: IMG_ARISTON_AURES_PREMIUM_PLUS_45P,
    specs: 'Có bơm · 4.5kW · Làm nóng trực tiếp · Kèm vòi sen cao cấp',
  },
  {
    id: 'prod-ariston-aures-premium-45p-ivory',
    name: 'Máy nước nóng Ariston AURES PREMIUM 4.5P IVORY',
    modelCode: 'AURES PREMIUM 4.5P IVORY',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '2.700.000đ',
    referencePrice: '4.990.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Có bơm 4.5kW · Màu trắng ngà Ivory',
    practicalValue: 'Thiết kế Ý màu trắng ngà thanh lịch, tích hợp bơm trợ lực phù hợp nhà nước yếu, giữ nhiệt độ ổn định an toàn cho mẹ và bé.',
    imageUrl: IMG_ARISTON_AURES_PREMIUM_45P_IVORY,
    specs: 'Có bơm · 4.5kW · Làm nóng trực tiếp · Màu Ivory',
  },
  {
    id: 'prod-ariston-aures-premium-45',
    name: 'Máy nước nóng Ariston AURES PREMIUM 4.5',
    modelCode: 'AURES PREMIUM 4.5',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '2.010.000đ',
    referencePrice: '3.790.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Không bơm 4.5kW · Giá tốt',
    practicalValue: 'Phiên bản không bơm gọn nhẹ cho nhà có sẵn áp lực nước mạnh, công suất 4.5kW làm nóng nhanh, hệ thống an toàn đồng bộ.',
    imageUrl: IMG_ARISTON_AURES_PREMIUM_45,
    specs: 'Không bơm · 4.5kW · Làm nóng trực tiếp',
  },
  {
    id: 'prod-ariston-aures-easy-45p',
    name: 'Máy nước nóng Ariston AURES EASY 4.5P',
    modelCode: 'AURES EASY 4.5P',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '2.060.000đ',
    referencePrice: '4.290.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Có bơm 4.5kW · Dễ thao tác',
    practicalValue: 'Dòng Aures Easy có bơm trợ lực khỏe, núm xoay điều chỉnh nhiệt độ trực quan cực dễ dùng cho người lớn tuổi.',
    imageUrl: IMG_ARISTON_AURES_EASY_45P,
    specs: 'Có bơm · 4.5kW · Làm nóng trực tiếp · Kèm tay sen',
  },
  {
    id: 'prod-ariston-aures-easy-35',
    name: 'Máy nước nóng Ariston AURES EASY 3.5',
    modelCode: 'AURES EASY 3.5',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '1.400.000đ',
    referencePrice: '2.990.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Không bơm 3.5kW · Giá tiết kiệm',
    practicalValue: 'Máy nước nóng trực tiếp nhỏ gọn không bơm, công suất 3.5kW tiết kiệm điện, núm vặn điều chỉnh dễ dùng cho gia đình.',
    imageUrl: IMG_ARISTON_AURES_EASY_35,
    specs: 'Không bơm · 3.5kW · Làm nóng trực tiếp · Kèm tay sen',
  },
  {
    id: 'prod-ariston-an2-30-lux-d-ag',
    name: 'Máy nước nóng gián tiếp Ariston AN2 30 LUX-D AG+ (30L)',
    modelCode: 'AN2 30 LUX-D AG+',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '3.400.000đ',
    referencePrice: '4.990.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Bình gián tiếp 30L · Ion bạc Ag+ · Màn hình LED',
    practicalValue: 'Dung tích lớn 30L cho cả gia đình, công nghệ Ion Bạc Ag+ kháng khuẩn nguồn nước, hiển thị nhiệt độ điện tử sang trọng.',
    imageUrl: IMG_ARISTON_AN2_30_LUX_D_AG,
    specs: '30L · Bình gián tiếp · Công nghệ Ion Bạc Ag+ · Điều khiển điện tử LED',
  },
  {
    id: 'prod-ariston-blu-15-an-25',
    name: 'Máy nước nóng gián tiếp Ariston BLU 15 AN 2.5 (15L)',
    modelCode: 'BLU 15 AN 2.5',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '1.970.000đ',
    referencePrice: '2.890.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Bình gián tiếp 15L · Thanh đốt đồng bền bỉ',
    practicalValue: 'Bình nước nóng gián tiếp 15L gọn gàng cho phòng tắm vừa và nhỏ, lòng bình tráng men Titan giữ nhiệt lâu, chống giật an toàn.',
    imageUrl: IMG_ARISTON_BLU_AN_25,
    specs: '15L · Bình gián tiếp · Men Titan · Thanh đốt đồng',
  },
  {
    id: 'prod-ariston-blu-30-an-25',
    name: 'Máy nước nóng gián tiếp Ariston BLU 30 AN 2.5 (30L)',
    modelCode: 'BLU 30 AN 2.5',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng Ariston',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '2.320.000đ',
    referencePrice: '3.290.000đ',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: 'Chính hãng Ariston',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Bình gián tiếp 30L · Cho gia đình 3-4 người',
    practicalValue: 'Dung tích 30L thoải mái cho gia đình đông người tắm liên tục, bình chứa tráng men Titan bền bỉ và hệ thống chống giật ELCB.',
    imageUrl: IMG_ARISTON_BLU_AN_25,
    specs: '30L · Bình gián tiếp · Men Titan · Thanh đốt đồng',
  },
  {
    id: 'prod-atlantic-lona-lite-4000',
    name: 'Atlantic Lona Lite 4000',
    modelCode: 'MNLLITE4000',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 13 cái',
    stockCountNumber: 13,
    warranty: '[Chính hãng Atlantic]',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Chống giật chuẩn châu Âu',
    practicalValue: 'Bảo vệ cả nhà với cầu dao ELCB chống giật siêu nhạy, vòi sen tắm thư giãn.',
    specs: 'Làm nóng trực tiếp · Cầu dao chống giật ELCB',
  },
  {
    id: 'prod-atlantic-4000pu',
    name: 'Atlantic 4000PU (Có bơm trợ lực)',
    modelCode: 'MNL4000PU',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 10 cái',
    stockCountNumber: 10,
    warranty: '[Chính hãng Atlantic]',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Bơm trợ lực siêu êm',
    practicalValue: 'Thích hợp cho nhà bồn nước đặt thấp hoặc áp lực nước yếu, dòng nước phun mạnh ấm áp.',
    specs: 'Bơm trợ lực DC êm ái · Thanh gia nhiệt bền bỉ',
  },
  {
    id: 'prod-toshiba-rwf',
    name: 'Toshiba RWF-W1917TV(K)',
    modelCode: 'RWF-W1917TV(K)',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng lạnh',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 12 cái',
    stockCountNumber: 12,
    warranty: '[Theo hãng Toshiba]',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Cây nước nóng lạnh cao cấp',
    practicalValue: 'Có ngay nước ấm pha sữa cho con, pha trà cho mẹ và nước lạnh sảng khoái cho gia đình.',
    specs: 'Bình hút trong sang trọng · Khóa vòi nóng an toàn',
  },
  {
    id: 'prod-ferroli-qq-15l',
    name: 'Ferroli QQ Evo 15L (Bình gián tiếp)',
    modelCode: 'QQ Evo 15L',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 5 cái',
    stockCountNumber: 5,
    warranty: '[Chính hãng Ferroli]',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Bình tráng men Titan giữ nhiệt 48h',
    practicalValue: 'Bình gián tiếp giữ nước nóng cả ngày, dung tích 15L nhỏ gọn tiết kiệm điện.',
    specs: 'Dung tích 15L · Tráng men Titan chống ăn mòn',
  },
  {
    id: 'prod-ferroli-qq-30l',
    name: 'Ferroli QQ Evo 30L (Bình gián tiếp)',
    modelCode: 'QQ Evo 30L',
    category: 'water_heaters',
    categoryLabel: 'Máy nước nóng',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 4 cái',
    stockCountNumber: 4,
    warranty: '[Chính hãng Ferroli]',
    deliveryCondition: 'Bao gồm công lắp theo điều kiện áp dụng; vật tư phát sinh tính riêng nếu có.',
    highlightTag: 'Dung tích lớn cho gia đình',
    practicalValue: '30L đủ cho gia đình 3-4 người tắm thoải mái liên tục.',
    specs: 'Dung tích 30L · Rơ le kép chống bỏng an toàn',
  },

  // 4. MÁY LẠNH
  {
    id: 'prod-casper-qc12',
    name: 'Casper QC-12IU36A (1.5 HP Inverter)',
    modelCode: 'QC-12IU36A',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho số lượng lớn: 36 bộ',
    stockCountNumber: 36,
    warranty: '[Chính hãng Casper]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Kho sẵn 36 bộ · Lựa chọn hàng đầu',
    practicalValue: 'Công suất 1.5 HP làm mát êm cho phòng 15-20m2, công nghệ i-Saving cực tiết kiệm điện.',
    imageUrl: COMBO_COOL_IMAGE,
    specs: '1.5 HP Inverter · Gas R32 · Dàn tản nhiệt mạ vàng',
  },
  {
    id: 'prod-casper-qc09',
    name: 'Casper QC-09IU36A (1.0 HP Inverter)',
    modelCode: 'QC-09IU36A',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 17 bộ',
    stockCountNumber: 17,
    warranty: '[Chính hãng Casper]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Tiết kiệm điện cho phòng ngủ',
    practicalValue: 'Làm mát dịu êm không làm khô mũi họng của mẹ và con nhỏ, máy chạy cực êm.',
    imageUrl: COMBO_COOL_IMAGE,
    specs: '1.0 HP Inverter · Làm lạnh nhanh Turbo 30s',
  },
  {
    id: 'prod-lenson-lv09',
    name: 'Lenson LV-09CX1 INVERTER (1.0 HP)',
    modelCode: 'LV-09CX1',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 21 bộ',
    stockCountNumber: 21,
    warranty: '[Chính hãng Lenson]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Sẵn kho 21 bộ · Giá đối tác cực tốt',
    practicalValue: 'Dễ lắp đặt, linh kiện sẵn có, độ lạnh sâu, phù hợp cho phòng ngủ gia đình.',
    specs: '1.0 HP Inverter · Vận hành bền bỉ',
  },
  {
    id: 'prod-casper-jc09',
    name: 'Casper JC-09IU36 (1.0 HP Inverter)',
    modelCode: 'JC-09IU36',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 17 bộ',
    stockCountNumber: 17,
    warranty: '[Chính hãng Casper]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Bền bỉ ít lỗi vặt',
    practicalValue: 'Cơ chế phát hiện rò rỉ gas an toàn, màng lọc bụi bảo vệ đường hô hấp cho gia đình.',
    specs: '1.0 HP Inverter · Cảm biến nhiệt độ iFeel',
  },
  {
    id: 'prod-aux-aw10',
    name: 'AUX AW10CAA4DI-3VN (1.0 HP Inverter)',
    modelCode: 'AW10CAA4DI-3VN',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 17 bộ',
    stockCountNumber: 17,
    warranty: '[Chính hãng AUX]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Làm lạnh siêu tốc',
    practicalValue: 'Khả năng tự làm sạch dàn lạnh, vận hành bền bỉ và tiết kiệm điện.',
    specs: '1.0 HP Inverter · Chế độ ngủ đêm yên tĩnh',
  },
  {
    id: 'prod-casper-sc09',
    name: 'Casper SC-09FB36M (1.0 HP Cơ)',
    modelCode: 'SC-09FB36M',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 14 bộ',
    stockCountNumber: 14,
    warranty: '[Chính hãng Casper]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Dòng máy cơ bền khỏe · Giá tốt nhất',
    practicalValue: 'Dòng máy cơ làm mát cực nhanh, độ bền cao, chi phí bảo trì thấp.',
    specs: '1.0 HP Tiêu chuẩn · Độ bền cao · Dễ sửa chữa',
  },
  {
    id: 'prod-ac-coocaa-32z73',
    name: 'Máy lạnh Coocaa Inverter 1.0 HP (Coocaa 32Z73)',
    modelCode: 'Coocaa 32Z73',
    category: 'air_conditioners',
    categoryLabel: 'Máy lạnh',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 10 bộ',
    stockCountNumber: 10,
    warranty: '[Chính hãng Coocaa 24 tháng]',
    deliveryCondition: 'Giá chương trình đã bao gồm phần hỗ trợ công lắp và vận chuyển theo khu vực áp dụng.',
    highlightTag: 'Inverter tiết kiệm điện · Gas R32',
    practicalValue: 'Máy lạnh Coocaa làm lạnh nhanh tức thì, công nghệ tự làm sạch i-Clean kháng khuẩn, vận hành êm ái cho phòng ngủ gia đình.',
    specs: '1.0 HP Inverter · Gas R32 thân thiện môi trường · Dàn tản nhiệt mạ vàng chống ăn mòn',
  },

  // 5. TIVI – GIẢI TRÍ SUM VẦY GIA ĐÌNH (Casper, Coocaa, Philips Smart TV 32, 43, 50, 55 inch)
  {
    id: 'prod-tivi-coocaa-32z73',
    name: 'Google Tivi Coocaa 32 inch HD (32Z73)',
    modelCode: '32Z73',
    category: 'televisions',
    categoryLabel: 'Smart Tivi',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 16 cái',
    stockCountNumber: 16,
    warranty: '[Chính hãng Coocaa 24 tháng]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    highlightTag: 'Tràn viền 4.0 · Eye Care bảo vệ mắt',
    practicalValue: 'Google Tivi Coocaa 32Z73 tràn viền vô cực 4.0, công nghệ Eye Care chống mỏi mắt cho mẹ, âm thanh vòm Dolby Audio chuẩn rạp.',
    imageUrl: IMG_SMART_TV_PRODUCT,
    specs: '32 inch HD · Google TV thông minh · Trochilus Extreme · Dolby Audio & DTS · Điều khiển giọng nói',
  },
  {
    id: 'prod-tivi-philips-43pft',
    name: 'Smart Tivi Philips 43 inch Full HD (43PFT)',
    modelCode: '43PFT',
    category: 'televisions',
    categoryLabel: 'Smart Tivi',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 12 cái',
    stockCountNumber: 12,
    warranty: '[Chính hãng Philips 24 tháng]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    highlightTag: 'Thương hiệu châu Âu · Bền bỉ sắc nét',
    practicalValue: 'Smart Tivi Philips 43PFT Full HD 1080p, công nghệ hình ảnh Pixel Plus HD cho màu sắc tự nhiên, viền mỏng hiện đại cho phòng khách gia đình.',
    imageUrl: IMG_SMART_TV_PRODUCT,
    specs: '43 inch · Full HD 1080p · Pixel Plus HD · Âm thanh Dolby Audio trong trẻo · Kết nối Wifi/HDMI/USB',
  },
  {
    id: 'prod-tivi-casper-32hga510',
    name: 'Smart Tivi Casper 32 inch HD (32HGA510)',
    modelCode: '32HGA510',
    category: 'televisions',
    categoryLabel: 'Smart Tivi',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 12 cái',
    stockCountNumber: 12,
    warranty: '[Chính hãng Casper 24 tháng]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    highlightTag: 'Gọn gàng cho phòng ngủ của mẹ',
    practicalValue: 'Kích thước 32 inch nhỏ gọn, điều khiển giọng nói tiếng Việt mượt mà, mẹ lớn tuổi mở đài xem thời sự, cải lương chỉ bằng một câu nói.',
    imageUrl: IMG_SMART_TV_PRODUCT,
    specs: '32 inch · Độ phân giải HD · Hệ điều hành Android TV · Điều khiển giọng nói',
  },
  {
    id: 'prod-tivi-casper-43fga610',
    name: 'Smart Tivi Casper 43 inch Full HD (43FGA610)',
    modelCode: '43FGA610',
    category: 'televisions',
    categoryLabel: 'Smart Tivi',
    budgetTier: '2m-4m',
    budgetLabel: '2 – 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 15 cái',
    stockCountNumber: 15,
    warranty: '[Chính hãng Casper 24 tháng]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    highlightTag: 'Kích thước quốc dân · Bán chạy nhất',
    practicalValue: 'Viền màn hình siêu mỏng, kích thước 43 inch chuẩn cho phòng khách ấm cúng hoặc phòng ngủ, kho ứng dụng phong phú xem phim cả ngày.',
    imageUrl: IMG_SMART_TV_PRODUCT,
    specs: '43 inch · Full HD tràn viền · Âm thanh vòm Dolby Audio · Kết nối Wifi/Bluetooth',
  },
  {
    id: 'prod-tivi-casper-50uga610',
    name: 'Smart Tivi Casper 50 inch 4K Ultra HD (50UGA610)',
    modelCode: '50UGA610',
    category: 'televisions',
    categoryLabel: 'Smart Tivi',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 8 cái',
    stockCountNumber: 8,
    warranty: '[Chính hãng Casper 24 tháng]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    highlightTag: 'Màn hình 4K sắc nét · Sang trọng',
    practicalValue: 'Màn hình 4K HDR10 sống động, khung viền kim loại vô cực sang trọng, món quà 20/10 ý nghĩa cho cả nhà cùng quây quần bên mâm cơm tối.',
    imageUrl: IMG_SMART_TV_LIVING_ROOM,
    specs: '50 inch · 4K Ultra HD · Google TV thông minh · Tìm kiếm giọng nói tiếng Việt',
  },
  {
    id: 'prod-tivi-casper-55uga610',
    name: 'Smart Tivi Casper 55 inch 4K Ultra HD (55UGA610)',
    modelCode: '55UGA610',
    category: 'televisions',
    categoryLabel: 'Smart Tivi',
    budgetTier: '>4m',
    budgetLabel: 'Trên 4 triệu',
    programPrice: '[Liên hệ Sale nhận giá thợ]',
    referencePrice: '[Giá hãng]',
    stockStatus: 'Sẵn kho: 6 cái',
    stockCountNumber: 6,
    warranty: '[Chính hãng Casper 24 tháng]',
    deliveryCondition: 'Bao gồm hỗ trợ công giao lắp theo khu vực áp dụng; giá treo tính riêng nếu có.',
    highlightTag: 'Màn hình lớn 55 inch · Rạp phim tại gia',
    practicalValue: 'Màn hình lớn 55 inch thỏa mãn mọi nhu cầu xem bóng đá của anh em và xem phim truyền hình chất lượng cao của vợ mẹ.',
    imageUrl: IMG_SMART_TV_LIVING_ROOM,
    specs: '55 inch · Màn hình 4K HDR vô cực · Âm thanh vòm sống động · Chip xử lý 4 nhân',
  },

  // 6. QUẠT HƠI NƯỚC LÀM MÁT LÕI ĐỒNG
  {
    id: 'prod-neta-nt8800',
    name: 'Quạt hơi nước NETA NT8800 - 80Lit - lõi đồng',
    modelCode: 'NT8800',
    category: 'cooling_fans',
    categoryLabel: 'Quạt hơi nước Neta',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '1.890.000đ',
    referencePrice: '2.500.000đ',
    stockStatus: 'Sẵn kho · Giao nhanh HCM & lân cận',
    stockCountNumber: 10,
    warranty: 'Chính hãng 12 tháng (Motor lõi đồng)',
    deliveryCondition: 'Hàng mới 100% · Hỗ trợ giao hàng khu vực HCM và lân cận',
    highlightTag: 'Sale hot -24% · Bình lớn 80 Lít · Lõi đồng',
    featureBadge: 'GIÁ SALE KHO -24%',
    promoBanner: 'MOTOR 100% LÕI ĐỒNG · BÌNH 80 LÍT',
    practicalValue: 'Lưu lượng gió siêu mạnh 6000 - 6500 m³/h làm mát tức thì diện tích rộng đến 65m² cho phòng khách, quán cafe, nhà xưởng; bình chứa 80L dùng cả ngày.',
    imageUrl: IMG_QUAT_NETA_NT8800,
    specs: 'Công suất 220W · Bình nước 80 Lít · Lưu lượng gió 6000 - 6500 m³/h · Diện tích 40 - 65m² · Motor lõi đồng',
  },
  {
    id: 'prod-daichipro-dcp68',
    name: 'Quạt hơi nước DAICHIPRO DCP 68',
    modelCode: 'DCP-68',
    category: 'cooling_fans',
    categoryLabel: 'Quạt hơi nước Daichipro',
    budgetTier: '1m-2m',
    budgetLabel: '1 – 2 triệu',
    programPrice: '1.290.000đ',
    referencePrice: '1.990.000đ',
    stockStatus: 'Sẵn kho · Giao nhanh HCM & lân cận',
    stockCountNumber: 12,
    warranty: 'Chính hãng (Động cơ 100% lõi đồng)',
    deliveryCondition: 'Hàng mới 100% · Hỗ trợ giao hàng khu vực HCM và lân cận',
    highlightTag: 'Sale sốc -35% · Tiết kiệm điện 100W · Lõi đồng',
    featureBadge: 'GIẢM SỐC -35%',
    promoBanner: 'TIẾT KIỆM ĐIỆN 100W · LÕI ĐỒNG BỀN BỈ',
    practicalValue: 'Giải pháp hạ nhiệt tự nhiên tiết kiệm điện tối đa cho phòng khách, sân vườn, cửa hàng 25 - 40m². Bình chứa 28 - 30L, núm vặn cơ 3 tốc độ bền bỉ dễ dùng.',
    imageUrl: IMG_QUAT_DAICHIPRO_DCP68,
    specs: 'Công suất 100W · Bình nước 28 - 30 Lít · Lưu lượng gió 5500 m³/h · Diện tích 25 - 40m² · Động cơ 100% lõi đồng',
  },
];

export const COMPANY_INFO = {
  name: 'CÔNG TY TNHH KDT-89',
  programTitle: 'QUÀ 20/10 RIÊNG DÀNH CHO ANH EM THỢ & ĐỐI TÁC',
  hotline: '0397017013',
  hotlineDisplay: 'Zalo: 0397.017.013',
  zaloLink: 'https://zalo.me/0397017013',
  zaloDisplay: 'Zalo: 0397.017.013 (KDT-89)',
  address: 'Số 89- 91 Đường số 1, Khu Hiệp Ân, Phường Chánh Hưng, Tp.HCM',
  inventoryReportDate: 'Dữ liệu kho thực tế: Tháng 10/2026',
  timeframe: 'Áp dụng đến hết ngày 20/10/2026',
  policyNote: 'Số lượng có hạn tại kho, giá ưu đãi thợ và điều kiện lắp đặt cần được sale xác nhận trước khi chốt đơn.',
};

export const REASONS_WHY = [
  {
    title: 'Hàng có sẵn tại kho',
    desc: 'Kho sẵn hàng thực tế tại 89-91 Đường số 1 (Q. Chánh Hưng), anh em thợ ghé bốc hàng ngay hoặc điều phối ship nhanh trong ngày.',
  },
  {
    title: 'Sale quen thuộc, tư vấn nhanh',
    desc: 'Đội ngũ sale chuyên phục vụ anh em kỹ thuật, nắm rõ mã hàng, báo giá thợ tốt nhất chỉ qua 1 tin nhắn Zalo hoặc cuộc gọi.',
  },
  {
    title: 'Có giao hàng',
    desc: 'Hỗ trợ giao tận chân công trình, giao về nhà cho vợ/mẹ hoặc gửi chành xe các tỉnh chu đáo cẩn thận.',
  },
  {
    title: 'Có hỗ trợ lắp đặt',
    desc: 'Đội ngũ kỹ thuật hỗ trợ lắp đặt theo điều kiện áp dụng, giải tỏa gánh nặng thời gian cho anh em đang bận việc.',
  },
  {
    title: 'Bảo hành rõ ràng',
    desc: 'Hàng chính hãng 100%, bảo hành điện tử hoặc phiếu hãng minh bạch, KDT-89 đồng hành hỗ trợ kỹ thuật tận tâm.',
  },
  {
    title: 'Ưu đãi riêng cho anh em thợ và đối tác',
    desc: 'Mức giá ưu đãi thợ thân thiết chỉ dành riêng cho đối tác gắn bó với công ty, hỗ trợ giữ hàng đến ngày 20/10.',
  },
];

export const ORDER_STEPS = [
  {
    step: '1',
    title: 'Chọn món quà',
    desc: 'Chọn nồi cơm Cuckoo giá rẻ, bếp từ, bếp hồng ngoại hoặc máy lạnh theo nhu cầu của vợ, mẹ.',
  },
  {
    step: '2',
    title: 'Bấm “Nhờ sale tư vấn”',
    desc: 'Để lại thông tin hoặc nhắn Zalo/gọi Hotline với mã model anh ưng ý.',
  },
  {
    step: '3',
    title: 'Sale xác nhận giá & điều kiện',
    desc: 'Sale quen thuộc phản hồi ngay: báo giá thợ ưu đãi, kiểm tra số lượng kho thực tế và khu vực giao/lắp.',
  },
  {
    step: '4',
    title: 'Giữ hàng và giao đúng hẹn',
    desc: 'KDT-89 giữ hàng, đóng gói cẩn thận (kèm thiệp viết tay miễn phí nếu muốn) và giao theo giờ anh chọn.',
  },
];
