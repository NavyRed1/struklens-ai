import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBillSplit,
  createEqualAssignments,
  formatWhatsAppSplitSummary,
  removeParticipantFromAssignments,
  toggleAllParticipantsOnItem,
  toggleParticipantOnItem,
} from './billSplitter';
import type { ItemAssignments, Participant, ReceiptData } from '../types/receipt';

const sampleReceipt: ReceiptData = {
  id: 'rec-1',
  merchant_name: 'Kopi & Kertas',
  date: '2026-12-11',
  currency: 'IDR',
  items: [
    { id: 'i1', name: 'Iced Latte', qty: 1, unit_price: 40000, total_price: 40000, category: 'Coffee & Drinks' },
    { id: 'i2', name: 'Avocado Toast', qty: 1, unit_price: 60000, total_price: 60000, category: 'Food & Meals' },
  ],
  tax: 10000, // 10%
  service_charge: 5000, // 5%
  grand_total: 115000,
  saving_tip: 'Bring a tumbler to save on coffee.',
  created_at: 1700000000000,
};

const participants: Participant[] = [
  { id: 'u1', name: 'You' },
  { id: 'u2', name: 'Friend 1' },
];

test('allocates proportional tax and service charge accurately for distinct item shares', () => {
  const summary = calculateBillSplit(sampleReceipt, participants, {
    i1: ['u1'], // 40,000 -> 40% of 100,000 => tax 4,000 + service 2,000 = 46,000
    i2: ['u2'], // 60,000 -> 60% of 100,000 => tax 6,000 + service 3,000 = 69,000
  });

  assert.equal(summary.itemsSubtotal, 100000);
  assert.equal(summary.computedGrandTotal, 115000);
  assert.equal(summary.unassignedGrandTotal, 0);

  const you = summary.breakdowns.find((b) => b.participant.id === 'u1')!;
  const friend = summary.breakdowns.find((b) => b.participant.id === 'u2')!;

  assert.equal(you.itemsSubtotal, 40000);
  assert.equal(you.taxShare, 4000);
  assert.equal(you.serviceShare, 2000);
  assert.equal(you.totalOwed, 46000);

  assert.equal(friend.itemsSubtotal, 60000);
  assert.equal(friend.taxShare, 6000);
  assert.equal(friend.serviceShare, 3000);
  assert.equal(friend.totalOwed, 69000);
  assert.equal(you.totalOwed + friend.totalOwed, summary.computedGrandTotal);
});

test('splits shared items equally and reconciles with grand total', () => {
  const assignments = createEqualAssignments(sampleReceipt.items, participants);
  const summary = calculateBillSplit(sampleReceipt, participants, assignments);

  assert.equal(summary.breakdowns[0].totalOwed, 57500);
  assert.equal(summary.breakdowns[1].totalOwed, 57500);
  assert.equal(summary.perPersonAverage, 57500);
});

test('tracks unassigned items with their proportional fees', () => {
  const summary = calculateBillSplit(sampleReceipt, participants, {
    i1: ['u1'],
    i2: [],
  });

  assert.deepEqual(summary.unassignedItemIds, ['i2']);
  assert.equal(summary.unassignedSubtotal, 60000);
  assert.equal(summary.unassignedGrandTotal, 69000);
  assert.equal(summary.breakdowns[0].totalOwed, 46000);
  assert.equal(summary.breakdowns[1].totalOwed, 0);
});

test('toggle helpers update assignments cleanly', () => {
  let assignments: ItemAssignments = { i1: ['u1'] };
  assignments = toggleParticipantOnItem(assignments, 'i1', 'u2');
  assert.deepEqual(assignments.i1, ['u1', 'u2']);

  assignments = toggleParticipantOnItem(assignments, 'i1', 'u1');
  assert.deepEqual(assignments.i1, ['u2']);

  assignments = toggleAllParticipantsOnItem(assignments, 'i1', participants);
  assert.deepEqual(assignments.i1, ['u1', 'u2']);

  assignments = toggleAllParticipantsOnItem(assignments, 'i1', participants);
  assert.deepEqual(assignments.i1, []);

  assignments = removeParticipantFromAssignments({ i1: ['u1', 'u2'] }, 'u2');
  assert.deepEqual(assignments.i1, ['u1']);
});

test('WhatsApp summary includes merchant, total, and participant breakdowns', () => {
  const summary = calculateBillSplit(sampleReceipt, participants, {
    i1: ['u1'],
    i2: ['u2'],
  });
  const text = formatWhatsAppSplitSummary(sampleReceipt, summary);
  assert.ok(text.includes('Kopi & Kertas'));
  assert.ok(text.includes('You: Rp 46.000'));
  assert.ok(text.includes('Friend 1: Rp 69.000'));
});

test('reconciles 3-way uneven split rounding to match exact grand total', () => {
  const threePeople: Participant[] = [
    { id: 'u1', name: 'You' },
    { id: 'u2', name: 'Friend 1' },
    { id: 'u3', name: 'Friend 2' },
  ];
  const unevenReceipt: ReceiptData = {
    ...sampleReceipt,
    items: [
      { id: 'k1', name: 'Iced Latte', qty: 1, unit_price: 45000, total_price: 45000, category: 'Coffee & Drinks' },
      { id: 'k2', name: 'Cappuccino', qty: 1, unit_price: 42000, total_price: 42000, category: 'Coffee & Drinks' },
      { id: 'k3', name: 'Avocado Toast', qty: 1, unit_price: 75000, total_price: 75000, category: 'Food & Meals' },
      { id: 'k4', name: 'Almond Croissant', qty: 1, unit_price: 38000, total_price: 38000, category: 'Pastry & Snacks' },
    ],
    tax: 20000,
    service_charge: 0,
    grand_total: 220000,
  };
  const summary = calculateBillSplit(unevenReceipt, threePeople, {
    k1: ['u1'],
    k2: ['u2'],
    k3: ['u1', 'u3'],
    k4: ['u1', 'u2', 'u3'],
  });
  const sumOwed = summary.breakdowns.reduce((sum, b) => sum + b.totalOwed, 0);
  assert.equal(sumOwed, 220000);
});
