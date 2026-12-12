import { useState, type DragEvent } from 'react';
import {
  AlertCircle,
  Camera,
  FileText,
  Receipt,
  RefreshCw,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import type { ReceiptData } from '../types/receipt';
import { formatMoney } from '../utils/currency';

interface ReceiptScannerProps {
  activeReceipt: ReceiptData | null;
  previewImageUrl: string | null;
  isScanning: boolean;
  errorMessage: string | null;
  tipLanguage: 'id' | 'en';
  onTipLanguageChange: (lang: 'id' | 'en') => void;
  onFileSelected: (file: File) => void;
  onTriggerFilePicker: () => void;
  onTriggerCamera: () => void;
  onLoadSample: (presetIndex?: number) => void;
  onClearReceipt: () => void;
}

export function ReceiptScanner({
  activeReceipt,
  previewImageUrl,
  isScanning,
  errorMessage,
  tipLanguage,
  onTipLanguageChange,
  onFileSelected,
  onTriggerFilePicker,
  onTriggerCamera,
  onLoadSample,
  onClearReceipt,
}: ReceiptScannerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setImageError(false);
      onFileSelected(file);
    }
  };

  const resolvedImage = previewImageUrl || activeReceipt?.image_url || null;

  // Empty / Ready-to-Scan Stage (when no receipt is active and not currently scanning)
  if (!activeReceipt && !isScanning) {
    return (
      <section id="scanner" aria-labelledby="scanner-heading" className="scroll-mt-24">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1
              id="scanner-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            >
              Scan receipts, split bills fairly, track daily spend.
            </h1>
            <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
              Upload any cafe or restaurant receipt photo to extract items automatically with proportional tax and service charge.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Tip language</span>
            <div
              role="group"
              aria-label="AI saving tip language"
              className="inline-flex items-center rounded-lg bg-slate-200/70 p-1"
            >
              <button
                type="button"
                onClick={() => onTipLanguageChange('id')}
                aria-pressed={tipLanguage === 'id'}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tipLanguage === 'id'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bahasa ID
              </button>
              <button
                type="button"
                onClick={() => onTipLanguageChange('en')}
                aria-pressed={tipLanguage === 'en'}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tipLanguage === 'en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3.5 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => onLoadSample(0)}
              className="text-xs font-semibold text-red-800 underline underline-offset-4 hover:text-red-950 whitespace-nowrap self-start sm:self-center cursor-pointer"
            >
              Load sample instead
            </button>
          </div>
        )}

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`glass-surface rounded-2xl p-6 sm:p-10 transition-all duration-200 ${
            isDragging
              ? 'border-teal-700 bg-teal-50/40 ring-2 ring-teal-700/20'
              : 'shadow-[0_2px_16px_rgba(15,23,42,0.04)]'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col items-start">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700/10 text-teal-800">
                <Receipt className="h-6 w-6" aria-hidden="true" />
              </div>

              <h2 className="mt-5 font-display text-xl font-semibold text-slate-900">
                Drop a receipt photo here or choose an input method
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-lg">
                Supports JPG, PNG, and WebP photos of Indonesian or international receipts. No sign-in required.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onTriggerFilePicker}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 active:bg-teal-900 transition-colors min-h-[44px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Choose Photo</span>
                </button>

                <button
                  type="button"
                  onClick={onTriggerCamera}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors min-h-[44px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Take Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => onLoadSample(0)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-900/15 bg-slate-900/5 px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-900/10 transition-colors min-h-[44px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Try Sample Receipt</span>
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Instant demo options:</span>
                <button
                  type="button"
                  onClick={() => onLoadSample(0)}
                  className="font-medium text-teal-800 hover:text-teal-950 underline underline-offset-4 cursor-pointer"
                >
                  Kopi &amp; Kertas (Bandung)
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onLoadSample(1)}
                  className="font-medium text-teal-800 hover:text-teal-950 underline underline-offset-4 cursor-pointer"
                >
                  Senopati Bistro (Tax + Service)
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src="/src/assets/images/sample_cafe_receipt_1797059651664.jpg"
                    alt="Sample Indonesian cafe thermal paper receipt from Kopi and Kertas"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 bg-white px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      Kopi &amp; Kertas · <span className="font-mono tabular-nums">Rp 220.000</span>
                    </p>
                    <p className="text-xs text-slate-500">4 items · PPN 10% · Ready to split</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadSample(0)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Try Sample
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Active Receipt or Scanning Sidebar Card (rendered inside the 2-column workspace)
  return (
    <div
      id="scanner"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`glass-surface rounded-2xl p-5 flex flex-col gap-4 lg:sticky lg:top-24 transition-all scroll-mt-24 ${
        isDragging ? 'border-teal-700 ring-2 ring-teal-700/20' : 'shadow-[0_2px_12px_rgba(15,23,42,0.04)]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 truncate">
              {isScanning ? 'Scanning receipt...' : activeReceipt?.merchant_name}
            </h2>
            {!isScanning && activeReceipt && (
              <p className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                <span>{activeReceipt.date}</span>
                <span aria-hidden="true">·</span>
                <span>{activeReceipt.currency}</span>
                <span aria-hidden="true">·</span>
                <span>{activeReceipt.items.length} items</span>
              </p>
            )}
          </div>

          {!isScanning && (
            <button
              type="button"
              onClick={onClearReceipt}
              aria-label="Close current receipt"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-900"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-4 relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100/80 aspect-[3/4] max-h-[380px] w-full">
          {resolvedImage && !imageError ? (
            <>
              <img
                src={resolvedImage}
                alt={activeReceipt ? `Receipt photo for ${activeReceipt.merchant_name}` : 'Uploaded receipt preview'}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className={`h-full w-full object-cover transition-opacity duration-200 ${
                  isScanning ? 'opacity-50' : 'opacity-100'
                }`}
              />
              {!isScanning && (
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  aria-label="Inspect receipt photo full size"
                  className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-gradient-to-b from-white to-slate-50 p-5 text-slate-700">
              <div>
                <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-3">
                  <span className="font-display text-sm font-semibold text-slate-900">
                    {activeReceipt?.merchant_name ?? 'Receipt Preview'}
                  </span>
                  <span className="font-mono text-xs text-slate-500">{activeReceipt?.date}</span>
                </div>
                <ul className="mt-3 space-y-2 text-xs">
                  {(activeReceipt?.items ?? []).slice(0, 6).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-700">
                        {item.qty}x {item.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {formatMoney(item.total_price, activeReceipt?.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {activeReceipt && (
                <div className="border-t border-dashed border-slate-300 pt-3 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Tax</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(activeReceipt.tax, activeReceipt.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Service Charge</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(activeReceipt.service_charge, activeReceipt.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm font-semibold text-slate-900">
                    <span>Grand Total</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(activeReceipt.grand_total, activeReceipt.currency)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {isScanning && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/35 backdrop-blur-[2px] p-4 text-center"
            >
              <div className="rounded-xl bg-white/95 px-4 py-3 shadow-md">
                <RefreshCw className="mx-auto h-5 w-5 animate-spin text-teal-700" aria-hidden="true" />
                <p className="mt-2 text-xs font-semibold text-slate-900">Extracting receipt items...</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Parsing prices, tax &amp; saving tip</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200/70 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">Tip language</span>
          <div
            role="group"
            aria-label="AI saving tip language"
            className="inline-flex items-center rounded-lg bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => onTipLanguageChange('id')}
              aria-pressed={tipLanguage === 'id'}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                tipLanguage === 'id' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onTipLanguageChange('en')}
              aria-pressed={tipLanguage === 'en'}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                tipLanguage === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isScanning}
            onClick={onTriggerFilePicker}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Photo</span>
          </button>
          <button
            type="button"
            disabled={isScanning}
            onClick={onTriggerCamera}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Camera</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>Switch sample:</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => {
                setImageError(false);
                onLoadSample(0);
              }}
              className="font-medium text-teal-800 hover:underline underline-offset-4 cursor-pointer"
            >
              Kopi &amp; Kertas
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              disabled={isScanning}
              onClick={() => {
                setImageError(false);
                onLoadSample(1);
              }}
              className="font-medium text-teal-800 hover:underline underline-offset-4 cursor-pointer"
            >
              Senopati Bistro
            </button>
          </div>
        </div>
      </div>

      {isZoomOpen && resolvedImage && !imageError && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Receipt photo full view"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setIsZoomOpen(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              aria-label="Close photo preview"
              className="absolute right-4 top-4 rounded-lg bg-slate-900/80 p-2 text-white hover:bg-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <img
              src={resolvedImage}
              alt={activeReceipt ? `Full receipt for ${activeReceipt.merchant_name}` : 'Full receipt preview'}
              referrerPolicy="no-referrer"
              className="max-h-[85vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
