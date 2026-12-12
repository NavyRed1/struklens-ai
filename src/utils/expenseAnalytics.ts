import type {
  CategoryBreakdownItem,
  DashboardMetrics,
  ExpenseCategory,
  ReceiptData,
  SavedExpenseEntry,
} from '../types/receipt';
import { roundCurrency } from './currency';

export function computeDashboardMetrics(
  entries: SavedExpenseEntry[],
  activeReceipt: ReceiptData | null,
  activePerPersonAverage: number,
  activeCurrency = 'IDR',
): DashboardMetrics {
  // Combine saved daily entries with active receipt (avoid double counting if active receipt is already saved)
  const receipts: ReceiptData[] = entries.map((e) => e.receipt);
  if (activeReceipt && !receipts.some((r) => r.id === activeReceipt.id)) {
    receipts.unshift(activeReceipt);
  }

  if (receipts.length === 0) {
    return {
      totalSpent: 0,
      totalItems: 0,
      receiptCount: 0,
      topCategory: null,
      topCategoryPercentage: 0,
      perPersonAverage: 0,
      categoryBreakdown: [],
    };
  }

  let totalSpent = 0;
  let totalItems = 0;
  let itemsRawTotal = 0;

  const categoryTotals = new Map<ExpenseCategory, { amount: number; itemCount: number }>();

  for (const receipt of receipts) {
    const itemsSum = receipt.items.reduce((sum, item) => sum + Math.max(0, Number(item.total_price) || 0), 0);
    const receiptTotal =
      itemsSum + Math.max(0, Number(receipt.tax) || 0) + Math.max(0, Number(receipt.service_charge) || 0);
    totalSpent += receiptTotal;

    for (const item of receipt.items) {
      const qty = Math.max(1, Number(item.qty) || 1);
      const lineTotal = Math.max(0, Number(item.total_price) || 0);
      totalItems += qty;
      itemsRawTotal += lineTotal;

      const existing = categoryTotals.get(item.category) ?? { amount: 0, itemCount: 0 };
      existing.amount += lineTotal;
      existing.itemCount += qty;
      categoryTotals.set(item.category, existing);
    }
  }

  const rawBreakdown = Array.from(categoryTotals.entries())
    .map(([category, stats]) => {
      const exactPct = itemsRawTotal > 0 ? (stats.amount / itemsRawTotal) * 100 : 0;
      return {
        category,
        amount: roundCurrency(stats.amount, activeCurrency),
        itemCount: stats.itemCount,
        exactPct,
        percentage: Math.floor(exactPct),
      };
    })
    .sort((a, b) => b.amount - a.amount);

  if (itemsRawTotal > 0 && rawBreakdown.length > 0) {
    let remainder = 100 - rawBreakdown.reduce((sum, item) => sum + item.percentage, 0);
    const byFraction = rawBreakdown
      .map((item, idx) => ({ idx, frac: item.exactPct - item.percentage }))
      .sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < remainder; i++) {
      rawBreakdown[byFraction[i % byFraction.length].idx].percentage += 1;
    }
  }

  const breakdown: CategoryBreakdownItem[] = rawBreakdown.map(
    ({ exactPct: _exact, ...rest }) => rest,
  );

  const top = breakdown[0] ?? null;

  // Per-person average: if viewing a single active receipt, use the active split's exact per-person average;
  // otherwise compute average per participant across saved entries.
  let perPersonAverage = activePerPersonAverage;
  if (receipts.length > 1 || !activeReceipt) {
    const totalParticipants = entries.reduce((sum, e) => sum + Math.max(1, e.participants.length), 0);
    const avgParticipantsPerReceipt =
      entries.length > 0 ? totalParticipants / entries.length : 1;
    perPersonAverage = roundCurrency(totalSpent / Math.max(1, avgParticipantsPerReceipt), activeCurrency);
  }

  return {
    totalSpent: roundCurrency(totalSpent, activeCurrency),
    totalItems,
    receiptCount: receipts.length,
    topCategory: top ? top.category : null,
    topCategoryPercentage: top ? top.percentage : 0,
    perPersonAverage: roundCurrency(perPersonAverage, activeCurrency),
    categoryBreakdown: breakdown,
  };
}
