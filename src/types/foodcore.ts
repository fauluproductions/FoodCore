export type DesignStyle = 'casual-grill' | 'fine-dining' | 'cafe-bakery' | 'fast-food';

export type UserRole =
  | 'customer'
  | 'owner'
  | 'branch_manager'
  | 'cashier'
  | 'kitchen_staff'
  | 'inventory_officer'
  | 'delivery_coordinator'
  | 'finance_officer'
  | 'content_editor';

export type MenuCategorySlug =
  | 'breakfast'
  | 'starters'
  | 'main-courses'
  | 'grilled-meals'
  | 'african-cuisine'
  | 'fast-food'
  | 'vegetarian-meals'
  | 'desserts'
  | 'bakery-products'
  | 'beverages'
  | 'family-meals'
  | 'special-offers';

export type OrderType = 'dine_in' | 'takeaway' | 'delivery' | 'scheduled' | 'pos_walkin';
export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export type PaymentMethod =
  | 'cash_on_delivery'
  | 'pay_at_restaurant'
  | 'mpesa_stk'
  | 'mpesa_till'
  | 'pesapal'
  | 'flutterwave'
  | 'card';

export type PaymentStatus = 'pending_payment' | 'awaiting_gateway' | 'verified_paid' | 'refunded';

export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled';

export type CateringStatus = 'new' | 'reviewing' | 'quoted' | 'confirmed' | 'declined';

export type InventoryUnit = 'kg' | 'g' | 'L' | 'ml' | 'pcs' | 'bunches';

export interface MenuAddOn {
  id: string;
  name: string;
  price: number;
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  required: boolean;
  choices: { id: string; label: string; priceDelta: number }[];
}

export interface MenuItem {
  id: string;
  slug: string;
  name: string;
  category: MenuCategorySlug;
  price: number;
  costEstimate: number;
  description: string;
  shortDescription: string;
  image: string;
  portionSize: string;
  prepTimeMinutes: number;
  ingredients: string[];
  allergens: string[];
  allergensVerified: boolean;
  allergenNote: string;
  dietaryLabels: string[];
  addOns: MenuAddOn[];
  customisations: MenuOptionGroup[];
  soldOut: boolean;
  featured: boolean;
  isSpecialOffer?: boolean;
  originalPrice?: number;
}

export interface MenuCategory {
  slug: MenuCategorySlug;
  name: string;
  description: string;
  image: string;
}

export interface CartItem {
  key: string;
  menuItemId: string;
  slug: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  selectedAddOns: MenuAddOn[];
  selectedOptions: Record<string, { label: string; priceDelta: number }>;
  specialInstructions: string;
  allergyNote: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  town: string;
  fee: number;
  minOrder: number;
  etaMinutes: string;
  active: boolean;
}

export interface PromoCode {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minSubtotal: number;
  active: boolean;
  description: string;
  expiresAt: string;
}

export interface BranchLocation {
  id: string;
  name: string;
  town: string;
  address: string;
  phone: string;
  email: string;
  hoursWeekday: string;
  hoursWeekend: string;
  seatingCapacity: number;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
}

export interface SiteModules {
  pos: boolean;
  kitchen: boolean;
  delivery: boolean;
  inventory: boolean;
  catering: boolean;
  reservations: boolean;
}

export interface SiteSettings {
  restaurantName: string;
  tagline: string;
  designStyle: DesignStyle;
  currency: string;
  taxRate: number;
  serviceChargeRate: number;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  seoTitle: string;
  seoDescription: string;
  modules: SiteModules;
  enabledPaymentMethods: PaymentMethod[];
  mpesaPaybill: string;
  mpesaAccount: string;
  isDemoDataBannerVisible: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  orderType: OrderType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  deliveryZone?: string;
  deliveryAddress?: string;
  tableNumber?: string;
  scheduledFor?: string;
  promoCode?: string;
  subtotal: number;
  discount: number;
  tax: number;
  serviceCharge: number;
  deliveryFee: number;
  total: number;
  items: {
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    addOns: string[];
    options: string[];
    instructions?: string;
  }[];
  notes?: string;
  allergyNote?: string;
  assignedDriver?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ReservationRecord {
  id: string;
  reference: string;
  userId: string;
  guestName: string;
  guestEmail?: string;
  guestPhone: string;
  date: string;
  time: string;
  guests: number;
  tablePreference?: string;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface CateringEnquiryRecord {
  id: string;
  reference: string;
  userId: string;
  eventType: string;
  eventDate: string;
  guests: number;
  location: string;
  budgetRange?: string;
  dietaryNotes?: string;
  equipmentNeeds?: string;
  contactName: string;
  contactEmail?: string;
  contactPhone: string;
  status: CateringStatus;
  quoteAmount?: number;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface InventoryItemRecord {
  id: string;
  name: string;
  sku?: string;
  unit: InventoryUnit;
  quantityOnHand: number;
  reorderLevel: number;
  unitCost: number;
  supplierName?: string;
  batchNumber?: string;
  expiryDate?: string;
  updatedAt: unknown;
}

export interface ExpenseRecord {
  id: string;
  category: 'ingredients' | 'wastage' | 'payroll' | 'rent' | 'utilities' | 'marketing' | 'equipment' | 'other';
  description: string;
  amount: number;
  date: string;
  createdBy: string;
  createdAt: unknown;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  target: string;
  createdAt: unknown;
}

export interface EventItem {
  slug: string;
  title: string;
  date: string;
  time: string;
  location: string;
  summary: string;
  details: string;
  image: string;
  priceInfo: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  category: string;
  publishedAt: string;
  readTime: string;
  author: string;
  excerpt: string;
  content: string[];
  image: string;
}

export interface ChefProfile {
  name: string;
  role: string;
  specialty: string;
  bio: string;
  image: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  category: string;
  town: string;
  contact: string;
  leadTime: string;
}

export interface CareerOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  summary: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  category: string;
}
