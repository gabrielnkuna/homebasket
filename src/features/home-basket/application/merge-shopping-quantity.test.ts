import { describe, expect, it } from 'vitest';

import {
  mergeShoppingQuantities,
  normalizeShoppingItemName,
} from './merge-shopping-quantity';

describe('mergeShoppingQuantities', () => {
  it('adds simple quantities', () => {
    expect(mergeShoppingQuantities('2', '3')).toBe('5');
  });

  it('keeps a matching unit', () => {
    expect(mergeShoppingQuantities('2 packs', '1 pack')).toBe('3 packs');
  });

  it('does not guess when quantity units differ', () => {
    expect(mergeShoppingQuantities('2 packs', '1 box')).toBeNull();
  });
});

describe('normalizeShoppingItemName', () => {
  it('matches names without depending on case or repeated spaces', () => {
    expect(normalizeShoppingItemName('  Toilet   Paper ')).toBe('toilet paper');
  });
});
