import { describe, expect, it } from 'vitest';

import { normalizeReceiptAnalysis } from '@/features/home-basket/application/normalize-receipt-analysis';

describe('normalizeReceiptAnalysis', () => {
  it('normalizes total spend and item categories', () => {
    const result = normalizeReceiptAnalysis({
      merchantName: 'PnP Midrand',
      totalSpend: 'R 163,26',
      items: [
        {
          name: 'brown bread',
          quantity: '1',
          category: 'pantry',
        },
        {
          name: 'rose food',
          quantity: '2',
          category: 'gardening',
        },
      ],
    });

    expect(result).toEqual({
      merchantName: 'PnP Midrand',
      detectedTotalSpendCents: 16326,
      items: [
        {
          name: 'brown bread',
          quantity: '1',
          category: 'Pantry',
        },
        {
          name: 'rose food',
          quantity: '2',
          category: 'Gardening',
        },
      ],
    });
  });

  it('filters out receipt summary lines', () => {
    const result = normalizeReceiptAnalysis({
      items: [
        { name: 'Subtotal', quantity: '1', category: 'Other' },
        { name: 'VAT', quantity: '1', category: 'Other' },
        { name: 'Milk', quantity: '2', category: 'Dairy' },
      ],
    });

    expect(result.items).toEqual([
      {
        name: 'Milk',
        quantity: '2',
        category: 'Dairy',
      },
    ]);
  });

  it('parses global amount formats and infers categories from receipt lines', () => {
    const result = normalizeReceiptAnalysis({
      merchantName: '  Carrefour City  ',
      totalSpend: 'EUR 1.234,56',
      items: [
        { name: '2 x Bananas', category: 'Other' },
        { name: 'Potting mix 30l', category: '' },
        { name: 'Sparkling water 1.5L', category: '' },
        { name: 'TOTAL DUE', quantity: '1', category: 'Other' },
      ],
    });

    expect(result).toEqual({
      merchantName: 'Carrefour City',
      detectedTotalSpendCents: 123456,
      items: [
        {
          name: 'Bananas',
          quantity: '2',
          category: 'Produce',
        },
        {
          name: 'Potting mix',
          quantity: '30 L',
          category: 'Gardening',
        },
        {
          name: 'Sparkling water',
          quantity: '1.5 L',
          category: 'Beverages',
        },
      ],
    });
  });

  it('falls back to printed total text and ignores subtotal candidates', () => {
    const result = normalizeReceiptAnalysis({
      merchantName: 'PnP',
      totalSpendText: 'TOTAL R 163,26',
      totalCandidates: ['SUBTOTAL R 149,99', 'VAT R 13,27', 'TOTAL R 163,26'],
      items: [],
    });

    expect(result).toEqual({
      merchantName: 'PnP',
      detectedTotalSpendCents: 16326,
      items: [],
    });
  });

  it('preserves Basket Lens reconciliation metadata', () => {
    const result = normalizeReceiptAnalysis({
      provider: 'openai',
      model: 'gpt-5.6-sol',
      currencyCode: 'zar',
      summary: 'One bought basket item matched.',
      confidence: 0.93,
      matchedBasketItemsCount: 1,
      reviewItemsCount: 0,
      items: [
        {
          name: 'Fresh milk',
          quantity: '1',
          category: 'Dairy',
          lineTotal: 29.99,
          confidence: 0.97,
          matchedBasketItemId: 'milk-1',
          reconciliationStatus: 'matched',
        },
      ],
    });

    expect(result).toMatchObject({
      provider: 'openai',
      model: 'gpt-5.6-sol',
      currencyCode: 'ZAR',
      summary: 'One bought basket item matched.',
      confidence: 0.93,
      matchedBasketItemsCount: 1,
      reviewItemsCount: 0,
    });
    expect(result.items[0]).toMatchObject({
      name: 'Fresh milk',
      lineTotalCents: 2999,
      matchedBasketItemId: 'milk-1',
      reconciliationStatus: 'matched',
    });
  });
});
