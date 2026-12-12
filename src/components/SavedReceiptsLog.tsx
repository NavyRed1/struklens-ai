import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { SavedExpenseEntry } from '../types/receipt';
import { formatMoney } from '../utils/currency';

interface SavedReceiptsLogProps {
  entries: SavedExpenseEntry[];
  activeReceiptId: string | null;
  onSelectEntry: (entry: SavedExpenseEntry) => void;
  onDeleteEntry: (receiptId: string) => void;
  onClearAll: () => void;
}

export function SavedReceiptsLog({
  entries,
  activeReceiptId,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
}: SavedReceiptsLogProps) {
  return (
    <section id="saved-log" aria-labelledby="saved-log-heading" className="scroll-mt-24">
      <div className="glass-surface rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200/70">
          <div>
            <h2 id="saved-log-heading" className="font-display text-base font-semibold text-slate-900">
              Saved Daily Receipts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Stored locally in your browser with zero login required.
            </p>
          </div>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-slate-500 hover:text-red-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear log
            </button>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500">
              No saved receipts yet. Scan a receipt or load a sample, then click &ldquo;Save to Daily Log&rdquo; to track daily totals over time.
            </p>
          </div>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/70 text-xs font-medium text-slate-500">
                  <th scope="col" className="py-3 pr-4 font-medium">
                    Merchant
                  </th>
                  <th scope="col" className="py-3 px-3 font-medium whitespace-nowrap">
                    Date
                  </th>
                  <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">
                    Items
                  </th>
                  <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">
                    People
                  </th>
                  <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">
                    Total
                  </th>
                  <th scope="col" className="py-3 pl-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 text-sm">
                {entries.map((entry) => {
                  const isActive = entry.receipt.id === activeReceiptId;
                  const itemCount = entry.receipt.items.reduce((sum, i) => sum + Math.max(1, i.qty), 0);
                  const receiptTotal =
                    entry.receipt.items.reduce((sum, i) => sum + i.total_price, 0) +
                    entry.receipt.tax +
                    entry.receipt.service_charge;

                  return (
                    <tr
                      key={entry.receipt.id}
                      className={`transition-colors hover:bg-slate-50/80 ${isActive ? 'bg-teal-50/40' : ''}`}
                    >
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{entry.receipt.merchant_name}</span>
                          {isActive && (
                            <span className="text-xs font-medium text-teal-800">· Viewing</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {entry.receipt.date}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                        {itemCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                        {entry.participants.length}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatMoney(receiptTotal, entry.receipt.currency)}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectEntry(entry)}
                            aria-label={`Open ${entry.receipt.merchant_name} in bill splitter`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.receipt.id)}
                            aria-label={`Delete saved receipt ${entry.receipt.merchant_name}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
