import { beforeEach, describe, expect, it } from 'vitest';

import { createDemoHomeBasketDatabase } from './demo/create-demo-home-basket-database';
import { HOME_BASKET_HOUSEHOLD_ID } from './demo/create-demo-home-basket-snapshot';
import { createInMemoryHomeBasketRepository } from './in-memory-home-basket-repository';

describe('createInMemoryHomeBasketRepository', () => {
  const ownerId = 'member-naledi';
  let database: ReturnType<typeof createDemoHomeBasketDatabase>;

  beforeEach(() => {
    database = createDemoHomeBasketDatabase(new Date('2026-07-20T08:00:00.000Z'));
    const snapshot = database.households.get(HOME_BASKET_HOUSEHOLD_ID)!;
    snapshot.members = snapshot.members.map((member) => ({
      ...member,
      role: member.id === ownerId ? 'Owner' : 'Household member',
    }));
  });

  it('removes a non-owner and reassigns the shopper role to the owner', async () => {
    const repository = createInMemoryHomeBasketRepository(database);

    await repository.removeMember(HOME_BASKET_HOUSEHOLD_ID, ownerId, 'member-themba');

    const snapshot = database.households.get(HOME_BASKET_HOUSEHOLD_ID)!;
    expect(snapshot.members.some((member) => member.id === 'member-themba')).toBe(false);
    expect(snapshot.household.shopperOfWeekMemberId).toBe(ownerId);
  });

  it('does not remove the current owner', async () => {
    const repository = createInMemoryHomeBasketRepository(database);

    await expect(
      repository.removeMember(HOME_BASKET_HOUSEHOLD_ID, ownerId, ownerId)
    ).rejects.toThrow('Transfer ownership');
  });

  it('atomically increases a matching item quantity', async () => {
    const repository = createInMemoryHomeBasketRepository(database);

    const quantity = await repository.increaseItemQuantity(
      HOME_BASKET_HOUSEHOLD_ID,
      'item-2',
      '2 kg'
    );

    expect(quantity).toBe('3 kg');
    expect(
      database.households
        .get(HOME_BASKET_HOUSEHOLD_ID)!
        .items.find((item) => item.id === 'item-2')?.quantity
    ).toBe('3 kg');
  });
});
