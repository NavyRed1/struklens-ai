import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const MAX_BASE64_LENGTH = 14 * 1024 * 1024; // ~10MB raw image

const RECEIPT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    merchant_name: {
      type: Type.STRING,
      description: 'Store, cafe, or restaurant name printed on the receipt.',
    },
    date: {
      type: Type.STRING,
      description: 'Transaction date in YYYY-MM-DD format. If not visible, use today in YYYY-MM-DD.',
    },
    currency: {
      type: Type.STRING,
      description: '3-letter ISO currency code (e.g. IDR, USD, SGD). Default to IDR.',
    },
    items: {
      type: Type.ARRAY,
      description: 'Purchased line items extracted from the receipt.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: 'Clean, readable product or menu item name.',
          },
          qty: {
            type: Type.NUMBER,
            description: 'Quantity purchased (positive number, default 1).',
          },
          unit_price: {
            type: Type.NUMBER,
            description: 'Unit price per single item in the receipt currency.',
          },
          total_price: {
            type: Type.NUMBER,
            description: 'Total line amount for this item.',
          },
          category: {
            type: Type.STRING,
            description:
              'Category chosen strictly from: "Coffee & Drinks", "Food & Meals", "Pastry & Snacks", "Groceries", "Transport", "Shopping", "Other".',
          },
        },
        required: ['name', 'qty', 'unit_price', 'total_price', 'category'],
      },
    },
    tax: {
      type: Type.NUMBER,
      description: 'Tax amount (PPN, PB1, VAT, sales tax). Use 0 if no tax is listed.',
    },
    service_charge: {
      type: Type.NUMBER,
      description: 'Service charge or tip amount. Use 0 if none is listed.',
    },
    grand_total: {
      type: Type.NUMBER,
      description: 'Final grand total printed on the receipt.',
    },
    saving_tip: {
      type: Type.STRING,
      description:
        'A concise, practical 1-sentence saving tip tailored to this receipt, written in the requested language (Bahasa Indonesia or English).',
    },
  },
  required: [
    'merchant_name',
    'date',
    'currency',
    'items',
    'tax',
    'service_charge',
    'grand_total',
    'saving_tip',
  ],
};

function createGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const isRetryable = status === 429 || status >= 500 || status === 0;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function normalizeReceiptResponse(raw: Record<string, unknown>) {
  const today = new Date().toISOString().slice(0, 10);
  const currencyRaw = typeof raw.currency === 'string' && raw.currency.trim() ? raw.currency.trim().toUpperCase() : 'IDR';
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const allowedCategories = new Set([
    'Coffee & Drinks',
    'Food & Meals',
    'Pastry & Snacks',
    'Groceries',
    'Transport',
    'Shopping',
    'Other',
  ]);

  const items = rawItems
    .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
    .map((entry, idx) => {
      const qty = Math.max(1, Number(entry.qty) || 1);
      const total_price = Math.max(0, Number(entry.total_price) || 0);
      const unit_price = Math.max(0, Number(entry.unit_price) || (qty > 0 ? Math.round(total_price / qty) : total_price));
      const cat = typeof entry.category === 'string' && allowedCategories.has(entry.category) ? entry.category : 'Other';
      return {
        id: `item-${Date.now()}-${idx}`,
        name: typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : `Item ${idx + 1}`,
        qty,
        unit_price,
        total_price: total_price || unit_price * qty,
        category: cat,
      };
    });

  const tax = Math.max(0, Number(raw.tax) || 0);
  const service_charge = Math.max(0, Number(raw.service_charge) || 0);
  const itemsSum = items.reduce((acc, it) => acc + it.total_price, 0);
  const grand_total = Math.max(0, Number(raw.grand_total) || itemsSum + tax + service_charge);

  return {
    merchant_name:
      typeof raw.merchant_name === 'string' && raw.merchant_name.trim()
        ? raw.merchant_name.trim()
        : 'Scanned Merchant',
    date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date.trim()) ? raw.date.trim() : today,
    currency: currencyRaw,
    items,
    tax,
    service_charge,
    grand_total,
    saving_tip:
      typeof raw.saving_tip === 'string' && raw.saving_tip.trim()
        ? raw.saving_tip.trim()
        : 'Review recurring cafe and dining totals weekly to stay comfortably within your daily budget.',
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/scan-receipt', async (req, res) => {
    try {
      const { imageBase64, mimeType, tipLanguage } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'Please provide a receipt image to scan.' });
        return;
      }

      if (imageBase64.length > MAX_BASE64_LENGTH) {
        res.status(413).json({ error: 'Image is too large. Please upload a photo under 10 MB.' });
        return;
      }

      const normalizedMime = typeof mimeType === 'string' ? mimeType.toLowerCase().trim() : 'image/jpeg';
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: 'Unsupported file format. Please upload a JPG, PNG, or WebP receipt photo.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured in server secrets. You can still test the app using Try Sample Receipt.',
        });
        return;
      }

      const languagePref = tipLanguage === 'id' ? 'Bahasa Indonesia' : 'English';
      const cleanedBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const ai = createGeminiClient();

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: normalizedMime,
                  data: cleanedBase64,
                },
              },
              {
                text: `Extract every purchased item, merchant name, date, currency (default IDR if Indonesian Rupiah or Rp), tax (PPN/PB1), service charge, and grand total from this receipt image. Provide a practical 1-sentence saving_tip in ${languagePref}.`,
              },
            ],
          },
          config: {
            systemInstruction:
              'You are StrukLens, an expert financial OCR engine specializing in Indonesian and international retail, cafe, and restaurant receipts. Always parse numbers accurately (in IDR receipts, dots like 45.000 are thousand separators meaning 45000, not decimals). Return strictly valid JSON conforming to the provided schema. Never invent items not visible on the receipt.',
            responseMimeType: 'application/json',
            responseSchema: RECEIPT_SCHEMA,
          },
        }),
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({ error: 'Could not extract data from this image. Try a clearer, well-lit photo.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Received malformed extraction output. Please try scanning again.' });
        return;
      }

      const normalized = normalizeReceiptResponse(parsed);
      if (normalized.items.length === 0) {
        res.status(422).json({
          error: 'No line items were detected in this image. Please upload a clearer photo of a printed receipt.',
        });
        return;
      }

      res.json(normalized);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error while scanning receipt';
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 500;

      if (status === 401 || status === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please check the API key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Gemini API rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      console.error('Receipt scan failed:', message);
      res.status(500).json({ error: 'Receipt extraction failed. Please try again with a clearer image.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StrukLens server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StrukLens server:', err);
  process.exit(1);
});
