import type {
  DeliveryZone,
  ExpenseRecord,
  InventoryItemRecord,
  MenuAddOn,
  MenuItem,
  OrderRecord,
  OrderType,
  PromoCode,
  ReservationRecord,
} from '../types/foodcore';

export interface CalculationLineInput {
  menuItemId: string;
  quantity: number;
  addOnIds?: string[];
  optionChoiceIds?: Record<string, string>;
}

export interface OrderCalculationResult {
  valid: boolean;
  errors: string[];
  items: {
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    addOns: string[];
    options: string[];
    costTotal: number;
  }[];
  subtotal: number;
  discount: number;
  appliedPromoCode: string | null;
  taxableBase: number;
  tax: number;
  serviceCharge: number;
  deliveryFee: number;
  total: number;
  estimatedIngredientCost: number;
}

export function roundMoney(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
}

export function formatCurrency(amount: number, currency = 'KES'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'KES' ? 0 : 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }
}

export function getAllergenDisplayLabel(item: Pick<MenuItem, 'allergens' | 'allergensVerified'>): string {
  if (!item.allergensVerified) {
    return 'Allergen status not yet verified — ask staff before ordering.';
  }
  if (item.allergens.length === 0) {
    return 'Verified: no major listed allergens (kitchen handles shared ingredients).';
  }
  return `Verified allergens: ${item.allergens.join(', ')}`;
}

export function calculateOrderTotals(params: {
  lines: CalculationLineInput[];
  catalog: MenuItem[];
  orderType: OrderType;
  taxRate: number;
  serviceChargeRate: number;
  deliveryZone?: DeliveryZone | null;
  promoCode?: string;
  promoCodes?: PromoCode[];
  now?: Date;
}): OrderCalculationResult {
  const {
    lines,
    catalog,
    orderType,
    taxRate,
    serviceChargeRate,
    deliveryZone,
    promoCode,
    promoCodes = [],
    now = new Date(),
  } = params;

  const errors: string[] = [];
  const catalogMap = new Map(catalog.map((item) => [item.id, item]));
  const computedItems: OrderCalculationResult['items'] = [];

  if (!Array.isArray(lines) || lines.length === 0) {
    errors.push('Your order must contain at least one dish.');
  }

  let subtotal = 0;
  let estimatedIngredientCost = 0;

  for (const line of lines) {
    const qty = Math.floor(Number(line.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      errors.push('Each dish quantity must be between 1 and 50.');
      continue;
    }

    const menuItem = catalogMap.get(line.menuItemId);
    if (!menuItem) {
      errors.push(`Menu item "${line.menuItemId}" was not found.`);
      continue;
    }

    if (menuItem.soldOut) {
      errors.push(`"${menuItem.name}" is currently sold out.`);
      continue;
    }

    const addOnMap = new Map<string, MenuAddOn>(menuItem.addOns.map((a) => [a.id, a]));
    const selectedAddOnNames: string[] = [];
    let addOnSum = 0;

    for (const addOnId of line.addOnIds ?? []) {
      const addOn = addOnMap.get(addOnId);
      if (addOn) {
        addOnSum += addOn.price;
        selectedAddOnNames.push(addOn.name);
      }
    }

    const selectedOptionLabels: string[] = [];
    let optionDelta = 0;

    for (const group of menuItem.customisations) {
      const chosenId = line.optionChoiceIds?.[group.id];
      const matched = group.choices.find((c) => c.id === chosenId || c.label === chosenId);
      if (matched) {
        optionDelta += matched.priceDelta;
        selectedOptionLabels.push(`${group.name}: ${matched.label}`);
      } else if (group.required && group.choices.length > 0) {
        const fallback = group.choices[0];
        optionDelta += fallback.priceDelta;
        selectedOptionLabels.push(`${group.name}: ${fallback.label}`);
      }
    }

    const unitPrice = roundMoney(menuItem.price + addOnSum + optionDelta);
    const lineTotal = roundMoney(unitPrice * qty);
    const costTotal = roundMoney((menuItem.costEstimate ?? 0) * qty);

    subtotal += lineTotal;
    estimatedIngredientCost += costTotal;

    computedItems.push({
      menuItemId: menuItem.id,
      name: menuItem.name,
      quantity: qty,
      unitPrice,
      lineTotal,
      addOns: selectedAddOnNames,
      options: selectedOptionLabels,
      costTotal,
    });
  }

  subtotal = roundMoney(subtotal);

  // Promo code validation
  let discount = 0;
  let appliedPromoCode: string | null = null;
  const trimmedCode = promoCode?.trim().toUpperCase();

  if (trimmedCode) {
    const promo = promoCodes.find((p) => p.code.toUpperCase() === trimmedCode && p.active);
    if (!promo) {
      errors.push(`Discount code "${trimmedCode}" is invalid or inactive.`);
    } else if (new Date(promo.expiresAt).getTime() < now.getTime()) {
      errors.push(`Discount code "${trimmedCode}" has expired.`);
    } else if (subtotal < promo.minSubtotal) {
      errors.push(
        `Discount code "${trimmedCode}" requires a minimum subtotal of ${formatCurrency(promo.minSubtotal)}.`,
      );
    } else {
      appliedPromoCode = promo.code.toUpperCase();
      discount =
        promo.type === 'percentage'
          ? roundMoney(Math.min(subtotal, (subtotal * promo.value) / 100))
          : roundMoney(Math.min(subtotal, promo.value));
    }
  }

  const taxableBase = roundMoney(Math.max(0, subtotal - discount));
  const safeTaxRate = Math.max(0, Math.min(0.4, taxRate));
  const tax = roundMoney(taxableBase * safeTaxRate);

  const appliesServiceCharge = orderType === 'dine_in' || orderType === 'pos_walkin';
  const safeServiceRate = appliesServiceCharge ? Math.max(0, Math.min(0.25, serviceChargeRate)) : 0;
  const serviceCharge = roundMoney(taxableBase * safeServiceRate);

  let deliveryFee = 0;
  if (orderType === 'delivery') {
    if (!deliveryZone || !deliveryZone.active) {
      errors.push('Please select an active delivery zone for delivery orders.');
    } else if (subtotal < deliveryZone.minOrder) {
      errors.push(
        `Delivery to ${deliveryZone.name} requires a minimum order of ${formatCurrency(deliveryZone.minOrder)}.`,
      );
    } else {
      deliveryFee = roundMoney(deliveryZone.fee);
    }
  }

  const total = roundMoney(taxableBase + tax + serviceCharge + deliveryFee);

  return {
    valid: errors.length === 0,
    errors,
    items: computedItems,
    subtotal,
    discount,
    appliedPromoCode,
    taxableBase,
    tax,
    serviceCharge,
    deliveryFee,
    total,
    estimatedIngredientCost: roundMoney(estimatedIngredientCost),
  };
}

export function checkReservationAvailability(params: {
  existing: Pick<ReservationRecord, 'date' | 'time' | 'guests' | 'status'>[];
  date: string;
  time: string;
  guests: number;
  maxCapacityPerSlot: number;
}): { available: boolean; remainingSeats: number; reason?: string } {
  const { existing, date, time, guests, maxCapacityPerSlot } = params;
  if (!Number.isFinite(guests) || guests < 1 || guests > 60) {
    return { available: false, remainingSeats: 0, reason: 'Guest count must be between 1 and 60.' };
  }
  const booked = existing
    .filter(
      (r) =>
        r.date === date &&
        r.time === time &&
        r.status !== 'cancelled' &&
        r.status !== 'completed',
    )
    .reduce((sum, r) => sum + (Number.isFinite(r.guests) ? r.guests : 0), 0);

  const remainingSeats = Math.max(0, maxCapacityPerSlot - booked);
  if (guests > remainingSeats) {
    return {
      available: false,
      remainingSeats,
      reason: `Only ${remainingSeats} seat${remainingSeats === 1 ? '' : 's'} remain for ${date} at ${time}.`,
    };
  }
  return { available: true, remainingSeats: remainingSeats - guests };
}

export function calculateInventoryValuation(
  items: Pick<InventoryItemRecord, 'quantityOnHand' | 'unitCost' | 'reorderLevel'>[],
): { totalValue: number; lowStockCount: number } {
  let totalValue = 0;
  let lowStockCount = 0;
  for (const item of items) {
    const qty = Math.max(0, Number(item.quantityOnHand) || 0);
    const cost = Math.max(0, Number(item.unitCost) || 0);
    totalValue += qty * cost;
    if (qty <= (Number(item.reorderLevel) || 0)) {
      lowStockCount += 1;
    }
  }
  return { totalValue: roundMoney(totalValue), lowStockCount };
}

export function summarizeFinancials(params: {
  orders: Pick<OrderRecord, 'total' | 'subtotal' | 'discount' | 'tax' | 'status' | 'paymentStatus' | 'paymentMethod' | 'items'>[];
  expenses: Pick<ExpenseRecord, 'category' | 'amount'>[];
  catalogCostMap: Map<string, number>;
}): {
  grossRevenue: number;
  netSalesExTax: number;
  refundsTotal: number;
  orderCount: number;
  averageOrderValue: number;
  estimatedIngredientCost: number;
  wastageExpenses: number;
  operatingExpenses: number;
  grossProfitEstimate: number;
  netIncomeEstimate: number;
  paymentBreakdown: Record<string, number>;
} {
  const { orders, expenses, catalogCostMap } = params;
  let grossRevenue = 0;
  let netSalesExTax = 0;
  let refundsTotal = 0;
  let estimatedIngredientCost = 0;
  let orderCount = 0;
  const paymentBreakdown: Record<string, number> = {};

  for (const order of orders) {
    if (order.paymentStatus === 'refunded') {
      refundsTotal += order.total;
      continue;
    }
    if (order.status === 'cancelled') {
      continue;
    }
    orderCount += 1;
    grossRevenue += order.total;
    netSalesExTax += Math.max(0, order.subtotal - order.discount);
    paymentBreakdown[order.paymentMethod] = roundMoney(
      (paymentBreakdown[order.paymentMethod] ?? 0) + order.total,
    );
    for (const line of order.items ?? []) {
      const unitCost = catalogCostMap.get(line.menuItemId) ?? 0;
      estimatedIngredientCost += unitCost * line.quantity;
    }
  }

  let wastageExpenses = 0;
  let recordedIngredientPurchases = 0;
  let operatingExpenses = 0;

  for (const exp of expenses) {
    const amount = Math.max(0, Number(exp.amount) || 0);
    if (exp.category === 'wastage') {
      wastageExpenses += amount;
    } else if (exp.category === 'ingredients') {
      recordedIngredientPurchases += amount;
    } else {
      operatingExpenses += amount;
    }
  }

  const totalCostOfGoods = Math.max(estimatedIngredientCost, recordedIngredientPurchases) + wastageExpenses;
  const grossProfitEstimate = roundMoney(netSalesExTax - totalCostOfGoods);
  const netIncomeEstimate = roundMoney(grossProfitEstimate - operatingExpenses);

  return {
    grossRevenue: roundMoney(grossRevenue),
    netSalesExTax: roundMoney(netSalesExTax),
    refundsTotal: roundMoney(refundsTotal),
    orderCount,
    averageOrderValue: orderCount > 0 ? roundMoney(grossRevenue / orderCount) : 0,
    estimatedIngredientCost: roundMoney(estimatedIngredientCost),
    wastageExpenses: roundMoney(wastageExpenses),
    operatingExpenses: roundMoney(operatingExpenses),
    grossProfitEstimate,
    netIncomeEstimate,
    paymentBreakdown,
  };
}

export function generateReference(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const day = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `${prefix}-${day}-${suffix}`;
}
