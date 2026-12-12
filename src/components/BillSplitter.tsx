import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ItemAssignments,
  type Participant,
  type ReceiptData,
  type ReceiptItem,
  type SplitSummary,
} from '../types/receipt';
import { formatMoney } from '../utils/currency';
import { formatWhatsAppSplitSummary } from '../utils/billSplitter';

interface BillSplitterProps {
  receipt: ReceiptData | null;
  isScanning: boolean;
  participants: Participant[];
  assignments: ItemAssignments;
  splitSummary: SplitSummary | null;
  isSavedToLog: boolean;
  onAddParticipant: (name: string) => { ok: boolean; error?: string };
  onRemoveParticipant: (id: string) => void;
  onToggleParticipant: (itemId: string, participantId: string) => void;
  onToggleAllForItem: (itemId: string) => void;
  onAddItem: (item: Omit<ReceiptItem, 'id'>) => void;
  onDeleteItem: (itemId: string) => void;
  onUpdateFees: (tax: number, serviceCharge: number) => void;
  onSaveToLog: () => void;
}

export function BillSplitter({
  receipt,
  isScanning,
  participants,
  assignments,
  splitSummary,
  isSavedToLog,
  onAddParticipant,
  onRemoveParticipant,
  onToggleParticipant,
  onToggleAllForItem,
  onAddItem,
  onDeleteItem,
  onUpdateFees,
  onSaveToLog,
}: BillSplitterProps) {
  const [newPersonName, setNewPersonName] = useState('');
  const [personError, setPersonError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [showAddItem, setShowAddItem] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState<ExpenseCategory>('Food & Meals');
  const [itemError, setItemError] = useState<string | null>(null);

  const [editingFees, setEditingFees] = useState(false);
  const [taxInput, setTaxInput] = useState('');
  const [serviceInput, setServiceInput] = useState('');

  if (isScanning) {
    return (
      <section
        id="splitter"
        aria-label="Extracting receipt items"
        className="glass-surface rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] h-full"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/70">
          <div className="h-5 w-40 rounded-md bg-slate-200 animate-pulse" />
          <div className="h-8 w-28 rounded-lg bg-slate-200 animate-pulse" />
        </div>
        <div className="mt-5 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100"
            >
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-44 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="h-4 w-20 rounded bg-slate-200 animate-pulse" />
              <div className="flex gap-1.5">
                <div className="h-8 w-14 rounded-md bg-slate-100 animate-pulse" />
                <div className="h-8 w-16 rounded-md bg-slate-100 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!receipt || !splitSummary) {
    return null;
  }

  const currency = receipt.currency || 'IDR';

  const handleAddPersonSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddParticipant(newPersonName);
    if (!res.ok) {
      setPersonError(res.error ?? 'Enter a valid name.');
      return;
    }
    setPersonError(null);
    setNewPersonName('');
  };

  const handleAddItemSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = itemName.trim();
    const qtyNum = Math.max(1, Number(itemQty) || 1);
    const totalNum = Number(itemPrice);

    if (!trimmed) {
      setItemError('Enter an item name.');
      return;
    }
    if (!Number.isFinite(totalNum) || totalNum <= 0) {
      setItemError('Enter a price greater than 0.');
      return;
    }

    onAddItem({
      name: trimmed,
      qty: qtyNum,
      unit_price: Math.round(totalNum / qtyNum),
      total_price: totalNum,
      category: itemCategory,
    });
    setItemName('');
    setItemQty('1');
    setItemPrice('');
    setItemError(null);
    setShowAddItem(false);
  };

  const handleOpenFeeEditor = () => {
    setTaxInput(String(receipt.tax));
    setServiceInput(String(receipt.service_charge));
    setEditingFees(true);
  };

  const handleSaveFees = (e: FormEvent) => {
    e.preventDefault();
    const nextTax = Math.max(0, Number(taxInput) || 0);
    const nextService = Math.max(0, Number(serviceInput) || 0);
    onUpdateFees(nextTax, nextService);
    setEditingFees(false);
  };

  const handleCopySummary = async () => {
    const summaryText = formatWhatsAppSplitSummary(receipt, splitSummary);
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="splitter"
      aria-labelledby="splitter-heading"
      className="glass-surface rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] flex flex-col justify-between h-full scroll-mt-24"
    >
      <div>
        {/* Section Header + Primary Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200/70">
          <div>
            <h2 id="splitter-heading" className="font-display text-lg font-semibold text-slate-900">
              Interactive Bill Splitter
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Toggle who shares each item — tax and service charge adjust proportionally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors min-h-[40px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span className="text-teal-800">Summary Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onSaveToLog}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors min-h-[40px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                isSavedToLog
                  ? 'bg-teal-700/10 text-teal-900 border border-teal-700/20 hover:bg-teal-700/15'
                  : 'bg-teal-700 text-white hover:bg-teal-800'
              }`}
            >
              {isSavedToLog ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Saved to Daily Log</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save to Daily Log</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Participant Manager */}
        <div className="py-4 border-b border-slate-200/70">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2" aria-label="People splitting this bill">
              {participants.map((person) => (
                <div
                  key={person.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 pl-3 pr-1.5 py-1 text-xs font-medium text-slate-800"
                >
                  <span>{person.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveParticipant(person.id)}
                    disabled={participants.length <= 1}
                    aria-label={`Remove ${person.name}`}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddPersonSubmit} className="flex items-center gap-2 shrink-0">
              <label htmlFor="add-person-input" className="sr-only">
                Add person name
              </label>
              <input
                id="add-person-input"
                type="text"
                value={newPersonName}
                onChange={(e) => {
                  setNewPersonName(e.target.value);
                  if (personError) setPersonError(null);
                }}
                placeholder="Add person..."
                maxLength={24}
                className="w-36 sm:w-40 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none min-h-[38px]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>
          </div>
          {personError && (
            <p role="alert" className="mt-2 text-xs text-red-700">
              {personError}
            </p>
          )}
        </div>

        {/* Extracted Items Table */}
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-xs font-medium text-slate-500">
                <th scope="col" className="py-3 pr-3 font-medium">
                  Item
                </th>
                <th scope="col" className="py-3 px-2 text-right font-medium w-12">
                  Qty
                </th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">
                  Total
                </th>
                <th scope="col" className="py-3 pl-3 font-medium">
                  Shared By
                </th>
                <th scope="col" className="py-3 pl-2 w-8">
                  <span className="sr-only">Remove item</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 text-sm">
              {receipt.items.map((item) => {
                const assignedIds = assignments[item.id] ?? [];
                const isUnassigned = assignedIds.length === 0;
                const allSelected =
                  participants.length > 0 && participants.every((p) => assignedIds.includes(p.id));

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-slate-50/80 ${
                      isUnassigned ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <td className="py-3 pr-3 align-middle">
                      <div className="font-medium text-slate-900 leading-snug">{item.name}</div>
                      <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
                        <span>{item.category}</span>
                        {item.qty > 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatMoney(item.unit_price, currency)} ea
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right align-middle font-mono tabular-nums text-xs text-slate-600">
                      {item.qty}
                    </td>
                    <td className="py-3 px-3 text-right align-middle font-mono tabular-nums text-sm font-medium text-slate-900 whitespace-nowrap">
                      {formatMoney(item.total_price, currency)}
                    </td>
                    <td className="py-3 pl-3 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {participants.map((person) => {
                          const active = assignedIds.includes(person.id);
                          return (
                            <button
                              key={person.id}
                              type="button"
                              aria-pressed={active}
                              aria-label={`Assign ${item.name} to ${person.name}`}
                              onClick={() => onToggleParticipant(item.id, person.id)}
                              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors min-h-[34px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 ${
                                active
                                  ? 'bg-teal-700 text-white hover:bg-teal-800'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                              }`}
                            >
                              {person.name}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          aria-label={`Toggle all people for ${item.name}`}
                          onClick={() => onToggleAllForItem(item.id)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-colors min-h-[34px] whitespace-nowrap cursor-pointer"
                        >
                          {allSelected ? 'None' : 'All'}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 pl-2 text-right align-middle">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        disabled={receipt.items.length <= 1}
                        aria-label={`Delete ${item.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add Manual Line Item & Fee Adjustments */}
        <div className="mt-3 pt-3 border-t border-slate-200/70">
          {!showAddItem ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAddItem(true)}
                className="inline-flex items-center gap-1 font-medium text-teal-800 hover:text-teal-950 py-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add missing item</span>
              </button>

              {!editingFees && (
                <button
                  type="button"
                  onClick={handleOpenFeeEditor}
                  className="font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 py-1 cursor-pointer"
                >
                  Edit tax &amp; service charge
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleAddItemSubmit} className="space-y-2.5 bg-slate-50/90 rounded-xl p-3 border border-slate-200/80">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5">
                  <label htmlFor="new-item-name" className="sr-only">
                    Item name
                  </label>
                  <input
                    id="new-item-name"
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Item name (e.g. Mineral Water)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 min-h-[36px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="new-item-qty" className="sr-only">
                    Quantity
                  </label>
                  <input
                    id="new-item-qty"
                    type="number"
                    min={1}
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    placeholder="Qty"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 min-h-[36px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="new-item-price" className="sr-only">
                    Total price
                  </label>
                  <input
                    id="new-item-price"
                    type="number"
                    min={1}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="Total"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 min-h-[36px]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="new-item-cat" className="sr-only">
                    Category
                  </label>
                  <select
                    id="new-item-cat"
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value as ExpenseCategory)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 min-h-[36px]"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {itemError && (
                <p role="alert" className="text-xs text-red-700">
                  {itemError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddItem(false);
                    setItemError(null);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                >
                  Add Item
                </button>
              </div>
            </form>
          )}

          {editingFees && (
            <form
              onSubmit={handleSaveFees}
              className="mt-2.5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 p-3"
            >
              <div>
                <label htmlFor="edit-tax-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Tax ({currency})
                </label>
                <input
                  id="edit-tax-input"
                  type="number"
                  min={0}
                  value={taxInput}
                  onChange={(e) => setTaxInput(e.target.value)}
                  className="w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 min-h-[36px]"
                />
              </div>
              <div>
                <label htmlFor="edit-service-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Service Charge ({currency})
                </label>
                <input
                  id="edit-service-input"
                  type="number"
                  min={0}
                  value={serviceInput}
                  onChange={(e) => setServiceInput(e.target.value)}
                  className="w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 min-h-[36px]"
                />
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setEditingFees(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
                >
                  Apply Fees
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Bill Totals Strip */}
        <div className="mt-4 pt-4 border-t border-slate-200/70 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-500">Items Subtotal</span>
            <p className="mt-0.5 font-mono tabular-nums font-medium text-slate-900">
              {formatMoney(splitSummary.itemsSubtotal, currency)}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Tax (PPN / PB1)</span>
            <p className="mt-0.5 font-mono tabular-nums font-medium text-slate-900">
              {formatMoney(splitSummary.tax, currency)}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Service Charge</span>
            <p className="mt-0.5 font-mono tabular-nums font-medium text-slate-900">
              {formatMoney(splitSummary.serviceCharge, currency)}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Grand Total</span>
            <p className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-teal-800">
              {formatMoney(splitSummary.computedGrandTotal, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Per-Person Exact Shares Breakdown */}
      <div className="mt-5 pt-5 border-t border-slate-200/80">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Per-Person Share Breakdown
          </h3>
          {splitSummary.unassignedItemIds.length > 0 && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                {splitSummary.unassignedItemIds.length} unassigned ({formatMoney(splitSummary.unassignedGrandTotal, currency)})
              </span>
            </div>
          )}
        </div>

        <div
          data-testid="person-split-list"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          {splitSummary.breakdowns.map((b) => (
            <div
              key={b.participant.id}
              className="rounded-xl bg-slate-50/90 px-4 py-3 border border-slate-200/70"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {b.participant.name}
                </span>
                <span className="font-mono tabular-nums text-base font-semibold text-slate-900 shrink-0">
                  {formatMoney(b.totalOwed, currency)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                <span className="whitespace-nowrap">Items {formatMoney(b.itemsSubtotal, currency)}</span>
                {b.taxShare > 0 && (
                  <span className="whitespace-nowrap">· Tax {formatMoney(b.taxShare, currency)}</span>
                )}
                {b.serviceShare > 0 && (
                  <span className="whitespace-nowrap">· Svc {formatMoney(b.serviceShare, currency)}</span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 truncate">
                {b.assignedItems.length === 0
                  ? 'No items assigned'
                  : b.assignedItems.map((i) => i.name).join(', ')}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
