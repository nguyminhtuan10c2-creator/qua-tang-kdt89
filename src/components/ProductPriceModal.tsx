import React, { useState, useEffect, useRef } from 'react';
import { X, Tag, Check, RotateCcw, Sparkles, Radio } from 'lucide-react';
import { PRODUCTS, ProductItem } from '../data/products';
import { VndPriceInput } from './VndPriceInput';
import { normalizePriceStringVnd } from '../lib/priceFormat';

export interface CustomPrice {
  programPrice?: string;
  referencePrice?: string;
}

interface ProductPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetProduct: ProductItem | null;
  customPrices: Record<string, CustomPrice>;
  onSavePrice: (productId: string, price: CustomPrice) => void | Promise<void>;
  onResetPrice: (productId: string) => void | Promise<void>;
  productsList?: ProductItem[];
  flashSalePrices?: Record<string, string>;
  onSaveFlashSalePrice?: (productId: string, flashPrice: string) => void | Promise<void>;
  livestreamPrices?: Record<string, string>;
  onSaveLivestreamPrice?: (productId: string, livePrice: string) => void | Promise<void>;
  onSaveAllPrices?: (params: {
    productId: string;
    price: CustomPrice;
    flashSalePrice: string;
    livestreamPrice: string;
  }) => Promise<void>;
  onResetAllPrices?: (productId: string) => Promise<void>;
  focusSection?: 'program' | 'flash_sale' | 'livestream';
}

export const ProductPriceModal: React.FC<ProductPriceModalProps> = ({
  isOpen,
  onClose,
  targetProduct,
  customPrices,
  onSavePrice,
  onResetPrice,
  productsList,
  flashSalePrices = {},
  onSaveFlashSalePrice,
  livestreamPrices = {},
  onSaveLivestreamPrice,
  onSaveAllPrices,
  onResetAllPrices,
  focusSection,
}) => {
  const catalog = productsList && productsList.length > 0 ? productsList : PRODUCTS;
  const [selectedProductId, setSelectedProductId] = useState<string>(
    targetProduct?.id || catalog[0]?.id || ''
  );
  const [programPriceInput, setProgramPriceInput] = useState<string>('');
  const [referencePriceInput, setReferencePriceInput] = useState<string>('');
  const [flashSalePriceInput, setFlashSalePriceInput] = useState<string>('');
  const [livestreamPriceInput, setLivestreamPriceInput] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string>('');

  const lastInitKeyRef = useRef<string>('');
  const flashInputRef = useRef<HTMLInputElement | null>(null);
  const liveInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && targetProduct) {
      setSelectedProductId(targetProduct.id);
    }
    if (!isOpen) {
      lastInitKeyRef.current = '';
      setSuccessMsg('');
    }
  }, [isOpen, targetProduct]);

  const currentProduct =
    catalog.find((p) => p.id === selectedProductId) || targetProduct || catalog[0];

  useEffect(() => {
    if (!isOpen || !currentProduct) return;
    const initKey = `${currentProduct.id}`;
    if (lastInitKeyRef.current === initKey) return;
    lastInitKeyRef.current = initKey;

    const existing = customPrices[currentProduct.id];
    setProgramPriceInput(
      normalizePriceStringVnd(existing?.programPrice ?? currentProduct.programPrice)
    );
    setReferencePriceInput(
      normalizePriceStringVnd(existing?.referencePrice ?? currentProduct.referencePrice)
    );
    setFlashSalePriceInput(normalizePriceStringVnd(flashSalePrices[currentProduct.id] || ''));
    setLivestreamPriceInput(normalizePriceStringVnd(livestreamPrices[currentProduct.id] || ''));
  }, [isOpen, currentProduct, customPrices, flashSalePrices, livestreamPrices]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    const focusTimer = setTimeout(() => {
      const targetEl =
        focusSection === 'livestream'
          ? liveInputRef.current
          : focusSection === 'flash_sale'
          ? flashInputRef.current
          : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.focus();
      }
    }, 80);
    return () => {
      window.removeEventListener('keydown', handleKey);
      clearTimeout(focusTimer);
    };
  }, [isOpen, focusSection, onClose]);

  if (!isOpen || !currentProduct) return null;

  const hasCustomPrice = Boolean(
    customPrices[currentProduct.id] ||
      flashSalePrices[currentProduct.id] ||
      livestreamPrices[currentProduct.id]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const nextPrice: CustomPrice = {
        programPrice: normalizePriceStringVnd(programPriceInput),
        referencePrice: normalizePriceStringVnd(referencePriceInput),
      };
      const nextFlash = normalizePriceStringVnd(flashSalePriceInput);
      const nextLive = normalizePriceStringVnd(livestreamPriceInput);

      if (onSaveAllPrices) {
        await onSaveAllPrices({
          productId: currentProduct.id,
          price: nextPrice,
          flashSalePrice: nextFlash,
          livestreamPrice: nextLive,
        });
      } else {
        await onSavePrice(currentProduct.id, nextPrice);
        if (onSaveFlashSalePrice) {
          await onSaveFlashSalePrice(currentProduct.id, nextFlash);
        }
        if (onSaveLivestreamPrice) {
          await onSaveLivestreamPrice(currentProduct.id, nextLive);
        }
      }

      setSuccessMsg(
        `Đã lưu riêng Giá thường, Giá Flash Sale${nextFlash ? ` (${nextFlash})` : ''} và Giá Live${nextLive ? ` (${nextLive})` : ''} cho "${currentProduct.name}"!`
      );
      setTimeout(() => setSuccessMsg(''), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setIsSaving(true);
    try {
      if (onResetAllPrices) {
        await onResetAllPrices(currentProduct.id);
      } else {
        await onResetPrice(currentProduct.id);
        if (onSaveFlashSalePrice) {
          await onSaveFlashSalePrice(currentProduct.id, '');
        }
        if (onSaveLivestreamPrice) {
          await onSaveLivestreamPrice(currentProduct.id, '');
        }
      }
      setProgramPriceInput(currentProduct.programPrice);
      setReferencePriceInput(currentProduct.referencePrice);
      setFlashSalePriceInput('');
      setLivestreamPriceInput('');
      setSuccessMsg(`Đã khôi phục giá gốc mặc định.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const filteredProducts = catalog.filter((p) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.modelCode && p.modelCode.toLowerCase().includes(q))
    );
  });

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-neutral-200 overflow-hidden my-4 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">
                Cập nhật giá sản phẩm KDT-89
              </h3>
              <p className="text-xs text-neutral-400">
                Giá chương trình (Màu đỏ, to hơn) & Giá niêm yết (Gạch ngang đen)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{successMsg}</span>
            </div>
          )}

          {/* Product selected banner */}
          <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
            <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block mb-1">
              {currentProduct.categoryLabel}
            </span>
            <h4 className="font-bold text-sm sm:text-base text-neutral-900 leading-snug">
              {currentProduct.name}
            </h4>
            {currentProduct.modelCode && (
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-neutral-200/80 font-mono text-[11px] font-bold text-neutral-800">
                Model: {currentProduct.modelCode}
              </span>
            )}
          </div>

          {/* Form edit price */}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-3">
              {/* Program price (red, bigger) */}
              <div>
                <label className="block text-xs font-bold text-rose-700 mb-1">
                  Giá chương trình (Hiển thị to hơn, MÀU ĐỎ):
                </label>
                <div className="relative">
                  <VndPriceInput
                    value={programPriceInput}
                    onValueChange={setProgramPriceInput}
                    placeholder="VD: 1.250.000đ hoặc [Giá thợ ưu đãi]"
                    className="w-full pl-3.5 pr-20 py-2.5 rounded-xl border border-rose-300 bg-rose-50/40 text-sm font-bold text-rose-600 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600 tabular-nums"
                    required
                  />
                  <span className="absolute right-3 top-3 text-[11px] text-rose-700 font-bold uppercase">
                    Màu đỏ to
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <span className="text-[10px] text-neutral-500">Mẫu nhanh:</span>
                  <button
                    type="button"
                    onClick={() => setProgramPriceInput('[Giá thợ ưu đãi]')}
                    className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded"
                  >
                    [Giá thợ ưu đãi]
                  </button>
                  <button
                    type="button"
                    onClick={() => setProgramPriceInput('[Giá thợ cực rẻ]')}
                    className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded"
                  >
                    [Giá thợ cực rẻ]
                  </button>
                  <button
                    type="button"
                    onClick={() => setProgramPriceInput('[Liên hệ Sale]')}
                    className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded"
                  >
                    [Liên hệ Sale]
                  </button>
                </div>
              </div>

              {/* Reference price (black strikethrough) */}
              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Giá niêm yết / Giá bán gốc (Hiển thị GẠCH NGANG MÀU ĐEN):
                </label>
                <div className="relative">
                  <VndPriceInput
                    value={referencePriceInput}
                    onValueChange={setReferencePriceInput}
                    placeholder="VD: 1.890.000đ hoặc [Giá hãng]"
                    className="w-full pl-3.5 pr-28 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-500/20 focus:border-neutral-700 tabular-nums"
                    required
                  />
                  <span className="absolute right-3 top-3 text-[11px] text-neutral-800 font-semibold line-through">
                    Gạch ngang đen
                  </span>
                </div>
              </div>

              {/* Optional Temporary Flash Sale Price */}
              {(onSaveAllPrices || onSaveFlashSalePrice) && (
                <div
                  className={`p-3 rounded-xl border space-y-1.5 transition-all ${
                    focusSection === 'flash_sale'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40'
                      : 'bg-amber-50/70 border-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-amber-950 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Giá Flash Sale tạm thời (tùy chọn):</span>
                    </label>
                    {flashSalePriceInput.trim() && (
                      <button
                        type="button"
                        onClick={() => setFlashSalePriceInput('')}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa (về giá thường)
                      </button>
                    )}
                  </div>
                  <VndPriceInput
                    ref={flashInputRef}
                    value={flashSalePriceInput}
                    onValueChange={setFlashSalePriceInput}
                    placeholder="VD: 1090000 -> tự thành 1.090.000đ"
                    className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm font-bold text-amber-900 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 tabular-nums"
                  />
                  <p className="text-[11px] text-amber-900">
                    Nếu điền, khách sẽ thấy giá này trong lúc phiên Flash Sale còn giờ; hết giờ hệ thống tự trả về Giá chương trình ở trên.
                  </p>
                </div>
              )}

              {/* Optional Livestream-only Price */}
              {(onSaveAllPrices || onSaveLivestreamPrice) && (
                <div
                  className={`p-3 rounded-xl border space-y-1.5 transition-all ${
                    focusSection === 'livestream'
                      ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-400/40'
                      : 'bg-rose-50/70 border-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-rose-950 flex items-center gap-1">
                      <Radio className="w-3.5 h-3.5 text-rose-600" />
                      <span>Giá trên Live (chỉ hiện khi bật Livestream):</span>
                    </label>
                    {livestreamPriceInput.trim() && (
                      <button
                        type="button"
                        onClick={() => setLivestreamPriceInput('')}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa giá Live
                      </button>
                    )}
                  </div>
                  <VndPriceInput
                    ref={liveInputRef}
                    value={livestreamPriceInput}
                    onValueChange={setLivestreamPriceInput}
                    placeholder="VD: 990000 -> tự thành 990.000đ"
                    className="w-full px-3 py-2 rounded-lg border border-rose-300 bg-white text-sm font-bold text-rose-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 tabular-nums"
                  />
                  <p className="text-[11px] text-rose-900">
                    Khi bạn tắt Livestream, giá tự động quay về Giá Flash Sale (nếu có) hoặc Giá chương trình.
                  </p>
                </div>
              )}
            </div>

            {/* Live Preview Box (3 separate price tiers) */}
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
              <span className="text-[11px] font-bold text-amber-900 block">
                👁️ Xem trước 3 mức giá riêng biệt khi lưu:
              </span>
              <div className="p-3 rounded-xl bg-white border border-rose-100 flex items-center justify-between gap-3 shadow-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider block">
                    1. Giá sale thường (ngoài giờ):
                  </span>
                  <span className="text-base sm:text-lg font-extrabold text-rose-600 font-mono tabular-nums leading-tight">
                    {normalizePriceStringVnd(programPriceInput || currentProduct.programPrice)}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-neutral-500 block">Giá niêm yết:</span>
                  <span className="text-xs sm:text-sm font-semibold text-neutral-900 line-through decoration-neutral-900 decoration-1.5 font-mono tabular-nums">
                    {normalizePriceStringVnd(referencePriceInput || currentProduct.referencePrice)}
                  </span>
                </div>
              </div>

              {(onSaveAllPrices || onSaveFlashSalePrice || onSaveLivestreamPrice) && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-white border border-orange-200">
                    <div className="text-[10px] font-bold text-orange-700">
                      2. Giá Flash Sale riêng:
                    </div>
                    <div className="font-mono font-extrabold text-orange-700 tabular-nums mt-0.5">
                      {normalizePriceStringVnd(flashSalePriceInput) || 'Chưa cài (dùng giá thường)'}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-rose-200">
                    <div className="text-[10px] font-bold text-rose-700">
                      3. Giá Livestream riêng:
                    </div>
                    <div className="font-mono font-extrabold text-rose-700 tabular-nums mt-0.5">
                      {normalizePriceStringVnd(livestreamPriceInput) || 'Chưa cài (dùng Flash/Thường)'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isSaving ? 'Đang lưu đồng bộ...' : 'Lưu tất cả mức giá'}</span>
              </button>

              {hasCustomPrice && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleReset}
                  className="py-3 px-3.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 disabled:opacity-60 text-neutral-700 font-semibold text-xs transition-all cursor-pointer flex items-center gap-1"
                  title="Khôi phục giá mặc định ban đầu của sản phẩm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục giá gốc</span>
                </button>
              )}
            </div>
          </form>

          {/* Quick Product Switcher */}
          <div className="pt-3 border-t border-neutral-200">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-neutral-700">
                Chọn nhanh sản phẩm khác để sửa giá ({PRODUCTS.length} món):
              </span>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Tìm model..."
                className="w-36 px-2.5 py-1 text-xs border border-neutral-300 rounded-lg outline-none"
              />
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1 p-1 bg-neutral-50 rounded-xl border border-neutral-200">
              {filteredProducts.map((p) => {
                const isSelected = p.id === currentProduct.id;
                const hasCustom = !!customPrices[p.id];
                const progPrice = normalizePriceStringVnd(
                  customPrices[p.id]?.programPrice ?? p.programPrice
                );

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedProductId(p.id);
                      setSuccessMsg('');
                    }}
                    className={`w-full p-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-neutral-900 text-white font-bold shadow-xs'
                        : 'bg-white hover:bg-neutral-100 text-neutral-800 border border-neutral-200/60'
                    }`}
                  >
                    <div className="truncate flex-1">
                      <span>{p.name}</span>
                      {p.modelCode && (
                        <span className={`ml-1 text-[10px] ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                          ({p.modelCode})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[11px] font-bold tabular-nums ${isSelected ? 'text-rose-300' : 'text-rose-600'}`}>
                        {progPrice}
                      </span>
                      {hasCustom && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-500 text-neutral-950 font-black text-[9px]">
                          Đã sửa
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-neutral-100 border-t border-neutral-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-neutral-500 italic">
            * Giá đã sửa được lưu tự động trên hệ thống.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
