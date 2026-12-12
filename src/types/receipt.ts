export type ExpenseCategory =
  | 'Coffee & Drinks'
  | 'Food & Meals'
  | 'Pastry & Snacks'
  | 'Groceries'
  | 'Transport'
  | 'Shopping'
  | 'Other';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Coffee & Drinks',
  'Food & Meals',
  'Pastry & Snacks',
  'Groceries',
  'Transport',
  'Shopping',
  'Other',
];

export interface ReceiptItem {
  id: string;
  name: string;
  qty: number;
  unit_price: number;
  total_price: number;
  category: ExpenseCategory;
}

export interface ReceiptData {
  id: string;
  merchant_name: string;
  date: string;
  currency: string;
  items: ReceiptItem[];
  tax: number;
  service_charge: number;
  grand_total: number;
  saving_tip: string;
  image_url?: string;
  created_at: number;
}

export interface Participant {
  id: string;
  name: string;
}

/** Map of ReceiptItem.id -> array of Participant.id sharing that item */
export type ItemAssignments = Record<string, string[]>;

export interface SavedExpenseEntry {
  receipt: ReceiptData;
  participants: Participant[];
  assignments: ItemAssignments;
  saved_at: number;
}

export interface PersonSplitBreakdown {
  participant: Participant;
  itemsSubtotal: number;
  taxShare: number;
  serviceShare: number;
  totalOwed: number;
  assignedItems: {
    itemId: string;
    name: string;
    shareAmount: number;
    sharedByCount: number;
  }[];
}

export interface SplitSummary {
  itemsSubtotal: number;
  assignedSubtotal: number;
  unassignedSubtotal: number;
  unassignedItemIds: string[];
  tax: number;
  serviceCharge: number;
  computedGrandTotal: number;
  unassignedGrandTotal: number;
  breakdowns: PersonSplitBreakdown[];
  activeParticipantCount: number;
  perPersonAverage: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amount: number;
  itemCount: number;
  percentage: number;
}

export interface DashboardMetrics {
  totalSpent: number;
  totalItems: number;
  receiptCount: number;
  topCategory: ExpenseCategory | null;
  topCategoryPercentage: number;
  perPersonAverage: number;
  categoryBreakdown: CategoryBreakdownItem[];
}
