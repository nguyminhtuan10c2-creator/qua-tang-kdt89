import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  PackagePlus,
  History,
  Search,
  Check,
  AlertTriangle,
  ArrowRight,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { ResolvedAdminProduct } from '../lib/productImportExport';
import type { InventoryLogRecord, StockImportBatchItem } from '../lib/firebase';

interface StockImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ResolvedAdminProduct[];
  inventoryLogs: InventoryLogRecord[];
  onCommitImport: (
    entries: StockImportBatchItem[]
  ) => Promise<Array<{ productId: string; beforeQty: number; afterQty: number; delta: number }>>;
  initialFilter?: 'all' | 'low' | 'out';
  initialTab?: 'import' | 'logs';
}

export const StockImportModal: React.FC<StockImportModalProps> = ({
  isOpen,
  onClose,
  products,
  inventoryLogs,
  onCommitImport,
  initialFilter = 'all',
  initialTab = 'import',
}) => {
  const [activeTab, setActiveTab] = useState<'import' | 'logs'>(initialTab);
  const [mode, setMode] = useState<'add' | 'set'>('add');
  const [filterType, setFilterType] = useState<'all' | 'low' | 'out'>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [batchNote, setBatchNote] = useState('');
  const [draftAmounts, setDraftAmounts] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setFilterType(initialFilter);
    setSaveMessage(null);
    setSaveError(null);
  }, [isOpen, initialFilter, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const activeProducts = useMemo(
    () => products.filter((p) => !p.isDeleted),
    [products]
  );

  const stockStats = useMemo(() => {
    let outCount = 0;
    let lowCount = 0;
    let totalUnits = 0;
    for (const p of activeProducts) {
      const qty = typeof p.stockCountNumber === 'number' ? p.stockCountNumber : 0;
      totalUnits += qty;
      if (qty === 0) outCount += 1;
      else if (qty <= 3) lowCount += 1;
    }
    return { outCount, lowCount, totalUnits };
  }, [activeProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const qty = typeof p.stockCountNumber === 'number' ? p.stockCountNumber : 0;
      if (filterType === 'out' && qty !== 0) return false;
      if (filterType === 'low' && qty > 3) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.modelCode || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [activeProducts, filterType, searchQuery]);

  const pendingEntries = useMemo<StockImportBatchItem[]>(() => {
    const list: StockImportBatchItem[] = [];
    for (const p of activeProducts) {
      const raw = (draftAmounts[p.id] ?? '').trim();
      if (raw === '') continue;
      const parsed = Math.max(0, Math.floor(Number(raw)));
      if (!Number.isFinite(parsed)) continue;
      const currentQty =
        typeof p.stockCountNumber === 'number' ? Math.max(0, Math.floor(p.stockCountNumber)) : 0;
      if (mode === 'add' && parsed === 0) continue;
      if (mode === 'set' && parsed === currentQty && p.stockCountNumber !== undefined) continue;
      list.push({
        productId: p.id,
        productName: p.name,
        mode,
        amount: parsed,
        fallbackCurrentQty: currentQty,
        note: batchNote.trim() || undefined,
      });
    }
    return list;
  }, [activeProducts, draftAmounts, mode, batchNote]);

  if (!isOpen) return null;

  const setProductAmount = (productId: string, value: string) => {
    setSaveMessage(null);
    setSaveError(null);
    if (value === '') {
      setDraftAmounts((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      return;
    }
    const cleanNum = Math.max(0, Math.floor(Number(value) || 0));
    setDraftAmounts((prev) => ({ ...prev, [productId]: String(cleanNum) }));
  };

  const quickAdjustDraft = (product: ResolvedAdminProduct, delta: number) => {
    const currentQty =
      typeof product.stockCountNumber === 'number' ? Math.max(0, Math.floor(product.stockCountNumber)) : 0;
    const raw = (draftAmounts[product.id] ?? '').trim();
    const baseVal =
      raw !== ''
        ? Math.max(0, Math.floor(Number(raw) || 0))
        : mode === 'add'
        ? 0
        : currentQty;
    const nextVal = Math.max(0, baseVal + delta);
    setProductAmount(product.id, String(nextVal));
  };

  const handleCommit = async () => {
    if (pendingEntries.length === 0) return;
    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const results = await onCommitImport(pendingEntries);
      setDraftAmounts({});
      setBatchNote('');
      setSaveMessage(
        `Đã cập nhật tồn kho cho ${results.length || pendingEntries.length} sản phẩm và ghi lịch sử kho!`
      );
    } catch (err: any) {
      setSaveError(err?.message || 'Không thể lưu phiếu nhập kho. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  const getLogBadge = (type: InventoryLogRecord['type']) => {
    switch (type) {
      case 'import':
        return {
          label: 'Nhập kho',
          cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        };
      case 'order_deduct':
        return {
          label: 'Trừ đơn hàng',
          cls: 'bg-rose-100 text-rose-800 border-rose-200',
        };
      case 'order_restore':
        return {
          label: 'Hoàn kho đơn hủy',
          cls: 'bg-blue-100 text-blue-800 border-blue-200',
        };
      default:
        return {
          label: 'Điều chỉnh',
          cls: 'bg-amber-100 text-amber-800 border-amber-200',
        };
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-2.5 sm:p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold truncate">
                Nhập kho số lượng &amp; Lịch sử biến động tồn kho
              </h3>
              <p className="text-xs text-slate-300 truncate">
                Tổng tồn: <strong className="text-white">{stockStats.totalUnits}</strong> sp ·{' '}
                <span className="text-amber-300">{stockStats.lowCount} sắp hết</span> ·{' '}
                <span className="text-rose-300">{stockStats.outCount} hết hàng</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ nhập kho"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'import'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PackagePlus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Nhập kho số lượng</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'logs'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5 text-slate-600" />
              <span>Lịch sử nhập / trừ kho ({inventoryLogs.length})</span>
            </button>
          </div>

          {activeTab === 'import' && (
            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setMode('add')}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  mode === 'add'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                + Nhập thêm vào kho
              </button>
              <button
                type="button"
                onClick={() => setMode('set')}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  mode === 'set'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Đặt lại tồn kho mới
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        {activeTab === 'import' ? (
          <>
            {/* Filters & Batch Note */}
            <div className="px-5 py-3 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                <div className="md:col-span-5 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên sản phẩm hoặc mã model..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="md:col-span-4 flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {[
                    { id: 'all', label: `Tất cả (${activeProducts.length})` },
                    { id: 'low', label: `Sắp hết (${stockStats.lowCount + stockStats.outCount})` },
                    { id: 'out', label: `Hết hàng (${stockStats.outCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterType(f.id as 'all' | 'low' | 'out')}
                      className={`flex-1 px-2 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                        filterType === f.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="md:col-span-3">
                  <input
                    type="text"
                    value={batchNote}
                    onChange={(e) => setBatchNote(e.target.value)}
                    placeholder="Ghi chú phiếu (vd: Lô mới 30/11)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {saveMessage && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{saveMessage}</span>
                </div>
              )}

              {saveError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
            </div>

            {/* Product Stock Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-5">
              {filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Không có sản phẩm nào phù hợp bộ lọc hiện tại.
                </div>
              ) : (
                filteredProducts.map((p) => {
                  const currentQty =
                    typeof p.stockCountNumber === 'number'
                      ? Math.max(0, Math.floor(p.stockCountNumber))
                      : 0;
                  const draftStr = draftAmounts[p.id] ?? '';
                  const hasDraft = draftStr !== '';
                  const draftNum = hasDraft ? Math.max(0, Math.floor(Number(draftStr) || 0)) : 0;
                  const nextQty = hasDraft
                    ? mode === 'add'
                      ? currentQty + draftNum
                      : draftNum
                    : currentQty;
                  const changed = hasDraft && nextQty !== currentQty;

                  return (
                    <div
                      key={p.id}
                      className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        changed ? 'bg-emerald-50/40 -mx-2 px-2 rounded-lg' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {p.resolvedImageUrl ? (
                          <img
                            src={p.resolvedImageUrl}
                            alt={p.name}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">
                            KDT
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {p.name}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 mt-0.5">
                            {p.modelCode && (
                              <span className="font-mono font-semibold text-slate-700">
                                {p.modelCode}
                              </span>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold tabular-nums ${
                                currentQty === 0
                                  ? 'bg-rose-100 text-rose-700'
                                  : currentQty <= 3
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {currentQty === 0 ? 'Hết hàng (0)' : `Hiện có: ${currentQty}`}
                            </span>
                            {changed && (
                              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 tabular-nums">
                                <ArrowRight className="w-3 h-3" />
                                <span>Sau nhập: {nextQty}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {[5, 10, 20].map((step) => (
                          <button
                            key={step}
                            type="button"
                            onClick={() => quickAdjustDraft(p, step)}
                            className="px-2 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold cursor-pointer tabular-nums"
                          >
                            +{step}
                          </button>
                        ))}
                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            value={draftStr}
                            onChange={(e) => setProductAmount(p.id, e.target.value)}
                            placeholder={mode === 'add' ? '+SL nhập' : String(currentQty)}
                            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                          />
                        </div>
                        {hasDraft && (
                          <button
                            type="button"
                            onClick={() => setProductAmount(p.id, '')}
                            title="Xóa số vừa nhập"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap shrink-0">
              <div className="text-xs text-slate-600">
                {pendingEntries.length > 0 ? (
                  <span>
                    Đã chọn thay đổi <strong className="text-slate-900">{pendingEntries.length}</strong> sản phẩm ({mode === 'add' ? 'cộng thêm vào tồn hiện tại' : 'đặt lại số lượng mới'}).
                  </span>
                ) : (
                  <span>Nhập số lượng hoặc bấm +5 / +10 / +20 ở các sản phẩm cần nhập kho.</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={pendingEntries.length === 0 || isSaving}
                  onClick={() => void handleCommit()}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu phiếu...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Lưu phiếu nhập kho ({pendingEntries.length} SP)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          /* Logs Tab */
          <>
            <div className="flex-1 overflow-y-auto p-5">
              {inventoryLogs.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Chưa có lịch sử nhập kho hay trừ kho tự động nào.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {inventoryLogs.map((log) => {
                    const badge = getLogBadge(log.type);
                    const deltaLabel = log.delta > 0 ? `+${log.delta}` : String(log.delta);
                    return (
                      <div
                        key={log.id}
                        className="p-3.5 bg-white hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                            <span className="font-bold text-slate-900 truncate">
                              {log.productName || log.productId}
                            </span>
                            {log.orderId && (
                              <span className="font-mono text-[11px] text-slate-500">
                                ({log.orderId})
                              </span>
                            )}
                          </div>
                          {log.note && (
                            <div className="text-[11px] text-slate-500">{log.note}</div>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0 tabular-nums">
                          <span
                            className={`font-mono font-extrabold text-sm ${
                              log.delta > 0
                                ? 'text-emerald-700'
                                : log.delta < 0
                                ? 'text-rose-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {deltaLabel}
                          </span>
                          <span className="text-slate-500 font-mono text-[11px]">
                            {log.beforeQty} → <strong className="text-slate-900">{log.afterQty}</strong>
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {log.createdAt
                              ? new Date(log.createdAt).toLocaleString('vi-VN')
                              : '—'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
