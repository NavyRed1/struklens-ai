import type { ItemAssignments, Participant, ReceiptData } from '../types/receipt';
import { DEFAULT_PARTICIPANTS } from '../utils/billSplitter';

export interface SampleReceiptPreset {
  id: string;
  label: string;
  receipt: ReceiptData;
  participants: Participant[];
  assignments: ItemAssignments;
  savingTipId: string;
  savingTipEn: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export function getSampleReceipts(): SampleReceiptPreset[] {
  const date = todayIso();

  return [
    {
      id: 'sample-kopi-kertas',
      label: 'Kopi & Kertas (Bandung)',
      receipt: {
        id: 'sample-kopi-kertas-01',
        merchant_name: 'Kopi & Kertas — Bandung',
        date,
        currency: 'IDR',
        items: [
          {
            id: 'kk-1',
            name: 'Iced Latte (Reg)',
            qty: 1,
            unit_price: 45000,
            total_price: 45000,
            category: 'Coffee & Drinks',
          },
          {
            id: 'kk-2',
            name: 'Cappuccino (Hot)',
            qty: 1,
            unit_price: 42000,
            total_price: 42000,
            category: 'Coffee & Drinks',
          },
          {
            id: 'kk-3',
            name: 'Avocado Toast',
            qty: 1,
            unit_price: 75000,
            total_price: 75000,
            category: 'Food & Meals',
          },
          {
            id: 'kk-4',
            name: 'Almond Croissant',
            qty: 1,
            unit_price: 38000,
            total_price: 38000,
            category: 'Pastry & Snacks',
          },
        ],
        tax: 20000,
        service_charge: 0,
        grand_total: 220000,
        saving_tip:
          'Bawa tumbler sendiri atau pesan paket kopi + pastry di jam pagi untuk menghemat hingga Rp 25.000 per kunjungan kafe.',
        image_url: '/src/assets/images/sample_cafe_receipt_1797059651664.jpg',
        created_at: Date.now(),
      },
      participants: [...DEFAULT_PARTICIPANTS],
      assignments: {
        'kk-1': ['p-you'],
        'kk-2': ['p-friend-1'],
        'kk-3': ['p-you', 'p-friend-2'],
        'kk-4': ['p-you', 'p-friend-1', 'p-friend-2'],
      },
      savingTipId:
        'Bawa tumbler sendiri atau pesan paket kopi + pastry di jam pagi untuk menghemat hingga Rp 25.000 per kunjungan kafe.',
      savingTipEn:
        'Bringing a reusable tumbler or ordering a morning coffee-and-pastry bundle can save up to Rp 25,000 per cafe visit.',
    },
    {
      id: 'sample-senopati-bistro',
      label: 'Senopati Roastery & Bistro (Tax + Service)',
      receipt: {
        id: 'sample-senopati-bistro-02',
        merchant_name: 'Senopati Roastery & Bistro',
        date,
        currency: 'IDR',
        items: [
          {
            id: 'sb-1',
            name: 'Es Kopi Susu Gula Aren',
            qty: 2,
            unit_price: 34000,
            total_price: 68000,
            category: 'Coffee & Drinks',
          },
          {
            id: 'sb-2',
            name: 'Matcha Oat Latte',
            qty: 1,
            unit_price: 48000,
            total_price: 48000,
            category: 'Coffee & Drinks',
          },
          {
            id: 'sb-3',
            name: 'Nasi Goreng Kampung',
            qty: 1,
            unit_price: 72000,
            total_price: 72000,
            category: 'Food & Meals',
          },
          {
            id: 'sb-4',
            name: 'Truffle Parmesan Fries',
            qty: 1,
            unit_price: 54000,
            total_price: 54000,
            category: 'Pastry & Snacks',
          },
          {
            id: 'sb-5',
            name: 'Burnt Basque Cheesecake',
            qty: 1,
            unit_price: 48000,
            total_price: 48000,
            category: 'Pastry & Snacks',
          },
        ],
        tax: 30450,
        service_charge: 14500,
        grand_total: 334950,
        saving_tip:
          'Minuman menyumbang 40% dari tagihan ini—berbagi camilan dan memilih air mineral pendamping bisa menekan pengeluaran nongkrong mingguan.',
        created_at: Date.now(),
      },
      participants: [...DEFAULT_PARTICIPANTS],
      assignments: {
        'sb-1': ['p-you', 'p-friend-1'],
        'sb-2': ['p-friend-2'],
        'sb-3': ['p-you'],
        'sb-4': ['p-you', 'p-friend-1', 'p-friend-2'],
        'sb-5': ['p-friend-1', 'p-friend-2'],
      },
      savingTipId:
        'Minuman menyumbang 40% dari tagihan ini—berbagi camilan dan memilih air mineral pendamping bisa menekan pengeluaran nongkrong mingguan.',
      savingTipEn:
        'Drinks make up 40% of this bill—sharing starters and pairing mains with table water can noticeably trim weekly cafe spending.',
    },
  ];
}
