import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDashboardMetrics } from './expenseAnalytics';
import type { ReceiptData, SavedExpenseEntry } from '../types/receipt';

const receiptA: ReceiptData = {
  id: 'rec-a',
  merchant_name: 'Kopi & Kertas',
  date: '2026-12-11',
  currency: 'IDR',
  items: [
    { id: '1', name: 'Iced Latte', qty: 2, unit_price: 45000, total_price: 90000, category: 'Coffee & Drinks' },
    { id: '2', name: 'Croissant', qty: 1, unit_price: 30000, total_price: 30000, category: 'Pastry & Snacks' },
  ],
  tax: 12000,
  service_charge: 0,
  grand_total: 132000,
  saving_tip: 'Tip A',
  created_at: 1,
};

const receiptB: ReceiptData = {
  id: 'rec-b',
  merchant_name: 'Bistro',
  date: '2026-12-11',
  currency: 'IDR',
  items: [
    { id: '3', name: 'Nasi Goreng', qty: 1, unit_price: 80000, total_price: 80000, category: 'Food & Meals' },
  ],
  tax: 8000,
  service_charge: 4000,
  grand_total: 92000,
  saving_tip: 'Tip B',
  created_at: 2,
};

test('returns zeroed metrics when no receipts exist', () => {
  const metrics = computeDashboardMetrics([], null, 0, 'IDR');
  assert.equal(metrics.totalSpent, 0);
  assert.equal(metrics.totalItems, 0);
  assert.equal(metrics.topCategory, null);
  assert.deepEqual(metrics.categoryBreakdown, []);
});

test('computes KPI totals and category percentages for an active receipt', () => {
  const metrics = computeDashboardMetrics([], receiptA, 66000, 'IDR');
  assert.equal(metrics.totalSpent, 132000);
  assert.equal(metrics.totalItems, 3);
  assert.equal(metrics.topCategory, 'Coffee & Drinks');
  assert.equal(metrics.topCategoryPercentage, 75);
  assert.equal(metrics.perPersonAverage, 66000);
  assert.equal(metrics.categoryBreakdown.length, 2);
});

test('combines saved entries without double counting active receipt', () => {
  const saved: SavedExpenseEntry[] = [
    {
      receipt: receiptA,
      participants: [
        { id: 'p1', name: 'You' },
        { id: 'p2', name: 'Friend 1' },
      ],
      assignments: {},
      saved_at: 1,
    },
    {
      receipt: receiptB,
      participants: [
        { id: 'p1', name: 'You' },
        { id: 'p2', name: 'Friend 1' },
      ],
      assignments: {},
      saved_at: 2,
    },
  ];

  const metrics = computeDashboardMetrics(saved, receiptA, 66000, 'IDR');
  assert.equal(metrics.receiptCount, 2);
  assert.equal(metrics.totalSpent, 224000);
  assert.equal(metrics.totalItems, 4);
  assert.equal(metrics.topCategory, 'Coffee & Drinks');
  assert.equal(metrics.perPersonAverage, 112000);
});
