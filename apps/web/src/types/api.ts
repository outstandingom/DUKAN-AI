export type RoleMode = 'customer' | 'retailer' | 'supplier' | 'courier' | 'services' | 'admin';
export type CustomerTab = 'shop' | 'cart' | 'orders';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: RoleMode | string;
  phoneNumber?: string;
  shopName?: string;
  locality?: string;
  address?: string;
  lat?: number;
  lng?: number;
  vehicleType?: string;
  serviceCategory?: string;
}

export interface ProductMatch {
  variantId: string;
  productId: string;
  canonicalName: string;
  brandName: string;
  variantName: string;
  packageSize: number;
  unit: string;
  shopId: string;
  shopName: string;
  distanceKm: number;
  deliveryAvailable: boolean;
  price: number | null;
  verificationStatus: 'verified' | 'call_verified' | 'stale' | 'unverified';
  inStock: boolean;
  stockQuantity?: number | null;
  requestedQuantity?: number;
  estimatedTotal?: number;
}

export interface RetrievedKnowledge {
  documentId: string;
  title: string;
  content: string;
  verificationStatus: string;
}

export interface NearbyShop {
  id: string;
  name: string;
  locality: string;
  distanceKm: number;
  deliveryAvailable: boolean;
  estimatedDeliveryMins: number;
  openingHours: string;
}

export interface UiActionTrigger {
  type:
    | 'OPEN_HOME_SHOP'
    | 'OPEN_PRODUCT_RESULTS'
    | 'OPEN_NEARBY_SHOPS'
    | 'OPEN_SERVICES_TAB'
    | 'OPEN_CART_TAB'
    | 'PREVIEW_ADD_TO_CART'
    | 'ADD_TO_CART_DIRECT'
    | 'ADD_ALL_TO_CART'
    | 'OPEN_MONTHLY_BASKET'
    | 'OPEN_ORDERS_TAB'
    | 'OPEN_RETAILER_TAB'
    | 'OPEN_INVENTORY_TAB'
    | 'OPEN_RETAILER_SALES'
    | 'OPEN_RETAILER_STAFF'
    | 'OPEN_RETAILER_REPORT'
    | 'OPEN_RETAILER_CATALOG'
    | 'OPEN_SUPPLIER_TAB'
    | 'OPEN_COURIER_TAB'
    | 'OPEN_ADMIN_TAB'
    | 'OPEN_PROFILE_SHEET'
    | 'OPEN_LANGUAGE_SHEET'
    | 'ANSWER_ONLY';
  targetRole: 'customer' | 'retailer' | 'supplier' | 'courier' | 'services' | 'admin';
  targetTab?: 'shop' | 'cart' | 'orders';
  filterQuery?: string;
  scrollToFeed?: boolean;
}

export interface ShopBasketItem {
  requestedItem: string;
  variantId?: string;
  variantName?: string;
  packageSize?: number;
  unit?: string;
  price: number | null;
  inStock: boolean;
  status?: string;
}

export interface ShopBasketComparison {
  shopId: string;
  shopName: string;
  locality: string;
  distanceKm: number;
  deliveryAvailable: boolean;
  estimatedDeliveryMins: number;
  availableItemsCount: number;
  totalItemsCount: number;
  totalAmount: number;
  items: ShopBasketItem[];
}

export interface SearchResponse {
  products: ProductMatch[];
  knowledge: RetrievedKnowledge[];
  nearbyShops?: NearbyShop[];
  monthlyBaskets?: ShopBasketComparison[];
  uiAction?: UiActionTrigger;
  answer: string;
}

export interface CartItem {
  variantId: string;
  shopId: string;
  name: string;
  shop: string;
  price: number;
  status: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  shopName: string;
  items: Array<{ label: string; quantity: number; unitPrice: number }>;
  totalAmount: number;
  deliveryPartner?: string;
  deliveryFee?: number;
  status: string;
}

export interface BusinessProfile {
  id: string;
  name: string;
  locality: string;
  verificationStatus: string;
  roles: string[];
}

export interface WholesaleItem {
  id: string;
  supplierBusinessId: string;
  supplierName: string;
  variantId?: string;
  variantLabel: string;
  bulkPrice: number;
  moq: number;
  warehouseStock: number;
}

export interface B2BRequest {
  id: string;
  requestCode: string;
  buyerName: string;
  variantId?: string;
  variantLabel: string;
  quantity: number;
  unitBulkPrice?: number;
  totalAmount: number;
  status: string;
}

export interface CourierPartner {
  id: string;
  partnerType: string;
  providerName: string;
  displayName: string;
  vehicleType: string;
  totalEarningsInr: number;
}

export interface DeliveryAssignment {
  id: string;
  assignmentCode: string;
  pickupAddress: string;
  dropoffAddress: string;
  payoutInr: number;
  status: string;
  podOtp: string;
}

export interface ServiceOffering {
  id: string;
  providerName: string;
  category: string;
  title: string;
  locality: string;
  distanceKm: number;
  baseVisitFee: number;
  availableToday: boolean;
}

export interface ServiceBooking {
  id: string;
  bookingCode: string;
  serviceTitle: string;
  providerName: string;
  scheduledSlot: string;
  estimatedFee: number;
  status: string;
}

export interface StaffMember {
  id: string;
  shopId: string;
  name: string;
  role: string;
  phone: string;
  shift: string;
  checkInTime: string | null;
  status: 'present' | 'late' | 'absent';
  note?: string;
}

export interface ShopSalesSummary {
  shopId: string;
  shopName: string;
  date: string;
  todayRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  cashTotal: number;
  upiTotal: number;
  growthPercent: number;
  topProducts: Array<{ name: string; unitsSold: number; revenue: number }>;
  recentTransactions: Array<{ id: string; time: string; amount: number; items: string; mode: 'Cash' | 'UPI'; customer: string }>;
}

export interface ShopDailyReport {
  shopId: string;
  shopName: string;
  date: string;
  todayRevenue: number;
  revenueGrowthPercent: number;
  totalOrders: number;
  footfallCount: number;
  cashTotal: number;
  upiTotal: number;
  staffPresent: number;
  totalStaff: number;
  attendancePercent: number;
  lowStockCount: number;
  topSeller: string;
  satisfactionRating: number;
}
