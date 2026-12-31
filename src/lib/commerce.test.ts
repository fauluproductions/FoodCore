import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInventoryValuation,
  calculateOrderTotals,
  checkReservationAvailability,
  getAllergenDisplayLabel,
  summarizeFinancials,
} from './commerce';
import type { DeliveryZone, MenuItem, PromoCode } from '../types/foodcore';

const sampleCatalog: MenuItem[] = [
  {
    id: 'dish-1',
    slug: 'nyama-choma',
    name: 'Nyama Choma Ribs',
    category: 'grilled-meals',
    price: 1800,
    costEstimate: 720,
    description: 'Slow grilled ribs.',
    shortDescription: 'Grilled ribs.',
    image: '',
    portionSize: '500g',
    prepTimeMinutes: 30,
    ingredients: ['Beef ribs', 'Sea salt'],
    allergens: [],
    allergensVerified: true,
    allergenNote: '',
    dietaryLabels: [],
    addOns: [{ id: 'kach', name: 'Extra Kachumbari', price: 200 }],
    customisations: [
      {
        id: 'doneness',
        name: 'Doneness',
        required: true,
        choices: [
          { id: 'med', label: 'Medium', priceDelta: 0 },
          { id: 'well', label: 'Well Done', priceDelta: 0 },
        ],
      },
    ],
    soldOut: false,
    featured: true,
  },
  {
    id: 'dish-2',
    slug: 'sold-out-cake',
    name: 'Spiced Date Cake',
    category: 'desserts',
    price: 700,
    costEstimate: 250,
    description: 'Cake.',
    shortDescription: 'Cake.',
    image: '',
    portionSize: '1 slice',
    prepTimeMinutes: 10,
    ingredients: ['Wheat', 'Eggs'],
    allergens: ['Gluten', 'Eggs'],
    allergensVerified: false,
    allergenNote: '',
    dietaryLabels: [],
    addOns: [],
    customisations: [],
    soldOut: true,
    featured: false,
  },
];

const zones: DeliveryZone[] = [
  {
    id: 'westlands',
    name: 'Westlands',
    town: 'Nairobi',
    fee: 250,
    minOrder: 1500,
    etaMinutes: '30-45 min',
    active: true,
  },
];

const promos: PromoCode[] = [
  {
    code: 'HARVEST10',
    type: 'percentage',
    value: 10,
    minSubtotal: 1500,
    active: true,
    description: '10% off orders over 1500',
    expiresAt: '2030-12-31T23:59:59Z',
  },
];

test('calculateOrderTotals computes subtotal, discount, VAT, delivery fee, and total accurately', () => {
  const result = calculateOrderTotals({
    lines: [{ menuItemId: 'dish-1', quantity: 2, addOnIds: ['kach'], optionChoiceIds: { doneness: 'med' } }],
    catalog: sampleCatalog,
    orderType: 'delivery',
    taxRate: 0.16,
    serviceChargeRate: 0.05,
    deliveryZone: zones[0],
    promoCode: 'harvest10',
    promoCodes: promos,
    now: new Date('2026-12-31T00:00:00Z'),
  });

  assert.equal(result.valid, true);
  assert.equal(result.subtotal, 4000); // 2 * (1800 + 200)
  assert.equal(result.discount, 400); // 10%
  assert.equal(result.taxableBase, 3600);
  assert.equal(result.tax, 576); // 16% of 3600
  assert.equal(result.serviceCharge, 0); // delivery has no dine-in service charge
  assert.equal(result.deliveryFee, 250);
  assert.equal(result.total, 4426);
});

test('calculateOrderTotals rejects sold-out items and unmet delivery minimums', () => {
  const soldOutResult = calculateOrderTotals({
    lines: [{ menuItemId: 'dish-2', quantity: 1 }],
    catalog: sampleCatalog,
    orderType: 'takeaway',
    taxRate: 0.16,
    serviceChargeRate: 0.05,
  });
  assert.equal(soldOutResult.valid, false);
  assert.match(soldOutResult.errors[0], /sold out/i);

  const minResult = calculateOrderTotals({
    lines: [{ menuItemId: 'dish-1', quantity: 1 }],
    catalog: sampleCatalog,
    orderType: 'delivery',
    taxRate: 0.16,
    serviceChargeRate: 0.05,
    deliveryZone: { ...zones[0], minOrder: 2500 },
  });
  assert.equal(minResult.valid, false);
  assert.match(minResult.errors[0], /minimum order/i);
});

test('checkReservationAvailability prevents overbooking slots', () => {
  const check = checkReservationAvailability({
    existing: [
      { date: '2027-01-10', time: '19:00', guests: 18, status: 'confirmed' },
      { date: '2027-01-10', time: '19:00', guests: 6, status: 'cancelled' },
    ],
    date: '2027-01-10',
    time: '19:00',
    guests: 8,
    maxCapacityPerSlot: 24,
  });
  assert.equal(check.available, false);
  assert.equal(check.remainingSeats, 6);

  const ok = checkReservationAvailability({
    existing: [{ date: '2027-01-10', time: '19:00', guests: 10, status: 'confirmed' }],
    date: '2027-01-10',
    time: '19:00',
    guests: 6,
    maxCapacityPerSlot: 24,
  });
  assert.equal(ok.available, true);
  assert.equal(ok.remainingSeats, 8);
});

test('allergen helper refuses to claim allergen-free when unverified', () => {
  assert.match(getAllergenDisplayLabel(sampleCatalog[1]), /not yet verified/i);
  assert.match(getAllergenDisplayLabel(sampleCatalog[0]), /Verified:/);
});

test('inventory valuation and revenue-vs-profit calculation remain distinct', () => {
  const val = calculateInventoryValuation([
    { quantityOnHand: 10, unitCost: 500, reorderLevel: 12 },
    { quantityOnHand: 20, unitCost: 100, reorderLevel: 5 },
  ]);
  assert.equal(val.totalValue, 7000);
  assert.equal(val.lowStockCount, 1);

  const summary = summarizeFinancials({
    orders: [
      {
        subtotal: 2000,
        discount: 0,
        tax: 320,
        total: 2320,
        status: 'completed',
        paymentStatus: 'verified_paid',
        paymentMethod: 'mpesa_till',
        items: [{ menuItemId: 'dish-1', name: 'Nyama Choma', quantity: 1, unitPrice: 2000, addOns: [], options: [] }],
      },
      {
        subtotal: 1000,
        discount: 0,
        tax: 160,
        total: 1160,
        status: 'cancelled',
        paymentStatus: 'refunded',
        paymentMethod: 'card',
        items: [],
      },
    ],
    expenses: [
      { category: 'wastage', amount: 200 },
      { category: 'utilities', amount: 500 },
    ],
    catalogCostMap: new Map([['dish-1', 720]]),
  });

  assert.equal(summary.grossRevenue, 2320);
  assert.equal(summary.netSalesExTax, 2000);
  assert.equal(summary.refundsTotal, 1160);
  assert.equal(summary.grossProfitEstimate, 1080); // 2000 - (720 + 200)
  assert.equal(summary.netIncomeEstimate, 580); // 1080 - 500
});
