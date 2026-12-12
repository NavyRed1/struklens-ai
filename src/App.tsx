import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Header } from './components/Header';
import { ReceiptScanner } from './components/ReceiptScanner';
import { BillSplitter } from './components/BillSplitter';
import { ExpenseDashboard } from './components/ExpenseDashboard';
import { SavedReceiptsLog } from './components/SavedReceiptsLog';
import { getSampleReceipts } from './data/sampleReceipts';
import type {
  ItemAssignments,
  Participant,
  ReceiptData,
  ReceiptItem,
  SavedExpenseEntry,
} from './types/receipt';
import {
  DEFAULT_PARTICIPANTS,
  calculateBillSplit,
  createEqualAssignments,
  removeParticipantFromAssignments,
  toggleAllParticipantsOnItem,
  toggleParticipantOnItem,
} from './utils/billSplitter';
import { computeDashboardMetrics } from './utils/expenseAnalytics';
import { loadSavedExpenses, saveExpensesToStorage } from './utils/storage';

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [activeSamplePresetId, setActiveSamplePresetId] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [participants, setParticipants] = useState<Participant[]>(DEFAULT_PARTICIPANTS);
  const [assignments, setAssignments] = useState<ItemAssignments>({});
  const [savedExpenses, setSavedExpenses] = useState<SavedExpenseEntry[]>(() => loadSavedExpenses());

  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tipLanguage, setTipLanguage] = useState<'id' | 'en'>('id');
  const [dashboardScope, setDashboardScope] = useState<'active' | 'daily'>('daily');

  // Persist saved daily expenses to localStorage whenever changed
  useEffect(() => {
    saveExpensesToStorage(savedExpenses);
  }, [savedExpenses]);

  const splitSummary = useMemo(() => {
    if (!activeReceipt) return null;
    return calculateBillSplit(activeReceipt, participants, assignments);
  }, [activeReceipt, participants, assignments]);

  const isSavedToLog = useMemo(() => {
    if (!activeReceipt) return false;
    return savedExpenses.some((entry) => entry.receipt.id === activeReceipt.id);
  }, [activeReceipt, savedExpenses]);

  const dashboardMetrics = useMemo(() => {
    const entriesToAggregate = dashboardScope === 'active' ? [] : savedExpenses;
    return computeDashboardMetrics(
      entriesToAggregate,
      activeReceipt,
      splitSummary?.perPersonAverage ?? 0,
      activeReceipt?.currency ?? savedExpenses[0]?.receipt.currency ?? 'IDR',
    );
  }, [dashboardScope, savedExpenses, activeReceipt, splitSummary]);

  const activeCurrency =
    activeReceipt?.currency ?? savedExpenses[0]?.receipt.currency ?? 'IDR';

  const handleTipLanguageChange = (lang: 'id' | 'en') => {
    setTipLanguage(lang);
    // If viewing a sample preset, update its saving tip immediately to the chosen language
    if (activeSamplePresetId && activeReceipt) {
      const preset = getSampleReceipts().find((p) => p.id === activeSamplePresetId);
      if (preset) {
        setActiveReceipt((prev) =>
          prev
            ? {
                ...prev,
                saving_tip: lang === 'id' ? preset.savingTipId : preset.savingTipEn,
              }
            : null,
        );
      }
    }
  };

  const handleLoadSample = (presetIndex = 0) => {
    const presets = getSampleReceipts();
    const preset = presets[presetIndex] ?? presets[0];
    setErrorMessage(null);
    setIsScanning(false);
    setActiveSamplePresetId(preset.id);
    setActiveReceipt({
      ...preset.receipt,
      saving_tip: tipLanguage === 'id' ? preset.savingTipId : preset.savingTipEn,
    });
    setPreviewImageUrl(preset.receipt.image_url ?? null);
    setParticipants(preset.participants.map((p) => ({ ...p })));
    setAssignments({ ...preset.assignments });
  };

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);

    if (file.type && !ACCEPTED_TYPES.has(file.type.toLowerCase())) {
      setErrorMessage('Please upload a JPG, PNG, or WebP photo of your receipt.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('Image file is larger than 10 MB. Please choose a smaller receipt photo.');
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPreviewImageUrl(dataUrl);
      setActiveSamplePresetId(null);
      setIsScanning(true);

      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: file.type || 'image/jpeg',
          tipLanguage,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        const msg =
          typeof payload.error === 'string'
            ? payload.error
            : 'Unable to scan this receipt photo. Please try again.';
        setErrorMessage(msg);
        setIsScanning(false);
        return;
      }

      const nextReceipt: ReceiptData = {
        id: `rec-${Date.now()}`,
        merchant_name: String(payload.merchant_name ?? 'Scanned Merchant'),
        date: String(payload.date ?? new Date().toISOString().slice(0, 10)),
        currency: String(payload.currency ?? 'IDR'),
        items: Array.isArray(payload.items) ? (payload.items as ReceiptItem[]) : [],
        tax: Number(payload.tax) || 0,
        service_charge: Number(payload.service_charge) || 0,
        grand_total: Number(payload.grand_total) || 0,
        saving_tip: String(payload.saving_tip ?? ''),
        image_url: dataUrl,
        created_at: Date.now(),
      };

      const nextParticipants = participants.length > 0 ? participants : DEFAULT_PARTICIPANTS;
      setActiveReceipt(nextReceipt);
      setParticipants(nextParticipants);
      setAssignments(createEqualAssignments(nextReceipt.items, nextParticipants));
      setIsScanning(false);
    } catch {
      setErrorMessage('Network error while contacting the scanner service. Please try again.');
      setIsScanning(false);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
    e.target.value = '';
  };

  const handleAddParticipant = (rawName: string): { ok: boolean; error?: string } => {
    const trimmed = rawName.trim();
    if (!trimmed) {
      return { ok: false, error: 'Please enter a name to add.' };
    }
    if (participants.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: `"${trimmed}" is already in the split.` };
    }
    const newPerson: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
    };
    setParticipants((prev) => [...prev, newPerson]);
    return { ok: true };
  };

  const handleRemoveParticipant = (id: string) => {
    if (participants.length <= 1) return;
    setParticipants((prev) => prev.filter((p) => p.id !== id));
    setAssignments((prev) => removeParticipantFromAssignments(prev, id));
  };

  const handleToggleParticipant = (itemId: string, participantId: string) => {
    setAssignments((prev) => toggleParticipantOnItem(prev, itemId, participantId));
  };

  const handleToggleAllForItem = (itemId: string) => {
    setAssignments((prev) => toggleAllParticipantsOnItem(prev, itemId, participants));
  };

  const handleAddItem = (itemInput: Omit<ReceiptItem, 'id'>) => {
    if (!activeReceipt) return;
    const newItem: ReceiptItem = {
      ...itemInput,
      id: `manual-${Date.now()}`,
    };
    const nextItems = [...activeReceipt.items, newItem];
    const itemsSum = nextItems.reduce((s, i) => s + i.total_price, 0);
    setActiveReceipt({
      ...activeReceipt,
      items: nextItems,
      grand_total: itemsSum + activeReceipt.tax + activeReceipt.service_charge,
    });
    setAssignments((prev) => ({
      ...prev,
      [newItem.id]: participants.map((p) => p.id),
    }));
  };

  const handleDeleteItem = (itemId: string) => {
    if (!activeReceipt || activeReceipt.items.length <= 1) return;
    const nextItems = activeReceipt.items.filter((i) => i.id !== itemId);
    const itemsSum = nextItems.reduce((s, i) => s + i.total_price, 0);
    setActiveReceipt({
      ...activeReceipt,
      items: nextItems,
      grand_total: itemsSum + activeReceipt.tax + activeReceipt.service_charge,
    });
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleUpdateFees = (tax: number, serviceCharge: number) => {
    if (!activeReceipt) return;
    const itemsSum = activeReceipt.items.reduce((s, i) => s + i.total_price, 0);
    setActiveReceipt({
      ...activeReceipt,
      tax,
      service_charge: serviceCharge,
      grand_total: itemsSum + tax + serviceCharge,
    });
  };

  const handleSaveToLog = () => {
    if (!activeReceipt) return;
    // Strip large base64 data URLs before persisting in localStorage to stay well below quota
    const storableReceipt: ReceiptData = {
      ...activeReceipt,
      image_url:
        activeReceipt.image_url && activeReceipt.image_url.startsWith('data:')
          ? undefined
          : activeReceipt.image_url,
    };

    const entry: SavedExpenseEntry = {
      receipt: storableReceipt,
      participants: participants.map((p) => ({ ...p })),
      assignments: { ...assignments },
      saved_at: Date.now(),
    };

    setSavedExpenses((prev) => {
      const filtered = prev.filter((item) => item.receipt.id !== activeReceipt.id);
      return [entry, ...filtered];
    });
  };

  const handleSelectSavedEntry = (entry: SavedExpenseEntry) => {
    setErrorMessage(null);
    setIsScanning(false);
    setActiveSamplePresetId(null);
    setActiveReceipt(entry.receipt);
    setPreviewImageUrl(entry.receipt.image_url ?? null);
    setParticipants(entry.participants.length > 0 ? entry.participants : DEFAULT_PARTICIPANTS);
    setAssignments(entry.assignments);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedEntry = (receiptId: string) => {
    setSavedExpenses((prev) => prev.filter((e) => e.receipt.id !== receiptId));
  };

  const handleClearReceipt = () => {
    setActiveReceipt(null);
    setActiveSamplePresetId(null);
    setPreviewImageUrl(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-900 relative overflow-x-clip">
      {/* Subtle cool atmospheric light washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(15,118,110,0.06),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(15,23,42,0.05),transparent_55%)]"
      />

      {/* Hidden native inputs for file upload & camera capture */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Upload receipt image file"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Capture receipt photo with camera"
      />

      <Header onTriggerUpload={() => fileInputRef.current?.click()} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {activeReceipt || isScanning ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4">
              <ReceiptScanner
                activeReceipt={activeReceipt}
                previewImageUrl={previewImageUrl}
                isScanning={isScanning}
                errorMessage={errorMessage}
                tipLanguage={tipLanguage}
                onTipLanguageChange={handleTipLanguageChange}
                onFileSelected={handleFileSelected}
                onTriggerFilePicker={() => fileInputRef.current?.click()}
                onTriggerCamera={() => cameraInputRef.current?.click()}
                onLoadSample={handleLoadSample}
                onClearReceipt={handleClearReceipt}
              />
            </div>
            <div className="lg:col-span-8">
              <BillSplitter
                receipt={activeReceipt}
                isScanning={isScanning}
                participants={participants}
                assignments={assignments}
                splitSummary={splitSummary}
                isSavedToLog={isSavedToLog}
                onAddParticipant={handleAddParticipant}
                onRemoveParticipant={handleRemoveParticipant}
                onToggleParticipant={handleToggleParticipant}
                onToggleAllForItem={handleToggleAllForItem}
                onAddItem={handleAddItem}
                onDeleteItem={handleDeleteItem}
                onUpdateFees={handleUpdateFees}
                onSaveToLog={handleSaveToLog}
              />
            </div>
          </div>
        ) : (
          <ReceiptScanner
            activeReceipt={activeReceipt}
            previewImageUrl={previewImageUrl}
            isScanning={isScanning}
            errorMessage={errorMessage}
            tipLanguage={tipLanguage}
            onTipLanguageChange={handleTipLanguageChange}
            onFileSelected={handleFileSelected}
            onTriggerFilePicker={() => fileInputRef.current?.click()}
            onTriggerCamera={() => cameraInputRef.current?.click()}
            onLoadSample={handleLoadSample}
            onClearReceipt={handleClearReceipt}
          />
        )}

        <ExpenseDashboard
          metrics={dashboardMetrics}
          activeReceipt={activeReceipt}
          latestSavedReceipt={savedExpenses[0]?.receipt ?? null}
          currency={activeCurrency}
          scope={dashboardScope}
          savedCount={savedExpenses.length}
          tipLanguage={tipLanguage}
          onScopeChange={setDashboardScope}
        />

        <SavedReceiptsLog
          entries={savedExpenses}
          activeReceiptId={activeReceipt?.id ?? null}
          onSelectEntry={handleSelectSavedEntry}
          onDeleteEntry={handleDeleteSavedEntry}
          onClearAll={() => setSavedExpenses([])}
        />
      </main>

      <footer className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 border-t border-slate-200/70">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>StrukLens · AI Receipt Scanner, Bill Splitter &amp; Daily Expense Tracker</span>
          <span>Zero login · Data stays in your browser</span>
        </div>
      </footer>
    </div>
  );
}
