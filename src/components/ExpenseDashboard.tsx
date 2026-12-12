import { Lightbulb } from 'lucide-react';
import type { DashboardMetrics, ReceiptData } from '../types/receipt';
import { formatMoney } from '../utils/currency';

interface ExpenseDashboardProps {
  metrics: DashboardMetrics;
  activeReceipt: ReceiptData | null;
  latestSavedReceipt: ReceiptData | null;
  currency: string;
  scope: 'active' | 'daily';
  savedCount: number;
  tipLanguage: 'id' | 'en';
  onScopeChange: (scope: 'active' | 'daily') => void;
}

const BAR_SHADES = [
  'bg-teal-700',
  'bg-slate-800',
  'bg-teal-600/80',
  'bg-slate-600',
  'bg-slate-500',
  'bg-slate-400',
];

export function ExpenseDashboard({
  metrics,
  activeReceipt,
  latestSavedReceipt,
  currency,
  scope,
  savedCount,
  tipLanguage,
  onScopeChange,
}: ExpenseDashboardProps) {
  const hasData = metrics.receiptCount > 0;
  const insightReceipt = activeReceipt ?? latestSavedReceipt;

  return (
    <section id="dashboard" aria-labelledby="dashboard-heading" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="dashboard-heading" className="font-display text-xl font-semibold text-slate-900">
            Daily Expense Dashboard
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {scope === 'active' && activeReceipt
              ? `Showing breakdown for ${activeReceipt.merchant_name}`
              : `Aggregated across ${metrics.receiptCount} ${metrics.receiptCount === 1 ? 'receipt' : 'receipts'}`}
          </p>
        </div>

        {activeReceipt && savedCount > 0 && (
          <div
            role="group"
            aria-label="Dashboard scope"
            className="inline-flex items-center rounded-lg bg-slate-200/70 p-1 self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => onScopeChange('daily')}
              aria-pressed={scope === 'daily'}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Daily ({metrics.receiptCount})
            </button>
            <button
              type="button"
              onClick={() => onScopeChange('active')}
              aria-pressed={scope === 'active'}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'active'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Current Receipt
            </button>
          </div>
        )}
      </div>

      {/* 4-Column Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-surface rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">Total Spent</p>
          <p
            data-testid="kpi-total-spent"
            className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 truncate"
          >
            {formatMoney(metrics.totalSpent, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {hasData
              ? `${metrics.receiptCount} ${metrics.receiptCount === 1 ? 'receipt' : 'receipts'} tracked`
              : 'Scan a receipt to start'}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">Total Items</p>
          <p
            data-testid="kpi-total-items"
            className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900"
          >
            {metrics.totalItems}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {hasData
              ? `${metrics.categoryBreakdown.length} active ${metrics.categoryBreakdown.length === 1 ? 'category' : 'categories'}`
              : 'No line items yet'}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">Top Category</p>
          <p
            data-testid="kpi-top-category"
            className="mt-2 font-display text-lg sm:text-xl font-semibold text-slate-900 truncate"
          >
            {metrics.topCategory ?? '—'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.topCategory ? `${metrics.topCategoryPercentage}% of item spend` : 'Awaiting items'}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">Per-Person Average</p>
          <p
            data-testid="kpi-per-person-avg"
            className="mt-2 font-mono tabular-nums text-2xl font-semibold text-teal-800 truncate"
          >
            {formatMoney(metrics.perPersonAverage, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {hasData ? 'Includes proportional fees' : 'Calculated after split'}
          </p>
        </div>
      </div>

      {/* Category Breakdown Bar Chart + AI Spending Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 glass-surface rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-200/70">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Category Breakdown
              </h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {metrics.categoryBreakdown.length} categories
              </span>
            </div>

            {metrics.categoryBreakdown.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-500">
                  Category spend bars will appear here once you upload or load a sample receipt.
                </p>
              </div>
            ) : (
              <ul className="mt-5 space-y-4" aria-label="Spending by category">
                {metrics.categoryBreakdown.map((item, idx) => (
                  <li key={item.category}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-medium text-slate-900 truncate">{item.category}</span>
                        <span className="text-xs text-slate-500 shrink-0">
                          · {item.itemCount} {item.itemCount === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2.5 shrink-0 font-mono tabular-nums">
                        <span className="text-sm font-medium text-slate-900">
                          {formatMoney(item.amount, currency)}
                        </span>
                        <span className="text-xs text-slate-500 w-9 text-right">
                          {item.percentage}%
                        </span>
                      </div>
                    </div>
                    <div
                      className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/75"
                      role="progressbar"
                      aria-valuenow={item.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.category}: ${item.percentage}%`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          BAR_SHADES[idx % BAR_SHADES.length]
                        }`}
                        style={{ width: `${Math.max(4, item.percentage)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* AI Spending Insight Card */}
        <div className="lg:col-span-5 glass-surface rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/70">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  AI Spending Insight
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                {tipLanguage === 'id' ? 'Bahasa Indonesia' : 'English'}
              </span>
            </div>

            {insightReceipt ? (
              <div className="mt-5">
                <p
                  data-testid="ai-saving-tip"
                  className="text-base leading-relaxed text-slate-800 font-medium"
                >
                  {insightReceipt.saving_tip}
                </p>
                <p className="mt-4 text-xs text-slate-500">
                  Based on {insightReceipt.merchant_name} · {insightReceipt.date}
                </p>
              </div>
            ) : (
              <div className="mt-5">
                <p className="text-sm leading-relaxed text-slate-500">
                  Scan a receipt or try a sample to receive a tailored, one-sentence saving insight based on your itemized spending.
                </p>
              </div>
            )}
          </div>

          {insightReceipt && (
            <div className="mt-6 pt-4 border-t border-slate-200/70 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500">Tax &amp; Service Ratio</span>
                <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900">
                  {(() => {
                    const sub = insightReceipt.items.reduce((s, i) => s + i.total_price, 0);
                    const fees = insightReceipt.tax + insightReceipt.service_charge;
                    const pct = sub > 0 ? ((fees / sub) * 100).toFixed(1) : '0.0';
                    return `${pct}%`;
                  })()}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Avg Item Price</span>
                <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900">
                  {(() => {
                    const totalQty = insightReceipt.items.reduce((s, i) => s + Math.max(1, i.qty), 0);
                    const sub = insightReceipt.items.reduce((s, i) => s + i.total_price, 0);
                    return formatMoney(totalQty > 0 ? sub / totalQty : 0, currency);
                  })()}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
