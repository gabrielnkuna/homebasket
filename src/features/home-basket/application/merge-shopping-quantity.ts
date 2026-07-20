type ParsedQuantity = {
  amount: number;
  unit: string;
};

function parseQuantity(value: string): ParsedQuantity | null {
  const match = value.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);

  if (!match) {
    return null;
  }

  const amount = Number(match[1].replace(',', '.'));

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return {
    amount,
    unit: match[2].trim(),
  };
}

function formatAmount(amount: number) {
  return Number.isInteger(amount) ? String(amount) : String(Number(amount.toFixed(2)));
}

function normalizeUnit(value: string) {
  const unit = value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const irregularPlural = new Map([
    ['loaves', 'loaf'],
    ['knives', 'knife'],
  ]);

  if (irregularPlural.has(unit)) {
    return irregularPlural.get(unit)!;
  }

  if (unit.endsWith('ies') && unit.length > 3) {
    return `${unit.slice(0, -3)}y`;
  }

  if (/(?:s|x|z|ch|sh)es$/.test(unit)) {
    return unit.slice(0, -2);
  }

  if (unit.endsWith('s') && !unit.endsWith('ss')) {
    return unit.slice(0, -1);
  }

  return unit;
}

export function normalizeShoppingItemName(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function mergeShoppingQuantities(currentValue: string, addedValue: string) {
  const current = parseQuantity(currentValue);
  const added = parseQuantity(addedValue || '1');

  if (!current || !added || normalizeUnit(current.unit) !== normalizeUnit(added.unit)) {
    return null;
  }

  const amount = formatAmount(current.amount + added.amount);
  return current.unit ? `${amount} ${current.unit}` : amount;
}
