import type {
  ItemAssignments,
  Participant,
  PersonSplitBreakdown,
  ReceiptData,
  ReceiptItem,
  SplitSummary,
} from '../types/receipt';
import { formatMoney, roundCurrency } from './currency';

export const DEFAULT_PARTICIPANTS: Participant[] = [
  { id: 'p-you', name: 'You' },
  { id: 'p-friend-1', name: 'Friend 1' },
  { id: 'p-friend-2', name: 'Friend 2' },
];

export function createEqualAssignments(
  items: ReceiptItem[],
  participants: Participant[],
): ItemAssignments {
  const ids = participants.map((p) => p.id);
  const assignments: ItemAssignments = {};
  for (const item of items) {
    assignments[item.id] = [...ids];
  }
  return assignments;
}

export function toggleParticipantOnItem(
  assignments: ItemAssignments,
  itemId: string,
  participantId: string,
): ItemAssignments {
  const current = assignments[itemId] ?? [];
  const exists = current.includes(participantId);
  const nextList = exists
    ? current.filter((id) => id !== participantId)
    : [...current, participantId];
  return {
    ...assignments,
    [itemId]: nextList,
  };
}

export function toggleAllParticipantsOnItem(
  assignments: ItemAssignments,
  itemId: string,
  participants: Participant[],
): ItemAssignments {
  const current = assignments[itemId] ?? [];
  const allIds = participants.map((p) => p.id);
  const isAllSelected = allIds.length > 0 && allIds.every((id) => current.includes(id));
  return {
    ...assignments,
    [itemId]: isAllSelected ? [] : allIds,
  };
}

export function removeParticipantFromAssignments(
  assignments: ItemAssignments,
  participantId: string,
): ItemAssignments {
  const next: ItemAssignments = {};
  for (const [itemId, ids] of Object.entries(assignments)) {
    next[itemId] = ids.filter((id) => id !== participantId);
  }
  return next;
}

/**
 * Calculates each participant's exact share of items plus proportional tax & service charge.
 * Proportional fees are allocated based on each person's share of total items subtotal,
 * ensuring unassigned items also carry their proportional fee share so numbers reconcile cleanly.
 */
export function calculateBillSplit(
  receipt: ReceiptData,
  participants: Participant[],
  assignments: ItemAssignments,
): SplitSummary {
  const currency = receipt.currency || 'IDR';
  const validParticipantIds = new Set(participants.map((p) => p.id));

  const personBuckets = new Map<
    string,
    {
      participant: Participant;
      rawItemsSubtotal: number;
      assignedItems: PersonSplitBreakdown['assignedItems'];
    }
  >();

  for (const participant of participants) {
    personBuckets.set(participant.id, {
      participant,
      rawItemsSubtotal: 0,
      assignedItems: [],
    });
  }

  let itemsSubtotal = 0;
  let assignedSubtotal = 0;
  let unassignedSubtotal = 0;
  const unassignedItemIds: string[] = [];

  for (const item of receipt.items) {
    const lineTotal = Math.max(0, Number(item.total_price) || 0);
    itemsSubtotal += lineTotal;

    const assignedIds = (assignments[item.id] ?? []).filter((id) => validParticipantIds.has(id));
    if (assignedIds.length === 0) {
      unassignedSubtotal += lineTotal;
      unassignedItemIds.push(item.id);
      continue;
    }

    assignedSubtotal += lineTotal;
    const perPersonShare = lineTotal / assignedIds.length;

    for (const pid of assignedIds) {
      const bucket = personBuckets.get(pid);
      if (!bucket) continue;
      bucket.rawItemsSubtotal += perPersonShare;
      bucket.assignedItems.push({
        itemId: item.id,
        name: item.name,
        shareAmount: roundCurrency(perPersonShare, currency),
        sharedByCount: assignedIds.length,
      });
    }
  }

  const tax = Math.max(0, Number(receipt.tax) || 0);
  const serviceCharge = Math.max(0, Number(receipt.service_charge) || 0);
  const computedGrandTotal = roundCurrency(itemsSubtotal + tax + serviceCharge, currency);

  const feeBase = itemsSubtotal > 0 ? itemsSubtotal : 1;
  const zeroDecimal = ['IDR', 'JPY', 'KRW', 'VND'].includes(currency.toUpperCase());
  const unit = zeroDecimal ? 1 : 0.01;
  const scale = zeroDecimal ? 1 : 100;

  const rawBreakdowns = participants.map((participant) => {
    const bucket = personBuckets.get(participant.id)!;
    const proportion = itemsSubtotal > 0 ? bucket.rawItemsSubtotal / feeBase : 0;
    const rawTaxShare = tax * proportion;
    const rawServiceShare = serviceCharge * proportion;
    const rawTotal = bucket.rawItemsSubtotal + rawTaxShare + rawServiceShare;

    return {
      participant,
      itemsSubtotal: roundCurrency(bucket.rawItemsSubtotal, currency),
      taxShare: roundCurrency(rawTaxShare, currency),
      serviceShare: roundCurrency(rawServiceShare, currency),
      rawTotal,
      totalOwed: roundCurrency(rawTotal, currency),
      assignedItems: bucket.assignedItems,
    };
  });

  const unassignedProportion = itemsSubtotal > 0 ? unassignedSubtotal / feeBase : 0;
  const rawUnassignedTotal =
    unassignedSubtotal + tax * unassignedProportion + serviceCharge * unassignedProportion;
  let unassignedGrandTotal = roundCurrency(rawUnassignedTotal, currency);

  // Reconcile rounding drift (largest-remainder method) so sum(totalOwed) + unassigned === computedGrandTotal
  const targetScaled = Math.round(computedGrandTotal * scale);
  const currentScaled =
    rawBreakdowns.reduce((sum, b) => sum + Math.round(b.totalOwed * scale), 0) +
    Math.round(unassignedGrandTotal * scale);
  let diffUnits = targetScaled - currentScaled;

  if (diffUnits !== 0) {
    const candidates = rawBreakdowns
      .map((b, index) => ({
        index,
        rawScaled: b.rawTotal * scale,
        roundedScaled: Math.round(b.totalOwed * scale),
        remainder: b.rawTotal * scale - Math.round(b.totalOwed * scale),
      }))
      .filter((c) => c.rawScaled > 0);

    if (candidates.length > 0) {
      // Positive diff: give +1 unit to items rounded down the most (largest positive remainder)
      // Negative diff: take -1 unit from items rounded up the most (most negative remainder)
      candidates.sort((a, b) =>
        diffUnits > 0 ? b.remainder - a.remainder : a.remainder - b.remainder,
      );
      const step = diffUnits > 0 ? unit : -unit;
      for (let i = 0; i < Math.abs(diffUnits); i++) {
        const target = candidates[i % candidates.length];
        rawBreakdowns[target.index].totalOwed = roundCurrency(
          rawBreakdowns[target.index].totalOwed + step,
          currency,
        );
      }
    } else if (rawUnassignedTotal > 0) {
      unassignedGrandTotal = roundCurrency(unassignedGrandTotal + diffUnits * unit, currency);
    }
  }

  const breakdowns: PersonSplitBreakdown[] = rawBreakdowns.map(
    ({ rawTotal: _raw, ...rest }) => rest,
  );

  const activeParticipants = breakdowns.filter((b) => b.totalOwed > 0);
  const activeParticipantCount = activeParticipants.length;
  const divisor = activeParticipantCount > 0 ? activeParticipantCount : Math.max(1, participants.length);
  const perPersonAverage = roundCurrency(computedGrandTotal / divisor, currency);

  return {
    itemsSubtotal: roundCurrency(itemsSubtotal, currency),
    assignedSubtotal: roundCurrency(assignedSubtotal, currency),
    unassignedSubtotal: roundCurrency(unassignedSubtotal, currency),
    unassignedItemIds,
    tax: roundCurrency(tax, currency),
    serviceCharge: roundCurrency(serviceCharge, currency),
    computedGrandTotal,
    unassignedGrandTotal,
    breakdowns,
    activeParticipantCount,
    perPersonAverage,
  };
}

export function formatWhatsAppSplitSummary(
  receipt: ReceiptData,
  summary: SplitSummary,
): string {
  const cur = receipt.currency || 'IDR';
  const lines: string[] = [
    `StrukLens Split — ${receipt.merchant_name} (${receipt.date})`,
    `Total Bill: ${formatMoney(summary.computedGrandTotal, cur)}`,
    '',
  ];

  for (const b of summary.breakdowns) {
    if (b.totalOwed <= 0) continue;
    const fees = b.taxShare + b.serviceShare;
    const feeNote = fees > 0 ? ` (incl. ${formatMoney(fees, cur)} tax/service)` : '';
    lines.push(`• ${b.participant.name}: ${formatMoney(b.totalOwed, cur)}${feeNote}`);
  }

  if (summary.unassignedGrandTotal > 0) {
    lines.push(`• Unassigned: ${formatMoney(summary.unassignedGrandTotal, cur)}`);
  }

  return lines.join('\n');
}
